"""Vérifie que les pronos mettent l'épisode en pause puis lui rendent la main. Lancer : python test_retour_episode.py"""
from datetime import timedelta

import regie_linux as m

Regie = next(v for v in vars(m).values() if isinstance(v, type) and hasattr(v, "run_command"))
r = Regie.__new__(Regie)
r.browser, r.site_url, r.serial = "nav", "https://exemple.fr/", "x"
r.resident_remote, r.remote_code, r.lobby_auto = False, None, False
r.party_at = r.party_back = r.live = r.pending_film = r.sleep_at = r.idle_since = None
clock = [m.now()]
m.now = lambda: clock[0]
m.time.sleep = lambda s: None
dev = {"app": "com.serie", "screen": "Awake", "pstate": 3, "ppkg": "com.serie"}
sent = []


def shell(c, timeout=30):
    """Faux projecteur : retient les commandes et l'appli affichée."""
    sent.append(c)
    if "am start" in c:
        dev["app"] = "nav"
    if "monkey" in c:
        if "LEANBACK" in c:
            return "No activities found"
        dev["app"] = c.split()[2]
    return ""


r.shell, r.get_device_state = shell, lambda: dict(dev)
ask = lambda h: r.run_command({"cmd": "openurl", "arg": r.site_url + "cinema.html#" + h}, True, None)

r.live = {"at": clock[0], "last": clock[0], "idle_since": clock[0], "seen": False, "retry": 0, "pkg": "com.serie"}
ask("paris/lg/bets")
assert sent[0].endswith("MEDIA_PAUSE") and "#paris/lg/bets" in sent[1]
dev["pstate"] = 2
ask("paris/lg/cast")                                    # d'un écran à l'autre, l'épisode reste retenu
clock[0] += timedelta(minutes=30)
n = len(sent)
r.watch_tick(clock[0])                                  # ni relance ni entracte pendant les pronos
assert len(sent) == n and r.live["at"] == clock[0]
ask("retour")
assert dev["app"] == "com.serie" and sent[-1].endswith("MEDIA_PLAY") and not r.party_on()
ask("retour")                                           # plus rien à reprendre : « Prochaine séance »
assert sent[-1].count("cinema.html'")
dev["app"] = "com.serie"
ask("paris/lg/bets")
dev["app"] = "com.serie"                                # pronos quittés avec la télécommande du projecteur
r.idle_tick(clock[0] + timedelta(seconds=20), True, dict(dev, pstate=3), [])
assert not r.party_on()
print("OK")
