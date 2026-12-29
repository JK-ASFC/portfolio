#!/usr/bin/env python3
"""LEONE — Régie du cinéma, version Linux (Python 3.8+, aucune bibliothèque à installer).

Même rôle et même protocole que regie.ps1 (Windows) :
  • à « début du film − avant-séance » : ouvre l'avant-séance LEONE sur le projecteur ;
  • à l'heure du film : lance le film sur la plateforme (Disney+, Netflix, Prime Video, YouTube) ;
  • exécute les boutons de la télécommande du site (Organiser → Régie) et ceux de la
    télécommande des résidents (code affiché sur l'écran d'accueil du projecteur) ;
  • allume le projecteur quelques minutes avant une séance (Wake-on-LAN s'il dort) ;
  • met le projecteur en veille s'il reste inutilisé (30 min) ou la nuit (après 2 h) ;
  • affiche l'écran d'accueil LEONE quand le projecteur reste sur le menu (10 min) ;
  • la veille d'une séance, vérifie la place libre, le lien ou le fichier du film et l'appli (résultat dans Organiser → Régie) ;
  • compte les heures d'allumage (rappel d'entretien) et l'utilisation par appli (statistiques du site) ;
  • retrouve tout seul le port du « Débogage sans fil » quand il change (mDNS, puis scan nmap).

Il lit le même fichier regie.config.json (à côté du script, ou chemin donné par --config
ou par la variable LEONE_REGIE_CONFIG) et garde sa mémoire dans regie.state.json.

Utilisation :
  regie_linux.py              → régie automatique (c'est ce que lance le service systemd)
  regie_linux.py --menu       → menu interactif (comme lancer-regie.bat)
  regie_linux.py --check      → vérifie adb, le projecteur, les applis et le site
  regie_linux.py --test [--session ID]  → avant-séance de 90 s puis le film de la prochaine séance
  regie_linux.py --film       → lance tout de suite le film de la prochaine séance
  regie_linux.py --pair       → associe au projecteur (« Débogage sans fil », Android 11+)
  regie_linux.py --wake / --sleep       → allume / met en veille le projecteur
  regie_linux.py --adblock    → installe / met à jour YouTube sans pub (SmartTube)

adb : paquet Debian « adb » (sudo apt install adb), ou chemin dans "adbPath".
Capture d'écran : réduite en JPEG avec python3-pil ou ImageMagick s'ils sont présents.
"""
import argparse
import random
import threading
import base64
import hashlib
import json
import os
import re
import shlex
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
try:
    import playlist_hub   # recherche YouTube de la playlist du site ; la régie marche aussi sans ce fichier
except ImportError:
    playlist_hub = None

# ---------------------------------------------------------------- journal
_COLORS = {"Gray": "", "White": "\033[1m", "Green": "\033[32m", "Yellow": "\033[33m", "Red": "\033[31m",
           "Cyan": "\033[36m", "Magenta": "\033[35m", "DarkGray": "\033[90m"}
_TTY = sys.stdout.isatty()


def log(m, color="Gray"):
    line = "[%s] %s" % (datetime.now().strftime("%d/%m %H:%M:%S"), m)
    if _TTY and _COLORS.get(color):
        line = _COLORS[color] + line + "\033[0m"
    print(line, flush=True)


def now():
    return datetime.now().astimezone()


def parse_dt(v):
    s = str(v).strip().replace("Z", "+00:00")
    # Postgres peut renvoyer « 2026-12-21 20:30:00+00 » ou des fractions de 1 à 6 chiffres
    s = s.replace(" ", "T", 1)
    m = re.match(r"^(.*T\d\d:\d\d:\d\d)(\.\d+)?([+-]\d\d)(:?\d\d)?$", s)
    if m:
        frac = (m.group(2) or "")[:7].ljust(7, "0") if m.group(2) else ""
        s = m.group(1) + frac + m.group(3) + ":" + (m.group(4) or "00").lstrip(":")
    d = datetime.fromisoformat(s)
    if d.tzinfo is None:
        d = d.astimezone()
    return d.astimezone()


class Regie:
    def __init__(self, config_path):
        self.config_path = config_path
        self.state_path = os.path.join(os.path.dirname(config_path), "regie.state.json")
        self.load_config()
        self.adb_exe = self.find_adb()
        self.serial = "%s:%s" % (self.projector_ip, self.adb_port)
        self.last_connect = 0.0
        self.yt_cache = None
        self.yt_cache_at = 0.0
        self.saved_vol = 8
        self.detect_ok = False
        self.live = None
        self.alert = None
        self.sleep_at = None
        self.pending_film = None
        self.last_adupd = 0.0
        self.done = {}
        # nouveautés : veille auto, écran d'accueil, compteur d'heures, statistiques, télécommande résidents
        self.stats_path = os.path.join(os.path.dirname(config_path), "regie.stats.json")
        self.stats = {"awake": 0.0, "maint": 0.0, "pend": {}}
        try:
            with open(self.stats_path, encoding="utf-8") as f:
                self.stats.update(json.load(f) or {})
        except (OSError, ValueError):
            pass
        self.idle_since = None
        self.lobby_auto = False
        self.party_at = None        # écran des pronos demandé depuis la télécommande de soirée
        self.party_back = None      # appli à rouvrir ensuite : (paquet, lecture mise en pause par la régie)
        self.last_track = None
        self.last_usage_push = 0.0
        self.adb_lost_since = None
        self.conn_alert = None
        self.last_scan = 0.0
        self.last_ping = (0.0, False)
        self.prev_screen = None
        self.remote_code = None
        self.remote_at = 0.0
        self.remote_sent = None
        self.waking = False
        self.eve = None            # dernier contrôle de veille de séance
        self.eve_at = 0.0
        self.eve_busy = False
        if os.path.exists(self.state_path):
            try:
                with open(self.state_path, encoding="utf-8-sig") as f:
                    self.done = json.load(f) or {}
            except Exception:
                self.done = {}

    # ------------------------------------------------------------ configuration
    def load_config(self):
        with open(self.config_path, encoding="utf-8-sig") as f:   # utf-8-sig : accepte un fichier écrit par Windows
            self.cfg = json.load(f)
        o = self.opt
        self.projector_ip = o("projectorIp", "192.168.1.52")
        self.adb_port = int(o("adbPort", 5555))
        self.site_url = str(o("siteUrl", "https://jk-asfc.github.io/portfolio/")).rstrip("/") + "/"
        self.supabase = str(o("supabaseUrl", "")).rstrip("/")
        self.anon_key = o("anonKey", "")
        self.regie_key = o("regieKey", "")
        self.browser = o("browserPackage", "de.ozerov.fully")
        self.play_delay = int(o("playKeyDelaySec", 12))
        self.poll_sec = int(o("pollSeconds", 2))
        self.test_sec = 90
        self.auto_sleep = bool(o("autoSleep", True))
        self.end_screen_min = int(o("endScreenMinutes", 3))
        self.adblock_on = bool(o("adBlock", True))
        self.idle_sleep_min = int(o("idleSleepMinutes", 30))       # 0 = jamais
        self.lobby_after_min = int(o("lobbyAfterMinutes", 10))     # 0 = jamais
        self.night_hour = int(o("nightSleepHour", 2))              # -1 = jamais
        self.night_idle_min = int(o("nightIdleMinutes", 10))
        self.maint_hours = int(o("maintenanceHours", 300))         # 0 = pas de rappel
        self.wake_before_min = int(o("wakeBeforeMinutes", 3))      # -1 = pas d'allumage auto
        self.public_title = bool(o("publicTitle", True))           # titre visible dans le bandeau du site
        self.resident_remote = bool(o("residentRemote", True))     # télécommande des résidents (code à l'écran)
        self.media_dir = str(o("mediaDir", ""))                    # dossier des films gardés sur ce PC (vide = pas de fichiers)
        self.disk_min_gb = float(o("diskMinGB", 2))                # place libre minimale sur ce PC
        self.pkg = {"disney": "com.disney.disneyplus", "netflix": "com.netflix.ninja",
                    "prime": "com.amazon.amazonvideo.livingroom", "youtube": "com.google.android.youtube.tv", "other": ""}
        self.pkg.update({k: str(v) for k, v in (self.cfg.get("packages") or {}).items()})
        self.press_play = {"disney": True, "prime": True, "netflix": False, "youtube": False, "other": False}
        self.press_play.update({k: bool(v) for k, v in (self.cfg.get("pressPlay") or {}).items()})

    def opt(self, name, default):
        v = self.cfg.get(name)
        if v is None or str(v) == "":
            return default
        return v

    def save_cfg_value(self, key, value):
        try:
            with open(self.config_path, encoding="utf-8-sig") as f:
                j = json.load(f)
            j[key] = value
            tmp = self.config_path + ".tmp"
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(j, f, ensure_ascii=False, indent=2)
            os.chmod(tmp, 0o600)
            os.replace(tmp, self.config_path)
            self.cfg[key] = value
        except Exception as e:
            log("Impossible d'enregistrer %s dans la configuration : %s" % (key, e), "Yellow")

    # ------------------------------------------------------------ ADB
    def find_adb(self):
        c = self.opt("adbPath", "")
        if c and os.path.exists(c) and not c.lower().endswith(".exe"):
            return c
        for p in (os.path.join(HERE, "platform-tools", "adb"), "/usr/lib/android-sdk/platform-tools/adb"):
            if os.access(p, os.X_OK):
                return p
        return shutil.which("adb")

    def adb(self, args, timeout=60):
        try:
            r = subprocess.run([self.adb_exe] + list(args), stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                               timeout=timeout)
            return r.stdout.decode("utf-8", "replace").strip()
        except subprocess.TimeoutExpired:
            return "error: adb timeout"
        except OSError as e:
            return "error: %s" % e

    def find_wireless_port(self):
        out = self.adb(["mdns", "services"], timeout=15)
        for line in out.splitlines():
            if "_adb-tls-connect" in line:
                m = re.search(re.escape(self.projector_ip) + r":(\d+)", line)
                if m:
                    return int(m.group(1))
        return None

    def projector_pings(self):
        """Le projecteur répond-il au ping ? (résultat gardé 60 s)"""
        at, res = self.last_ping
        if time.time() - at < 60:
            return res
        try:
            r = subprocess.run(["ping", "-c", "1", "-W", "1", self.projector_ip], stdout=subprocess.DEVNULL,
                               stderr=subprocess.DEVNULL, timeout=5)
            res = r.returncode == 0
        except (OSError, subprocess.TimeoutExpired):
            res = False
        self.last_ping = (time.time(), res)
        return res

    def scan_ports(self):
        """Ports TCP ouverts du projecteur entre 30000 et 49999 (le « Débogage sans fil » en choisit un au hasard)."""
        nm = shutil.which("nmap")
        if not nm:
            return []
        try:
            r = subprocess.run([nm, "-n", "-Pn", "-T4", "--min-rate", "3000", "-p", "30000-49999", "--open", "-oG", "-",
                                self.projector_ip], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=90)
        except (OSError, subprocess.TimeoutExpired):
            return []
        return [int(x) for x in re.findall(r"(\d+)/open/tcp", r.stdout.decode("utf-8", "replace"))][:6]

    def try_connect(self, serial):
        out = self.adb(["connect", serial], timeout=20)
        if "connected" not in out:
            return out
        time.sleep(0.8)
        state = self.adb(["-s", serial, "get-state"], timeout=10)
        if state.startswith("device"):
            return "OK"
        if "unauthorized" in state:
            return "UNAUTHORIZED"
        return state

    def use_fixed_port(self):
        """Le port du « Débogage sans fil » change à chaque activation : on bascule sur 5555, qui reste le même."""
        found, fixed = self.serial, "%s:5555" % self.projector_ip
        if found == fixed:
            return
        self.adb(["-s", found, "tcpip", "5555"], timeout=15)
        time.sleep(3)   # le service adb du projecteur redémarre
        if self.try_connect(fixed) == "OK":
            self.serial = fixed
            self.adb(["disconnect", found], timeout=10)
        else:
            self.try_connect(found)
        self.save_cfg_value("adbPort", int(self.serial.rsplit(":", 1)[1]))

    def ensure_connected(self, force=False):
        state = self.adb(["-s", self.serial, "get-state"], timeout=10)
        if state.startswith("device"):
            return True
        if not force and time.time() - self.last_connect < 20:
            return False
        self.last_connect = time.time()
        r = self.try_connect(self.serial)
        if r not in ("OK", "UNAUTHORIZED"):
            port = self.find_wireless_port()
            if port and "%s:%s" % (self.projector_ip, port) != self.serial:
                log("Débogage sans fil : nouveau port trouvé (%s)" % port, "Cyan")
                self.serial = "%s:%s" % (self.projector_ip, port)
                r = self.try_connect(self.serial)
            # mDNS muet : si le projecteur répond au ping, on cherche le port nous-mêmes (au plus toutes les 5 min)
            if r not in ("OK", "UNAUTHORIZED") and time.time() - self.last_scan > 300 and self.projector_pings():
                self.last_scan = time.time()
                for port in self.scan_ports():
                    serial = "%s:%s" % (self.projector_ip, port)
                    if serial == self.serial:
                        continue
                    if self.try_connect(serial) == "OK":
                        log("Débogage sans fil : port retrouvé par scan (%s)" % port, "Cyan")
                        self.serial, r = serial, "OK"
                        break
        if r == "OK":
            self.use_fixed_port()
            log("Projecteur connecté (%s)" % self.serial, "Green")
            return True
        if r == "UNAUTHORIZED":
            log("Le projecteur demande l'autorisation : accepte « Autoriser le débogage » sur l'écran (coche « Toujours autoriser »).", "Yellow")
            return False
        log("Connexion ADB impossible (%s) : %s" % (self.serial, r), "Yellow")
        log("  → Si le projecteur est en « Débogage sans fil » et que c'est la première fois : lance --pair.", "Yellow")
        return False

    def pair(self):
        log("Sur le projecteur : Options pour les développeurs > Débogage sans fil > « Associer l'appareil avec un code d'association ».", "Cyan")
        log("Une fenêtre affiche une adresse (ex. 192.168.1.52:41234) et un code à 6 chiffres. Laisse-la ouverte.", "Cyan")
        addr = input("Adresse et port affichés dans cette fenêtre : ").strip()
        if re.fullmatch(r"\d+", addr):
            addr = "%s:%s" % (self.projector_ip, addr)
        code = input("Code à 6 chiffres : ").strip()
        out = self.adb(["pair", addr, code], timeout=30)
        log(out)
        if "Successfully paired" not in out:
            log("Association refusée : vérifie l'adresse, le port et le code (le code change à chaque fois).", "Red")
            return
        log("Association réussie ✓", "Green")
        time.sleep(2)
        port = self.find_wireless_port()
        if not port:
            p = input("Port de connexion affiché sur l'écran « Débogage sans fil » (sous « Adresse IP et port ») : ").strip()
            m = re.search(r"(\d+)$", p)
            if m:
                port = int(m.group(1))
        if port:
            self.serial = "%s:%s" % (self.projector_ip, port)
            r = self.try_connect(self.serial)
            if r == "OK":
                self.use_fixed_port()
                log("Projecteur connecté (%s) ✓ — c'est réglé." % self.serial, "Green")
            else:
                log("Connexion : %s" % r, "Yellow")

    def shell(self, cmd, timeout=30):
        return self.adb(["-s", self.serial, "shell", cmd], timeout=timeout)

    def key(self, code):
        self.shell("input keyevent " + code)

    def open_url(self, url, pkg):
        if "'" in url:
            raise RuntimeError("Adresse invalide (apostrophe) : %s" % url)
        # -f 0x10008000 = nouvelle tâche + on vide l'ancienne : l'appli ouvre bien CE lien même si elle était déjà ouverte
        self.party_at = now() if "cinema.html#paris/" in url else None
        if self.party_at:
            self.sleep_at = None   # ouverts depuis l'écran de fin : la veille prévue est annulée
        if "playlist-ecran.html" in url:
            self.sleep_at = None   # la soirée commence : la veille prévue après un film est annulée
        c = "am start -a android.intent.action.VIEW -f 0x10008000 -d '%s'" % url
        if pkg:
            c += " -p " + pkg
        out = self.shell(c)
        if re.search(r"Error|Exception|unable", out) and "brought to the front" not in out:
            log("  ↳ " + out, "Yellow")
        return out

    def packages(self):
        return [l.replace("package:", "").strip() for l in self.shell("pm list packages").splitlines() if l.strip()]

    # ------------------------------------------------------------ YouTube sans pub (SmartTube)
    SMARTTUBE_REPO = "yuliskov/SmartTube"

    def smarttube_pkg(self):
        pk = self.packages()
        for want in ("com.teamsmart.videomanager.tv", "com.liskovsoft.smarttubetv.beta", "com.liskovsoft.smarttubetv"):
            if want in pk:
                return want
        for p in pk:
            if re.search(r"smarttube|videomanager", p):
                return p
        return None

    def yt_pkg(self):
        if not self.adblock_on:
            return self.pkg["youtube"]
        if time.time() - self.yt_cache_at > 600:
            self.yt_cache = None
            try:
                self.yt_cache = self.smarttube_pkg()
            except Exception:
                pass
            self.yt_cache_at = time.time()
        return self.yt_cache or self.pkg["youtube"]

    def pkg_for(self, platform):
        if platform == "youtube":
            return self.yt_pkg()
        return self.pkg.get(platform or "other", "")

    def open_youtube(self, url):
        yt = self.yt_pkg()
        out = self.open_url(url, yt)
        if yt != self.pkg["youtube"] and re.search(r"Error|unable|No Activity|not found", out):
            log("  ↳ SmartTube n'a pas ouvert le lien : appli YouTube officielle", "Yellow")
            out = self.open_url(url, self.pkg["youtube"])
        return out

    def app_version(self, pkg):
        m = re.search(r"versionName=(\S+)", self.shell("dumpsys package %s | grep versionName" % pkg))
        return m.group(1) if m else ""

    def install_smarttube(self, quiet=False):
        abi = self.shell("getprop ro.product.cpu.abi").strip()
        abi_re = "arm64-v8a" if "arm64" in abi else ("x86" if "x86" in abi else "armeabi-v7a")
        hdr = {"User-Agent": "LEONE-regie", "Accept": "application/vnd.github+json"}
        req = urllib.request.Request("https://api.github.com/repos/%s/releases?per_page=20" % self.SMARTTUBE_REPO, headers=hdr)
        with urllib.request.urlopen(req, timeout=30) as r:
            rels = json.loads(r.read().decode("utf-8"))
        prefix = "https://github.com/%s/releases/download/" % self.SMARTTUBE_REPO
        asset = None
        for rel in rels:
            if rel.get("draft"):
                continue
            apks = [a for a in rel.get("assets", []) if re.search(r"(?i)stable.*\.apk$", a.get("name", ""))
                    and str(a.get("browser_download_url", "")).startswith(prefix)]
            if not apks:
                continue
            asset = next((a for a in apks if abi_re in a["name"]), None)
            if not asset and abi_re == "arm64-v8a":
                asset = next((a for a in apks if "armeabi-v7a" in a["name"]), None)
            if not asset:
                asset = next((a for a in apks if not re.search(r"x86|arm", a["name"])), None)
            if asset:
                break
        if not asset:
            raise RuntimeError("aucune version stable de SmartTube trouvée sur GitHub")
        m = re.search(r"(\d+(\.\d+)+)", asset["name"])
        new_ver = m.group(1) if m else ""
        cur = self.smarttube_pkg()
        cur_ver = self.app_version(cur) if cur else ""
        if cur and new_ver and cur_ver.startswith(new_ver):
            if not quiet:
                log("✓ YouTube sans pub (SmartTube %s) est déjà à jour" % cur_ver, "Green")
            return "à jour (%s)" % cur_ver
        log("⬇️  Téléchargement de SmartTube %s (%s)…" % (new_ver, asset["name"]), "Cyan")
        fd, apk = tempfile.mkstemp(suffix=".apk", prefix="smarttube-")
        os.close(fd)
        try:
            req = urllib.request.Request(asset["browser_download_url"], headers={"User-Agent": "LEONE-regie"})
            with urllib.request.urlopen(req, timeout=300) as r, open(apk, "wb") as f:
                shutil.copyfileobj(r, f)
            if os.path.getsize(apk) < 3 * 1024 * 1024:
                raise RuntimeError("fichier téléchargé trop petit")
            dg = re.match(r"^sha256:([0-9a-f]{64})$", str(asset.get("digest") or ""))
            if dg:
                h = hashlib.sha256()
                with open(apk, "rb") as f:
                    for chunk in iter(lambda: f.read(1 << 20), b""):
                        h.update(chunk)
                if h.hexdigest() != dg.group(1):
                    raise RuntimeError("empreinte SHA-256 différente : fichier refusé")
            log("📲 Installation sur le projecteur (1 à 2 minutes)…", "Cyan")
            out = self.adb(["-s", self.serial, "install", "-r", apk], timeout=600)
            if "Success" not in out:
                raise RuntimeError("installation refusée : " + out)
        finally:
            try:
                os.remove(apk)
            except OSError:
                pass
        self.yt_cache_at = 0.0
        log("✓ YouTube sans pub installé : SmartTube %s (%s)" % (new_ver, self.smarttube_pkg()), "Green")
        return "installé (%s)" % new_ver

    # ------------------------------------------------------------ Site (Supabase)
    def _http(self, url, body=None, timeout=20):
        hdr = {"apikey": self.anon_key, "Authorization": "Bearer " + self.anon_key, "User-Agent": "LEONE-regie-linux"}
        data = None
        if body is not None:
            data = json.dumps(body, ensure_ascii=False).encode("utf-8")
            hdr["Content-Type"] = "application/json; charset=utf-8"
        req = urllib.request.Request(url, data=data, headers=hdr, method="POST" if body is not None else "GET")
        with urllib.request.urlopen(req, timeout=timeout) as r:
            raw = r.read().decode("utf-8")
        return json.loads(raw) if raw.strip() else None

    def api_get(self, path):
        return self._http("%s/rest/v1/%s" % (self.supabase, path))

    def api_rpc(self, fn, body):
        return self._http("%s/rest/v1/rpc/%s" % (self.supabase, fn), body)

    def get_sessions(self):
        since = urllib.parse.quote((datetime.now(timezone.utc) - timedelta(hours=4)).strftime("%Y-%m-%dT%H:%M:%SZ"))
        return list(self.api_get("cinema_sessions?select=*&status=eq.scheduled&starts_at=gte.%s&order=starts_at" % since) or [])

    def get_session_by_id(self, sid):
        if not re.fullmatch(r"[0-9a-fA-F-]{8,64}", str(sid)):
            return None
        r = self.api_get("cinema_sessions?select=*&id=eq.%s" % sid) or []
        return r[0] if r else None

    @staticmethod
    def start_of(s):
        return parse_dt(s["starts_at"])

    def next_session(self, sessions=None):
        n = now()
        for s in (sessions if sessions is not None else self.get_sessions()):
            if self.start_of(s) + timedelta(minutes=int(s.get("duration_min") or 0)) > n:
                return s
        return None

    # ------------------------------------------------------------ mémoire (ne rien lancer deux fois)
    def _save_state(self):
        tmp = self.state_path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(self.done, f, ensure_ascii=False, indent=1)
        os.replace(tmp, self.state_path)

    def mark(self, k, t=None):
        self.done[k] = (t or now()).isoformat()
        self._save_state()

    def is_done(self, k):
        return bool(self.done.get(k))

    # ------------------------------------------------------------ actions cinéma
    def start_preshow(self, s, is_test):
        self.key("KEYCODE_WAKEUP")
        u = "%scinema.html#preshow/%s" % (self.site_url, s["id"])
        if is_test:
            u += "/test"
        log("🎞️  Avant-séance « %s »%s" % (s.get("title"), " (test 90 s)" if is_test else ""), "Cyan")
        self.open_url(u, self.browser)

    def get_plan(self, s):
        kind = s.get("kind")
        parts = s.get("parts") or []
        if kind and kind != "film" and isinstance(parts, list) and parts:
            lst = parts
        else:
            lst = [{"title": s.get("title"), "url": s.get("watch_url"), "duration": s.get("duration_min")}]
        br = int(s.get("break_min") or 0) if (kind and kind != "film") else 0
        t = self.start_of(s)
        plan = []
        for i, p in enumerate(lst):
            ovr = self.done.get("ovr:%s:%s" % (s["id"], i))
            st = parse_dt(ovr) if ovr else t
            en = st + timedelta(minutes=int(p.get("duration") or 0))
            plan.append({"i": i, "n": len(lst), "title": str(p.get("title") or ""), "url": str(p.get("url") or ""),
                         "start": st, "end": en, "brk": br, "duration": int(p.get("duration") or 0)})
            t = en + timedelta(minutes=br)
        return plan

    def start_part(self, s, part, no_mark=False):
        platform = s.get("platform") or "other"
        app_pkg = self.pkg_for(platform)
        url = part.get("url") or str(s.get("watch_url") or "")
        self.key("KEYCODE_WAKEUP")
        label = ("partie %d/%d « %s »" % (part["i"] + 1, part["n"], part["title"])) if part["n"] > 1 else "« %s »" % s.get("title")
        log("🎬 Lancement %s sur %s" % (label, platform), "Cyan")
        if url and platform == "youtube":
            self.open_youtube(url)
        elif url:
            self.open_url(url, app_pkg)
        elif app_pkg:
            self.shell("monkey -p %s -c android.intent.category.LEANBACK_LAUNCHER 1" % app_pkg)
        if self.press_play.get(platform):
            time.sleep(self.play_delay)
            self.key("KEYCODE_DPAD_CENTER")
            log("  ↳ appui sur OK (lecture)")
        if not no_mark:   # un test ne compte pas comme séance lancée
            self.mark("film:%s:%s" % (s["id"], part["i"]))
            self.start_watch(s, part)
        return label

    def start_film(self, s, no_mark=False):
        return self.start_part(s, self.get_plan(s)[0], no_mark)

    def start_intermission(self, s, next_index, at=None):
        log("☕ Entracte avant la partie %d" % (next_index + 1), "Cyan")
        u = "%scinema.html#intermission/%s/%d" % (self.site_url, s["id"], next_index)
        if at:
            u += "/at/%d" % int(at.timestamp() * 1000)
        self.open_url(u, self.browser)

    def start_next_part(self, s):
        for p in self.get_plan(s):
            if not self.is_done("film:%s:%s" % (s["id"], p["i"])) and not (p["i"] == 0 and self.is_done("film:%s" % s["id"])):
                self.mark("ovr:%s:%s" % (s["id"], p["i"]))
                return self.start_part(s, self.get_plan(s)[p["i"]])
        raise RuntimeError("toutes les parties ont déjà été lancées")

    def show_lobby(self):
        u = self.site_url + "cinema.html"
        if self.resident_remote and self.remote_code:
            u += "#lobby/" + self.remote_code
        self.open_url(u, self.browser)
        log("🖥️  Écran « Prochaine séance »", "Cyan")

    def run_test(self, s):
        if not s:
            log("Aucune séance à venir pour le test. Ajoute-en une dans Organiser > Cinéma.", "Yellow")
            return
        self.start_preshow(s, True)
        i = self.test_sec
        while i > 0:
            log("   … film dans %d s" % i)
            time.sleep(min(10, i))
            i -= 10
        self.start_film(s, True)

    # ------------------------------------------------------------ son et état du projecteur
    def get_volume(self):
        for c in ("cmd media_session volume --stream 3 --get", "media volume --stream 3 --get"):
            o = self.shell(c)
            m = re.search(r"volume is (\d+) in range \[(\d+)\.\.(\d+)\]", o)
            if m:
                r = {"vol": int(m.group(1)), "max": int(m.group(3)), "muted": False, "src": c.split(" ")[0]}
                if "Muted: true" in self.shell("dumpsys audio | grep -A 6 -m 1 'STREAM_MUSIC:' | grep -m 1 Muted"):
                    r["muted"] = True
                return r
        o = self.shell("dumpsys audio | grep -A 12 -m 1 'STREAM_MUSIC:'")
        m = re.search(r"Max: (\d+)", o)
        if m:
            mx = int(m.group(1))
            muted = "Muted: true" in o
            dm = re.search(r"Devices: ([^\s,]+)", o)
            dev = dm.group(1) if dm else ""
            vol = None
            for mm in re.finditer(r"\d+ \(([^)]+)\): (\d+)", o):
                if vol is None:
                    vol = int(mm.group(2))
                if dev and dev in mm.group(1):
                    vol = int(mm.group(2))
            if vol is not None:
                return {"vol": vol, "max": mx, "muted": muted, "src": "dumpsys"}
        return None

    def press_many(self, code, n):
        if n <= 0:
            return
        o = self.shell("input keyevent " + " ".join([code] * n))
        if re.search(r"Error|Exception|usage", o):
            for _ in range(n):
                self.key(code)

    def set_volume(self, v):
        cur = self.get_volume()
        if not cur:
            self.press_many("KEYCODE_VOLUME_DOWN", 30)
            self.press_many("KEYCODE_VOLUME_UP", max(0, v))
            return "volume réglé à l'aveugle sur %d (lecture du volume impossible)" % v
        v = max(0, min(cur["max"], v))
        if cur["muted"] and v > 0:
            self.key("KEYCODE_VOLUME_MUTE")
        self.shell("cmd media_session volume --stream 3 --set %d --show" % v)
        nw = self.get_volume()
        if not nw or nw["vol"] != v:
            base = nw["vol"] if nw else cur["vol"]
            if v > base:
                self.press_many("KEYCODE_VOLUME_UP", v - base)
            else:
                self.press_many("KEYCODE_VOLUME_DOWN", base - v)
            nw = self.get_volume()
        return "volume %d → %s / %d" % (cur["vol"], nw["vol"] if nw else "?", cur["max"])

    def step_volume(self, delta):
        self.press_many("KEYCODE_VOLUME_UP" if delta > 0 else "KEYCODE_VOLUME_DOWN", abs(delta))
        v = self.get_volume()
        if v:
            return "volume %d / %d" % (v["vol"], v["max"])
        return "volume " + ("+" if delta > 0 else "−")

    def do_mute(self):
        cur = self.get_volume()
        if cur and cur["vol"] > 0:
            self.saved_vol = cur["vol"]
        if cur and cur["muted"]:
            return "déjà muet"
        self.key("KEYCODE_VOLUME_MUTE")
        time.sleep(0.3)
        nw = self.get_volume()
        if nw and (nw["muted"] or nw["vol"] == 0):
            return "muet ✓"
        return "muet (" + self.set_volume(0) + ")"

    def do_unmute(self):
        cur = self.get_volume()
        if cur and cur["muted"]:
            self.key("KEYCODE_VOLUME_MUTE")
            time.sleep(0.3)
            cur = self.get_volume()
        if not cur or cur["vol"] == 0:
            return "son rétabli (" + self.set_volume(self.saved_vol) + ")"
        return "son rétabli (volume %d / %d)" % (cur["vol"], cur["max"])

    STATE_NAMES = {0: "aucun", 1: "arrêt", 2: "pause", 3: "lecture", 6: "chargement", 7: "erreur", 8: "connexion"}

    def get_playback(self):
        o = self.shell("dumpsys media_session | grep -E 'package=|active=|state=PlaybackState|metadata:'; echo UPTIME; cat /proc/uptime")
        up = None
        if "UPTIME" in o:
            o, _, tail = o.partition("UPTIME")
            m = re.search(r"([0-9.]+)", tail)
            up = float(m.group(1)) * 1000 if m else None
        sessions, cur = [], None
        for line in o.splitlines():
            m = re.match(r"^\s*package=([a-zA-Z0-9_.]+)", line)
            if m:
                cur = {"pkg": m.group(1), "active": False, "state": -1, "pos": 0, "title": ""}
                sessions.append(cur)
                continue
            if not cur:
                continue
            if "active=true" in line:
                cur["active"] = True
            m = re.search(r"state=PlaybackState \{state=(\d+), position=(-?\d+)", line)
            if m:
                cur["state"] = int(m.group(1))
                cur["pos"] = int(m.group(2))
                mu = re.search(r"speed=(-?[0-9.]+), updated=(\d+)", line)
                if mu and up and cur["state"] == 3:   # position extrapolée jusqu'à maintenant
                    cur["pos"] += int(max(0.0, up - int(mu.group(2))) * float(mu.group(1)))
            m = re.search(r"metadata: size=\d+, description=(.*)$", line)
            if m:
                d = m.group(1).strip()
                t = re.split(r", (?=[^,]*, [^,]*$)", d)[0] if d.count(", ") >= 2 else d.split(", ")[0]
                cur["title"] = "" if t in ("null", "") else t[:120]
        best = None
        for cur in sessions:
            if cur["state"] < 0:
                continue
            if (not best or (cur["state"] == 3 and best["state"] != 3)
                    or (cur["active"] and not best["active"] and best["state"] != 3)):
                best = dict(cur)
        return best

    def get_device_state(self):
        st = {"adb": True}
        m = re.search(r"mWakefulness=(\w+)", self.shell("dumpsys power | grep -m1 mWakefulness="))
        if m:
            st["screen"] = m.group(1)
        m = re.search(r"\{[^ ]+ [^ ]+ ([a-zA-Z0-9_.]+)/", self.shell("dumpsys window | grep -m1 mCurrentFocus"))
        if m:
            st["app"] = m.group(1)
        v = self.get_volume()
        if v:
            st.update(vol=v["vol"], max=v["max"], muted=bool(v["muted"]))
        pb = self.get_playback()
        if pb:
            st["play"] = self.STATE_NAMES.get(pb["state"]) or "état %d" % pb["state"]
            st["pstate"] = pb["state"]
            st["ppkg"] = pb["pkg"]
            if pb.get("title") and pb["pkg"] != self.browser:
                st["title"] = pb["title"]
                if pb["pos"] > 0:
                    st["pos"] = int(pb["pos"] // 1000)
        return st

    # ------------------------------------------------------------ veille auto, écran d'accueil, heures, statistiques
    IDLE_APPS = re.compile(r"launcher|systemui|settings|setupwizard|screensaver|dream|^android$")

    def _save_stats(self):
        try:
            tmp = self.stats_path + ".tmp"
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(self.stats, f, ensure_ascii=False)
            os.replace(tmp, self.stats_path)
        except OSError as e:
            log("Statistiques non enregistrées : %s" % e, "Yellow")

    def maint_due(self):
        return self.maint_hours > 0 and (self.stats["awake"] - self.stats["maint"]) >= self.maint_hours * 3600

    def track(self, dev):
        """Toutes les ~10 s : heures d'allumage + temps passé par appli (envoyé au site toutes les 5 min)."""
        t = time.time()
        dt = 0.0 if self.last_track is None else min(60.0, t - self.last_track)
        self.last_track = t
        if dev.get("screen") == "Awake" and dt > 0:
            before = self.maint_due()
            self.stats["awake"] += dt
            app = str(dev.get("app") or "inconnu")[:120]
            k = "%s|%s" % (datetime.now().strftime("%Y-%m-%d|%H"), app)
            self.stats["pend"][k] = self.stats["pend"].get(k, 0) + dt
            if not before and self.maint_due():
                log("🧽 Entretien conseillé : %d h d'allumage depuis le dernier (dépoussiérer la grille, le filtre et l'objectif)"
                    % (self.maint_hours), "Yellow")
        if t - self.last_usage_push >= 300:
            self.last_usage_push = t
            self.push_usage()
            self._save_stats()

    def push_usage(self):
        pend = self.stats.get("pend") or {}
        rows = []
        for k, sec in list(pend.items())[:400]:
            try:
                d, h, app = k.split("|", 2)
            except ValueError:
                pend.pop(k, None)
                continue
            if sec >= 1:
                rows.append({"d": d, "h": int(h), "app": app, "s": int(round(sec))})
        if not rows:
            return
        try:
            self.api_rpc("cinema_regie_usage", {"p_key": self.regie_key, "p_rows": rows})
            for r in rows:
                pend.pop("%s|%02d|%s" % (r["d"], r["h"], r["app"]), None)
        except urllib.error.HTTPError as e:
            if e.code == 404:   # fonction pas encore installée sur le site : on garde 7 jours max
                lim = (datetime.now() - timedelta(days=7)).strftime("%Y-%m-%d")
                for k in [k for k in pend if k < lim]:
                    pend.pop(k, None)
        except Exception:
            pass

    def soon_session(self, sessions, t, margin_min=30):
        for x in sessions:
            st = self.start_of(x)
            pre = int(x.get("preshow_min") or 0)
            end = st + timedelta(minutes=int(x.get("duration_min") or 0) + 30)
            if st - timedelta(minutes=pre + margin_min) <= t <= end:
                return x
        return None

    def idle_tick(self, t, ok, dev, sessions):
        """Projecteur allumé mais inutilisé : écran d'accueil LEONE, puis veille ; la nuit, veille plus tôt."""
        if self.party_at and dev.get("app") and dev["app"] != self.browser and t - self.party_at > timedelta(seconds=15):
            self.party_at = None   # pronos quittés à la main : la surveillance de la lecture reprend
        if not ok or dev.get("screen") != "Awake":
            self.idle_since, self.lobby_auto = None, False
            return
        app = str(dev.get("app") or "")
        if app == self.browser and self.party_on():   # pronos affichés exprès : ni veille ni écran d'accueil
            self.idle_since = None
            return
        ps = dev.get("pstate")
        on_menu = bool(self.IDLE_APPS.search(app))
        on_lobby = app == self.browser and self.lobby_auto
        paused = ps in (0, 1, 2, 7) and dev.get("ppkg") == app
        idle = on_menu or on_lobby or paused or (app == self.browser and ps != 3)
        if not idle or ps == 3:
            self.idle_since = None
            if app != self.browser:
                self.lobby_auto = False
            return
        if self.live or self.pending_film or self.sleep_at or self.soon_session(sessions, t):
            self.idle_since = None
            return
        if self.soiree_active():   # blind test, quiz ou karaoké affiché par la passerelle (service leone-soiree)
            self.idle_since = None
            return
        if app == self.browser and self.playlist_on():   # playlist du site en cours sur le projecteur
            self.idle_since = None
            return
        if not self.idle_since:
            self.idle_since = t
            return
        mins = (t - self.idle_since).total_seconds() / 60
        night = self.night_hour >= 0 and self.night_hour <= t.astimezone().hour < 7
        if (self.idle_sleep_min > 0 and mins >= self.idle_sleep_min) or (night and mins >= self.night_idle_min):
            self.key("KEYCODE_SLEEP")
            log("🌙 Veille automatique : projecteur inutilisé depuis %d min%s" % (mins, " (nuit)" if night else ""), "Cyan")
            self.idle_since, self.lobby_auto = None, False
            return
        if on_menu and self.lobby_after_min > 0 and mins >= self.lobby_after_min and not self.lobby_auto:
            self.lobby_auto = True
            self.show_lobby()
            log("🖥️  Projecteur sur le menu depuis %d min : écran d'accueil LEONE" % mins, "Cyan")

    pl_asked = pl_seen = 0.0

    def playlist_on(self):
        """L'écran de la playlist donne-t-il des nouvelles au site ? Demandé une fois par minute ; sans réponse, on garde la dernière 10 min."""
        t = time.time()
        if t - self.pl_asked >= 60:
            self.pl_asked = t
            try:
                if self.api_rpc("playlist_on", {}):
                    self.pl_seen = t
                else:
                    self.pl_seen = 0.0
            except Exception:
                pass
        return t - self.pl_seen < 600

    def soiree_active(self):
        """Une soirée (blind test, quiz, karaoké) est-elle affichée sur le projecteur ? (service local, port 8085)"""
        try:
            with urllib.request.urlopen("http://127.0.0.1:8085/api/actif", timeout=2) as r:
                return bool(json.load(r).get("actif"))
        except Exception:
            return False

    def remote_tick(self, ok, dev):
        """Code de la télécommande des résidents : nouveau à chaque allumage (et toutes les 6 h), effacé à la mise en veille."""
        if not self.resident_remote:
            return
        awake = ok and dev.get("screen") == "Awake"
        if awake and (self.prev_screen != "Awake" or not self.remote_code or time.time() - self.remote_at > 6 * 3600):
            self.remote_code = "%06d" % random.SystemRandom().randrange(1000000)
            self.remote_at = time.time()
        if not awake and self.prev_screen == "Awake":
            self.remote_code = None
        self.prev_screen = dev.get("screen") if ok else None
        want = self.remote_code or ""
        if want != self.remote_sent:
            try:
                self.api_rpc("cinema_regie_remote", {"p_key": self.regie_key, "p_code": want})
                self.remote_sent = want
            except urllib.error.HTTPError as e:
                if e.code == 404:
                    self.remote_sent = want   # fonction absente du site : on n'insiste pas
            except Exception:
                pass

    def conn_tick(self, ok):
        """Projecteur allumé (il répond au ping) mais régie déconnectée depuis 3 min : alerte dans Organiser."""
        if ok:
            if self.conn_alert:
                log("✓ Régie reconnectée au projecteur", "Green")
            self.adb_lost_since, self.conn_alert = None, None
            return
        if not self.adb_lost_since:
            self.adb_lost_since = time.time()
        if not self.conn_alert and time.time() - self.adb_lost_since > 180 and self.projector_pings():
            self.conn_alert = {"msg": "Le projecteur est allumé mais la régie ne s'y connecte plus : vérifie que « Débogage sans fil » est activé (Options pour les développeurs).",
                               "at": datetime.now().strftime("%H:%M")}
            log("🚨 " + self.conn_alert["msg"], "Red")

    def _bg_wake(self, title):
        try:
            log("⏰ Séance « %s » bientôt : allumage du projecteur" % title, "Cyan")
            log("  ↳ " + self.wake(), "Green")
        except Exception as e:
            log("  ↳ allumage impossible : %s" % e, "Yellow")
        finally:
            self.waking = False

    def launch_app(self, name):
        if name == "browser":
            self.show_lobby()
            return "écran LEONE ouvert"
        app_pkg = self.pkg_for(name)
        if not app_pkg:
            return "appli inconnue"
        if not self.start_pkg(app_pkg):
            return "%s n'est pas installé (%s)" % (name, app_pkg)
        return "%s ouvert" % name

    def start_pkg(self, app_pkg):
        """Ouvre une appli, ou la remet devant telle qu'on l'a laissée. Faux si elle n'est pas installée."""
        o = self.shell("monkey -p %s -c android.intent.category.LEANBACK_LAUNCHER 1" % app_pkg)
        if "No activities found" in o:
            o = self.shell("monkey -p %s -c android.intent.category.LAUNCHER 1" % app_pkg)
        return not re.search(r"No activities found|not found", o)

    # ------------------------------------------------------------ écran des pronos (télécommande de soirée du site)
    def party_on(self):
        return bool(self.party_at and now() - self.party_at < timedelta(hours=4))

    def show_party(self, url):
        """Pronos par-dessus l'épisode : on retient l'appli affichée et on met la lecture en pause."""
        dev = self.get_device_state()
        app = str(dev.get("app") or "")
        if dev.get("screen") != "Awake":
            self.key("KEYCODE_WAKEUP")
        if app and app != self.browser and not self.IDLE_APPS.search(app):
            playing = dev.get("pstate") == 3 and dev.get("ppkg") == app
            if playing:
                self.key("KEYCODE_MEDIA_PAUSE")
            self.party_back = (app, playing)
        elif not (app == self.browser and self.party_on()):   # d'un écran de pronos à l'autre, on garde l'appli retenue
            self.party_back = None
        self.open_url(url, self.browser)
        return "pronos affichés"

    def leave_party(self):
        """Rend la main à l'appli d'avant, sinon à l'écran « Prochaine séance »."""
        back, self.party_back = self.party_back, None
        if back and self.start_pkg(back[0]):
            self.party_at = None
            if back[1]:
                time.sleep(3)
                self.key("KEYCODE_MEDIA_PLAY")
            return "retour à l'épisode"
        self.show_lobby()
        return "rien à reprendre : écran « Prochaine séance »"

    # ------------------------------------------------------------ surveillance de la lecture
    def raise_alert(self, msg):
        self.alert = {"msg": msg, "at": datetime.now().strftime("%H:%M")}
        log("🚨 ALERTE : " + msg, "Red")

    def start_watch(self, s, part):
        t = now()
        self.party_at = None
        self.live = {"s": s, "part": part, "at": t, "played": 0.0, "last": t, "seen": False, "idle_since": None,
                     "retry": 0, "alerted": False, "pkg": self.pkg_for(s.get("platform"))}
        self.sleep_at = None

    def end_show(self, s):
        log("🎉 Fin de la séance « %s » : écran de fin" % s.get("title"), "Cyan")
        self.open_url("%scinema.html#end/%s" % (self.site_url, s["id"]), self.browser)
        self.mark("end:%s" % s["id"])
        if self.auto_sleep:
            self.sleep_at = now() + timedelta(minutes=self.end_screen_min)

    def part_ended(self):
        L = self.live
        s, i, n = L["s"], int(L["part"]["i"]), int(L["part"]["n"])
        self.live = None
        log("🏁 Fin réelle de la partie %d/%d « %s » (%d min vues)" % (i + 1, n, L["part"]["title"], round(L["played"] / 60)), "Cyan")
        if i < n - 1:
            brk = int(L["part"]["brk"])
            if brk > 0:
                at = now() + timedelta(minutes=brk)
                self.mark("ovr:%s:%d" % (s["id"], i + 1), at)   # la partie suivante démarrera après l'entracte
                self.start_intermission(s, i + 1, at)
                self.mark("inter:%s:%d" % (s["id"], i + 1))
            else:
                self.mark("ovr:%s:%d" % (s["id"], i + 1))
                self.start_part(s, self.get_plan(s)[i + 1])
        else:
            self.end_show(s)

    def watch_tick(self, t):
        L = self.live
        if not L:
            return
        dt = (t - L["last"]).total_seconds()
        L["last"] = t
        if self.party_on():   # pronos par-dessus l'épisode : ni relance, ni entracte, ni écran de fin
            L["at"] += timedelta(seconds=dt)
            L["idle_since"] = None
            return
        pb = self.get_playback()
        playing = bool(pb and pb["state"] == 3 and (not L["pkg"] or pb["pkg"] == L["pkg"]))
        if playing:
            L["played"] += dt
            L["idle_since"] = None
            if not L["seen"]:
                L["seen"] = True
                self.detect_ok = True
                self.alert = None
                log("▶ Lecture détectée", "Green")
        elif not L["idle_since"]:
            L["idle_since"] = t
        since = (t - L["at"]).total_seconds()
        if not L["seen"]:
            if since > 75 and L["retry"] == 0:
                L["retry"] = 1
                self.key("KEYCODE_DPAD_CENTER")
                log("↻ Lecture pas démarrée : appui sur OK", "Yellow")
            elif since > 150 and L["retry"] == 1:
                L["retry"] = 2
                log("↻ Relance du film", "Yellow")
                self.start_part(L["s"], L["part"], True)
            elif since > 240 and not L["alerted"]:
                L["alerted"] = True
                self.raise_alert("« %s » ne démarre pas (écran « Qui regarde ? », appli bloquée…). Vérifie avec la capture d'écran." % L["part"]["title"])
            if since > 1800:
                self.live = None
            return
        dur = int(L["part"]["duration"]) * 60
        idle = (t - L["idle_since"]).total_seconds() if L["idle_since"] else 0
        gone = (not pb) or (L["pkg"] and pb["pkg"] != L["pkg"]) or pb["state"] in (0, 1, 7)
        # la plateforme a enchaîné toute seule l'épisode suivant
        if playing and L["played"] >= dur + 120 and L["part"]["i"] < L["part"]["n"] - 1:
            s = L["s"]
            nx = self.get_plan(s)[L["part"]["i"] + 1]
            log("⏭ La plateforme enchaîne toute seule : partie %d/%d" % (nx["i"] + 1, nx["n"]), "Cyan")
            self.mark("ovr:%s:%s" % (s["id"], nx["i"]))
            self.mark("film:%s:%s" % (s["id"], nx["i"]))
            old = L["played"] - dur
            self.start_watch(s, nx)
            self.live["seen"] = True
            self.live["played"] = old
            return
        if L["played"] >= dur * 0.85 and (gone or idle >= 90):
            self.part_ended()

    # ------------------------------------------------------------ capture d'écran
    def take_screenshot(self):
        fd, png = tempfile.mkstemp(suffix=".png", prefix="leone-capture-")
        os.close(fd)
        jpg = png[:-4] + ".jpg"
        try:
            with open(png, "wb") as f:
                r = subprocess.run([self.adb_exe, "-s", self.serial, "exec-out", "screencap", "-p"],
                                   stdout=f, stderr=subprocess.DEVNULL, timeout=40)
            if r.returncode != 0 or os.path.getsize(png) < 100:
                raise RuntimeError("capture impossible")
            data = None
            try:
                from PIL import Image   # python3-pil (facultatif)
                im = Image.open(png).convert("RGB")
                w = 768
                im = im.resize((w, max(1, int(im.height * w / max(1, im.width)))), Image.LANCZOS)
                im.save(jpg, "JPEG", quality=70)
                data = open(jpg, "rb").read()
            except ImportError:
                conv = shutil.which("convert")
                if conv:
                    subprocess.run([conv, png, "-resize", "768x", "-quality", "70", jpg], timeout=60, check=True)
                    data = open(jpg, "rb").read()
            if data is None:
                raise RuntimeError("capture prise mais impossible à réduire : installe python3-pil (sudo apt install python3-pil)")
            b64 = base64.b64encode(data).decode("ascii")
        finally:
            for p in (png, jpg):
                try:
                    os.remove(p)
                except OSError:
                    pass
        self.api_rpc("cinema_regie_shot", {"p_key": self.regie_key, "p_img": "data:image/jpeg;base64," + b64})
        return "capture envoyée (%d Ko)" % round(len(b64) / 1024)

    # ------------------------------------------------------------ allumage à distance
    def projector_mac(self):
        m = str(self.opt("projectorMac", ""))
        return m if re.fullmatch(r"([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}", m) else None

    def learn_mac(self):
        if self.projector_mac():
            return
        mac = None
        try:
            with open("/proc/net/arp") as f:
                for line in f.read().splitlines()[1:]:
                    p = line.split()
                    if len(p) >= 4 and p[0] == self.projector_ip and p[3] != "00:00:00:00:00:00":
                        mac = p[3]
        except OSError:
            pass
        if not mac:
            m = re.search(r"(([0-9a-f]{2}:){5}[0-9a-f]{2})", self.shell("cat /sys/class/net/wlan0/address /sys/class/net/eth0/address 2>/dev/null"))
            if m and m.group(1) != "02:00:00:00:00:00":
                mac = m.group(1)
        if mac:
            mac = mac.upper().replace("-", ":")
            self.save_cfg_value("projectorMac", mac)
            log("Adresse matérielle du projecteur mémorisée : %s (pour l'allumer à distance)" % mac, "Green")

    def send_wol(self, mac):
        raw = bytes(int(x, 16) for x in re.split(r"[:-]", mac))
        packet = b"\xff" * 6 + raw * 16
        sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_BROADCAST, 1)
        targets = ["255.255.255.255", ".".join(self.projector_ip.split(".")[:3]) + ".255", self.projector_ip]
        for t in targets:
            for port in (9, 7):
                try:
                    sock.sendto(packet, (t, port))
                except OSError:
                    pass
        sock.close()

    def wake(self):
        if self.ensure_connected(force=True):
            self.key("KEYCODE_WAKEUP")
            time.sleep(0.8)
            if "Awake" in self.shell("dumpsys power | grep -m1 mWakefulness="):
                return "allumé ✓"
            self.key("KEYCODE_POWER")
            time.sleep(1)
            return "allumé (touche marche)"
        mac = self.projector_mac()
        if not mac:
            raise RuntimeError("projecteur injoignable et adresse matérielle inconnue : allume-le une fois à la main, la régie la mémorisera")
        log("💡 Réveil par le réseau (Wake-on-LAN → %s)…" % mac, "Cyan")
        for _ in range(8):
            self.send_wol(mac)
            time.sleep(5)
            if self.ensure_connected(force=True):
                self.key("KEYCODE_WAKEUP")
                return "allumé par le réseau ✓"
        raise RuntimeError("pas de réponse après le réveil réseau : active « Wake on LAN / veille réseau » dans les réglages du projecteur, ou rallume-le à la main")

    def sleep_projector(self):
        if not self.ensure_connected(force=True):
            raise RuntimeError("projecteur injoignable")
        self.key("KEYCODE_SLEEP")
        return "en veille"

    # ------------------------------------------------------------ modes
    def check(self):
        log("ADB : " + (self.adb(["version"]).splitlines() or ["?"])[0])
        ok_all = True
        if self.ensure_connected(force=True):
            log("Modèle : %s · Android %s" % (self.shell("getprop ro.product.model"), self.shell("getprop ro.build.version.release")))
            pk = self.packages()
            hints = {"disney": "disney", "netflix": "netflix", "prime": "amazon|primevideo", "youtube": "youtube"}
            for k in ("disney", "netflix", "prime", "youtube"):
                want = self.pkg[k]
                if want in pk:
                    log("  ✓ %s : %s" % (k, want), "Green")
                else:
                    guess = [p for p in pk if re.search(hints[k], p)]
                    log("  ✗ %s : %s absent%s" % (k, want, (" — trouvé : " + ", ".join(guess) + " (à mettre dans packages)") if guess else ""), "Yellow")
            v = self.get_volume()
            if v:
                log("  ✓ son : volume %d / %d%s (lu par %s)" % (v["vol"], v["max"], ", muet" if v["muted"] else "", v["src"]), "Green")
            else:
                log("  ✗ son : volume illisible — la régie utilisera les touches volume de la télécommande", "Yellow")
            self.learn_mac()
            if self.projector_mac():
                log("  ✓ allumage à distance : adresse matérielle %s" % self.projector_mac(), "Green")
            else:
                log("  ✗ allumage à distance : adresse matérielle inconnue", "Yellow")
            st = self.smarttube_pkg()
            if st:
                log("  ✓ YouTube sans pub : SmartTube %s (%s)%s" % (self.app_version(st), st, "" if self.adblock_on else " — désactivé (adBlock: false)"), "Green")
            else:
                log("  ✗ YouTube sans pub : SmartTube absent — lance --adblock", "Yellow")
            if self.browser in pk:
                log("  ✓ navigateur de l'avant-séance : %s" % self.browser, "Green")
            else:
                found = [p for p in pk if re.search(r"browser|chrome|fully|tvbro|webview|firefox|opera", p)]
                log("  ✗ navigateur %s absent — navigateurs trouvés : %s" % (self.browser, ", ".join(found)), "Yellow")
        else:
            ok_all = False
            log("Projecteur injoignable : normal si tu n'es pas sur le réseau de la résidence.", "Yellow")
        try:
            ss = self.get_sessions()
            log("Site : %d séance(s) à venir" % len(ss), "Green")
            for s in ss[:3]:
                log("   · %s  %s (%s)" % (self.start_of(s).strftime("%d/%m %H:%M"), s.get("title"), s.get("platform")))
            nx = self.next_session(ss)
            if nx:
                self._bg_eve(nx, self.ensure_connected())
        except Exception as e:
            ok_all = False
            log("Site injoignable : %s" % e, "Red")
        try:
            self.api_rpc("cinema_regie_poll", {"p_key": self.regie_key, "p_status": "verification"})
            log("Clé de régie : OK (la télécommande du site est active)", "Green")
        except Exception:
            ok_all = False
            log("Clé de régie refusée : génère-en une dans Organiser > Cinéma.", "Red")
        return ok_all

    def send_reminders(self):
        r = self._http("%s/functions/v1/notify" % self.supabase, {"mode": "cinema", "key": self.regie_key}, timeout=30) or {}
        if int(r.get("sessions") or 0) > 0:
            log("🔔 Rappel 1 h avant envoyé à %s téléphone(s)" % r.get("sent"), "Cyan")

    def adblock_tick(self):
        if not self.adblock_on or time.time() - self.last_adupd < 20 * 3600:
            return
        if self.live or (datetime.now().hour >= 9 and self.last_adupd != 0.0):
            return   # jamais pendant un film ; la nuit (avant 9 h) après le 1er passage
        self.last_adupd = time.time()
        try:
            if self.ensure_connected() and self.smarttube_pkg():
                self.install_smarttube(quiet=True)
        except Exception as e:
            log("YouTube sans pub (mise à jour) : %s" % e, "Yellow")

    # ------------------------------------------------------------ contrôle la veille d'une séance
    VIDEO = (".mp4", ".mkv", ".webm", ".m4v", ".mov", ".avi", ".ts", ".m3u8")

    @staticmethod
    def plain(x):
        x = unicodedata.normalize("NFD", str(x or "").lower())
        return re.sub(r"[^a-z0-9]+", " ", "".join(c for c in x if not unicodedata.combining(c))).strip()

    def _head(self, url):
        """Code HTTP et taille annoncée ; (0, 0) si le site ne répond pas."""
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}, method="HEAD")
        try:
            with urllib.request.urlopen(req, timeout=10) as r:
                return r.status, int(r.headers.get("Content-Length") or -1)
        except urllib.error.HTTPError as e:
            return e.code, -1
        except (OSError, ValueError):
            return 0, 0

    def find_media(self, title):
        """Fichier du film dans mediaDir : le nom doit contenir tous les mots du titre."""
        words = self.plain(title).split()
        for base, _, files in os.walk(self.media_dir):
            for f in sorted(files):
                name, ext = os.path.splitext(f)
                if ext.lower() in self.VIDEO and words and all(w in self.plain(name).split() for w in words):
                    return os.path.join(base, f)
        return None

    @staticmethod
    def readable(path):
        """Vrai si le début et la fin du fichier se lisent (disque débranché ou copie coupée : non)."""
        try:
            size = os.path.getsize(path)
            if size < 1024 * 1024:
                return False
            with open(path, "rb") as f:
                if not any(f.read(65536)):
                    return False
                f.seek(-65536, os.SEEK_END)
                return any(f.read(65536))   # une copie interrompue finit souvent par des zéros
        except OSError:
            return False

    def eve_check(self, s, ok):
        """Contrôle complet d'une séance. Renvoie la liste des problèmes (phrases courtes) et des points non vérifiés."""
        bad, skip = [], []
        try:
            free = shutil.disk_usage(HERE).free / 1e9
            if free < self.disk_min_gb:
                bad.append("Disque de la passerelle presque plein (%.1f Go libres)" % free)
        except OSError:
            bad.append("Disque de la passerelle illisible")
        platform = s.get("platform") or "other"
        if ok:
            m = re.search(r"^\S+\s+\d+\s+\d+\s+(\d+)\s", self.shell("df -k /data | tail -1") or "", re.M)
            if m and int(m.group(1)) < 500 * 1024:
                bad.append("Mémoire du projecteur presque pleine (%d Mo libres)" % (int(m.group(1)) // 1024))
            pkg = self.pkg_for(platform)
            if pkg and pkg not in self.packages():
                bad.append("Appli %s absente du projecteur" % platform)
        else:
            skip.append("projecteur en veille")
        if self.media_dir and not os.path.isdir(self.media_dir):
            bad.append("Dossier des films introuvable (disque débranché ?)")
        for p in self.get_plan(s):
            name = (p["title"] or str(s.get("title") or ""))[:40]
            url = p["url"] or str(s.get("watch_url") or "")
            if url.startswith("/"):                        # fichier gardé sur le projecteur
                if ok and not re.match(r"[1-9]", self.shell("stat -c %%s %s" % shlex.quote(url)) or ""):
                    bad.append("Fichier absent du projecteur : %s" % name)
            elif re.match(r"https?://", url):
                if platform == "youtube":
                    code, _ = self._head("https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote(url, safe=""))
                    if code in (400, 401, 403, 404):
                        bad.append("Vidéo YouTube retirée ou privée : %s" % name)
                else:
                    code, size = self._head(url)
                    is_file = urllib.parse.urlparse(url).path.lower().endswith(self.VIDEO)
                    if code in (404, 410) or (is_file and (code >= 400 or size == 0)):
                        bad.append("Lien du film mort : %s" % name)
                if code == 0:
                    skip.append("lien sans réponse : %s" % name)
            elif platform == "other" and not (self.media_dir and os.path.isdir(self.media_dir)):
                bad.append("Aucun lien pour le film : %s" % name)
            if self.media_dir and os.path.isdir(self.media_dir) and platform == "other":
                f = self.find_media(p["title"] or s.get("title"))
                if not f and not url:
                    bad.append("Fichier du film introuvable : %s" % name)
                elif f and not self.readable(f):
                    bad.append("Fichier du film abîmé ou incomplet : %s" % name)
        return bad, skip

    def _bg_eve(self, s, ok):
        try:
            bad, skip = self.eve_check(s, ok)
            self.eve = {"id": s["id"], "t": str(s.get("title") or "")[:40], "at": datetime.now().strftime("%d/%m %H:%M"),
                        "ok": not bad, "p": [x[:90] for x in bad[:4]], "s": [x[:60] for x in skip[:2]]}
            log("%s Contrôle avant « %s » : %s" % ("✅" if not bad else "⚠️ ", s.get("title"), " ; ".join(bad) or "tout est prêt"
                + (" (non vérifié : %s)" % ", ".join(skip) if skip else "")), "Green" if not bad else "Yellow")
        except Exception as e:
            log("Contrôle de la séance impossible : %s" % e, "Yellow")
        finally:
            self.eve_busy = False

    def eve_tick(self, t, ok, nxt):
        """Dès 24 h avant la séance, puis toutes les 6 h (toutes les heures s'il y a un problème). Jamais pendant un film."""
        if not nxt or not timedelta(0) < self.start_of(nxt) - t <= timedelta(hours=24):
            if self.eve and not (nxt and self.eve["id"] == nxt["id"]):
                self.eve = None
            return
        fresh = self.eve and self.eve["id"] == nxt["id"]
        wait = 0 if not fresh else 6 * 3600 if self.eve["ok"] and not self.eve["s"] else 3600
        if self.live or self.eve_busy or (time.time() - self.eve_at < max(wait, 60)):
            return
        self.eve_busy, self.eve_at = True, time.time()
        threading.Thread(target=self._bg_eve, args=(nxt, ok), daemon=True).start()

    KEYS = {"playpause": "KEYCODE_MEDIA_PLAY_PAUSE", "stop": "KEYCODE_MEDIA_STOP", "rewind": "KEYCODE_MEDIA_REWIND",
            "forward": "KEYCODE_MEDIA_FAST_FORWARD", "up": "KEYCODE_DPAD_UP", "down": "KEYCODE_DPAD_DOWN",
            "left": "KEYCODE_DPAD_LEFT", "right": "KEYCODE_DPAD_RIGHT", "ok": "KEYCODE_DPAD_CENTER",
            "back": "KEYCODE_BACK", "home": "KEYCODE_HOME", "menu": "KEYCODE_MENU", "wake": "KEYCODE_WAKEUP",
            "sleep": "KEYCODE_SLEEP"}
    LABELS = {"playpause": "lecture/pause", "stop": "stop", "rewind": "retour rapide", "forward": "avance rapide",
              "up": "haut", "down": "bas", "left": "gauche", "right": "droite", "ok": "OK", "back": "retour",
              "home": "accueil", "menu": "menu", "wake": "allumé", "sleep": "veille"}

    REMOTE_OK = {"playpause", "stop", "rewind", "forward", "up", "down", "left", "right", "ok", "back", "home", "menu",
                 "volup", "voldown", "mute", "unmute", "sleep", "app"}
    REMOTE_SHOW = {"playpause", "volup", "voldown", "mute", "unmute"}

    def run_command(self, c, ok, nxt):
        cmd, arg = c.get("cmd"), c.get("arg")
        if c.get("src") == "remote":
            if not self.resident_remote or cmd not in self.REMOTE_OK:
                raise RuntimeError("télécommande des résidents désactivée pour ce bouton")
            if (self.live or self.pending_film) and cmd not in self.REMOTE_SHOW:
                raise RuntimeError("séance du programme en cours : seuls le son et la pause sont permis")
            if cmd == "app" and arg not in ("disney", "netflix", "prime", "youtube"):
                raise RuntimeError("appli non permise")
        if cmd == "maintdone":
            self.stats["maint"] = self.stats["awake"]
            self._save_stats()
            return "entretien noté (%d h d'allumage au total)" % (self.stats["awake"] // 3600)
        if cmd != "wake":
            if not ok:
                ok = self.ensure_connected(force=True)
            if not ok:
                raise RuntimeError("projecteur injoignable (ADB) — éteint ? essaie 💡 Allumer")
        sess = None
        if cmd in ("preshow", "test", "film", "next"):
            if arg:
                sess = self.get_session_by_id(arg)
            sess = sess or nxt
            if not sess:
                raise RuntimeError("aucune séance à venir")
        if cmd == "preshow":
            self.start_preshow(sess, False)
            return "avant-séance : %s" % sess.get("title")
        if cmd == "test":
            self.start_preshow(sess, True)
            self.pending_film = {"at": now() + timedelta(seconds=self.test_sec), "s": sess}
            return "test : film dans %d s" % self.test_sec
        if cmd == "film":
            return "lancé : " + self.start_film(sess)
        if cmd == "next":
            return "lancé : " + self.start_next_part(sess)
        if cmd == "lobby":
            self.show_lobby()
            return "écran « Prochaine séance »"
        if cmd == "volup":
            return self.step_volume(1)
        if cmd == "voldown":
            return self.step_volume(-1)
        if cmd == "volset":
            return self.set_volume(int(arg))
        if cmd == "wake":
            return self.wake()
        if cmd == "screenshot":
            return self.take_screenshot()
        if cmd == "endscreen":
            es = self.get_session_by_id(arg) if arg else nxt
            if not es:
                raise RuntimeError("aucune séance")
            self.live = None
            self.end_show(es)
            return "écran de fin" + (", veille dans %d min" % self.end_screen_min if self.auto_sleep else "")
        if cmd == "sleep":
            return self.sleep_projector()
        if cmd == "mute":
            return self.do_mute()
        if cmd == "unmute":
            return self.do_unmute()
        if cmd == "app":
            return self.launch_app(arg)
        if cmd == "openurl":
            u = str(arg or "")
            if u.startswith(self.site_url + "cinema.html#paris/"):
                return self.show_party(u)
            if u == self.site_url + "cinema.html#retour":
                return self.leave_party()
            if re.search(r"youtube\.com|youtu\.be", u):
                self.open_youtube(u)
                return "vidéo YouTube ouverte" + (" (sans pub)" if self.yt_pkg() != self.pkg["youtube"] else "")
            self.open_url(u, self.browser)
            return "page ouverte"
        if cmd in self.KEYS:
            self.key(self.KEYS[cmd])
            return self.LABELS[cmd]
        raise RuntimeError("commande inconnue")

    def loop(self):
        log("Régie en marche (Ctrl+C pour arrêter).", "Green")
        log("La télécommande du site (Organiser > Régie) répond en 2 à 3 secondes.", "Green")
        if playlist_hub and self.regie_key and shutil.which("yt-dlp"):
            playlist_hub.demarrer(self.api_rpc, self.regie_key, log)
            log("Playlist : les titres ajoutés sur le site sont cherchés sur YouTube.", "Green")
        else:
            log("Playlist : recherche YouTube arrêtée (playlist_hub.py ou yt-dlp absent).", "Yellow")
        last_sched = last_info = last_remind = 0.0
        remind_off = False
        sessions, nxt, dev, done_list = [], None, {"adb": False}, []
        while True:
            try:
                t = now()
                ok = self.ensure_connected()
                if time.time() - last_sched >= 5:
                    last_sched = time.time()
                    sessions = self.get_sessions()
                    nxt = self.next_session(sessions)
                    for s in sessions:
                        start = self.start_of(s)
                        pre_min = int(s.get("preshow_min") or 0)
                        pre = start - timedelta(minutes=pre_min)
                        # allumage automatique quelques minutes avant l'avant-séance (ou le film)
                        wk = pre - timedelta(minutes=max(0, self.wake_before_min))
                        if self.wake_before_min >= 0 and wk <= t < start and not self.is_done("wake:%s" % s["id"]):
                            self.mark("wake:%s" % s["id"])
                            if not ok and not self.waking:
                                self.waking = True
                                threading.Thread(target=self._bg_wake, args=(s.get("title"),), daemon=True).start()
                            elif ok and dev.get("screen") not in (None, "Awake"):
                                self.key("KEYCODE_WAKEUP")
                                log("⏰ Séance « %s » bientôt : projecteur réveillé" % s.get("title"), "Cyan")
                        if ok and pre_min > 0 and pre <= t < start - timedelta(seconds=30) and not self.is_done("pre:%s" % s["id"]):
                            self.start_preshow(s, False)
                            self.mark("pre:%s" % s["id"])
                        plan = self.get_plan(s)
                        for p in plan:
                            sid = s["id"]
                            is_done = self.is_done("film:%s:%s" % (sid, p["i"])) or (p["i"] == 0 and self.is_done("film:%s" % sid))
                            dyn = self.detect_ok and p["i"] > 0 and not self.is_done("ovr:%s:%s" % (sid, p["i"]))
                            if ok and not is_done and not dyn and p["start"] <= t < p["start"] + timedelta(minutes=10):
                                self.start_part(s, p)
                            if not self.detect_ok and p["i"] < p["n"] - 1 and p["brk"] > 0:
                                nx = plan[p["i"] + 1]
                                if ok and p["end"] <= t < nx["start"] - timedelta(seconds=30) and not self.is_done("inter:%s:%s" % (sid, p["i"] + 1)):
                                    self.start_intermission(s, p["i"] + 1)
                                    self.mark("inter:%s:%s" % (sid, p["i"] + 1))
                # rappels 1 h avant (chaque minute) ; si la fonction n'est pas installée, on arrête d'essayer
                if not remind_off and time.time() - last_remind >= 60:
                    last_remind = time.time()
                    try:
                        self.send_reminders()
                    except urllib.error.HTTPError as e:
                        if e.code in (404, 500):
                            remind_off = True
                            log("Rappels 1 h avant désactivés : la fonction « notify » n'est pas déployée ou les clés de notification manquent.", "DarkGray")
                    except Exception:
                        pass
                if ok and self.live and (t - self.live["last"]).total_seconds() >= 4:
                    self.watch_tick(t)
                if self.sleep_at and t >= self.sleep_at:
                    self.sleep_at = None
                    soon = [x for x in sessions if t < self.start_of(x) and self.start_of(x) - timedelta(minutes=int(x.get("preshow_min") or 0) + 30) < t]
                    if ok and not soon:
                        self.key("KEYCODE_SLEEP")
                        log("🌙 Veille automatique après la séance", "Cyan")
                if self.pending_film and t >= self.pending_film["at"]:
                    f = self.pending_film["s"]
                    self.pending_film = None
                    if ok:
                        self.start_film(f, True)
                if time.time() - last_info >= 10:
                    last_info = time.time()
                    dev = self.get_device_state() if ok else {"adb": False}
                    if ok and not self.projector_mac():
                        self.learn_mac()
                    self.conn_tick(ok)
                    self.track(dev)
                    self.remote_tick(ok, dev)
                    self.idle_tick(t, ok, dev, sessions)
                    self.eve_tick(t, ok, nxt)
                info = {"v": 3, "adb": bool(ok), "port": self.serial.split(":")[-1]}
                for k in ("screen", "app", "vol", "max", "muted", "play"):
                    if k in dev:
                        info[k] = dev[k]
                if dev.get("title"):
                    info["t"] = dev["title"][:90]
                    if not self.public_title:
                        info["pt"] = 0
                    if "pos" in dev:
                        info["pos"] = dev["pos"]
                if self.live:
                    info["dur"] = int(self.live["part"]["duration"]) * 60
                info["hrs"] = int(self.stats["awake"] // 3600)
                if self.maint_due():
                    info["maint"] = int((self.stats["awake"] - self.stats["maint"]) // 3600)
                if self.remote_code:
                    info["rc"] = self.remote_code
                if self.idle_since and not self.live:
                    info["idle"] = int((t - self.idle_since).total_seconds() // 60)
                if nxt:
                    info["next"] = "%s %s" % (nxt.get("title"), self.start_of(nxt).strftime("%d/%m %H:%M"))
                    np_ = self.get_plan(nxt)
                    if len(np_) > 1:
                        cp = next((p for p in np_ if p["start"] <= t < p["end"]), None)
                        if cp:
                            info["part"] = "%d/%d %s" % (cp["i"] + 1, cp["n"], cp["title"])
                if self.pending_film:
                    info["test"] = self.pending_film["at"].strftime("%H:%M:%S")
                if self.live:
                    info["live"] = "%d/%d %s · %d min vues" % (self.live["part"]["i"] + 1, self.live["part"]["n"], self.live["part"]["title"], self.live["played"] // 60)
                al = self.alert or self.conn_alert
                if al:
                    info["alert"] = al["msg"]
                    info["alertAt"] = al["at"]
                if self.sleep_at:
                    info["sleepAt"] = self.sleep_at.strftime("%H:%M")
                status = json.dumps(info, ensure_ascii=False, separators=(",", ":"))
                if self.eve:   # le site garde 1500 caractères : le contrôle ne doit jamais couper le reste
                    more = json.dumps(dict(info, eve={k: self.eve[k] for k in ("t", "at", "ok", "p", "s")}), ensure_ascii=False, separators=(",", ":"))
                    if len(more) <= 1500:
                        status = more
                r = self.api_rpc("cinema_regie_poll", {"p_key": self.regie_key,
                                                       "p_status": status,
                                                       "p_done": done_list}) or {}
                done_list = []
                for c in r.get("commands") or []:
                    if not c.get("cmd"):
                        continue
                    good = True
                    try:
                        msg = self.run_command(c, ok, nxt)
                        last_info = 0.0   # état rafraîchi juste après
                    except Exception as e:
                        good, msg = False, str(e)
                    log("📡 %s %s → %s" % (c.get("cmd"), c.get("arg") or "", msg), "Magenta" if good else "Yellow")
                    done_list.append({"id": c.get("id"), "ok": good, "msg": msg})
            except KeyboardInterrupt:
                raise
            except urllib.error.HTTPError as e:
                detail = ""
                try:
                    detail = e.read().decode("utf-8", "replace")[:200]
                except Exception:
                    pass
                log("Erreur du site : HTTP %s %s" % (e.code, detail), "Red")
                if "AUTH" in detail:
                    log("  → clé de régie refusée : génère-en une nouvelle dans Organiser > Cinéma.", "Red")
                    time.sleep(30)
            except Exception as e:
                log("Erreur : %s" % e, "Red")
            self.adblock_tick()
            time.sleep(self.poll_sec)


MENU = """
  ==============================================
     LEONE  -  Régie du cinéma (Linux)
  ==============================================

    1.  Vérifier  (projecteur, applis, site)
    2.  Tester    (avant-séance 90 s puis le film)
    3.  Lancer le film de la prochaine séance
    4.  Associer le projecteur (débogage sans fil, 1re fois)
    5.  Allumer le projecteur
    6.  Mettre le projecteur en veille
    7.  Installer / mettre à jour YouTube sans pub
    8.  État du service automatique
    9.  Quitter

  (La régie automatique tourne déjà en service : leone-regie.)
"""


def find_config(arg):
    if arg:
        return arg
    env = os.environ.get("LEONE_REGIE_CONFIG")
    if env:
        return env
    p = os.path.join(HERE, "regie.config.json")
    if not os.path.exists(p):
        for name in sorted(os.listdir(HERE)):
            if re.fullmatch(r"regie\.config.*\.json", name) and name != "regie.config.example.json":
                os.rename(os.path.join(HERE, name), p)
                log("Fichier de configuration trouvé : %s → regie.config.json" % name, "Green")
                break
    return p


def main():
    ap = argparse.ArgumentParser(description="LEONE — régie du cinéma (Linux)")
    ap.add_argument("--config")
    for f in ("check", "test", "film", "pair", "wake", "sleep", "adblock", "menu"):
        ap.add_argument("--" + f, action="store_true")
    ap.add_argument("--session", default="")
    a = ap.parse_args()

    path = find_config(a.config)
    if not os.path.exists(path):
        log("Fichier regie.config.json introuvable (%s)." % path, "Red")
        log("Sur le site : Organiser > Cinéma > « Générer une clé de régie », puis « ⬇️ regie.config.json ».", "Yellow")
        sys.exit(1)
    try:
        r = Regie(path)
    except (OSError, ValueError) as e:
        log("regie.config.json illisible : %s" % e, "Red")
        sys.exit(1)
    if not r.adb_exe:
        log("adb introuvable : sudo apt install adb", "Red")
        sys.exit(1)
    log("LEONE · Régie du cinéma (Linux) — projecteur %s — site %s" % (r.serial, r.site_url), "White")
    if not r.supabase or not r.anon_key:
        log("supabaseUrl / anonKey manquants dans regie.config.json.", "Red")
        sys.exit(1)

    def do(fn):
        try:
            fn()
        except KeyboardInterrupt:
            print()
        except Exception as e:
            log(str(e), "Red")

    if a.menu:
        while True:
            print(MENU)
            ch = input("   Tape le numéro de ton choix : ").strip()
            if ch == "1":
                do(r.check)
            elif ch == "2":
                do(lambda: r.ensure_connected(force=True) and r.run_test(r.next_session()))
            elif ch == "3":
                do(lambda: r.ensure_connected(force=True) and (r.start_film(r.next_session()) if r.next_session() else log("Aucune séance à venir.", "Yellow")))
            elif ch == "4":
                do(r.pair)
            elif ch == "5":
                do(lambda: log("💡 " + r.wake(), "Green"))
            elif ch == "6":
                do(lambda: log("🌙 " + r.sleep_projector(), "Green"))
            elif ch == "7":
                do(lambda: r.ensure_connected(force=True) and r.install_smarttube())
            elif ch == "8":
                subprocess.run(["systemctl", "--no-pager", "status", "leone-regie"])
            elif ch in ("9", "q", ""):
                return
            input("\n   Entrée pour revenir au menu… ")
    if a.pair:
        r.pair()
        return
    if a.wake:
        try:
            log("💡 " + r.wake(), "Green")
        except Exception as e:
            log(str(e), "Red")
            sys.exit(1)
        return
    if a.sleep:
        try:
            log("🌙 " + r.sleep_projector(), "Green")
        except Exception as e:
            log(str(e), "Red")
            sys.exit(1)
        return
    if a.adblock:
        if not r.ensure_connected(force=True):
            sys.exit(1)
        try:
            r.install_smarttube()
        except Exception as e:
            log("YouTube sans pub : %s" % e, "Red")
            sys.exit(1)
        log("Sur le projecteur, ouvre SmartTube une fois pour te connecter à ton compte YouTube (facultatif) et régler SponsorBlock.", "Cyan")
        return
    if a.check:
        sys.exit(0 if r.check() else 2)
    if a.test or a.film:
        if not r.ensure_connected(force=True):
            sys.exit(1)
        s = r.get_session_by_id(a.session) if a.session else r.next_session()
        if a.film:
            if s:
                r.start_film(s)
            else:
                log("Aucune séance à venir.", "Yellow")
        else:
            r.run_test(s)
        return
    try:
        r.loop()
    except KeyboardInterrupt:
        log("Régie arrêtée.", "White")


if __name__ == "__main__":
    main()
