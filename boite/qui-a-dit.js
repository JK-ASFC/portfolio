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
  ["Qui vivra verra.", "Un proverbe français", ["Molière", "Napoléon", "Louis XIV"]],
  ["Je suis venu, j'ai vu, j'ai vaincu.", "Jules César", ["Alexandre le Grand", "Napoléon", "Charlemagne"]],
  ["Toi aussi, mon fils !", "Jules César (selon la tradition)", ["Néron", "Louis XIV", "Marc Antoine"]],
  ["Je sais que je ne sais rien.", "Socrate", ["Platon", "Descartes", "Aristote"]],
  ["Eurêka !", "Archimède", ["Pythagore", "Galilée", "Newton"]],
  ["Paris vaut bien une messe.", "Henri IV (selon la tradition)", ["Louis XIV", "François Ier", "Napoléon"]],
  ["Je vous ai compris !", "Charles de Gaulle", ["Georges Pompidou", "François Mitterrand", "Jacques Chirac"]],
  ["Paris outragé, Paris brisé, Paris martyrisé, mais Paris libéré !", "Charles de Gaulle", ["Jean Moulin", "Winston Churchill", "Victor Hugo"]],
  ["Je n'ai rien à offrir que du sang, du labeur, des larmes et de la sueur.", "Winston Churchill", ["Charles de Gaulle", "Franklin Roosevelt", "Abraham Lincoln"]],
  ["Ich bin ein Berliner.", "John F. Kennedy", ["Ronald Reagan", "Barack Obama", "Winston Churchill"]],
  ["Yes we can.", "Barack Obama", ["Martin Luther King", "Bill Clinton", "Nelson Mandela"]],
  ["L'enfer, c'est les autres.", "Jean-Paul Sartre", ["Albert Camus", "Molière", "Victor Hugo"]],
  ["On ne naît pas femme : on le devient.", "Simone de Beauvoir", ["Simone Veil", "Marie Curie", "George Sand"]],
  ["Il faut cultiver notre jardin.", "Candide (Voltaire)", ["Jean-Jacques Rousseau", "La Fontaine", "Émile Zola"]],
  ["J'accuse…!", "Émile Zola", ["Victor Hugo", "Voltaire", "Honoré de Balzac"]],
  ["La raison du plus fort est toujours la meilleure.", "Jean de La Fontaine", ["Charles Perrault", "Molière", "Ésope"]],
  ["Tout flatteur vit aux dépens de celui qui l'écoute.", "Jean de La Fontaine", ["Voltaire", "Molière", "Jean Racine"]],
  ["Rien ne sert de courir, il faut partir à point.", "Jean de La Fontaine", ["Usain Bolt", "Victor Hugo", "Charles Perrault"]],
  ["Couvrez ce sein que je ne saurais voir.", "Tartuffe (Molière)", ["Cyrano de Bergerac", "Le Cid", "Candide"]],
  ["Que diable allait-il faire dans cette galère ?", "Les Fourberies de Scapin (Molière)", ["Le Cid (Corneille)", "Cyrano de Bergerac", "Les Misérables"]],
  ["C'est un roc ! C'est un pic ! C'est un cap !", "Cyrano de Bergerac", ["Le Cid", "D'Artagnan", "Quasimodo"]],
  ["Va, je ne te hais point.", "Chimène, dans Le Cid", ["Juliette", "Roxane", "Phèdre"]],
  ["Être ou ne pas être, telle est la question.", "Hamlet (Shakespeare)", ["Roméo", "Macbeth", "Cyrano de Bergerac"]],
  ["Un pour tous, tous pour un !", "Les Trois Mousquetaires", ["Robin des Bois", "Les Chevaliers de la Table ronde", "Zorro"]],
  ["Élémentaire, mon cher Watson.", "Sherlock Holmes (dans les adaptations)", ["Hercule Poirot", "Arsène Lupin", "Columbo"]],
  ["S'il vous plaît… dessine-moi un mouton !", "Le Petit Prince", ["Alice", "Pinocchio", "Peter Pan"]],
  ["Que la Force soit avec toi.", "Star Wars", ["Star Trek", "Matrix", "Dune"]],
  ["Fais-le, ou ne le fais pas. Il n'y a pas d'essai.", "Yoda", ["Gandalf", "Dumbledore", "Maître Splinter"]],
  ["Vous ne passerez pas !", "Gandalf", ["Dumbledore", "Merlin", "Saroumane"]],
  ["E.T. téléphone maison.", "E.T. l'extraterrestre", ["Stitch", "Wall-E", "Alien"]],
  ["Je suis le roi du monde !", "Jack, dans Titanic", ["Simba", "Jack Sparrow", "Tony Montana"]],
  ["La vie, c'est comme une boîte de chocolats.", "Forrest Gump", ["Willy Wonka", "Amélie Poulain", "Rocky"]],
  ["Mon nom est Bond. James Bond.", "James Bond", ["OSS 117", "Ethan Hunt", "Jason Bourne"]],
  ["Hasta la vista, baby.", "Terminator", ["Rambo", "John Wick", "Tony Montana"]],
  ["Je vais lui faire une offre qu'il ne pourra pas refuser.", "Don Corleone (Le Parrain)", ["Tony Montana (Scarface)", "Al Capone", "Le Joker"]],
  ["Je vois des gens qui sont morts.", "Cole, dans Sixième Sens", ["Danny, dans Shining", "Casper", "Mercredi Addams"]],
  ["Nom de Zeus !", "Doc, dans Retour vers le futur", ["Hercule", "Astérix", "Professeur Tournesol"]],
  ["Je suis Iron Man.", "Tony Stark", ["Bruce Wayne", "Steve Rogers", "Peter Parker"]],
  ["Pourquoi cet air si sérieux ?", "Le Joker (The Dark Knight)", ["Loki", "Deadpool", "Le Pingouin"]],
  ["Miroir, mon beau miroir, dis-moi qui est la plus belle.", "La reine, dans Blanche-Neige", ["Cruella", "Ursula", "Maléfique"]],
  ["Nage droit devant toi !", "Dory (Le Monde de Nemo)", ["Ariel", "Vaiana", "Bob l'éponge"]],
  ["Tonnerre de Brest !", "Le capitaine Haddock", ["Jack Sparrow", "Le capitaine Crochet", "Popeye"]],
  ["Je serai le roi des pirates !", "Luffy (One Piece)", ["Jack Sparrow", "Albator", "Capitaine Crochet"]],
  ["Vous savez, moi je ne crois pas qu'il y ait de bonne ou de mauvaise situation.", "Otis (Mission Cléopâtre)", ["Numérobis", "Panoramix", "Jules César"]],
  ["C'est pas faux.", "Perceval et Karadoc (Kaamelott)", ["Les Visiteurs", "OSS 117", "Les Tuche"]],
  ["Je t'ai cassé !", "Brice de Nice", ["Titeuf", "Kad Merad", "Mister V"]]
];
const tirer = Tel.pioche(Q, "quiadit");
let partie;
function accueil() {
  Tel.ecran(`<div class="pousse"><div class="grand">💬 Qui a dit ça ?</div><p class="doux centre">10 citations, 4 réponses : vise le sans-faute !</p><button class="b xl" id="go">▶️ Jouer</button></div>`);
  Tel.$("#go").onclick = () => { partie = { q: Array.from({ length: 10 }, tirer), i: 0, pts: 0 }; question(); };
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
