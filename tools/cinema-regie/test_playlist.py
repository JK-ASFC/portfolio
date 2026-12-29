"""Playlist : choix de la vidéo YouTube et pas de mise en veille pendant la soirée. Lancer : python test_playlist.py"""
from datetime import timedelta

import playlist_hub as p
import regie_linux as m

V = lambda i, titre, d: {"id": ("v%d" % i).ljust(11, "x"), "title": titre, "duration": d}
found = [V(1, "One More Time (cover)", 320), V(2, "One More Time 10 hours", 36000), V(3, "One More Time (clip court)", 200),
         V(4, "One More Time (Official)", 321), V(5, "direct", None)]
item = {"id": "a", "list": "soiree", "title": "One More Time", "artist": "Daft Punk", "dur": 320}
r = p.trouver(item, lambda q: found, lambda v: True)
assert r["yt"] == found[3]["id"] and r["dur"] == 321 and len(r["alts"]) == 2, r
r = p.trouver(item, lambda q: found, lambda v: v != found[3]["id"])           # la meilleure interdit la lecture : la suivante
assert r["yt"] == found[2]["id"], r
assert p.trouver(item, lambda q: found, lambda v: False) == {"id": "a", "ko": True}
assert p.trouver(item, lambda q: found, lambda v: None) is None                # YouTube muet : on réessaiera
vu = []
p.trouver(dict(item, list="karaoke"), lambda q: vu.append(q) or [V(1, "clip", 200), V(2, "Karaoké version", 210)], lambda v: True)
assert vu == ["Daft Punk One More Time karaoke"]
assert p.choisir(dict(item, list="karaoke"), [V(1, "clip", 200), V(2, "Karaoké version", 210)])[0]["title"] == "Karaoké version"

Regie = next(v for v in vars(m).values() if isinstance(v, type) and hasattr(v, "idle_tick"))


def veille(en_cours):
    r = Regie.__new__(Regie)
    r.browser, r.serial, r.sleep_at, r.idle_since, r.lobby_auto, r.party_at = "nav", "x", 1, None, False, None
    r.live = r.pending_film = None
    r.idle_sleep_min, r.lobby_after_min, r.night_hour, r.night_idle_min = 30, 0, -1, 10
    r.pl_asked = r.pl_seen = 0.0
    keys = []
    r.shell = lambda c, timeout=30: ""
    r.key, r.soon_session, r.soiree_active, r.api_rpc = keys.append, lambda *a: False, lambda: False, lambda f, b: en_cours
    r.open_url("https://exemple.fr/playlist-ecran.html#" + "a" * 64, "nav")
    assert r.sleep_at is None
    t = m.now()
    for i in range(400):
        r.idle_tick(t + timedelta(minutes=i), True, {"screen": "Awake", "app": "nav", "pstate": None}, [])
    return "KEYCODE_SLEEP" in keys


assert veille(True) is False      # 6 h 40 de playlist : jamais de veille
assert veille(False) is True      # écran fermé : veille normale
print("OK")
