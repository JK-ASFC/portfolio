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
      ["🏃", ["Grandeur nature", "Real-life games"], "#/terrain", "Rallye photo, escape game, chasse au trésor, killer", "Photo rally, escape game, treasure hunt, assassin", "rallye photo escape enigme equipe tresor killer"],
      ["🎅", "nav.santa", "#/santa", "Le tirage au sort des cadeaux", "The gift draw", "noel cadeau pere", santaOn]
    ]],
    [["Se défier", "Compete"], [
      ["🏆", ["Défis & tournois", "Challenges & tournaments"], "#/defier", "Défi de la semaine, tournois, matchs, concours, étages, défi de pas", "Weekly challenge, tournaments, matches, contests, floors, steps", "defi concours coupe ligue tournoi classement podium"],
      ["🎯", "nav.bets", "#/paris", "Loups-Garous, sport et vie de la résidence", "Werewolves show, sport and residence life", "pronostic pari foot mpp"]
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
    ["🗺️", "nav.hunt", "#/chasse", "Des QR codes cachés dans la résidence", "QR codes hidden around the residence", "tresor qr"],
    ["📚", ["Ludothèque", "Game library"], "#/ligue/ludo", "Les jeux de société de la résidence, à emprunter", "The residence's board games, to borrow", "ludo jeu de societe emprunter"],
    ["🗓️", ["Défis du jour", "Daily challenges"], "#/defis", "Sudoku, mots croisés, pays mystère, memory", "Sudoku, crossword, mystery country, memory", "sudoku mots croises crossword geographie pays capitale memory defi streak"]
  ];
  /* 🏆 Défis & tournois : une seule page à onglets pour les défis, tournois, matchs, concours, coupe des étages et pas.
     [vue, sous-page, emoji, nom, lien, mots pour la recherche]. Chaque rubrique garde son fichier et son ancien lien. */
  const COMPETE = [
    ["games", "maintenant", "✨", ["En ce moment", "Right now"], "#/defier", ""],
    ["games", "defi", "📆", ["Défi de la semaine", "Weekly challenge"], "#/jeux/defi", "question semaine"],
    ["games", "tournois", "🥊", ["Tournois", "Tournaments"], "#/jeux/tournois", "coupe bracket inscription"],
    ["ligue", "", "🏓", ["Matchs", "Matches"], "#/ligue", "ping-pong elo baby foot fifa mario kart billard ligue"],
    ["concours", "", "🥔", ["Concours", "Contests"], "#/concours", "gout degustation chips brets aliment cuisine jury vote taste"],
    ["terrain", "etages", "🏢", ["Étages", "Floors"], "#/terrain/etages", "coupe des etages floors cup equipe"],
    ["ligue", "pas", "👟", ["Pas", "Steps"], "#/ligue/pas", "marche steps defi"],
    ["games", "quiz", "🧠", ["Quiz", "Quiz"], "#/jeux/quiz", "quiz vendredi friday"],
    ["games", "annee", "🏆", ["Classement", "Ranking"], "#/jeux/annee", "points annee"],
    ["games", "podium", "🥇", ["Podium", "Podium"], "#/jeux/podium", "vainqueur"],
    ["games", "profil", "👤", ["Mon profil", "My profile"], "#/jeux/profil", "badge pseudo"]
  ];
  /** Onglets communs au-dessus de la rubrique ouverte (appelé par js/app.js à chaque changement de page). */
  function compete(c, view, sub) {
    const v = c.$(`.view[data-view="${view}"]`); let nav = v.querySelector(".compete");
    const cur = view === "games" && !sub ? "annee" : sub || "", on = COMPETE.some((x) => x[0] === view && x[1] === cur) || view === "concours";
    v.classList.toggle("is-compete", on);
    if (!on) { if (nav) nav.remove(); return; }
    if (!nav) { nav = document.createElement("nav"); nav.className = "compete"; v.querySelector(".page-head").append(nav); }
    const e = c.esc, fr = isFr(c);
    nav.setAttribute("aria-label", fr ? "Défis & tournois" : "Challenges & tournaments");
    nav.innerHTML = `<h1>🏆 ${fr ? "Défis & tournois" : "Challenges & tournaments"}</h1><div class="k-tabs">${COMPETE.map((x) => { const a = x[0] === view && (x[1] === cur || view === "concours"); return `<a class="chip ${a ? "is-active" : ""}" href="${x[4]}" ${a ? 'aria-current="page"' : ""}>${x[2]} ${e(name(c, x[3]))}</a>`; }).join("")}</div>`;
    const a = nav.querySelector(".is-active"), row = nav.querySelector(".k-tabs"); if (a) row.scrollLeft = a.offsetLeft - row.offsetLeft - 20;
  }
  /** « En ce moment » : ce qui est ouvert aujourd'hui, toutes rubriques confondues. */
  async function renderNow(c, root) {
    const fr = isFr(c), e = c.esc, t = (a, b) => (fr ? a : b), ok = (p) => p.then((x) => x, () => null);
    root.innerHTML = `<p class="card-meta">⏳</p>`;
    const [T, K, D, S, F, M] = await Promise.all([ok(Store.tournamentsPublic()), ok(Store.contests()), ok(Store.challengeCurrent()), ok(Store.steps()), ok(Store.getSetting("etages", null)), ok(Store.listLeague("pingpong"))]);
    const out = [], add = (emoji, title, sub, href, cta) => out.push(`<a class="hub-tile" href="${href}"><span class="hub-ico" aria-hidden="true">${emoji}</span><span class="hub-txt"><strong>${e(title)}</strong><small>${e(sub)}${cta ? ` · <b>${e(cta)}</b>` : ""}</small></span></a>`);
    if (D && D.current) add("📆", fr || !D.current.q_en ? D.current.q : D.current.q_en, t("Défi de la semaine", "Weekly challenge"), "#/jeux/defi", D.current.mine == null ? t("à toi de répondre", "your turn to answer") : t("répondu ✓", "answered ✓"));
    (T || []).filter((x) => x.status !== "done").forEach((x) => add(x.emoji || "🥊", x.title, x.status === "signup" ? t(`Inscriptions ouvertes (${x.players.length}/${x.max})`, `Sign-up open (${x.players.length}/${x.max})`) : t("Tournoi en cours", "Tournament in progress"), "#/jeux/tournois"));
    (K || []).filter((x) => x.status === "open").forEach((x) => add("🗳️", x.data.t, t("Concours : vote ouvert", "Contest: voting open"), `#/concours/${encodeURIComponent(x.id)}`));
    if (F && Array.isArray(F.f) && F.f.length) add("🏢", t("Coupe des étages", "Floors cup"), F.f.length + t(" équipes en jeu", " teams taking part"), "#/terrain/etages");
    if (S) add("👟", t("Défi de pas", "Step challenge"), `${Number(S.total || 0).toLocaleString(c.locale())} / ${Number(S.goal || 0).toLocaleString(c.locale())} ${t("pas cette semaine", "steps this week")}`, "#/ligue/pas");
    add("🏓", t("Enregistrer un match", "Record a match"), M && M.length ? t(`${M.length} matchs de ping-pong, et 7 autres jeux`, `${M.length} ping-pong matches, and 7 other games`) : t("Ping-pong, baby-foot, Mario Kart, échecs…", "Ping-pong, table football, Mario Kart, chess…"), "#/ligue");
    if (!root.isConnected) return;
    root.innerHTML = `<div class="hub-grid is-list">${out.join("")}</div>${(T || []).some((x) => x.status !== "done") || (K || []).some((x) => x.status === "open") ? "" : `<p class="card-meta">${e(t("Pas de tournoi ni de concours ouvert. Les organisateurs peuvent en lancer un.", "No tournament or contest open. The organisers can start one."))} <a href="#/propose">💡 ${e(t("Proposer une idée", "Suggest an idea"))}</a></p>`}`;
  }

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
      ["📖", ["Lexique", "Word list"], "#/langues/lexique", "Les mots de la résidence en 20 langues", "Residence words in 20 languages", "traduction vocabulaire mot dictionnaire langue"],
      ["🌍", ["Mur des pays", "Country wall"], "#/langues/pays", "D'où viennent les voisins", "Where neighbours are from", "pays drapeau origine"],
      ["💼", ["Jobs et stages", "Jobs"], "#/ads/job", "Proposer ou chercher", "Offer or find", "travail emploi stage alternance job etudiant"],
      ["🔬", ["Enquêtes", "Surveys"], "#/ads/survey", "Mémoires, questionnaires", "Dissertations, questionnaires", "enquete memoire these questionnaire participant"],
      ["🏙️", "nav.ville", "#/ville", "Révisions, sorties, bons plans", "Study, outings, deals", "revision sortie bon plan etudiant adresse carte balade piscine cinema crous mediatheque"],
      ["🪙", "nav.pot", "#/pot", "La cagnotte et les dépenses", "The kitty and what it paid for", "cagnotte argent don"]
    ]],
    [["Infos pratiques", "Good to know"], [
      ["👋", ["Bienvenue", "Welcome"], "#/bienvenue", "Premiers pas et démarches", "First steps and paperwork", "nouveau arrivant livret demarche papiers titre sejour visa caf apl ameli banque securite sociale"],
      ["🆘", ["Urgences", "Emergencies"], "#/urgences", "Numéros et réflexes", "Numbers and what to do", "pompier samu police incendie"],
      ["📍", ["Où est quoi ?", "Where is what?"], "#/vivre/plan", "Salles et locaux", "Rooms and spaces", "plan salle local velo poubelle"],
      ["📶", ["Wi-Fi", "Wi-Fi"], "#/vivre/wifi", "Est-ce que ça marche ?", "Is it working?", "internet reseau panne"],
      ["🎵", ["Musique & playlist", "Music & playlist"], "#/vivre/musique", "Ajouter tes morceaux, salle commune", "Add your songs, common room", "son playlist spotify youtube karaoke soiree chanson ajouter"],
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
    const [href, key] = BOX_VIEWS.includes(view) || location.hash === "#/ligue/ludo" ? ["#/boite", "nav.toybox"] : ROOT[tab];
    const org = view !== "admin" && window.LEONE_ORGA && LEONE_ORGA.fromOrga(); // ouverte depuis Organiser : le retour y mène
    p.innerHTML = `<a href="${org ? "#/admin" : href}"><span aria-hidden="true">←</span> ${c.esc(c.t(org ? "nav.admin" : key))}</a>${view === "admin" ? "" : ` <button type="button" class="btn btn-sm pg-qr" data-pageqr aria-label="${isFr(c) ? "QR code de cette page" : "QR code for this page"}" title="QR">🔳 QR</button>`}`;
  }
  /** Toutes les pages, pour la recherche : { title, sub, href, words } */
  function pages(c) {
    const fr = isFr(c);
    return [...HOME, ...PLAY.flatMap((g) => g[1]), ...IN_BOX, ...HOME_LIFE.flatMap((g) => g[1])].filter(live)
      .concat(COMPETE.slice(1).map((x) => [x[2], x[3], x[4], "Défis & tournois", "Challenges & tournaments", x[5]]))
      .map((p) => ({ title: `${p[0]} ${name(c, p[1])}`, sub: p[fr ? 3 : 4], href: p[2], words: `${name(c, p[1])} ${p[3]} ${p[4]} ${p[5]}` }));
  }
  window.LEONE_HUBS = { compete, renderNow, TAB_OF, renderPlay, residenceHTML, back, pages };
})();
