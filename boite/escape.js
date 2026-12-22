/* LEONE · Boîte à Jeux — 🔓 Escape game : la salle ciné. 6 énigmes, 30 minutes, un indice par énigme (−2 min). */
const ENIGMES = [
  { t: "🎬 La boîte de DVD", q: "Sur la boîte, un post-it : « Je suis le nombre de lettres du mot CINEMA, multiplié par le nombre de lettres du mot LEONE. »", r: ["30", "trente"],
    i: "CINEMA a 6 lettres, LEONE en a 5." },
  { t: "🍿 Le seau de pop-corn", q: "Au fond du seau : « Je commence la nuit et je termine le matin. Qui suis-je ? »", r: ["n", "la lettre n"],
    i: "Regarde les mots « nuit » et « matin »… lettre par lettre." },
  { t: "📺 L'écran", q: "L'écran affiche : 2 – 4 – 8 – 16 – ? Quel est le nombre suivant ?", r: ["32", "trente-deux", "trente deux"],
    i: "Chaque nombre est le double du précédent." },
  { t: "🎞️ L'affiche", q: "Une affiche est accrochée à l'envers. On y lit : « ENOEL ». Remets le mot à l'endroit.", r: ["leone"],
    i: "Lis le mot de droite à gauche : c'est le nom de la résidence !" },
  { t: "🔊 L'enceinte", q: "Sous l'enceinte : « Plus on m'enlève de terre, plus je deviens grand. Qui suis-je ? »", r: ["un trou", "trou"],
    i: "Pense à quelqu'un qui creuse avec une pelle." },
  { t: "🔐 Le cadenas final", q: "Le cadenas a 4 chiffres. Les bonnes réponses des énigmes 1 et 3 forment le code (dans l'ordre).", r: ["3032"],
    i: "Énigme 1 = 30, énigme 3 = 32." }
];
const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 -]/g, "").replace(/\s+/g, " ").trim();
let jeu;
function accueil() {
  Tel.ecran(`<div class="pousse"><div class="grand">🔓</div><h2 class="centre">La salle ciné</h2>
    <div class="carte"><p>La porte de la salle ciné s'est refermée derrière vous… et le film commence dans <b>30 minutes</b> ! Fouillez la salle : chaque objet cache une énigme.</p>
    <p class="doux">Un indice par énigme si vous bloquez : il coûte 2 minutes.</p></div>
    <button class="b xl" id="go">🚪 Entrer dans la salle</button></div>`);
  Tel.$("#go").onclick = () => { jeu = { i: 0, fin: Date.now() + 30 * 60e3, debut: Date.now(), indices: 0 }; Tel.ecranAllume(); enigme(); };
}
let tic = 0;
function enigme(msg) {
  const e = ENIGMES[jeu.i];
  Tel.ecran(`<div class="ligne"><p class="doux" style="margin:0">Énigme ${jeu.i + 1} / ${ENIGMES.length}</p><p id="chr" style="margin:0;text-align:right;font-weight:800"></p></div>
    <div class="carte vive"><h2>${e.t}</h2><p class="moyen" style="font-size:1.25rem;text-align:left">${Tel.esc(e.q)}</p></div>
    ${msg ? `<p class="centre" style="font-weight:800">${msg}</p>` : ""}
    <label class="champ"><span>Votre réponse</span><input type="text" id="rep" autocomplete="off" autocapitalize="off"></label>
    <button class="b xl" id="ok">✅ Valider</button><button class="b gris" id="ind">💡 Indice (−2 min)</button>`);
  const inp = Tel.$("#rep"); inp.focus();
  const valider = () => {
    if (e.r.some((r) => norm(r) === norm(inp.value))) {
      Tel.son("ok"); Tel.vibrer(60); jeu.i++;
      if (jeu.i >= ENIGMES.length) return victoire();
      return enigme("✅ Bravo ! Objet suivant…");
    }
    Tel.son("ko"); Tel.vibrer([80, 40, 80]); inp.value = ""; inp.placeholder = "Raté, essaie encore"; inp.focus();
  };
  Tel.$("#ok").onclick = valider;
  inp.onkeydown = (ev) => { if (ev.key === "Enter") valider(); };
  Tel.$("#ind").onclick = () => { jeu.fin -= 2 * 60e3; jeu.indices++; enigme(`💡 ${Tel.esc(e.i)}`); };
  clearInterval(tic);
  const maj = () => {
    const r = Math.max(0, jeu.fin - Date.now()), m = Math.floor(r / 60e3), s = Math.floor((r % 60e3) / 1000);
    const el = Tel.$("#chr"); if (el) el.textContent = `⏱️ ${m}:${String(s).padStart(2, "0")}`;
    if (!r) { clearInterval(tic); defaite(); }
  };
  maj(); tic = setInterval(maj, 1000);
}
function victoire() {
  clearInterval(tic); Tel.son("victoire"); Tel.vibrer([100, 50, 100, 50, 300]);
  const d = Math.round((Date.now() - jeu.debut) / 1000);
  Tel.ecran(`<div class="pousse"><div class="grand">🎉 Évadés !</div><p class="moyen">${Math.floor(d / 60)} min ${d % 60} s</p>
    <p class="doux">${jeu.indices} indice(s) utilisé(s). Le film peut commencer : bonne séance ! 🍿</p><button class="b xl" id="go">🔁 Rejouer</button></div>`);
  Tel.$("#go").onclick = accueil;
}
function defaite() {
  Tel.son("buzz");
  Tel.ecran(`<div class="pousse"><div class="grand">⏰ Trop tard…</div><p class="moyen">Le film a commencé sans vous !</p><button class="b xl" id="go">🔁 Réessayer</button></div>`);
  Tel.$("#go").onclick = accueil;
}
accueil();
