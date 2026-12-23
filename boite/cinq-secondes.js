/* Repris d'AniGame (github.com/JK-ASFC/anigame), adapté à LEONE. */
const C = window.CONTENUS;
let joueurs = [], scores = {}, tourDe = 0, objectif = 5;
const question = Tel.pioche(C.cinqSecondes, "cinq");

function accueil() {
  const ed = Tel.editeurJoueurs(2);
  Tel.ecran(`
    <div class="carte vive"><h2>⏱️ 5 secondes chrono</h2><p>Une question tombe, tu as <b>5 secondes</b> pour citer 3 réponses à voix haute. Facile ? Pas sous pression 😅 Les autres jugent si c'est validé.</p></div>
    ${ed.html}
    ${Tel.compteur("obj", "🏆 Points pour gagner", objectif, 3, 15)}
    <button class="b xl" id="go">C'est parti !</button>`);
  Tel.lierCompteurs((id, v) => objectif = v);
  Tel.$("#go").onclick = () => { const j = ed.lire(); if (!j) return; joueurs = j; scores = Object.fromEntries(j.map(n => [n, 0])); tourDe = 0; Tel.ecranAllume(); tour(); };
}

const barre = () => `<div class="score-bar">${joueurs.map((n, i) => `<span class="${i === tourDe ? "actif" : ""}">${Tel.esc(n)} · ${scores[n]}</span>`).join("")}</div>`;

function tour() {
  const n = joueurs[tourDe];
  Tel.ecran(`${barre()}<div class="pousse"><p class="doux">Au tour de</p><div class="grand">${Tel.esc(n)}</div></div>
    <button class="b xl" id="pret">🎬 Je suis prêt·e !</button>`);
  Tel.$("#pret").onclick = () => {
    const q = question();
    Tel.ecran(`<div class="carte vive centre"><div class="moyen">${Tel.esc(q)}</div></div>
      <div class="pousse"><div class="anneau" id="ann"><div id="t">5</div></div></div>`);
    Tel.son("bip");
    const t0 = Date.now(), D = 5000;
    const anim = () => {
      const r = Math.max(0, D - (Date.now() - t0));
      Tel.$("#ann").style.setProperty("--p", r / D); Tel.$("#t").textContent = Math.ceil(r / 1000);
      if (r > 0) requestAnimationFrame(anim); else fin(q);
    };
    let derniere = 5; const tics = setInterval(() => { const r = Math.ceil((D - (Date.now() - t0)) / 1000); if (r !== derniere && r > 0) { derniere = r; Tel.son("tic"); } if (r <= 0) clearInterval(tics); }, 100);
    requestAnimationFrame(anim);
  };
}

function fin(q) {
  Tel.son("buzz"); Tel.vibrer([200, 80, 200]);
  Tel.ecran(`<div class="carte centre"><p class="doux">${Tel.esc(q)}</p><div class="moyen">Temps écoulé !</div><p>Le groupe valide ?</p></div>
    <div class="ligne"><button class="b xl ko" id="non">❌ Raté</button><button class="b xl ok" id="oui">✅ Validé</button></div>`);
  const suite = ok => {
    const n = joueurs[tourDe];
    if (ok) { scores[n]++; Tel.son("ok"); }
    if (scores[n] >= objectif) return victoire(n);
    tourDe = (tourDe + 1) % joueurs.length; tour();
  };
  Tel.$("#oui").onclick = () => suite(true); Tel.$("#non").onclick = () => suite(false);
}

function victoire(n) {
  Tel.son("victoire"); Tel.vibrer([100, 50, 100, 50, 300]);
  Tel.ecran(`<div class="pousse"><div style="font-size:6rem">🏆</div><div class="grand">${Tel.esc(n)}</div><p class="moyen">gagne la partie !</p></div>
    <ul class="liste-resultats">${[...joueurs].sort((a, b) => scores[b] - scores[a]).map(j => `<li><span>${Tel.esc(j)}</span><span>${scores[j]} pts</span></li>`).join("")}</ul>
    <div class="ligne"><button class="b gris" id="reg">⚙️ Joueurs</button><button class="b" id="encore">🔁 Revanche</button></div>`);
  Tel.$("#reg").onclick = accueil;
  Tel.$("#encore").onclick = () => { joueurs.forEach(j => scores[j] = 0); tourDe = 0; tour(); };
}
accueil();
