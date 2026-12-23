/* Repris d'AniGame (github.com/JK-ASFC/anigame), adapté à LEONE. */
/* Moteur des jeux de cartes sur téléphone (contenus dans data/cartes-tel.js) */
const cle = new URLSearchParams(location.search).get("jeu") || "mimes";
const J = window.CARTES_TEL[cle] || window.CARTES_TEL.mimes;
document.title = J.titre + " · LEONE";
document.body.style.setProperty("--c", J.couleur);
Tel.$("#titre").textContent = J.emoji + " " + J.titre;
Tel.$("#dlgTitre").textContent = J.emoji + " Règles";
Tel.$("#dlgAge").textContent = J.age || "";
Tel.$("#dlgRegles").innerHTML = J.regles.map(r => `<li>${Tel.esc(r)}</li>`).join("");

const tirer = J.combinaisons
  ? (() => { const p = Tel.pioche(J.combinaisons.phrases, cle), e = Tel.pioche(J.combinaisons.emotions, cle + ".e"); return () => [p(), e()]; })()
  : Tel.pioche(J.cartes, cle);
const texte = c => Array.isArray(c) ? c[0] : c;
let nb = 0;

function accueil() {
  const base = `<div class="carte vive"><h2>${J.emoji} ${Tel.esc(J.titre)}</h2><p>${Tel.esc(J.intro)}</p></div>`;
  if (J.mode === "chrono" && cle !== "histoire") {
    let n = 2;
    Tel.ecran(`${base}${Tel.compteur("nbEq", "👥 Équipes", 2, 2, 6)}${Tel.compteur("duree", "⏱️ Secondes par tour", J.duree, 15, 180)}
      <button class="b xl" id="go">C'est parti !</button><button class="b gris" data-regles>📖 Règles</button>`);
    Tel.lierCompteurs(() => {});
    Tel.$("#go").onclick = () => {
      n = +Tel.$("#nbEq").textContent; J.duree = +Tel.$("#duree").textContent;
      equipes = Array.from({ length: n }, (_, i) => ({ nom: "Équipe " + (i + 1), pts: 0 })); tourEq = 0; Tel.ecranAllume(); avantTour();
    };
  } else if (cle === "histoire") {
    const ed = Tel.editeurJoueurs(2);
    Tel.ecran(`${base}${ed.html}<button class="b xl" id="go">C'est parti !</button>`);
    Tel.$("#go").onclick = () => { const j = ed.lire(); if (!j) return; equipes = j.map(n => ({ nom: n, pts: 0 })); tourEq = 0; Tel.ecranAllume(); avantTour(); };
  } else {
    Tel.ecran(`${base}<button class="b xl" id="go">C'est parti !</button><button class="b gris" data-regles>📖 Règles</button>`);
    Tel.$("#go").onclick = () => { Tel.ecranAllume(); carte(); };
  }
}

/* ── Modes « réponse » et « simple » ── */
function carte() {
  const c = tirer(); nb++;
  const secret = !!J.combinaisons;
  const corps = J.combinaisons
    ? `<p class="doux">Phrase</p><div class="moyen">« ${Tel.esc(c[0])} »</div><p class="doux" style="margin-top:1rem">À dire…</p><div class="moyen">${Tel.esc(c[1])}</div>`
    : `<div class="moyen">${Tel.esc(texte(c))}</div>`;
  Tel.ecran(`<p class="doux centre">Carte n° ${nb}</p>
    <div class="pousse"><div class="carte vive centre ${secret ? "secret cache" : ""}" id="c" style="width:100%">${corps}
      <div id="rep" hidden><hr style="border:0;border-top:1px dashed rgba(255,255,255,.25);margin:1rem 0"><p class="doux" style="color:#fff;opacity:.8">Réponse</p><div class="moyen" style="color:#fff">${Array.isArray(c) && !J.combinaisons ? Tel.esc(c[1]) : ""}</div></div></div>
      ${secret ? `<p class="doux centre">👆 Touche la carte pour la voir (cache l'écran aux autres)</p>` : ""}</div>
    ${J.mode === "reponse" ? `<button class="b xl gris" id="voir">👀 Voir la réponse</button>` : ""}
    <button class="b xl" id="suiv">➡️ Carte suivante</button>`);
  if (secret) Tel.$("#c").onclick = () => Tel.$("#c").classList.toggle("cache");
  if (J.mode === "reponse") Tel.$("#voir").onclick = () => { Tel.$("#rep").hidden = false; Tel.son("ok"); Tel.$("#voir").remove(); };
  Tel.$("#suiv").onclick = () => { Tel.son("tic"); carte(); };
}

/* ── Mode « chrono » (équipes) et « histoire » (joueurs) ── */
let equipes = [], tourEq = 0;
const barre = () => `<div class="score-bar">${equipes.map((e, i) => `<span class="${i === tourEq ? "actif" : ""}">${Tel.esc(e.nom)} · ${e.pts}</span>`).join("")}</div>`;

function avantTour() {
  const e = equipes[tourEq];
  const debat = cle === "debats";
  Tel.ecran(`${barre()}<div class="pousse"><p class="doux">${debat ? "Prochain sujet" : "Au tour de"}</p><div class="grand">${debat ? "🎤" : Tel.esc(e.nom)}</div>
    <p class="doux centre">${cle === "mimes" ? "Passe le téléphone au mimeur ou à la mimeuse." : debat ? "Deux orateurs/ices, un pour, un contre." : "Prépare-toi !"}</p></div>
    <button class="b xl" id="pret">🎬 C'est parti !</button><button class="b gris" id="fin">🏁 Terminer</button>`);
  Tel.$("#pret").onclick = () => Tel.troisDeuxUn(Tel.$("#jeu"), debat ? debatTour : jouerTour);
  Tel.$("#fin").onclick = resultats;
}

function jouerTour() {
  const e = equipes[tourEq]; let trouve = 0, passe = 0, c = tirer(); const unSeul = cle === "histoire";
  Tel.ecran(`<div class="pousse"><div class="anneau" id="ann"><div id="t">${J.duree}</div></div>
    <div class="carte vive centre" style="width:100%"><div class="moyen" id="mot">${Tel.esc(texte(c))}</div></div></div>
    <div class="ligne"><button class="b xl gris" id="pas">⏭ ${unSeul ? "Raté" : "Passer"}</button><button class="b xl ok" id="ok">✅ ${unSeul ? "Placé !" : "Trouvé"}</button></div>`);
  const D = J.duree * 1000, t0 = Date.now(); let fini = false, dernier = J.duree;
  const finTour = () => { if (fini) return; fini = true; Tel.son("buzz"); Tel.vibrer([200, 80, 200]); e.pts += trouve;
    Tel.ecran(`${barre()}<div class="pousse"><div style="font-size:4rem">⏰</div><div class="moyen">${Tel.esc(e.nom)}</div><div class="grand">+${trouve}</div><p class="doux">${passe} passé${passe > 1 ? "s" : ""}</p></div>
      <button class="b xl" id="suite">➡️ ${Tel.esc(equipes[(tourEq + 1) % equipes.length].nom)}</button><button class="b gris" id="fin">🏁 Voir les résultats</button>`);
    tourEq = (tourEq + 1) % equipes.length; Tel.$("#suite").onclick = avantTour; Tel.$("#fin").onclick = resultats; };
  const anim = () => { if (fini) return; const r = Math.max(0, D - (Date.now() - t0)); Tel.$("#ann").style.setProperty("--p", r / D);
    const s = Math.ceil(r / 1000); Tel.$("#t").textContent = s; if (s !== dernier && s <= 5 && s > 0) Tel.son("tic"); dernier = s; if (r > 0) requestAnimationFrame(anim); else finTour(); };
  requestAnimationFrame(anim);
  const suivant = ok => { if (fini) return; ok ? (trouve++, Tel.son("ok"), Tel.vibrer(60)) : (passe++, Tel.son("tic"));
    if (unSeul) return finTour(); c = tirer(); Tel.$("#mot").textContent = texte(c); };
  Tel.$("#ok").onclick = () => suivant(true); Tel.$("#pas").onclick = () => suivant(false);
}

function debatTour() {
  const sujet = tirer();
  const parler = (camp, apres) => {
    Tel.ecran(`<div class="carte vive centre"><p class="doux">Sujet</p><div class="moyen">${Tel.esc(sujet)}</div></div>
      <div class="pousse"><div class="grand">${camp}</div><div class="anneau" id="ann"><div id="t">${J.duree}</div></div></div>
      <button class="b gris" id="stop">⏹ Terminer le temps de parole</button>`);
    let fini = false; const D = J.duree * 1000, t0 = Date.now();
    const fin = () => { if (fini) return; fini = true; Tel.son("buzz"); apres(); };
    const anim = () => { if (fini) return; const r = Math.max(0, D - (Date.now() - t0)); Tel.$("#ann").style.setProperty("--p", r / D); Tel.$("#t").textContent = Math.ceil(r / 1000); if (r > 0) requestAnimationFrame(anim); else fin(); };
    requestAnimationFrame(anim); Tel.$("#stop").onclick = fin;
  };
  parler("👍 POUR", () => parler("👎 CONTRE", () => {
    Tel.ecran(`<div class="carte vive centre"><div class="moyen">${Tel.esc(sujet)}</div></div>
      <div class="pousse"><div style="font-size:4rem">🗳️</div><div class="moyen">Le groupe vote !</div><p class="doux centre">Qui a été le plus convaincant ? Main levée pour POUR, puis pour CONTRE.</p></div>
      <button class="b xl" id="suite">🎤 Sujet suivant</button>`);
    Tel.$("#suite").onclick = avantTour;
  }));
}

function resultats() {
  Tel.son("victoire");
  const tri = [...equipes].sort((a, b) => b.pts - a.pts);
  Tel.ecran(`<div class="pousse"><div style="font-size:5rem">🏆</div><div class="grand">${Tel.esc(tri[0].nom)}</div></div>
    <ul class="liste-resultats">${tri.map(e => `<li><span>${Tel.esc(e.nom)}</span><span>${e.pts} pts</span></li>`).join("")}</ul>
    <div class="ligne"><button class="b gris" id="reg">⚙️ Réglages</button><button class="b" id="encore">🔁 Rejouer</button></div>`);
  Tel.$("#reg").onclick = accueil;
  Tel.$("#encore").onclick = () => { equipes.forEach(e => e.pts = 0); tourEq = 0; avantTour(); };
}
if (cle === "debats") J.mode = "chrono";
accueil();
