#!/usr/bin/env python3
"""LEONE — hub de l'imprimante (Canon PIXMA TS4150i, 192.168.1.115).

À lancer sur un appareil toujours allumé et connecté au Wi-Fi « Leone R+1 »
(Raspberry Pi, vieux PC, mini-PC de la salle TV…). Python 3.8+ suffit : aucune
bibliothèque à installer.

Il fait deux choses :
  1. ÉTAT EN DIRECT : toutes les 5 min, il demande à l'imprimante (protocole IPP)
     son état, ses niveaux d'encre et sa version, et l'envoie au site LEONE
     (Supabase, fonction printer_report, avec la clé du hub créée dans
     Organiser → 🖨️ Imprimante). Le site affiche l'état et envoie les alertes
     (encre basse, plus de papier, bourrage, hors ligne, mise à jour).
  2. SCANNER DEPUIS LE NAVIGATEUR : une page web http://<adresse-du-hub>:8080
     (protocole eSCL / AirScan de l'imprimante) : scanner une ou plusieurs pages,
     télécharger en PDF ou JPEG, ou recevoir le PDF par mail (depuis l'adresse
     générique des scans, si le SMTP est configuré).

Vie privée : les scans restent seulement en mémoire, 30 minutes au plus, puis
sont effacés. Rien n'est écrit sur le disque, rien n'est envoyé au site.

Usage :  python3 leone_printer_hub.py [config.json]
Tests :  python3 leone_printer_hub.py --check   (interroge l'imprimante une fois et affiche le résultat)
"""
import email.message
import html
import json
import os
import re
import smtplib
import socket
import ssl
import struct
import sys
import threading
import time
import uuid
import urllib.parse
import urllib.request
import http.client
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

VERSION = "1.1"
DEFAULTS = {
    "printer_ip": "192.168.1.115",
    "listen": "0.0.0.0",
    "port": 8080,
    "interval": 300,
    "supabase_url": "",
    "anon_key": "",
    "hub_token": "",
    "smtp": {"host": "", "port": 465, "user": "", "password": "", "from": "", "starttls": False},
    # passerelle : état du réseau, musique de la salle commune (mpv) et sauvegarde quotidienne du contenu du site
    "network": True,
    "music_dir": "/var/lib/leone/musique",
    "backup_dir": "/var/lib/leone/sauvegardes",
    "backup_keep": 30,
}
CFG = {}
LOG_LOCK = threading.Lock()


def log(*a):
    with LOG_LOCK:
        print(time.strftime("%Y-%m-%d %H:%M:%S"), *a, flush=True)


# ---------------------------------------------------------------- IPP (état)
def _ipp_attr(tag, name, value):
    n = name.encode()
    v = value.encode() if isinstance(value, str) else value
    return bytes([tag]) + struct.pack(">H", len(n)) + n + struct.pack(">H", len(v)) + v


def ipp_request(ip, op, attrs=b"", port=631, path="/ipp/print", timeout=8):
    """Envoie une requête IPP (attributs d'opération déjà encodés) et renvoie {nom: [valeurs]}."""
    body = struct.pack(">BBHI", 2, 0, op, 1) + b"\x01"
    body += _ipp_attr(0x47, "attributes-charset", "utf-8")
    body += _ipp_attr(0x48, "attributes-natural-language", "en")
    body += _ipp_attr(0x45, "printer-uri", "ipp://%s:%d%s" % (ip, port, path))
    body += attrs + b"\x03"
    conn = http.client.HTTPConnection(ip, port, timeout=timeout)
    try:
        conn.request("POST", path, body, {"Content-Type": "application/ipp"})
        r = conn.getresponse()
        data = r.read()
        if r.status != 200:
            raise IOError("IPP HTTP %d" % r.status)
    finally:
        conn.close()
    return ipp_parse(data)


def ipp_parse(data):
    out, i, last = {}, 8, None
    status = struct.unpack(">H", data[2:4])[0] if len(data) >= 4 else 0xFFFF
    while i < len(data):
        tag = data[i]
        i += 1
        if tag == 0x03:
            break
        if tag <= 0x0F:
            continue
        nl = struct.unpack(">H", data[i:i + 2])[0]
        i += 2
        name = data[i:i + nl].decode("utf-8", "replace")
        i += nl
        vl = struct.unpack(">H", data[i:i + 2])[0]
        i += 2
        raw = data[i:i + vl]
        i += vl
        if tag in (0x21, 0x23) and vl == 4:
            val = struct.unpack(">i", raw)[0]
        elif tag == 0x22 and vl == 1:
            val = raw != b"\x00"
        elif 0x30 <= tag <= 0x4F:
            val = raw.decode("utf-8", "replace")
        else:
            val = raw
        if name:
            last = name
            out.setdefault(name, []).append(val)
        elif last:
            out[last].append(val)
    out["_status"] = [status]
    return out


def printer_status(ip):
    """État de l'imprimante au format attendu par printer_report (state = offline si injoignable)."""
    wanted = ["printer-state", "printer-state-reasons", "marker-names", "marker-levels", "marker-colors",
              "marker-low-levels", "printer-firmware-string-version", "printer-impressions-completed"]
    req = b""
    for k, w in enumerate(wanted):
        req += _ipp_attr(0x44, "requested-attributes" if k == 0 else "", w)
    try:
        a = ipp_request(ip, 0x000B, req)
    except Exception as e:  # imprimante éteinte, Wi-Fi coupé…
        return {"state": "offline", "reasons": [], "markers": [], "error": str(e)[:80]}
    st = {3: "idle", 4: "processing", 5: "stopped"}.get((a.get("printer-state") or [0])[0], "idle")
    names, levels = a.get("marker-names", []), a.get("marker-levels", [])
    colors, lows = a.get("marker-colors", []), a.get("marker-low-levels", [])
    markers = []
    for k, n in enumerate(names[:8]):
        markers.append({
            "name": str(n)[:40],
            "level": levels[k] if k < len(levels) and isinstance(levels[k], int) else -2,
            "color": colors[k] if k < len(colors) and isinstance(colors[k], str) else "",
            "low": lows[k] if k < len(lows) and isinstance(lows[k], int) and lows[k] >= 0 else 15,
        })
    fw = a.get("printer-firmware-string-version") or []
    pages = a.get("printer-impressions-completed") or []
    return {
        "state": st,
        "reasons": [str(r) for r in a.get("printer-state-reasons", []) if isinstance(r, str)][:20],
        "markers": markers,
        "firmware": str(fw[0])[:60] if fw else "",
        "pages": pages[0] if pages and isinstance(pages[0], int) and pages[0] >= 0 else None,
    }


# ---------------------------------------------------------------- eSCL (scan)
ESCL_NS = "http://schemas.hp.com/imaging/escl/2011/05/03"
PWG_NS = "http://www.pwg.org/schemas/2010/12/sm"


def escl_ok(ip):
    try:
        conn = http.client.HTTPConnection(ip, 80, timeout=5)
        conn.request("GET", "/eSCL/ScannerCapabilities")
        r = conn.getresponse()
        body = r.read()
        conn.close()
        return r.status == 200 and b"ScannerCapabilities" in body
    except Exception:
        return False


CAPS = {"at": 0, "v": None}


def escl_caps(ip):
    """Ce que le scanner sait faire (lu sur l'imprimante, gardé 1 h) : résolutions, modes couleur, formats, taille max."""
    if CAPS["v"] and time.time() - CAPS["at"] < 3600:
        return CAPS["v"]
    conn = http.client.HTTPConnection(ip, 80, timeout=8)
    conn.request("GET", "/eSCL/ScannerCapabilities")
    r = conn.getresponse()
    x = r.read().decode("utf-8", "replace")
    conn.close()
    if r.status != 200:
        raise IOError("capacités du scanner illisibles (HTTP %d)" % r.status)
    # les balises peuvent porter des attributs (ex. <scan:ColorMode scan:default="true">RGB24</scan:ColorMode>)
    num = lambda tag: sorted({int(v) for v in re.findall(r"<[\w]+:%s(?:\s[^>]*)?>\s*(\d+)\s*<" % tag, x)})
    txt = lambda tag: sorted(set(re.findall(r"<[\w]+:%s(?:\s[^>]*)?>\s*([^<\s]+)\s*<" % tag, x)))
    caps = {"res": num("XResolution"), "modes": txt("ColorMode"),
            "formats": set(txt("DocumentFormat")) | set(txt("DocumentFormatExt")),
            "maxw": (num("MaxWidth") or [2550])[-1], "maxh": (num("MaxHeight") or [3508])[-1]}
    CAPS.update(at=time.time(), v=caps)
    return caps


def pick_dpi(wanted, supported):
    """Résolution la plus proche de celle demandée parmi celles que le scanner accepte."""
    if not supported:
        return wanted
    return min(supported, key=lambda r: (abs(r - wanted), r))


def escl_scan(ip, color=True, dpi=300):
    """Scanne la vitre en JPEG (A4, ou la taille max de la vitre) et renvoie (octets, dpi réellement utilisé)."""
    caps = escl_caps(ip)
    dpi = pick_dpi(dpi if dpi in (150, 300, 600) else 300, [r for r in caps["res"] if r <= 600] or caps["res"])
    modes = caps["modes"]
    mode = "RGB24" if color and ("RGB24" in modes or not modes) else ("Grayscale8" if "Grayscale8" in modes or not modes else modes[0])
    if caps["formats"] and "image/jpeg" not in caps["formats"]:
        raise IOError("le scanner ne propose pas le JPEG")
    w, h = min(2480, caps["maxw"]), min(3507, caps["maxh"])  # A4 en 1/300 de pouce (unité eSCL)
    xml = f"""<?xml version="1.0" encoding="UTF-8"?>
<scan:ScanSettings xmlns:scan="{ESCL_NS}" xmlns:pwg="{PWG_NS}">
  <pwg:Version>2.0</pwg:Version>
  <pwg:ScanRegions><pwg:ScanRegion><pwg:ContentRegionUnits>escl:ThreeHundredthsOfInches</pwg:ContentRegionUnits>
    <pwg:XOffset>0</pwg:XOffset><pwg:YOffset>0</pwg:YOffset><pwg:Width>{w}</pwg:Width><pwg:Height>{h}</pwg:Height>
  </pwg:ScanRegion></pwg:ScanRegions>
  <pwg:InputSource>Platen</pwg:InputSource>
  <scan:ColorMode>{mode}</scan:ColorMode>
  <scan:XResolution>{dpi}</scan:XResolution><scan:YResolution>{dpi}</scan:YResolution>
  <pwg:DocumentFormat>image/jpeg</pwg:DocumentFormat><scan:DocumentFormatExt>image/jpeg</scan:DocumentFormatExt>
</scan:ScanSettings>"""
    conn = http.client.HTTPConnection(ip, 80, timeout=20)
    conn.request("POST", "/eSCL/ScanJobs", xml.encode(), {"Content-Type": "text/xml"})
    r = conn.getresponse()
    r.read()
    loc = r.getheader("Location") or ""
    conn.close()
    if r.status not in (200, 201) or not loc:
        CAPS["v"] = None  # on relira les capacités au prochain essai
        raise IOError("le scanner a refusé la demande (HTTP %d, %s, %d dpi)" % (r.status, mode, dpi))
    path = urllib.parse.urlparse(loc).path or loc
    for _ in range(90):  # jusqu'à ~3 min à 600 dpi
        conn = http.client.HTTPConnection(ip, 80, timeout=120)
        conn.request("GET", path.rstrip("/") + "/NextDocument")
        r = conn.getresponse()
        data = r.read()
        conn.close()
        if r.status == 200 and data[:2] == b"\xff\xd8":
            return data, dpi
        if r.status == 503:
            time.sleep(2)
            continue
        raise IOError("pas d'image reçue (HTTP %d)" % r.status)
    raise IOError("le scanner ne répond plus")


def jpeg_size(data):
    i = 2
    while i < len(data) - 9:
        if data[i] != 0xFF:
            i += 1
            continue
        m = data[i + 1]
        if m in (0xC0, 0xC1, 0xC2):
            h, w = struct.unpack(">HH", data[i + 5:i + 9])
            return w, h, data[i + 9]
        i += 2 + struct.unpack(">H", data[i + 2:i + 4])[0]
    raise ValueError("JPEG illisible")


def pdf_from_jpegs(pages, dpi_list):
    """PDF minimal : une page par image JPEG (pas de dépendance)."""
    objs, kids = [], []
    for k, (jpg, dpi) in enumerate(zip(pages, dpi_list)):
        w, h, comps = jpeg_size(jpg)
        pw, ph = w * 72.0 / dpi, h * 72.0 / dpi
        img_id, cont_id, page_id = 3 + 3 * k, 4 + 3 * k, 5 + 3 * k
        cs = "/DeviceRGB" if comps == 3 else "/DeviceGray"
        objs.append((img_id, b"<< /Type /XObject /Subtype /Image /Width %d /Height %d /ColorSpace %s /BitsPerComponent 8 /Filter /DCTDecode /Length %d >>\nstream\n" % (w, h, cs.encode(), len(jpg)) + jpg + b"\nendstream"))
        content = b"q %.2f 0 0 %.2f 0 0 cm /Im0 Do Q" % (pw, ph)
        objs.append((cont_id, b"<< /Length %d >>\nstream\n" % len(content) + content + b"\nendstream"))
        objs.append((page_id, b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 %.2f %.2f] /Resources << /XObject << /Im0 %d 0 R >> >> /Contents %d 0 R >>" % (pw, ph, img_id, cont_id)))
        kids.append(page_id)
    objs = [(1, b"<< /Type /Catalog /Pages 2 0 R >>"),
            (2, b"<< /Type /Pages /Kids [" + b" ".join(b"%d 0 R" % k for k in kids) + b"] /Count %d >>" % len(kids))] + objs
    out, offsets = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n"), {}
    for oid, body in sorted(objs):
        offsets[oid] = len(out)
        out += b"%d 0 obj\n" % oid + body + b"\nendobj\n"
    xref = len(out)
    n = max(offsets) + 1
    out += b"xref\n0 %d\n0000000000 65535 f \n" % n
    for oid in range(1, n):
        out += b"%010d 00000 n \n" % offsets[oid]
    out += b"trailer\n<< /Size %d /Root 1 0 R /Info << /Producer (LEONE printer hub) >> >>\nstartxref\n%d\n%%%%EOF\n" % (n, xref)
    return bytes(out)


# ---------------------------------------------------------------- envoi au site
LAST = {"status": None, "at": 0}


def report_loop():
    while True:
        st = printer_status(CFG["printer_ip"])
        st["scan"] = escl_ok(CFG["printer_ip"]) if st["state"] != "offline" else False
        st["hub"] = VERSION
        LAST.update(status=st, at=time.time())
        if CFG["supabase_url"] and CFG["anon_key"] and CFG["hub_token"]:
            try:
                req = urllib.request.Request(
                    CFG["supabase_url"].rstrip("/") + "/rest/v1/rpc/printer_report",
                    data=json.dumps({"p_token": CFG["hub_token"], "p_data": st}).encode(),
                    headers={"apikey": CFG["anon_key"], "Authorization": "Bearer " + CFG["anon_key"], "Content-Type": "application/json"},
                    method="POST")
                with urllib.request.urlopen(req, timeout=20) as r:
                    log("état envoyé :", st["state"], r.read().decode()[:160])
            except Exception as e:
                log("envoi au site impossible :", e)
        else:
            log("état :", json.dumps(st, ensure_ascii=False)[:200], "(site non configuré : rien n'est envoyé)")
        time.sleep(max(60, int(CFG["interval"])))


# ---------------------------------------------------------------- passerelle : réseau, musique, sauvegarde
def rpc(name, payload, timeout=20):
    """Appelle une fonction Supabase (clé publique) ; renvoie le JSON décodé."""
    req = urllib.request.Request(
        CFG["supabase_url"].rstrip("/") + "/rest/v1/rpc/" + name, data=json.dumps(payload).encode(),
        headers={"apikey": CFG["anon_key"], "Authorization": "Bearer " + CFG["anon_key"], "Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=timeout) as r:
        body = r.read().decode() or "null"
    return json.loads(body)


def site_ok():
    return bool(CFG.get("supabase_url") and CFG.get("anon_key") and CFG.get("hub_token"))


def tcp_ms(host, port, timeout=3):
    t0 = time.time()
    try:
        with socket.create_connection((host, port), timeout=timeout):
            return int((time.time() - t0) * 1000)
    except OSError:
        return None


def default_gateway():
    try:
        with open("/proc/net/route") as f:
            for line in f.readlines()[1:]:
                p = line.split()
                if p[1] == "00000000" and int(p[3], 16) & 2:
                    return socket.inet_ntoa(struct.pack("<L", int(p[2], 16)))
    except (OSError, ValueError, IndexError):
        pass
    return None


def network_status():
    gw = default_gateway()
    box = bool(gw and (tcp_ms(gw, 80, 2) is not None or tcp_ms(gw, 53, 2) is not None or tcp_ms(gw, 443, 2) is not None))
    lat = tcp_ms("1.1.1.1", 443)
    if lat is None:
        lat = tcp_ms("8.8.8.8", 443)
    try:
        socket.getaddrinfo("supabase.co", 443)
        dns = True
    except OSError:
        dns = False
    ssid, signal = "", None
    try:
        import subprocess
        out = subprocess.run(["nmcli", "-t", "-f", "ACTIVE,SSID,SIGNAL", "dev", "wifi"], capture_output=True, text=True, timeout=10).stdout
        for line in out.splitlines():
            if line.startswith("yes:"):
                parts = line.split(":")
                ssid, signal = ":".join(parts[1:-1]), int(parts[-1]) if parts[-1].isdigit() else None
                break
    except Exception:
        pass
    return {"box": box, "internet": lat is not None, "dns": dns, "latency": lat, "ssid": ssid, "signal": signal}


def network_loop():
    while True:
        st = network_status()
        LAST.update(network=st)
        if site_ok():
            try:
                rpc("network_report", {"p_token": CFG["hub_token"], "p_data": st})
            except Exception as e:
                log("réseau : envoi impossible :", e)
        time.sleep(300)


# 🎵 musique : mpv joue le dossier music_dir en boucle ; commandes reçues du site toutes les 3 s
MPV_SOCK = "/tmp/leone-mpv.sock"
MPV = {"proc": None}


def mpv_cmd(*args):
    try:
        c = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
        c.settimeout(2)
        c.connect(MPV_SOCK)
        c.sendall((json.dumps({"command": list(args)}) + "\n").encode())
        data = b""
        while not data.endswith(b"\n"):
            chunk = c.recv(4096)
            if not chunk:
                break
            data += chunk
        c.close()
        for line in data.decode(errors="replace").splitlines():
            msg = json.loads(line)
            if "error" in msg:
                return msg.get("data")
    except Exception:
        return None
    return None


def mpv_running():
    p = MPV["proc"]
    return p is not None and p.poll() is None


def mpv_start():
    import shutil
    import subprocess
    if mpv_running() or not shutil.which("mpv"):
        return
    try:
        os.unlink(MPV_SOCK)
    except OSError:
        pass
    MPV["proc"] = subprocess.Popen(["mpv", "--no-video", "--no-terminal", "--idle=no", "--shuffle", "--loop-playlist=inf", "--volume=60",
                                    "--input-ipc-server=" + MPV_SOCK, CFG["music_dir"]], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.5)


def music_state():
    if not mpv_running():
        return {"playing": False, "title": "", "volume": None, "tracks": None}
    paused = mpv_cmd("get_property", "pause")
    return {"playing": paused is False, "title": mpv_cmd("get_property", "media-title") or "",
            "volume": int(mpv_cmd("get_property", "volume") or 0), "tracks": mpv_cmd("get_property", "playlist-count")}


def music_loop():
    while True:
        try:
            res = rpc("music_poll", {"p_token": CFG["hub_token"], "p_state": music_state()}, timeout=10) or {}
            for cmd in res.get("cmds", []):
                log("musique :", cmd)
                if cmd == "play":
                    mpv_start() if not mpv_running() else mpv_cmd("set_property", "pause", False)
                elif not mpv_running():
                    continue
                elif cmd == "pause":
                    mpv_cmd("set_property", "pause", True)
                elif cmd == "next":
                    mpv_cmd("playlist-next", "force")
                elif cmd == "prev":
                    mpv_cmd("playlist-prev", "force")
                elif cmd == "vol_up":
                    mpv_cmd("add", "volume", 10)
                elif cmd == "vol_down":
                    mpv_cmd("add", "volume", -10)
                elif cmd == "shuffle":
                    mpv_cmd("playlist-shuffle")
                elif cmd == "stop":
                    MPV["proc"].terminate()
        except Exception as e:
            log("musique : site injoignable :", e)
            time.sleep(30)
        time.sleep(3)


def backup_once():
    import gzip
    d = CFG["backup_dir"]
    os.makedirs(d, exist_ok=True)
    data = rpc("gateway_backup", {"p_token": CFG["hub_token"]}, timeout=60)
    name = os.path.join(d, "leone-%s.json.gz" % time.strftime("%Y-%m-%d"))
    with gzip.open(name, "wt", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False)
    old = sorted(x for x in os.listdir(d) if x.startswith("leone-") and x.endswith(".json.gz"))
    for x in old[:-max(1, int(CFG["backup_keep"]))]:
        os.unlink(os.path.join(d, x))
    log("sauvegarde :", name)
    return name


def backup_loop():
    while True:
        try:
            today = os.path.join(CFG["backup_dir"], "leone-%s.json.gz" % time.strftime("%Y-%m-%d"))
            if not os.path.exists(today) and time.localtime().tm_hour >= 3:
                backup_once()
        except Exception as e:
            log("sauvegarde impossible :", e)
        time.sleep(1800)


# ---------------------------------------------------------------- sessions de scan (mémoire seulement)
SESS, SESS_LOCK, SCAN_LOCK = {}, threading.Lock(), threading.Lock()
MAIL_LOG = []


def session(sid):
    now = time.time()
    with SESS_LOCK:
        for k in [k for k, v in SESS.items() if now - v["t"] > 1800]:
            del SESS[k]
        if sid not in SESS:
            SESS[sid] = {"t": now, "pages": [], "dpi": []}
        SESS[sid]["t"] = now
        return SESS[sid]


def send_mail(to, pdf):
    s = CFG["smtp"]
    msg = email.message.EmailMessage()
    msg["Subject"] = "Ton scan LEONE · Your LEONE scan"
    msg["From"] = s.get("from") or s["user"]
    msg["To"] = to
    msg.set_content("Bonjour,\n\nVoici ton document scanné sur l'imprimante de la résidence LEONE (en pièce jointe, PDF).\n\n"
                    "Hello,\n\nHere is the document you scanned on the LEONE residence printer (attached, PDF).\n\n— LEONE")
    msg.add_attachment(pdf, maintype="application", subtype="pdf", filename="scan-leone-%s.pdf" % time.strftime("%Y%m%d-%H%M"))
    ctx = ssl.create_default_context()
    if s.get("starttls"):
        with smtplib.SMTP(s["host"], int(s.get("port") or 587), timeout=30) as m:
            m.starttls(context=ctx)
            m.login(s["user"], s["password"])
            m.send_message(msg)
    else:
        with smtplib.SMTP_SSL(s["host"], int(s.get("port") or 465), context=ctx, timeout=30) as m:
            m.login(s["user"], s["password"])
            m.send_message(msg)


PAGE = """<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Scanner LEONE</title><style>
:root{--ink:#14123a;--paper:#fffaf0;--cream:#f6eedc;--orange:#ff5a1f;--sun:#ffc93c;--teal:#19b5a5}
*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;background:var(--ink);color:var(--paper);min-height:100vh}
.wrap{max-width:720px;margin:0 auto;padding:20px 16px 60px}
h1{font-size:1.9rem;margin:.2em 0;letter-spacing:.02em}h1 span{color:var(--sun)}
.logo{display:flex;align-items:center;gap:10px;font-weight:800;letter-spacing:.15em}
.logo i{width:34px;height:34px;border-radius:50%;background:repeating-linear-gradient(180deg,transparent 0 58%,var(--ink) 58% 66%,transparent 66% 74%),linear-gradient(#ffd23f,#ff5a1f 70%)}
.card{background:rgba(255,255,255,.06);border:2px solid rgba(255,255,255,.16);border-radius:20px;padding:16px;margin:14px 0}
.row{display:flex;flex-wrap:wrap;gap:8px}label.opt{flex:1;min-width:130px}
.opt input{display:none}.opt span{display:block;text-align:center;padding:10px;border-radius:14px;border:2px solid rgba(255,255,255,.25);cursor:pointer;font-weight:700}
.opt input:checked+span{background:var(--sun);color:var(--ink);border-color:var(--sun)}
button,.btn{font:inherit;font-weight:800;border:0;border-radius:16px;padding:14px 18px;cursor:pointer;background:var(--paper);color:var(--ink);text-decoration:none;display:inline-block}
.big{width:100%;font-size:1.2rem;background:linear-gradient(90deg,var(--orange),#ff4f8b);color:#fff;box-shadow:0 0 24px rgba(255,90,31,.45)}
button:disabled{opacity:.5;cursor:wait}.pages{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px}
.pages figure{margin:0;background:#fff;border-radius:10px;overflow:hidden;position:relative}.pages img{width:100%;display:block}
.pages figcaption{position:absolute;left:6px;top:6px;background:var(--ink);color:#fff;border-radius:8px;padding:2px 8px;font-size:.8rem}
.pages a{position:absolute;right:6px;bottom:6px;background:var(--sun);color:var(--ink);border-radius:8px;padding:2px 8px;font-size:.8rem;font-weight:800;text-decoration:none}
input[type=email]{font:inherit;padding:12px;border-radius:14px;border:2px solid rgba(255,255,255,.3);background:transparent;color:inherit;flex:1;min-width:200px}
.msg{min-height:1.4em;font-weight:700;color:var(--sun)}small{opacity:.75}.en{opacity:.7;font-size:.9em}
</style></head><body><div class="wrap">
<div class="logo"><i></i>LEONE</div>
<h1>📠 Scanner <span>· Scan</span></h1>
<p>Pose ton document <b>face vers la vitre</b>, en haut à gauche, et ferme le capot.<br><span class="en">Place your document face down on the glass, top-left corner, and close the lid.</span></p>
<div class="card"><div class="row">
<label class="opt"><input type="radio" name="c" value="1" checked><span>🎨 Couleur · Colour</span></label>
<label class="opt"><input type="radio" name="c" value="0"><span>⚫ Noir & blanc · B&W</span></label></div>
<div class="row" style="margin-top:8px">
<label class="opt"><input type="radio" name="d" value="150"><span>⚡ Rapide · Fast</span></label>
<label class="opt"><input type="radio" name="d" value="300" checked><span>📄 Document</span></label>
<label class="opt"><input type="radio" name="d" value="600"><span>🖼️ Photo (600 dpi)</span></label></div></div>
<button class="big" id="scan">📷 Scanner une page · Scan a page</button>
<p class="msg" id="msg" aria-live="polite"></p>
<div class="card" id="res" hidden><h2 style="margin-top:0">📄 <span id="n">0</span> page(s)</h2><div class="pages" id="pages"></div>
<p class="row" style="margin-top:14px"><a class="btn" id="pdf" href="#">⬇️ Télécharger le PDF · Download PDF</a><button id="reset">🗑️ Recommencer · Start over</button></p>
__MAIL__
<small>Tes scans restent 30 min sur le hub de la résidence puis sont effacés. · Your scans are deleted from the residence hub after 30 min.</small></div>
</div><script>
const $=s=>document.querySelector(s);let sid=sessionStorage.getItem("leoneScan")||(crypto.randomUUID?crypto.randomUUID():String(Math.random()).slice(2));sessionStorage.setItem("leoneScan",sid);
const api=(p,o={})=>fetch(p,Object.assign({headers:{"X-Scan-Session":sid,"Content-Type":"application/json"}},o)).then(async r=>{const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||r.status);return j;});
function show(n){$("#res").hidden=!n;$("#n").textContent=n;$("#pdf").href="/api/pdf?s="+encodeURIComponent(sid);
$("#pages").innerHTML=Array.from({length:n},(_,i)=>`<figure><img src="/api/page?s=${encodeURIComponent(sid)}&n=${i}&t=${Date.now()}" alt="Page ${i+1}"><figcaption>${i+1}</figcaption><a href="/api/page?s=${encodeURIComponent(sid)}&n=${i}&dl=1">JPEG</a></figure>`).join("");}
api("/api/session").then(j=>show(j.n)).catch(()=>{});
$("#scan").onclick=async()=>{const b=$("#scan");b.disabled=true;$("#msg").textContent="⏳ Scan en cours… · Scanning…";
try{const j=await api("/api/scan",{method:"POST",body:JSON.stringify({color:document.querySelector("[name=c]:checked").value==="1",dpi:+document.querySelector("[name=d]:checked").value})});
show(j.n);$("#msg").textContent="✅ Page "+j.n+" scannée ! Tu peux en ajouter une autre. · Page scanned!";}catch(e){$("#msg").textContent="⚠️ "+e.message;}b.disabled=false;};
$("#reset").onclick=async()=>{await api("/api/reset",{method:"POST"});show(0);$("#msg").textContent="";};
const m=$("#mail");if(m)m.onclick=async()=>{const to=$("#to").value.trim();if(!to)return;m.disabled=true;$("#msg").textContent="⏳ Envoi… · Sending…";
try{await api("/api/mail",{method:"POST",body:JSON.stringify({to})});$("#msg").textContent="📧 Envoyé à "+to+" ! (regarde aussi tes spams) · Sent!";}catch(e){$("#msg").textContent="⚠️ "+e.message;}m.disabled=false;};
</script></body></html>"""

MAIL_HTML = """<p class="row"><input type="email" id="to" placeholder="ton.adresse@mail.com" autocomplete="email"><button id="mail">📧 Recevoir par mail · Email me</button></p>
<small>Envoyé depuis __FROM__ · Sent from __FROM__</small><br>"""


class Handler(BaseHTTPRequestHandler):
    server_version = "LEONE-hub/" + VERSION

    def log_message(self, fmt, *a):
        pass

    def _sid(self, q=None):
        sid = self.headers.get("X-Scan-Session") or (q or {}).get("s", [""])[0]
        return sid if re.fullmatch(r"[A-Za-z0-9-]{8,64}", sid or "") else None

    def _json(self, code, obj):
        b = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(b)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(b)

    def _bytes(self, ctype, data, name=None):
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        if name:
            self.send_header("Content-Disposition", 'attachment; filename="%s"' % name)
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        u = urllib.parse.urlparse(self.path)
        q = urllib.parse.parse_qs(u.query)
        if u.path == "/":
            s = CFG["smtp"]
            mail = MAIL_HTML.replace("__FROM__", html.escape(s.get("from") or s.get("user") or "")) if s.get("host") and s.get("user") else ""
            page = PAGE.replace("__MAIL__", mail).encode()
            return self._bytes("text/html; charset=utf-8", page)
        if u.path == "/api/status":
            return self._json(200, {"status": LAST["status"], "at": LAST["at"], "hub": VERSION})
        sid = self._sid(q)
        if not sid:
            return self._json(400, {"error": "session"})
        ss = session(sid)
        if u.path == "/api/session":
            return self._json(200, {"n": len(ss["pages"])})
        if u.path == "/api/page":
            try:
                n = int(q.get("n", ["0"])[0])
                jpg = ss["pages"][n]
            except (ValueError, IndexError):
                return self._json(404, {"error": "page"})
            return self._bytes("image/jpeg", jpg, "scan-leone-%d.jpg" % (n + 1) if q.get("dl") else None)
        if u.path == "/api/pdf":
            if not ss["pages"]:
                return self._json(404, {"error": "Aucune page · No page"})
            return self._bytes("application/pdf", pdf_from_jpegs(ss["pages"], ss["dpi"]), "scan-leone-%s.pdf" % time.strftime("%Y%m%d-%H%M"))
        return self._json(404, {"error": "not found"})

    def do_POST(self):
        u = urllib.parse.urlparse(self.path)
        sid = self._sid()
        if not sid:
            return self._json(400, {"error": "session"})
        ln = min(int(self.headers.get("Content-Length") or 0), 4096)
        try:
            body = json.loads(self.rfile.read(ln) or b"{}")
        except ValueError:
            body = {}
        ss = session(sid)
        if u.path == "/api/reset":
            ss["pages"].clear()
            ss["dpi"].clear()
            return self._json(200, {"n": 0})
        if u.path == "/api/scan":
            if len(ss["pages"]) >= 30:
                return self._json(400, {"error": "30 pages maximum"})
            if not SCAN_LOCK.acquire(blocking=False):
                return self._json(409, {"error": "Le scanner est déjà utilisé, réessaie dans un instant. · Scanner busy, try again shortly."})
            try:
                dpi = int(body.get("dpi") or 300)
                jpg, used = escl_scan(CFG["printer_ip"], bool(body.get("color", True)), dpi)
                ss["pages"].append(jpg)
                ss["dpi"].append(used)
                return self._json(200, {"n": len(ss["pages"])})
            except Exception as e:
                log("scan impossible :", e)
                return self._json(502, {"error": "Scan impossible : imprimante éteinte, occupée ou capot ouvert ? · Scan failed: printer off, busy or lid open?"})
            finally:
                SCAN_LOCK.release()
        if u.path == "/api/mail":
            s = CFG["smtp"]
            to = str(body.get("to") or "").strip()
            if not (s.get("host") and s.get("user")):
                return self._json(400, {"error": "Envoi par mail non configuré · Email not set up"})
            if not re.fullmatch(r"[^\s@<>\"]+@[^\s@<>\"]+\.[A-Za-z]{2,}", to) or len(to) > 120:
                return self._json(400, {"error": "Adresse mail invalide · Invalid email"})
            if not ss["pages"]:
                return self._json(400, {"error": "Aucune page · No page"})
            now = time.time()
            MAIL_LOG[:] = [t for t in MAIL_LOG if now - t < 3600]
            if len(MAIL_LOG) >= 20:
                return self._json(429, {"error": "Trop d'envois, réessaie plus tard · Too many emails, try later"})
            try:
                send_mail(to, pdf_from_jpegs(ss["pages"], ss["dpi"]))
                MAIL_LOG.append(now)
                return self._json(200, {"ok": True})
            except Exception as e:
                log("mail impossible :", e)
                return self._json(502, {"error": "Envoi impossible · Could not send"})
        return self._json(404, {"error": "not found"})


def load_config(path):
    cfg = json.loads(json.dumps(DEFAULTS))
    if path and os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            user = json.load(f)
        smtp = dict(cfg["smtp"], **(user.pop("smtp", {}) or {}))
        cfg.update(user)
        cfg["smtp"] = smtp
    return cfg


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    path = args[0] if args else os.path.join(os.path.dirname(os.path.abspath(__file__)), "config.json")
    CFG.update(load_config(path))
    if "--check" in sys.argv:
        st = printer_status(CFG["printer_ip"])
        st["scan"] = escl_ok(CFG["printer_ip"])
        if st["scan"]:
            try:
                cp = escl_caps(CFG["printer_ip"])
                st["scanner"] = {"resolutions": cp["res"], "colour_modes": cp["modes"], "formats": sorted(cp["formats"]), "max": [cp["maxw"], cp["maxh"]]}
            except Exception as e:
                st["scanner"] = {"error": str(e)}
        print(json.dumps(st, ensure_ascii=False, indent=2))
        return
    if "--backup" in sys.argv:
        print(backup_once())
        return
    if "--network" in sys.argv:
        print(json.dumps(network_status(), ensure_ascii=False, indent=2))
        return
    threading.Thread(target=report_loop, daemon=True).start()
    if site_ok():
        if CFG.get("network", True):
            threading.Thread(target=network_loop, daemon=True).start()
        if CFG.get("music_dir") and os.path.isdir(CFG["music_dir"]):
            threading.Thread(target=music_loop, daemon=True).start()
        if CFG.get("backup_dir"):
            threading.Thread(target=backup_loop, daemon=True).start()
    srv = ThreadingHTTPServer((CFG["listen"], int(CFG["port"])), Handler)
    try:
        ip = socket.gethostbyname(socket.gethostname())
    except OSError:
        ip = "?"
    log("Hub LEONE %s — imprimante %s — page de scan : http://%s:%s" % (VERSION, CFG["printer_ip"], ip, CFG["port"]))
    srv.serve_forever()


if __name__ == "__main__":
    main()
