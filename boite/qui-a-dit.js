/* LEONE · Boîte à Jeux — 💬 Qui a dit ça ? Des citations célèbres, 4 réponses possibles. */
const Q = [
  ["Je pense, donc je suis.", "René Descartes", ["Victor Hugo", "Napoléon", "Voltaire"]],
  ["Impossible n'est pas français.", "Napoléon", ["Charles de Gaulle", "Molière", "Jules César"]],
  ["La vie, c'est comme une bicyclette, il faut avancer pour ne pas perdre l'équilibre.", "Albert Einstein", ["Isaac Newton", "Marie Curie", "Thomas Edison"]],
  ["Je suis ton père.", "Dark Vador", ["Darth Maul", "Yoda", "Obi-Wan Kenobi"]],
  ["Vers l'infini et au-delà !", "Buzz l'Éclair", ["Woody", "Rémy (Ratatouille)", "Wall-E"]],
  ["Hakuna Matata !", "Timon et Pumbaa", ["Simba", "Rafiki", "Scar"]],
  ["Un grand pouvoir implique de grandes responsabilités.", "Oncle Ben (Spider-Man)", ["Tony Stark", "Dumbledore", "Professeur Xavier"]],
  ["I have a dream.", "Martin Luther King", ["Nelson Mandela", "Barack Obama", "Gandhi"]],
  ["Sois le changement que tu veux voir dans le monde.", "Gandhi", ["Le Dalaï-Lama", "Mère Teresa", "Martin Luther King"]],
  ["C'est un petit pas pour l'homme, un bond de géant pour l'humanité.", "Neil Armstrong", ["Youri Gagarine", "Thomas Pesquet", "Buzz Aldrin"]],
  ["L'essentiel est invisible pour les yeux.", "Le Petit Prince (Saint-Exupéry)", ["Jules Verne", "La Fontaine", "Victor Hugo"]],
  ["Houston, nous avons un problème.", "Apollo 13", ["Star Wars", "Interstellar", "Gravity"]],
  ["Je reviendrai.", "Terminator", ["Rambo", "Rocky", "Robocop"]],
  ["Mon précieux…", "Gollum", ["Gandalf", "Bilbon", "Sauron"]],
  ["Winter is coming.", "Ned Stark", ["Jon Snow", "Tyrion Lannister", "Daenerys"]],
  ["On n'est pas bien là ? Paisibles, à la fraîche…", "Les Bronzés font du ski", ["Astérix et Obélix", "La Cité de la peur", "Les Visiteurs"]],
  ["Ils sont fous, ces Romains !", "Obélix", ["Astérix", "Panoramix", "Idéfix"]],
  ["Okay ?", "Jean-Claude Van Damme", ["Arnold Schwarzenegger", "Sylvester Stallone", "Chuck Norris"]],
  ["Le cœur a ses raisons que la raison ne connaît point.", "Blaise Pascal", ["Victor Hugo", "Rousseau", "Montaigne"]],
  ["Rien ne se perd, rien ne se crée, tout se transforme.", "Lavoisier", ["Pasteur", "Newton", "Darwin"]],
  ["Ce n'est pas un bug, c'est une fonctionnalité.", "Tous les informaticiens", ["Steve Jobs", "Bill Gates", "Mark Zuckerberg"]],
  ["Just do it.", "Nike", ["Adidas", "Apple", "Coca-Cola"]],
  ["Il était une fois…", "Les contes de fées", ["Les journaux télévisés", "Les recettes de cuisine", "Les modes d'emploi"]],
  ["Libérée, délivrée !", "Elsa (La Reine des neiges)", ["Raiponce", "Vaiana", "Ariel"]],
  ["Avengers, rassemblement !", "Captain America", ["Iron Man", "Thor", "Nick Fury"]],
  ["Je s'appelle Groot.", "Groot", ["Rocket", "Drax", "Star-Lord"]],
  ["Expecto Patronum !", "Harry Potter", ["Hermione Granger", "Voldemort", "Hagrid"]],
  ["Le temps, c'est de l'argent.", "Benjamin Franklin", ["Warren Buffett", "Picsou", "Bill Gates"]],
  ["Qui vivra verra.", "Un proverbe français", ["Molière", "Napoléon", "Louis XIV"]]
];
let partie;
function accueil() {
  Tel.ecran(`<div class="pousse"><div class="grand">💬 Qui a dit ça ?</div><p class="doux centre">10 citations, 4 réponses : vise le sans-faute !</p><button class="b xl" id="go">▶️ Jouer</button></div>`);
  Tel.$("#go").onclick = () => { partie = { q: Tel.melanger(Q).slice(0, 10), i: 0, pts: 0 }; question(); };
}
function question() {
  const [cit, bon, faux] = partie.q[partie.i], rep = Tel.melanger([bon, ...faux]);
  Tel.ecran(`<p class="centre doux">Question ${partie.i + 1} / 10 · ${partie.pts} pt(s)</p>
    <div class="carte vive pousse"><div class="moyen">« ${Tel.esc(cit)} »</div></div>
    ${rep.map((r, k) => `<button class="b gris" data-r="${k}">${Tel.esc(r)}</button>`).join("")}`);
  document.querySelectorAll("[data-r]").forEach((b) => b.onclick = () => {
    const ok = rep[+b.dataset.r] === bon;
    document.querySelectorAll("[data-r]").forEach((x) => { x.disabled = true; if (rep[+x.dataset.r] === bon) x.classList.replace("gris", "ok"); });
    if (!ok) b.classList.replace("gris", "ko"); else partie.pts++;
    Tel.son(ok ? "ok" : "ko"); Tel.vibrer(ok ? 40 : [80, 40, 80]);
    setTimeout(() => { partie.i++; partie.i < 10 ? question() : fin(); }, 1300);
  });
}
function fin() {
  Tel.son("victoire");
  const msg = partie.pts === 10 ? "🏆 Sans-faute !" : partie.pts >= 7 ? "🎉 Très fort !" : partie.pts >= 4 ? "👍 Pas mal !" : "📚 À réviser…";
  Tel.ecran(`<div class="pousse"><div class="grand">${partie.pts} / 10</div><p class="moyen">${msg}</p><button class="b xl" id="go">🔁 Rejouer</button></div>`);
  Tel.$("#go").onclick = accueil;
}
accueil();
