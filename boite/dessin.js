/* Repris d'AniGame (github.com/JK-ASFC/anigame), adapté à LEONE. */
const C = window.CONTENUS;
const HASARD = "🎲 Au hasard";
let cfg = { theme: HASARD, duree: 60 }, equipes = [["Équipe A", 0], ["Équipe B", 0]], tourEq = 0;
// les thèmes qui se dessinent, complétés par les mots de « Sur le front »
for (const t in C.mots) if (window.FRONT_MOTS && FRONT_MOTS[t]) C.mots[t] = [...new Set([...C.mots[t], ...FRONT_MOTS[t].split("|")])];
const sacs = Object.fromEntries(Object.keys(C.mots).map(t => [t, Tel.pioche(C.mots[t], "dessin." + t)]));
const piocheMot = () => sacs[cfg.theme === HASARD ? Tel.hasard(Object.keys(C.mots)) : cfg.theme]();

function accueil() {
  Tel.ecran(`
    <div class="carte vive"><h2>✏️ Dessin express</h2><p>Un joueur dessine le mot secret sur le téléphone, son équipe doit deviner avant la fin du chrono. Interdit d'écrire des lettres ou des chiffres !</p></div>
    <div class="ligne"><input type="text" id="e1" value="${Tel.esc(equipes[0][0])}"><input type="text" id="e2" value="${Tel.esc(equipes[1][0])}"></div>
    <div class="champ"><span>🗂️ Thème</span>${Tel.puces("th", [HASARD, ...Object.keys(C.mots).filter(k => !k.includes("Contes"))], cfg.theme)}</div>
    <div class="champ"><span>⏱️ Temps par dessin</span>${Tel.puces("du", ["45 s", "60 s", "90 s"], cfg.duree + " s")}</div>
    <button class="b xl" id="go">C'est parti !</button>`);
  Tel.lierPuces("th", v => cfg.theme = v); Tel.lierPuces("du", v => cfg.duree = parseInt(v));
  Tel.$("#go").onclick = () => { equipes = [[Tel.$("#e1").value || "Équipe A", 0], [Tel.$("#e2").value || "Équipe B", 0]]; tourEq = 0; Tel.ecranAllume(); tour(); };
}

const barre = () => `<div class="score-bar">${equipes.map((e, i) => `<span class="${i === tourEq ? "actif" : ""}">${Tel.esc(e[0])} · ${e[1]}</span>`).join("")}</div>`;

function tour() {
  const mot = piocheMot();
  Tel.ecran(`${barre()}<div class="pousse"><p class="doux">Le dessinateur ou la dessinatrice de</p><div class="grand">${Tel.esc(equipes[tourEq][0])}</div><p class="doux">prend le téléphone, l'équipe ne regarde pas</p></div>
    <button class="b xl" id="voir">👀 Voir le mot</button>`);
  Tel.$("#voir").onclick = () => {
    Tel.ecran(`<div class="pousse"><p class="doux">Ton mot</p><div class="grand">${Tel.esc(mot)}</div></div><button class="b xl ok" id="go">✏️ Je dessine !</button>`);
    Tel.$("#go").onclick = () => dessiner(mot);
  };
}

function dessiner(mot) {
  Tel.ecran(`<div style="display:flex;justify-content:space-between;align-items:center"><b id="t" style="font-family:var(--title);font-size:1.6rem">${cfg.duree}</b>
      <div class="puces" id="outils">${["#12141c", "#ff4d4d", "#2f8df5", "#33c26b", "#ffd02b"].map((c, i) => `<button class="puce" data-c="${c}" aria-pressed="${i === 0}" style="width:2.3rem;height:2.3rem;padding:0;background:${c}"></button>`).join("")}
      <button class="puce" data-c="gomme" style="padding:.3rem .6rem">🧽</button><button class="puce" id="eff" style="padding:.3rem .6rem">🗑️</button></div></div>
    <canvas id="cv" style="flex:1;width:100%;min-height:50vh;background:#fff;border-radius:18px;touch-action:none"></canvas>
    <div class="ligne"><button class="b gris" id="passe">⏭️ Passer</button><button class="b ok" id="trouve">✅ Trouvé !</button></div>`);
  const cv = Tel.$("#cv"), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const ctx = cv.getContext("2d"); ctx.scale(dpr, dpr); ctx.lineCap = ctx.lineJoin = "round"; ctx.lineWidth = 5; ctx.strokeStyle = "#12141c";
  let enCours = false;
  document.querySelectorAll("#outils [data-c]").forEach(b => b.onclick = () => {
    document.querySelectorAll("#outils [data-c]").forEach(x => x.setAttribute("aria-pressed", x === b));
    if (b.dataset.c === "gomme") { ctx.strokeStyle = "#fff"; ctx.lineWidth = 26; } else { ctx.strokeStyle = b.dataset.c; ctx.lineWidth = 5; }
  });
  Tel.$("#eff").onclick = () => ctx.clearRect(0, 0, cv.width, cv.height);
  const p = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.addEventListener("pointerdown", e => { enCours = true; cv.setPointerCapture(e.pointerId); ctx.beginPath(); ctx.moveTo(...p(e)); ctx.lineTo(...p(e)); ctx.stroke(); });
  cv.addEventListener("pointermove", e => { if (!enCours) return; ctx.lineTo(...p(e)); ctx.stroke(); });
  cv.addEventListener("pointerup", () => enCours = false);
  const ch = Tel.chrono(cfg.duree, s => { Tel.$("#t").textContent = s; if (s <= 5 && s > 0) Tel.son("tic"); }, () => fin(false));
  Tel.$("#trouve").onclick = () => { ch.stop(); fin(true); };
  Tel.$("#passe").onclick = () => { ch.stop(); fin(false); };
  function fin(ok) {
    if (ok) { equipes[tourEq][1]++; Tel.son("victoire"); Tel.vibrer(150); } else { Tel.son("buzz"); Tel.vibrer([200, 80, 200]); }
    Tel.ecran(`${barre()}<div class="pousse"><div style="font-size:5rem">${ok ? "🎉" : "⌛"}</div><p class="doux">Le mot était</p><div class="grand">${Tel.esc(mot)}</div></div>
      <div class="ligne"><button class="b gris" id="reg">⚙️ Réglages</button><button class="b" id="next">Équipe suivante ➜</button></div>`);
    Tel.$("#reg").onclick = accueil;
    Tel.$("#next").onclick = () => { tourEq = (tourEq + 1) % equipes.length; tour(); };
  }
}
accueil();
