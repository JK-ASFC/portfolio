/* Repris d'AniGame (github.com/JK-ASFC/anigame), adapté à LEONE. */
let joueurs = [], essais = {}, tourDe = 0, essai = 0;
const NB = 3;
function accueil() {
  const ed = Tel.editeurJoueurs(1);
  Tel.ecran(`<div class="carte vive"><h2>⚡ Réflexes</h2><p>Attends le <b>vert</b>, puis touche l'écran le plus vite possible. 3 essais chacun : le meilleur temps moyen gagne !</p></div>
    ${ed.html}<button class="b xl" id="go">C'est parti !</button>`);
  Tel.$("#go").onclick = () => { const j = ed.lire(1); if (!j) return; joueurs = j; essais = Object.fromEntries(j.map(n => [n, []])); tourDe = 0; essai = 0; Tel.ecranAllume(); pret(); };
}
function pret() {
  const n = joueurs[tourDe];
  Tel.ecran(`<div class="pousse"><p class="doux">Au tour de</p><div class="grand">${Tel.esc(n)}</div><p class="doux">Essai ${essai + 1} / ${NB}</p></div><button class="b xl" id="go">👆 Je suis prêt·e</button>`);
  Tel.$("#go").onclick = attente;
}
function zone(coul, html) { return `<button id="z" style="flex:1;border:0;border-radius:24px;background:${coul};color:#111;font:700 clamp(1.6rem,8vw,3rem) var(--title);min-height:60vh;touch-action:manipulation">${html}</button>`; }
function attente() {
  Tel.ecran(zone("#ff4d4d", "Attends…"));
  let vert = false, t0 = 0;
  const id = setTimeout(() => { vert = true; t0 = performance.now(); Tel.$("#z").style.background = "#33c26b"; Tel.$("#z").textContent = "TOUCHE !"; Tel.vibrer(40); }, 1500 + Math.random() * 3500);
  Tel.$("#z").onpointerdown = () => {
    if (!vert) { clearTimeout(id); Tel.son("buzz"); Tel.vibrer([150, 60, 150]); Tel.ecran(`<div class="pousse"><div style="font-size:4rem">🚫</div><div class="moyen">Faux départ !</div><p class="doux">On recommence cet essai.</p></div><button class="b xl" id="go">🔁 Réessayer</button>`); Tel.$("#go").onclick = attente; return; }
    const ms = Math.round(performance.now() - t0); Tel.son("ok");
    essais[joueurs[tourDe]].push(ms); essai++;
    Tel.ecran(`<div class="pousse"><div class="grand">${ms} ms</div><p class="doux">${ms < 250 ? "🚀 Fusée !" : ms < 350 ? "⚡ Rapide !" : "🐢 Tu peux mieux faire !"}</p></div><button class="b xl" id="go">➡️ Suite</button>`);
    Tel.$("#go").onclick = () => { if (essai >= NB) { essai = 0; tourDe++; } if (tourDe >= joueurs.length) return resultats(); pret(); };
  };
}
function resultats() {
  const moy = n => Math.round(essais[n].reduce((a, b) => a + b, 0) / essais[n].length);
  const tri = [...joueurs].sort((a, b) => moy(a) - moy(b)); Tel.son("victoire");
  Tel.ecran(`<div class="pousse"><div style="font-size:5rem">🏆</div><div class="grand">${Tel.esc(tri[0])}</div><p class="moyen">${moy(tri[0])} ms</p></div>
    <ul class="liste-resultats">${tri.map(n => `<li><span>${Tel.esc(n)}</span><span>${moy(n)} ms (meilleur ${Math.min(...essais[n])})</span></li>`).join("")}</ul>
    <div class="ligne"><button class="b gris" id="reg">⚙️ Joueurs</button><button class="b" id="encore">🔁 Revanche</button></div>`);
  Tel.$("#reg").onclick = accueil; Tel.$("#encore").onclick = () => { joueurs.forEach(n => essais[n] = []); tourDe = 0; essai = 0; pret(); };
}
accueil();
