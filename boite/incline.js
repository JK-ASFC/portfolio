/* LEONE · Boîte à Jeux : inclinaison du téléphone, pareille sur iPhone et Android.
   On suit le vecteur « haut » (opposé à la gravité) dans le repère du téléphone : x à droite, y en haut, z vers celui qui regarde l'écran.
   deviceorientation a le même sens partout ; devicemotion est inversé sur iPhone, il ne sert que de secours. */
const Incline = (() => {
  "use strict";
  const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const R = Math.PI / 180, borne = (v, a, b) => Math.max(a, Math.min(b, v));
  let haut = null, quand = 0, viaOrient = false, ecoute = null;
  const recu = (x, y, z) => { const n = Math.hypot(x, y, z); if (!(n > 0)) return; haut = [x / n, y / n, z / n]; quand = Date.now(); if (ecoute) ecoute(); };
  const orient = (e) => { if (e.beta == null || e.gamma == null) return; viaOrient = true; const b = e.beta * R, g = e.gamma * R; recu(-Math.cos(b) * Math.sin(g), Math.sin(b), Math.cos(b) * Math.cos(g)); };
  const motion = (e) => { const a = e.accelerationIncludingGravity; if (viaOrient || !a || a.z == null || a.x == null || a.y == null) return; const s = iOS ? -1 : 1; recu(a.x * s, a.y * s, a.z * s); };
  /** À appeler dans un clic (l'iPhone demande l'autorisation). Renvoie "ok", "refus" ou "rien" (pas de capteur). */
  async function activer() {
    const dem = [window.DeviceOrientationEvent, window.DeviceMotionEvent].filter((E) => E && E.requestPermission).map((E) => E.requestPermission().catch(() => "denied"));
    const rep = await Promise.all(dem);
    window.addEventListener("deviceorientation", orient); window.addEventListener("devicemotion", motion);
    for (let i = 0; i < 15 && Date.now() - quand > 1000; i++) await new Promise((r) => setTimeout(r, 100));
    return Date.now() - quand <= 1000 ? "ok" : rep.length && !rep.includes("granted") ? "refus" : "rien";
  }
  function couper() { ecoute = null; window.removeEventListener("deviceorientation", orient); window.removeEventListener("devicemotion", motion); viaOrient = false; quand = 0; haut = null; }
  /** Penché de combien ? 0 = écran vertical, > 0 = écran vers le plafond, < 0 = écran vers le sol (degrés) */
  const angle = () => (haut ? Math.asin(borne(haut[2], -1, 1)) / R : 0);
  /** De combien tourner l'affichage pour qu'il soit droit pour ceux qui regardent (0, 90, 180, 270) ; null si le téléphone est trop à plat */
  function rotation() {
    if (!haut || Math.hypot(haut[0], haut[1]) < .6) return null;
    const s = (screen.orientation && screen.orientation.angle != null) ? screen.orientation.angle : Number(window.orientation) || 0;
    return ((Math.round((Math.atan2(haut[0], haut[1]) / R - s) / 90) * 90) % 360 + 360) % 360;
  }
  /** Attend que le téléphone soit posé (à peu près vertical et immobile), puis appelle fin(position de repos). */
  function attendrePose(fin) {
    let ref = null, t0 = 0;
    ecoute = () => { const a = angle(); if (Math.abs(a) > 40) { ref = null; return; } if (ref == null || Math.abs(a - ref) > 9) { ref = a; t0 = Date.now(); return; } if (Date.now() - t0 > 900) { ecoute = null; fin(ref); } };
  }
  /** Suit les mouvements. o = { repos, seuil, inverse, penche(vers le bas ?), revenu() } */
  function suivre(o) {
    let repos = borne(o.repos || 0, -35, 35), a = repos, etat = 0, depuis = 0, stable = null, tStable = 0;
    const retour = () => { etat = 0; o.revenu(); };
    ecoute = () => {
      a += (angle() - a) * .4; const d = a - repos, t = Date.now();
      if (stable == null || Math.abs(a - stable) > 6) { stable = a; tStable = t; }
      if (!etat) {
        if (Math.abs(d) >= o.seuil) { etat = d < 0 ? -1 : 1; depuis = t; o.penche(o.inverse ? d > 0 : d < 0); }
        else if (Math.abs(d) < 12) repos = borne(repos + d * .01, -35, 35); // la tête bouge un peu : on s'adapte doucement
      } else if (t - depuis > 450 && (Math.abs(d) < o.seuil * .55 || d * etat < 0)) retour();
      else if (t - depuis > 2500 && t - tStable > 1500 && Math.abs(a) < 50) { repos = borne(a, -35, 35); retour(); } // nouvelle position gardée : elle devient le repos
    };
    return { stop() { ecoute = null; } };
  }
  return { activer, couper, angle, rotation, attendrePose, suivre };
})();
