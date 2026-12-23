/* Repris d'AniGame (github.com/JK-ASFC/anigame), adapté à LEONE. */
const C = window.CONTENUS;
const piocheCarte = Tel.pioche(C.motsInterdits, "interdits");
let equipes = [["Équipe A", 0], ["Équipe B", 0]], tourEq = 0, duree = 60;

function accueil() {
  Tel.ecran(`
    <div class="carte vive"><h2>🚫 Mots interdits</h2><p>Fais deviner un maximum de mots à ton équipe en 1 minute… sans jamais dire les mots interdits ! Une équipe adverse tient le téléphone pour surveiller.</p></div>
    <div class="ligne"><input type="text" id="e1" value="${Tel.esc(equipes[0][0])}"><input type="text" id="e2" value="${Tel.esc(equipes[1][0])}"></div>
    <div class="champ"><span>⏱️ Durée d'une manche</span>${Tel.puces("du", ["45 s", "60 s", "90 s"], duree + " s")}</div>
    <button class="b xl" id="go">C'est parti !</button>`);
  Tel.lierPuces("du", v => duree = parseInt(v));
  Tel.$("#go").onclick = () => { equipes = [[Tel.$("#e1").value || "Équipe A", 0], [Tel.$("#e2").value || "Équipe B", 0]]; tourEq = 0; Tel.ecranAllume(); avant(); };
}

const barre = () => `<div class="score-bar">${equipes.map((e, i) => `<span class="${i === tourEq ? "actif" : ""}">${Tel.esc(e[0])} · ${e[1]}</span>`).join("")}</div>`;

function avant() {
  Tel.ecran(`${barre()}<div class="pousse"><p class="doux">Au tour de</p><div class="grand">${Tel.esc(equipes[tourEq][0])}</div>
    <p class="doux centre">Un joueur ou une joueuse fait deviner. Une personne de l'autre équipe regarde l'écran et appuie sur 🚫 si un mot interdit est prononcé.</p></div>
    <button class="b xl" id="go">🎬 Lancer la manche</button>`);
  Tel.$("#go").onclick = () => Tel.troisDeuxUn(Tel.$("#jeu"), manche);
}

function manche() {
  let pts = 0, carte = piocheCarte(); const log = [];
  Tel.ecran(`<div style="display:flex;justify-content:space-between;font-weight:800"><span id="t" style="font-family:var(--title);font-size:1.6rem">${duree}</span><span id="p" style="font-size:1.3rem">⭐ 0</span></div>
    <div class="carte vive centre" style="--c:#2f8df5"><div class="grand" id="mot"></div></div>
    <div class="carte" style="border:2px solid var(--ko)"><p class="doux" style="margin:0 0 .4rem">🚫 Interdit de dire :</p><div id="int" style="display:grid;gap:.35rem;font-weight:800;font-size:1.3rem"></div></div>
    <div class="ligne"><button class="b ko" id="faute">🚫 Interdit !</button><button class="b gris" id="passe">⏭️</button></div>
    <button class="b xl ok" id="ok">✅ Trouvé !</button>`);
  const affiche = () => { Tel.$("#mot").textContent = carte[0]; Tel.$("#int").innerHTML = carte[1].map(m => `<div>✖ ${Tel.esc(m)}</div>`).join(""); Tel.$("#p").textContent = "⭐ " + pts; };
  const suite = (res) => { log.push([carte[0], res]); carte = piocheCarte(); affiche(); };
  affiche();
  Tel.$("#ok").onclick = () => { pts++; Tel.son("ok"); Tel.vibrer(40); suite("✅"); };
  Tel.$("#faute").onclick = () => { pts--; Tel.son("ko"); Tel.vibrer([60, 40, 60]); suite("🚫"); };
  Tel.$("#passe").onclick = () => { Tel.son("tic"); suite("⏭️"); };
  Tel.chrono(duree, s => { Tel.$("#t").textContent = s; if (s <= 5 && s > 0) Tel.son("tic"); }, () => {
    Tel.son("buzz"); Tel.vibrer([300, 100, 300]);
    equipes[tourEq][1] += pts;
    Tel.ecran(`<div class="carte vive centre"><p>Fin de la manche</p><div class="grand">${pts > 0 ? "+" : ""}${pts}</div><p>pour ${Tel.esc(equipes[tourEq][0])}</p></div>
      <ul class="liste-resultats">${log.map(l => `<li><span>${Tel.esc(l[0])}</span><span>${l[1]}</span></li>`).join("")}</ul>
      ${barre()}
      <div class="ligne"><button class="b gris" id="reg">⚙️ Réglages</button><button class="b" id="next">Équipe suivante ➜</button></div>`);
    Tel.$("#reg").onclick = accueil;
    Tel.$("#next").onclick = () => { tourEq = (tourEq + 1) % equipes.length; avant(); };
  });
}
accueil();
