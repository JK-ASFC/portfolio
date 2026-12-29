#!/usr/bin/env python3
"""LEONE - playlist : retrouve sur YouTube les titres ajoutés sans lien (page playlist.html du site).

Lancé dans un fil à part par regie_linux.py : rien à installer, sauf yt-dlp (déjà utilisé par le karaoké).
Toutes les 10 s : demande à la base les titres en attente (fonction playlist_hub), cherche chacun, rend la vidéo
choisie et jusqu'à trois autres versions. Seules les vidéos lisibles hors de YouTube sont gardées.
Essai : python3 playlist_hub.py "daft punk one more time"
"""
import json
import re
import subprocess
import sys
import threading
import urllib.error
import urllib.parse
import urllib.request

PAUSE = 10
MAUVAIS = re.compile(r"\b(reaction|tutorial|tuto|cover|karaok\w*|instrumental|slowed|sped up|nightcore|8d|1 ?h(our|eure)?|loop)\b", re.I)


def lisible(vid):
    """True si la vidéo existe et accepte d'être lue sur un autre site ; None si YouTube ne répond pas."""
    u = "https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote("https://www.youtube.com/watch?v=" + vid, safe="")
    try:
        with urllib.request.urlopen(u, timeout=8) as r:
            return r.status == 200
    except urllib.error.HTTPError as e:
        return False if e.code in (400, 401, 403, 404) else None
    except OSError:
        return None


def chercher(texte, n=8):
    """Résultats YouTube : [{id, title, duration}]. Lève une erreur si la recherche n'a pas marché."""
    r = subprocess.run(["yt-dlp", "--ignore-config", "--no-cache-dir", "--no-warnings", "--flat-playlist", "-J", "--", "ytsearch%d:%s" % (n, texte)],
                       stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=40)
    return [e for e in (json.loads(r.stdout).get("entries") or []) if e]


def choisir(item, found):
    """Vidéos à essayer, la meilleure d'abord : bonne durée, puis pas de reprise ni de version modifiée, puis l'ordre de YouTube."""
    kara = item.get("list") == "karaoke"
    voulu = "%s %s" % (item.get("title") or "", item.get("artist") or "")
    dur = item.get("dur") or 0
    notes = []
    for i, e in enumerate(found):
        d = e.get("duration") or 0
        if not re.fullmatch(r"[A-Za-z0-9_-]{11}", str(e.get("id") or "")) or not 45 <= d <= 720:   # ni direct ni compilation
            continue
        note = i
        if kara:
            note += 0 if "karaok" in str(e.get("title") or "").lower() else 20
        else:
            if dur and abs(d - dur) > 25:
                note += 6
            if MAUVAIS.search(str(e.get("title") or "")) and not MAUVAIS.search(voulu):
                note += 12
        notes.append((note, i, e))
    return [e for _, _, e in sorted(notes, key=lambda x: x[:2])]


def trouver(item, chercher=chercher, lisible=lisible):
    """Réponse pour la base : {id, yt, alts, dur}, {id, ko} si rien ne va, ou None pour réessayer plus tard."""
    texte = ("%s %s" % (item.get("artist") or "", item.get("title") or "")).strip()
    if item.get("list") == "karaoke" and "karaok" not in texte.lower():
        texte += " karaoke"
    bons = []
    for e in choisir(item, chercher(texte)):
        ok = lisible(e["id"])
        if ok is None:
            return None
        if ok:
            bons.append(e)
        if len(bons) == 4:
            break
    if not bons:
        return {"id": item["id"], "ko": True}
    return {"id": item["id"], "yt": bons[0]["id"], "alts": [e["id"] for e in bons[1:]], "dur": int(bons[0]["duration"])}


def demarrer(api_rpc, cle, log):
    """Fil d'arrière-plan. api_rpc(fonction, corps) est celui de la régie."""
    stop = threading.Event()

    def boucle():
        res, rates, muet = [], {}, False
        while not stop.wait(1 if res else PAUSE):
            try:
                todo = api_rpc("playlist_hub", {"p_key": cle, "p_res": res}) or []
                res, muet = [], False
            except urllib.error.HTTPError as e:
                if not muet:
                    log("Playlist : %s" % ("base pas encore à jour (supabase.sql)" if e.code == 404 else e), "Yellow")
                muet = True
                stop.wait(300 if e.code == 404 else 30)
                continue
            except Exception as e:
                if not muet:
                    log("Playlist : %s" % e, "Yellow")
                muet = True
                continue
            for it in todo:
                try:
                    r = trouver(it)
                except Exception as e:
                    r = None
                    log("Playlist : recherche ratée pour « %s » (%s)" % (it.get("title"), type(e).__name__), "Yellow")
                if r is None:                       # YouTube muet : trois essais, puis « introuvable »
                    rates[it["id"]] = rates.get(it["id"], 0) + 1
                    if rates[it["id"]] < 3:
                        continue
                    r = {"id": it["id"], "ko": True}
                rates.pop(it["id"], None)
                log("🎶 Playlist : « %s » → %s" % (it.get("title"), r.get("yt") or "introuvable"), "Cyan")
                res.append(r)

    threading.Thread(target=boucle, name="playlist", daemon=True).start()
    return stop


if __name__ == "__main__":
    print(json.dumps(trouver({"id": "essai", "list": "soiree", "title": " ".join(sys.argv[1:]) or "daft punk one more time", "artist": ""}), indent=2))
