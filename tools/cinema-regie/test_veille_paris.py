"""Vérifie que les paris affichés sur le projecteur ne sont pas coupés par la veille. Lancer : python test_veille_paris.py"""
from datetime import timedelta

import regie_linux as m

Regie = next(v for v in vars(m).values() if isinstance(v, type) and hasattr(v, "idle_tick"))
SITE = "https://exemple.fr/cinema.html"


def veille(url, minutes, app="nav", sleep_at=None):
    """Ouvre url, laisse passer des minutes sans vidéo ; renvoie (mis en veille ?, veille prévue)."""
    r = Regie.__new__(Regie)
    r.browser, r.serial, r.sleep_at, r.idle_since, r.lobby_auto = "nav", "x", sleep_at, None, False
    r.live = r.pending_film = None
    r.idle_sleep_min, r.lobby_after_min, r.night_hour, r.night_idle_min = 30, 0, -1, 10
    keys = []
    r.shell = lambda c, timeout=30: ""
    r.key = keys.append
    r.soon_session = lambda *a: False
    r.soiree_active = lambda: False
    r.open_url(url, "nav")
    t = m.now()
    for i in range(minutes + 1):
        r.idle_tick(t + timedelta(minutes=i), True, {"screen": "Awake", "app": app, "pstate": None}, [])
    return "KEYCODE_SLEEP" in keys, r.sleep_at


assert veille(SITE + "#paris/lg/cast", 60) == (False, None)
assert veille(SITE + "#paris/lg/bets", 0, sleep_at=m.now())[1] is None       # écran de fin : veille annulée
assert veille(SITE, 60)[0]                                                    # autre page : veille normale
assert veille(SITE, 0, sleep_at=1)[1] == 1                                    # autre page : veille prévue gardée
assert veille(SITE + "#paris/lg/cast", 60, app="com.android.launcher")[0]     # paris quittés : veille normale
print("OK")
