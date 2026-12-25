/* LEONE — 🧭 Navigation : 4 onglets (Accueil, Cinéma, Jeux, Résidence). Chaque page du site appartient à UN seul onglet.
   Ce fichier dit où se range chaque page (TAB_OF), dessine les pages d'onglet « Jeux » (#/jouer) et « Résidence » (#/vivre),
   et donne la liste des pages à la recherche. Un jeu se range dans la Boîte à Jeux (js/toybox.js), pas dans PLAY. Pour ajouter une page : une ligne dans PLAY ou HOME_LIFE + une dans TAB_OF. */
(function () {
  "use strict";
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  // vue → onglet
  const TAB_OF = {
    home: "home", event: "home", infos: "home", agenda: "home", gallery: "home", polls: "home",
    cinema: "cinema",
    play: "play", salon: "play", defis: "play", table: "play", terrain: "play", concours: "play", regles: "play", toybox: "play", imposter: "play", werewolf: "play", soiree: "play", hunt: "play", ligue: "play", games: "play", bets: "play", santa: "play",
    vivre: "vivre", langues: "vivre", histoire: "vivre", ecran: "vivre", ads: "vivre", ville: "vivre", kitchen: "vivre", printer: "vivre", guide: "vivre", report: "vivre", inventory: "vivre", pot: "vivre", app: "vivre", admin: "vivre"
  };
  const ROOT = { home: ["#/", "nav.home", "🏠"], cinema: ["#/cinema", "nav.cinema", "🍿"], play: ["#/jouer", "nav.catGames", "🎮"], vivre: ["#/vivre", "nav.residence", "🏡"] };

  const BOX_VIEWS = ["salon", "defis", "table", "regles"]; // pages ouvertes depuis la Boîte à Jeux : leur retour y mène

  // [emoji, clé du menu ou [FR, EN], lien, description FR, description EN, mots pour la recherche]
  const santaOn = () => (window.LEONE_CONFIG || {}).secretSanta === true && new Date().getMonth() >= 10; // novembre et décembre
  const PLAY = [
    [["Tous les jeux", "All the games"], [
      ["🎲", "nav.toybox", "#/boite", "Tous les jeux : en ligne, sur un seul téléphone, tout seul ou autour de la table", "Every game: online, on one phone, on your own or around the table", "imposteur loup garou bingo mime time's up werewolf"]
    ]],
    [["En vrai, ensemble", "In person, together"], [
      ["🎉", "nav.soiree", "#/soiree", "Blind test, quiz et karaoké sur le projecteur", "Music quiz, trivia and karaoke on the projector", "karaoke blind test musique quiz"],
      ["🗺️", "nav.hunt", "#/chasse", "Des QR codes cachés dans la résidence", "QR codes hidden around the residence", "tresor qr"],
      ["🎅", "nav.santa", "#/santa", "Le tirage au sort des cadeaux", "The gift draw", "noel cadeau pere", santaOn]
    ]],
    [["Se défier", "Compete"], [
      ["🏃", ["Grandeur nature", "Real-life games"], "#/terrain", "Rallye photo, coupe des étages, escape game", "Photo rally, floors cup, escape game", "rallye photo etage escape enigme equipe"],
      ["🥔", ["Concours", "Contests"], "#/concours", "Chips Bret's à l'aveugle, aliments, cuisine avec jury", "Blind crisps, food tasting, cooking with a jury", "concours gout degustation chips brets aliment cuisine jury vote taste"],
      ["🎯", "nav.bets", "#/paris", "Loups-Garous, sport et vie de la résidence", "Werewolves show, sport and residence life", "pronostic pari foot mpp"],
      ["🏆", "nav.games", "#/jeux", "Quiz du vendredi, tournois, ton profil", "Friday quiz, tournaments, your profile", "quiz tournoi badge profil"],
      ["🏓", "nav.ligue", "#/ligue", "Ping-pong, baby-foot, Mario Kart, défi de pas", "Ping-pong, table football, Mario Kart, steps", "elo pas marche baby foot fifa"]
    ]]
  ];
  // Rangés dans la Boîte à Jeux (js/toybox.js) : plus de tuile dans l'onglet, mais la recherche les trouve toujours.
  const IN_BOX = [
    ["📱", ["Jouer en ligne", "Play online"], "#/salon", "Essaye de ne pas rire, je n'ai jamais, dessin téléphone, échecs…", "Try not to laugh, never have I ever, drawing telephone, chess…", "essaye de ne pas rire try not to laugh tiktok insta video eau je n'ai jamais never have i ever gartic phone uno morpion puissance 4 echecs chess dessin petit bac killer enquete arc-en-ciel salon multijoueur"],
    ["🌶️", ["Action ou vérité 18+", "Truth or dare 18+"], "boite/verite.html", "Ça monte en température, avec vos propres cartes", "It heats up as you go, with your own cards", "action verite truth dare gage soiree adulte 18"],
    ["🦸", ["Quel Avenger es-tu ?", "Which Avenger are you?"], "boite/avenger.html", "12 questions pour découvrir ton héros", "12 questions to find your hero", "avenger marvel heros quiz iron man thor hulk doomsday personnalite"],
    ["🦸‍♀️", ["Crée ton Avenger", "Create your own Avenger"], "boite/heros.html", "Pouvoir, histoire, costume : repars avec ta fiche de héros", "Power, story, costume: leave with your hero sheet", "avenger marvel super heros creer pouvoir origine impro ia"],
    ["🍔", ["Burger Quiz", "Burger Quiz"], "https://jk-asfc.github.io/burger-quiz/", "Ketchup ou Mayo ? Le quiz sur grand écran, buzzers sur téléphone ↗", "Ketchup or Mayo? The big-screen quiz with phone buzzers (in French) ↗", "burger quizz ketchup mayo buzzer burgerquiz"],
    ["🧮", ["Table de jeu", "Game table"], "#/table", "Scores, minuteur de tour, quel jeu choisir", "Scores, turn timer, which game to pick", "score points sablier chrono compteur timer qui commence jeu de societe"],
    ["📖", ["Règles de jeux", "Game rules"], "#/regles", "Jeux de société et jeux de groupe, expliqués simplement", "Board games and group games, simply explained", "jeux de societe ludotheque uno cartes des belote tarot plateau"],
    ["🗓️", ["Défis du jour", "Daily challenges"], "#/defis", "Sudoku, mots croisés, pays mystère, memory", "Sudoku, crossword, mystery country, memory", "sudoku mots croises crossword geographie pays capitale memory defi streak"]
  ];
  const HOME_LIFE = [
    [["Au quotidien", "Every day"], [
      ["🧺", "nav.laundry", "#/laverie", "WASHiN et minuteur", "WASHiN and timer", "washin linge machine lessive"],
      ["🖨️", "nav.printer", "#/printer", "Imprimer, scanner, encre", "Print, scan, ink", "scanner encre papier"],
      ["🍳", "nav.kitchen", "#/cuisine", "Recettes, menus, courses", "Recipes, menus, shopping", "recette frigo repas menu"],
      ["🚪", ["Salles", "Rooms"], "#/vivre/salles", "Libres ou occupées", "Free or in use", "salle commune reserver occupee"],
      ["📖", "nav.guide", "#/guide", "Les consignes de la résidence", "How things work here", "consigne poubelle regle"],
      ["🛠️", "nav.report", "#/report", "Fuite, chauffage, serrure…", "Leak, heating, lock…", "fuite panne support colonies"]
    ]],
    [["Entre voisins", "Neighbours"], [
      ["🤝", "nav.ads", "#/ads", "Prêter, donner, coup de main, trajets", "Lend, give, help, rides", "pret don aide covoiturage colis talent merci anti gaspi"],
      ["🗣️", ["Échange de langues", "Language swap"], "#/langues", "Tu m'apprends, je t'apprends", "Teach and learn", "langue apprendre anglais espagnol tandem"],
      ["🌍", ["Mur des pays", "Country wall"], "#/langues/pays", "D'où viennent les voisins", "Where neighbours are from", "pays drapeau origine"],
      ["💼", ["Jobs et stages", "Jobs"], "#/ads/job", "Proposer ou chercher", "Offer or find", "travail emploi stage alternance job etudiant"],
      ["🔬", ["Enquêtes", "Surveys"], "#/ads/survey", "Mémoires, questionnaires", "Dissertations, questionnaires", "enquete memoire these questionnaire participant"],
      ["🏙️", "nav.ville", "#/ville", "Révisions, sorties, bons plans", "Study, outings, deals", "revision sortie bon plan etudiant"],
      ["🪙", "nav.pot", "#/pot", "La cagnotte et les dépenses", "The kitty and what it paid for", "cagnotte argent don"]
    ]],
    [["Infos pratiques", "Good to know"], [
      ["👋", ["Bienvenue", "Welcome"], "#/bienvenue", "Les premiers pas", "First steps", "nouveau arrivant livret"],
      ["🆘", ["Urgences", "Emergencies"], "#/urgences", "Numéros et réflexes", "Numbers and what to do", "pompier samu police incendie"],
      ["📍", ["Où est quoi ?", "Where is what?"], "#/vivre/plan", "Salles et locaux", "Rooms and spaces", "plan salle local velo poubelle"],
      ["📶", ["Wi-Fi", "Wi-Fi"], "#/vivre/wifi", "Est-ce que ça marche ?", "Is it working?", "internet reseau panne"],
      ["🎵", ["Musique", "Music"], "#/vivre/musique", "Dans la salle commune", "In the common room", "son playlist"],
      ["📺", ["Écran TV", "TV screen"], "#/ecran", "Télécommande et dessins", "Remote and drawings", "telecommande tele dessin ecran"],
      ["🏘️", ["Village olympique", "Olympic Village"], "#/histoire", "L'histoire du quartier", "Local history", "histoire jo jeux olympiques quartier saint-ouen"],
      ["📦", "nav.inventory", "#/inventory", "Le matériel commun", "Shared equipment", "materiel objet"]
    ]],
    [["Réglages", "Settings"], [
      ["🔔", "nav.app", "#/app", "Installer, affichage, agenda", "Install, display, calendar", "notification theme sombre installer"],
      ["🔐", "nav.admin", "#/admin", "Pour les organisateurs", "For organisers", "admin organisateur connexion"]
    ]]
  ];
  const HOME = [["🏠", "nav.home", "#/", "", "", "accueil evenement soiree"], ["📢", "nav.infos", "#/infos", "", "", "annonce message"], ["📆", "nav.agenda", "#/agenda", "", "", "calendrier date"],
    ["📸", "nav.gallery", "#/gallery", "", "", "photo"], ["🗳️", "nav.polls", "#/polls", "", "", "vote sondage"], ["🍿", "nav.cinema", "#/cinema", "", "", "film seance"], ["🎬", "nav.cineSuggest", "#/cinema/plan", "", "", "programmer film seance"]];

  const name = (c, k) => (Array.isArray(k) ? k[isFr(c) ? 0 : 1] : c.t(k));
  const live = (p) => !p[6] || p[6]();
  function gridHTML(c, groups, cls) {
    const fr = isFr(c), e = c.esc;
    return groups.map(([title, pages]) => `<section class="hub-group"><h2>${e(title[fr ? 0 : 1])}</h2><div class="hub-grid ${cls}">${pages.filter(live).map((p) =>
      `<a class="hub-tile" href="${p[2]}"${/^http/.test(p[2]) ? ' target="_blank" rel="noopener"' : ""}><span class="hub-ico" aria-hidden="true">${p[0]}</span><span class="hub-txt"><strong>${e(name(c, p[1]))}</strong><small>${e(p[fr ? 3 : 4])}</small></span></a>`).join("")}</div></section>`).join("");
  }
  function renderPlay(c) {
    c.$("#playLead").textContent = isFr(c) ? "À deux, en équipe ou avec toute la résidence." : "In pairs, in teams or with the whole residence.";
    c.$("#playRoot").innerHTML = `<div id="playTurn"></div>${gridHTML(c, PLAY, "is-list")}`;
    if (window.LEONE_SALON) LEONE_SALON.banner(c);
  }
  const residenceHTML = (c) => gridHTML(c, HOME_LIFE, "is-icons");

  /** Lien de retour vers l'onglet, en haut de chaque page rangée dans un onglet. */
  function back(c, view, inside) {
    const head = c.$(`.view[data-view="${view}"] .page-head`), tab = TAB_OF[view]; if (!head) return;
    let p = head.querySelector(".hub-back");
    const show = tab && (view !== tab || inside) && !head.querySelector(".crumb:not(.hub-back)");
    if (!show) { if (p) p.remove(); return; }
    if (!p) { p = document.createElement("p"); p.className = "crumb hub-back"; head.prepend(p); }
    const [href, key] = BOX_VIEWS.includes(view) ? ["#/boite", "nav.toybox"] : ROOT[tab];
    p.innerHTML = `<a href="${href}"><span aria-hidden="true">←</span> ${c.esc(c.t(key))}</a>${view === "admin" ? "" : ` <button type="button" class="btn btn-sm pg-qr" data-pageqr aria-label="${isFr(c) ? "QR code de cette page" : "QR code for this page"}" title="QR">🔳 QR</button>`}`;
  }
  /** Toutes les pages, pour la recherche : { title, sub, href, words } */
  function pages(c) {
    const fr = isFr(c);
    return [...HOME, ...PLAY.flatMap((g) => g[1]), ...IN_BOX, ...HOME_LIFE.flatMap((g) => g[1])].filter(live)
      .map((p) => ({ title: `${p[0]} ${name(c, p[1])}`, sub: p[fr ? 3 : 4], href: p[2], words: `${name(c, p[1])} ${p[3]} ${p[4]} ${p[5]}` }));
  }
  window.LEONE_HUBS = { TAB_OF, renderPlay, residenceHTML, back, pages };
})();
