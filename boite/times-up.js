/* LEONE · Boîte à Jeux — ⏳ Time's Up : 3 manches (décrire, un mot, mime) avec les mêmes cartes. */
const CARTES = [
  "Harry Potter", "Spider-Man", "La tour Eiffel", "Beyoncé", "Napoléon", "Shrek", "Le Stade de France", "Kylian Mbappé", "Pikachu", "Mario",
  "Une baguette", "Le métro", "Une machine à laver", "Le Père Noël", "Batman", "Taylor Swift", "Astérix", "Zinédine Zidane", "Une girafe", "Un parapluie",
  "Le Titanic", "Michael Jackson", "La Joconde", "Un selfie", "Un dentiste", "Les Jeux olympiques", "Une raclette", "Le Roi Lion", "Dark Vador", "Un vampire",
  "Une trottinette", "Le marché aux puces", "Rihanna", "Cristiano Ronaldo", "Un pingouin", "Le Louvre", "Une pizza", "Elsa (La Reine des neiges)", "Un pompier", "Un DJ",
  "Une imprimante", "Netflix", "Un astronaute", "Un croissant", "Les Minions", "Usain Bolt", "Un karaoké", "Le Petit Prince", "Un ninja", "Un panda",
  "La Seine", "Un sapin de Noël", "Un téléphone", "Un dinosaure", "Albert Einstein", "Mickey", "Une licorne", "Un fantôme", "Le Loup-Garou", "Un professeur",
  "Lionel Messi", "Aya Nakamura", "Un chef cuisinier", "Un robot", "Une montgolfière", "Les Avengers", "Un pirate", "Une sirène", "Un vélo", "Un escalator"
];
if (window.FRONT_MOTS) ["⭐ Personnalités", "🎬 Films & séries", "🍥 Mangas & dessins animés", "🧚 Contes & légendes", "🎒 Objets", "🐾 Animaux", "📍 Lieux", "💼 Métiers", "🍕 Bouffe", "⚽ Sports & loisirs"].forEach(t => FRONT_MOTS[t].split("|").forEach(m => { if (!CARTES.includes(m)) CARTES.push(m); }));
const tirer = Tel.pioche(CARTES, "timesup");
const MANCHES = [["🗣️ Manche 1", "Décris librement (sans dire le mot)"], ["☝️ Manche 2", "Un seul mot !"], ["🙊 Manche 3", "Mime, sans parler !"]];
let jeu;

function accueil() {
  Tel.ecran(`<h2 class="centre">⏳ Time's Up</h2>
    <div class="carte"><label class="champ"><span>Équipe 1</span><input type="text" id="e1" value="Les Lions" maxlength="20"></label>
    <label class="champ" style="margin-top:.6rem"><span>Équipe 2</span><input type="text" id="e2" value="Les Tigres" maxlength="20"></label></div>
    ${Tel.compteur("nb", "Cartes", 30, 10, 60)}${Tel.compteur("sec", "Secondes par tour", 30, 20, 60)}
    <button class="b xl" id="go">▶️ C'est parti</button>`);
  Tel.lierCompteurs();
  Tel.$("#go").onclick = () => {
    const n = +Tel.$("#nb").textContent;
    jeu = { eq: [Tel.$("#e1").value.trim() || "Équipe 1", Tel.$("#e2").value.trim() || "Équipe 2"], sec: +Tel.$("#sec").textContent,
      cartes: Array.from({ length: n }, tirer), manche: 0, tour: 0, score: [[0, 0, 0], [0, 0, 0]] };
    debutManche();
  };
}
function debutManche() {
  jeu.pile = Tel.melanger(jeu.cartes);
  const [t, d] = MANCHES[jeu.manche];
  Tel.ecran(`<div class="pousse"><div class="grand">${t}</div><p class="moyen">${d}</p><p class="doux">${jeu.cartes.length} cartes</p>
    <button class="b xl" id="go">À ${Tel.esc(jeu.eq[jeu.tour % 2])} de jouer</button></div>`);
  Tel.$("#go").onclick = tour;
}
function tour() {
  const e = jeu.tour % 2;
  let carte = jeu.pile.pop(), passees = [];
  Tel.ecranAllume();
  Tel.troisDeuxUn(Tel.$("#jeu"), () => {
    Tel.ecran(`<p class="centre doux">${Tel.esc(jeu.eq[e])} · ${MANCHES[jeu.manche][1]}</p><div class="grand" id="t">${jeu.sec}</div>
      <div class="carte vive pousse"><div class="moyen" id="mot">${Tel.esc(carte)}</div></div>
      <div class="ligne"><button class="b ko" id="pass">⏭️ Passer</button><button class="b ok" id="ok">✅ Trouvé</button></div>`);
    const fin = () => { if (carte) jeu.pile.unshift(carte); jeu.pile.unshift(...passees); Tel.son("buzz"); Tel.vibrer([200, 80, 200]); bilan(); };
    const ch = Tel.chrono(jeu.sec, (r) => { Tel.$("#t").textContent = r; if (r <= 5 && r > 0) Tel.son("tic"); }, fin);
    const suivante = () => {
      carte = jeu.pile.pop();
      if (!carte && passees.length) { jeu.pile = Tel.melanger(passees); passees = []; carte = jeu.pile.pop(); }
      if (!carte) { ch.stop(); Tel.son("victoire"); return bilan(); }
      Tel.$("#mot").textContent = carte;
    };
    Tel.$("#ok").onclick = () => { jeu.score[e][jeu.manche]++; Tel.son("ok"); Tel.vibrer(40); carte = null; suivante(); };
    Tel.$("#pass").onclick = () => { passees.push(carte); carte = null; Tel.son("bip"); suivante(); };
  });
}
function bilan() {
  jeu.tour++;
  const reste = jeu.pile.length, s = jeu.score.map((x) => x[jeu.manche]);
  if (reste) {
    Tel.ecran(`<div class="pousse"><h2>⏰ Temps écoulé !</h2><p class="moyen">${Tel.esc(jeu.eq[0])} ${s[0]} – ${s[1]} ${Tel.esc(jeu.eq[1])}</p>
      <p class="doux">${reste} carte(s) restante(s) dans cette manche</p><button class="b xl" id="go">À ${Tel.esc(jeu.eq[jeu.tour % 2])} de jouer</button></div>`);
    Tel.$("#go").onclick = tour;
    return;
  }
  jeu.manche++;
  if (jeu.manche < 3) {
    Tel.ecran(`<div class="pousse"><h2>🎉 Manche terminée !</h2><p class="moyen">${Tel.esc(jeu.eq[0])} ${s[0]} – ${s[1]} ${Tel.esc(jeu.eq[1])}</p>
      <button class="b xl" id="go">➡️ ${MANCHES[jeu.manche][0]}</button></div>`);
    Tel.$("#go").onclick = debutManche;
    return;
  }
  const tot = jeu.score.map((x) => x.reduce((a, b) => a + b, 0));
  const g = tot[0] === tot[1] ? "Égalité !" : `🏆 ${Tel.esc(jeu.eq[tot[0] > tot[1] ? 0 : 1])} gagne !`;
  Tel.son("victoire");
  Tel.ecran(`<div class="pousse"><div class="grand">${g}</div><p class="moyen">${tot[0]} – ${tot[1]}</p>
    <div class="carte">${MANCHES.map((m, i) => `<p>${m[0]} : ${jeu.score[0][i]} – ${jeu.score[1][i]}</p>`).join("")}</div>
    <button class="b xl" id="go">🔁 Rejouer</button></div>`);
  Tel.$("#go").onclick = accueil;
}
accueil();
