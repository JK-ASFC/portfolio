/* Repris d'AniGame (github.com/JK-ASFC/anigame), adapté à LEONE. */
const COULEURS = ["#ff4d4d", "#ffd02b", "#33c26b", "#2f8df5", "#ff6fb1", "#9a63ff", "#ff8c2b", "#5ccfff", "#a6e05a", "#ff8fa3"];
let mode = "👆 Un élu";

function accueil() {
  Tel.ecran(`
    <div class="carte vive"><h2>👆 Le doigt du destin</h2><p>Chacun pose un doigt sur l'écran. Ne bougez plus… le destin choisit ! Parfait pour savoir qui commence, qui fait le gage ou pour former des équipes.</p></div>
    <div class="champ"><span>🎯 Mode</span>${Tel.puces("mode", ["👆 Un élu", "👥 2 équipes", "👥 3 équipes"], mode)}</div>
    <button class="b xl" id="go">Commencer</button>`);
  Tel.lierPuces("mode", v => mode = v);
  Tel.$("#go").onclick = () => { Tel.ecranAllume(); jouer(); };
}

function jouer() {
  Tel.ecran(`<div id="pad" style="flex:1;position:relative;border-radius:24px;background:rgba(255,255,255,.04);touch-action:none;overflow:hidden;min-height:60vh">
      <div id="msg" class="pousse" style="position:absolute;inset:0;pointer-events:none"><div class="moyen">Posez tous un doigt<br>sur l'écran 👆</div><p class="doux">2 à 10 joueurs</p></div></div>
    <button class="b gris" id="retour">⚙️ Changer de mode</button>`);
  Tel.$("#retour").onclick = accueil;
  const pad = Tel.$("#pad"), msg = Tel.$("#msg");
  const doigts = new Map(); let minuteur = null, fini = false, ci = 0;
  const rond = (x, y, c) => { const d = document.createElement("div"); d.style.cssText = `position:absolute;width:110px;height:110px;margin:-55px 0 0 -55px;border-radius:50%;border:8px solid ${c};background:${c}55;left:${x}px;top:${y}px;transition:transform .3s,opacity .4s;pointer-events:none`; pad.appendChild(d); return d; };
  const relancer = () => {
    clearTimeout(minuteur);
    msg.style.display = doigts.size ? "none" : "";
    if (doigts.size >= 2 && !fini) {
      msg.style.display = ""; msg.innerHTML = `<p class="doux" style="margin-top:auto;margin-bottom:1rem">Ne bougez plus…</p>`;
      minuteur = setTimeout(choisir, 2200);
    }
  };
  function choisir() {
    fini = true; const liste = Tel.melanger([...doigts.values()]);
    if (mode.startsWith("👆")) {
      const elu = liste[0];
      liste.forEach(d => { if (d !== elu) { d.el.style.opacity = .15; d.el.style.transform = "scale(.6)"; } });
      elu.el.style.transform = "scale(2.2)"; Tel.son("victoire"); Tel.vibrer([100, 60, 300]);
      msg.innerHTML = `<div class="moyen" style="margin-top:auto;margin-bottom:1rem">🎯 L'élu·e !</div>`;
    } else {
      const n = parseInt(mode.match(/\d/)[0]), cols = ["#ff4d4d", "#2f8df5", "#33c26b"];
      liste.forEach((d, i) => { const c = cols[i % n]; d.el.style.borderColor = c; d.el.style.background = c + "cc"; d.el.style.transform = "scale(1.4)"; });
      Tel.son("victoire"); Tel.vibrer(200);
      msg.innerHTML = `<div class="moyen" style="margin-top:auto;margin-bottom:1rem">${n} équipes : 🔴 🔵${n > 2 ? " 🟢" : ""}</div>`;
    }
  }
  const pos = t => { const r = pad.getBoundingClientRect(); return [t.clientX - r.left, t.clientY - r.top]; };
  pad.addEventListener("touchstart", e => {
    e.preventDefault(); if (fini) return;
    for (const t of e.changedTouches) { const [x, y] = pos(t); const c = COULEURS[ci++ % COULEURS.length]; doigts.set(t.identifier, { el: rond(x, y, c) }); Tel.son("tic"); Tel.vibrer(15); }
    relancer();
  }, { passive: false });
  pad.addEventListener("touchmove", e => { e.preventDefault(); for (const t of e.changedTouches) { const d = doigts.get(t.identifier); if (d) { const [x, y] = pos(t); d.el.style.left = x + "px"; d.el.style.top = y + "px"; } } }, { passive: false });
  const leve = e => {
    for (const t of e.changedTouches) { const d = doigts.get(t.identifier); if (d) { if (!fini) d.el.remove(); doigts.delete(t.identifier); } }
    if (fini && doigts.size === 0) { setTimeout(() => { if (!doigts.size) jouer(); }, 900); return; }
    if (!fini) relancer();
  };
  pad.addEventListener("touchend", leve); pad.addEventListener("touchcancel", leve);
}
accueil();
