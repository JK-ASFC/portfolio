/* Repris d'AniGame (github.com/JK-ASFC/anigame), adapté à LEONE. */
const C = window.CONTENUS;
const THEMES = { ...C.mots, "🎭 Mimes & actions": C.actions };
let cfg = { theme: Object.keys(THEMES)[0], duree: 60, inverse: false };

function accueil() {
  Tel.ecran(`
    <div class="carte vive"><h2>🤳 Sur le front</h2><p>Mets le téléphone sur ton front, écran vers les autres. Ton équipe te fait deviner le mot affiché, sans le dire !</p>
    <p><b>Penche vers le bas</b> = trouvé ✅ · <b>Penche vers le haut</b> = je passe ⏭️<br><span class="doux">Tu peux aussi toucher l'écran : à droite = trouvé, à gauche = passer.</span></p></div>
    <div class="champ"><span>🗂️ Thème</span>${Tel.puces("themes", Object.keys(THEMES), cfg.theme)}</div>
    <div class="champ"><span>⏱️ Durée</span>${Tel.puces("duree", ["45 s", "60 s", "90 s", "120 s"], cfg.duree + " s")}</div>
    <label class="puce" style="display:flex;gap:.6rem;align-items:center"><input type="checkbox" id="inv" ${cfg.inverse ? "checked" : ""}> Inverser l'inclinaison (si haut et bas sont à l'envers)</label>
    <button class="b xl" id="go">C'est parti !</button>`);
  Tel.lierPuces("themes", v => cfg.theme = v);
  Tel.lierPuces("duree", v => cfg.duree = parseInt(v));
  Tel.$("#inv").onchange = e => cfg.inverse = e.target.checked;
  Tel.$("#go").onclick = async () => {
    try { if (window.DeviceMotionEvent && DeviceMotionEvent.requestPermission) await DeviceMotionEvent.requestPermission(); } catch (e) { }
    try { await document.documentElement.requestFullscreen(); await screen.orientation.lock("landscape"); } catch (e) { }
    Tel.ecranAllume();
    Tel.ecran(`<div class="pousse"><div class="moyen">📱 Pose le téléphone sur ton front</div><p class="doux">écran tourné vers les autres</p></div>`);
    setTimeout(() => Tel.troisDeuxUn(Tel.$("#jeu"), jouer), 1600);
  };
}

function jouer() {
  const suivant = Tel.pioche(THEMES[cfg.theme]);
  const res = []; let mot = suivant(), arme = true, fini = false;
  Tel.ecran(`<div id="zone" style="flex:1;display:grid;place-items:center;border-radius:24px;position:relative;touch-action:manipulation">
      <div style="position:absolute;top:.4rem;right:.8rem;font-family:var(--title);font-size:1.6rem" id="t">${cfg.duree}</div>
      <div style="position:absolute;top:.4rem;left:.8rem;font-weight:800" id="sc">✅ 0</div>
      <div class="grand" id="mot" style="padding:0 1rem">${Tel.esc(mot)}</div></div>`);
  const zone = Tel.$("#zone"), elMot = Tel.$("#mot");
  const action = ok => {
    if (fini || !arme) return;
    arme = false; setTimeout(() => arme = true, 700);
    res.push({ mot, ok }); Tel.son(ok ? "ok" : "ko"); Tel.vibrer(ok ? 60 : [30, 40, 30]);
    zone.classList.remove("flash-ok", "flash-ko"); void zone.offsetWidth; zone.classList.add(ok ? "flash-ok" : "flash-ko");
    Tel.$("#sc").textContent = "✅ " + res.filter(r => r.ok).length;
    mot = suivant(); elMot.textContent = mot;
  };
  zone.onclick = e => { const r = zone.getBoundingClientRect(); action(e.clientX > r.left + r.width / 2); };
  let neutre = true;
  const mouvement = e => {
    const g = e.accelerationIncludingGravity; if (!g || g.z == null) return;
    const z = cfg.inverse ? -g.z : g.z;
    if (Math.abs(z) < 3.5) { neutre = true; return; }
    if (!neutre) return;
    if (z < -6.5) { neutre = false; action(true); } else if (z > 6.5) { neutre = false; action(false); }
  };
  window.addEventListener("devicemotion", mouvement);
  const ch = Tel.chrono(cfg.duree, r => { Tel.$("#t").textContent = r; if (r <= 5 && r > 0) Tel.son("tic"); }, () => {
    fini = true; window.removeEventListener("devicemotion", mouvement);
    Tel.son("buzz"); Tel.vibrer([300, 100, 300]);
    try { screen.orientation.unlock(); document.exitFullscreen(); } catch (e) { }
    const n = res.filter(r => r.ok).length;
    Tel.ecran(`<div class="carte vive centre"><p>Temps écoulé !</p><div class="grand">${n} ✅</div><p>${n >= 10 ? "Incroyable 🔥" : n >= 6 ? "Bien joué 👏" : "La prochaine sera la bonne 💪"}</p></div>
      <ul class="liste-resultats">${res.map(r => `<li><span>${Tel.esc(r.mot)}</span><span>${r.ok ? "✅" : "⏭️"}</span></li>`).join("")}</ul>
      <div class="ligne"><button class="b gris" id="reg">⚙️ Réglages</button><button class="b" id="encore">🔁 Joueur suivant</button></div>`);
    Tel.$("#reg").onclick = accueil;
    Tel.$("#encore").onclick = () => Tel.troisDeuxUn(Tel.$("#jeu"), jouer);
  });
}
accueil();
