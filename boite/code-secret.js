/* Repris d'AniGame (github.com/JK-ASFC/anigame), adapté à LEONE. */
const COUL = ["🔴", "🟠", "🟡", "🟢", "🔵", "🟣"];
let code = [], essais = [], courant = [], repet = false, max = 10;
function accueil() {
  Tel.ecran(`<div class="carte vive"><h2>🔐 Code secret</h2><p>Le téléphone cache un code de <b>4 couleurs</b>. Trouve-le en 10 essais grâce aux indices : 🟢 bien placé, 🟡 mal placé.</p></div>
    ${Tel.puces("niv", ["Facile (couleurs différentes)", "Difficile (répétitions possibles)"], "Facile (couleurs différentes)")}
    <button class="b xl" id="go">C'est parti !</button>`);
  Tel.lierPuces("niv", v => repet = v.startsWith("Difficile"));
  Tel.$("#go").onclick = nouvelle;
}
function nouvelle() {
  code = repet ? Array.from({ length: 4 }, () => Tel.hasard(COUL)) : Tel.melanger(COUL).slice(0, 4);
  essais = []; courant = []; Tel.ecranAllume(); rendu();
}
function indices(p) {
  let bien = 0; const rc = [], rp = [];
  p.forEach((c, i) => c === code[i] ? bien++ : (rc.push(code[i]), rp.push(c)));
  let mal = 0; rp.forEach(c => { const k = rc.indexOf(c); if (k >= 0) { mal++; rc.splice(k, 1); } });
  return { bien, mal };
}
function rendu() {
  const lignes = essais.map((e, i) => `<li><span>${i + 1}. ${e.p.join(" ")}</span><span>${"🟢".repeat(e.bien)}${"🟡".repeat(e.mal)}${e.bien + e.mal === 0 ? "—" : ""}</span></li>`).join("");
  Tel.ecran(`<p class="doux centre">Essai ${essais.length + 1} / ${max}</p>
    <ul class="liste-resultats">${lignes}</ul>
    <div class="carte centre" style="font-size:2.6rem;letter-spacing:.3rem;min-height:4.5rem">${courant.join(" ") || "<span class='doux' style='font-size:1rem'>Choisis 4 couleurs</span>"}</div>
    <div class="ligne" style="flex-wrap:wrap">${COUL.map(c => `<button class="b gris" data-c="${c}" style="font-size:2rem;padding:.6rem;flex:1 1 28%">${c}</button>`).join("")}</div>
    <div class="ligne"><button class="b gris" id="eff">⌫ Effacer</button><button class="b" id="val" ${courant.length < 4 ? "disabled" : ""}>✅ Valider</button></div>`);
  document.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { if (courant.length < 4) { courant.push(b.dataset.c); Tel.son("tic"); rendu(); } });
  Tel.$("#eff").onclick = () => { courant.pop(); rendu(); };
  Tel.$("#val").onclick = () => {
    const r = indices(courant); essais.push({ p: courant, ...r }); courant = [];
    if (r.bien === 4) return fin(true);
    if (essais.length >= max) return fin(false);
    Tel.son(r.bien ? "ok" : "tic"); rendu();
  };
}
function fin(ok) {
  Tel.son(ok ? "victoire" : "buzz"); Tel.vibrer(ok ? [100, 50, 300] : [300]);
  Tel.ecran(`<div class="pousse"><div style="font-size:5rem">${ok ? "🔓" : "🔒"}</div><div class="moyen">${ok ? `Trouvé en ${essais.length} essai${essais.length > 1 ? "s" : ""} !` : "Raté…"}</div>
    <p class="doux">Le code était</p><div style="font-size:2.6rem;letter-spacing:.3rem">${code.join(" ")}</div></div>
    <div class="ligne"><button class="b gris" id="reg">⚙️ Niveau</button><button class="b" id="encore">🔁 Nouveau code</button></div>`);
  Tel.$("#reg").onclick = accueil; Tel.$("#encore").onclick = nouvelle;
}
accueil();
