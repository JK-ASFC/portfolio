/* LEONE — 🎲 Boîte à Jeux : tous les jeux d'ambiance de la résidence au même endroit.
   Jeux en ligne (chacun son téléphone) : L'Imposteur, Loup Garou (cartes & voix, et l'appli).
   Mini-jeux sur un seul téléphone : repris d'AniGame (github.com/JK-ASFC/anigame), dans le dossier boite/. */
(function () {
  "use strict";
  const TX = {
    fr: {
      title: "Boîte à Jeux", lead: "Tous les jeux de la résidence, au même endroit.",
      online: "🔥 Entre voisins, chacun son téléphone", onlineLead: "Crée la partie : un QR code s'affiche. Tes amis le scannent et arrivent directement dedans.", phone: "📱 Mini-jeux sur un seul téléphone", phoneLead: "Posez un téléphone au milieu, ou passez-le de main en main.",
      solo: "🧩 Tout seul ou autour de la table", play: "Jouer", open: "Ouvrir ↗", isNew: "Nouveau", search: "Chercher un jeu…", none: "Aucun jeu ne correspond.",
      filters: { all: "Tous", online: "🔥 En ligne", phone: "📱 Un téléphone", solo: "🧩 Seul ou à table", party: "🎉 Ambiance", words: "💬 Mots", teams: "👥 Équipes", quick: "⚡ Rapides" }
    },
    en: {
      title: "Game box", lead: "All the residence's games, in one place.",
      online: "🔥 With neighbours, everyone on their phone", onlineLead: "Create the game and a QR code appears. Your friends scan it and land right in it.", phone: "📱 Mini-games on one phone", phoneLead: "Put a phone in the middle, or pass it around. (Most mini-games are in French.)",
      solo: "🧩 On your own or around the table", play: "Play", open: "Open ↗", isNew: "New", search: "Find a game…", none: "No game matches.",
      filters: { all: "All", online: "🔥 Online", phone: "📱 One phone", solo: "🧩 Solo or table", party: "🎉 Party", words: "💬 Words", teams: "👥 Teams", quick: "⚡ Quick" }
    }
  };
  // [emoji, titre FR, titre EN, description FR, description EN, joueurs, lien, couleur, catégories]
  const ONLINE = [
    ["🕵️", "L'Imposteur", "The Impostor", "Tout le monde a le même mot… sauf l'imposteur. Classique, Undercover, Mr White, Questions, Chaos. Partie en ligne avec un code.",
      "Everyone has the same word… except the impostor. Classic, Undercover, Mr White, Questions, Chaos. Online game with a code.", "3-20", "#/imposteur", "#ff5a1f", "party words", true],
    ["🎨", "Dessin téléphone", "Drawing telephone", "Phrase, dessin, phrase, dessin… et on découvre le massacre à la fin.", "Sentence, drawing, sentence, drawing… then enjoy the disaster at the end.", "3-12", "#/salon/telephone", "#ff6fb1", "party", true],
    ["💦", "Essaye de ne pas rire", "Try not to laugh", "Vos TikTok, Insta et YouTube les plus drôles sur grand écran, de l'eau dans la bouche.", "Your funniest TikToks, Reels and YouTubes on the big screen, with a mouthful of water.", "2-30", "#/salon/rire", "#5ccfff", "party", true],
    ["🙋", "Je n'ai jamais", "Never have I ever", "Réponds en secret sur ton téléphone, puis on découvre qui l'a déjà fait.", "Answer in secret on your phone, then find out who has done it.", "2-30", "#/salon/jamais", "#5ccfff", "party", true],
    ["🔤", "Petit bac", "Categories", "Une lettre, des catégories, et le premier qui crie STOP !", "One letter, several categories, and the first to shout STOP!", "2-12", "#/salon/bac", "#2f8df5", "words", true],
    ["📱", "Tous les jeux en ligne", "All online games", "4 à la suite, morpion géant, échecs, bataille navale, Arc-en-ciel, killer, soirée enquête…", "Four in a row, ultimate tic-tac-toe, chess, battleships, Rainbow, assassin, mystery party…", "2-30", "#/salon", "#33c26b", "party", true],
    ["🍔", "Burger Quiz", "Burger Quiz", "Ketchup contre Mayo : le grand quiz sur l'écran, les buzzers sur les téléphones, et le Burger de la mort.", "Ketchup versus Mayo: the big quiz on the screen, buzzers on your phones. In French.", "4+",
      "https://jk-asfc.github.io/burger-quiz/", "#ffc93c", "party teams", true],
    ["🃏", "Loup Garou : cartes & voix", "Werewolf: cards & voice", "Chacun tire sa carte sur son téléphone, puis une voix mène la nuit et le jour.",
      "Everyone draws their card on their phone, then a voice runs the night and the day.", "4-30", "#/loup-garou", "#8b5cf6", "party"],
    ["🐺", "Loup Garou : l'appli", "Werewolf: the app", "L'appli complète du Loup-Garou, avec tous les rôles.", "The full Werewolf app, with every role.", "6+",
      "https://jk-asfc.github.io/loup-garou/", "#5b3fa8", "party"],
    ["🔴", "Le buzzer", "The buzzer", "Chaque téléphone devient un buzzer, un autre sert d'écran à l'animateur. S'ouvre dans AniGame.",
      "Every phone becomes a buzzer, another one is the host's screen. Opens in AniGame (French).", "2-20", "https://jk-asfc.github.io/anigame/en-ligne/tel/buzzer.html", "#ff4d4d", "party", true]
  ];
  const PHONE = [
    ["🌶️", "Action ou vérité 18+", "Truth or dare 18+", "Ça monte en température, avec vos propres cartes", "It heats up as you go, with your own cards", "2+", "verite", "#ff8f80", "party", true],
    ["🤳", "Sur le front", "Heads up", "Penche vers le sol : trouvé. Vers le plafond : je passe", "Tilt to the floor: got it. To the ceiling: skip", "4+", "front", "#ffc93c", "words teams"],
    ["💣", "La bombe à mots", "Word bomb", "Le téléphone explose… pas chez toi !", "The phone explodes… hopefully not in your hands!", "3+", "bombe", "#ff8c2b", "words quick"],
    ["⏱️", "5 secondes chrono", "5-second rule", "3 réponses en 5 secondes, sous pression", "3 answers in 5 seconds, under pressure", "2-12", "cinq-secondes", "#33c26b", "words quick"],
    ["🤔", "Tu préfères…", "Would you rather…", "Des dilemmes impossibles à trancher", "Impossible dilemmas", "2+", "tu-preferes", "#2f8df5", "party quick"],
    ["👉", "Qui pourrait le plus…", "Most likely to…", "Pointez la personne qui correspond", "Point at the person who fits", "4+", "qui-pourrait", "#ff4f8b", "party"],
    ["🎡", "La roue des défis", "Wheel of dares", "Chante, imite, raconte… la roue décide", "Sing, impersonate, tell… the wheel decides", "2+", "roue", "#9a63ff", "party"],
    ["✏️", "Dessin express", "Quick draw", "Dessine sur le téléphone, ton équipe devine", "Draw on the phone, your team guesses", "4+", "dessin", "#a6e05a", "teams"],
    ["🧠", "Synchro", "In sync", "Pensez-vous la même chose ?", "Are you thinking the same thing?", "2+", "synchro", "#c08bff", "words"],
    ["🚫", "Mots interdits", "Taboo words", "Fais deviner sans dire les mots bannis", "Describe without saying the banned words", "4+", "mots-interdits", "#2f8df5", "words teams"],
    ["🎭", "Mime express", "Charades", "60 s pour faire deviner un max de mimes", "60 s to get as many mimes guessed as possible", "4+", "cartes?jeu=mimes", "#ff6fb1", "teams"],
    ["🧩", "Devinettes & énigmes", "Riddles", "40 devinettes avec la réponse cachée", "40 riddles with hidden answers", "2+", "cartes?jeu=devinettes", "#ffd02b", "words"],
    ["✅", "Vrai ou faux ?", "True or false?", "Des affirmations surprenantes à départager", "Surprising statements to settle", "2+", "cartes?jeu=vrai-faux", "#33c26b", "quick"],
    ["🤪", "Défis rigolos", "Silly dares", "Des défis gentils, on peut toujours passer", "Friendly dares, you can always pass", "3+", "cartes?jeu=defis", "#ff8c2b", "party"],
    ["🙋", "Je n'ai jamais…", "Never have I ever…", "Pour mieux se connaître entre voisins", "Get to know your neighbours", "3+", "jamais", "#5ccfff", "party", true],
    ["🎤", "Débats express", "Quick debates", "45 s pour défendre un sujet absurde", "45 s to defend an absurd topic", "4+", "cartes?jeu=debats", "#9a63ff", "party words"],
    ["😱", "Dis-le avec émotion", "Say it with feeling", "Une phrase banale, une émotion à deviner", "A plain sentence, an emotion to guess", "3+", "cartes?jeu=emotions", "#ff5a1f", "party"],
    ["📖", "L'histoire à mots imposés", "Story with set words", "Continue l'histoire avec le mot tiré", "Continue the story with the drawn word", "2+", "cartes?jeu=histoire", "#a6e05a", "words"],
    ["📏", "Le plus proche gagne", "Closest wins", "Questions chiffrées : qui s'approche le plus ?", "Number questions: who gets closest?", "2+", "cartes?jeu=estimations", "#2f8df5", "quick"],
    ["🕵️", "Qui suis-je ?", "Who am I?", "Trouve avec le moins d'indices possible", "Find it with as few clues as possible", "2+", "cartes?jeu=qui-suis-je", "#c08bff", "words"],
    ["👆", "Le doigt du destin", "Finger of fate", "Qui commence ? Le destin choisit !", "Who goes first? Fate decides!", "2-10", "doigt", "#5ccfff", "quick"],
    ["⚡", "Réflexes", "Reflexes", "Touche au vert le plus vite possible", "Tap on green as fast as you can", "1-12", "reflexes", "#ffc93c", "quick"],
    ["🔐", "Code secret", "Secret code", "Trouve le code de 4 couleurs en 10 essais", "Crack the 4-colour code in 10 tries", "1+", "code-secret", "#19b5a5", "quick"],
    ["⏳", "Time's Up", "Time's Up", "3 manches avec les mêmes cartes : décrire, un mot, mimer", "3 rounds, same cards: describe, one word, mime", "4+", "times-up", "#ff8c2b", "teams words", true],
    ["🎱", "Bingo de soirée", "Party bingo", "Un animateur tire, chacun coche sa grille", "A host draws, everyone marks their card", "2+", "bingo", "#33c26b", "party", true],
    ["🟩", "Mot du jour", "Word of the day", "5 lettres, 6 essais, le même mot pour tous", "5 letters, 6 tries, same word for everyone", "1", "mot-du-jour", "#33c26b", "words quick", true],
    ["🎯", "Roue de la soirée", "Party wheel", "Tes propres choix : qui choisit le film, corvées, gages…", "Your own choices: who picks the film, chores, dares…", "2+", "roue-soiree", "#ff4f8b", "party quick", true],
    ["💬", "Qui a dit ça ?", "Who said it?", "Citations célèbres, 4 réponses possibles", "Famous quotes, 4 possible answers", "1+", "qui-a-dit", "#2f8df5", "quick", true],
    ["🦸", "Quel Avenger es-tu ?", "Which Avenger are you?", "12 questions, 15 héros, et l'équipe du groupe", "12 questions, 15 heroes, and your group's team", "1+", "avenger", "#e5383b", "party quick", true],
    ["🦸‍♀️", "Crée ton Avenger", "Create your own Avenger", "Un entretien, une fiche de héros, puis de l'impro", "An interview, a hero sheet, then improv", "1+", "heros", "#9a63ff", "party", true],
    ["🔓", "Escape game : la salle ciné", "Escape game: the cinema room", "6 énigmes et 30 minutes pour sortir avant le film", "6 riddles and 30 minutes to get out before the film", "1-6", "escape", "#9a63ff", "teams", true]
  ];
  const SOLO = [
    ["🗓️", "Défis du jour", "Daily challenges", "Sudoku, mots croisés, pays mystère, memory", "Sudoku, crossword, mystery country, memory", "1", "#/defis", "#5ccfff", "words quick"],
    ["🧮", "Table de jeu", "Game table", "Scores, minuteur de tour, quel jeu choisir", "Scores, turn timer, which game to pick", "2+", "#/table", "#ffc93c", "teams"],
    ["📚", "Ludothèque", "Game library", "Les jeux de société de la résidence, à emprunter", "The residence's board games, to borrow", "2+", "#/ligue/ludo", "#ff9f1c", "teams"],
    ["📖", "Règles de jeux", "Game rules", "Jeux de société et jeux de groupe, expliqués simplement", "Board games and group games, simply explained", "2+", "#/regles", "#33c26b", "teams"]
  ];
  let c, L, tx, filter = "all", q = "";

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m]);
  const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

  const phoneHref = (link) => `boite/${link.replace("?", ".html?").replace(/^([a-z-]+)$/, "$1.html")}`;
  function tile(g, direct, big) {
    const [emoji, fr, en, dfr, den, players, link, color, , isNew] = g;
    const ext = /^https:/.test(link);
    const href = direct ? link : phoneHref(link);
    return `<a class="tb-tile ${big ? "is-big" : ""}" href="${esc(href)}" style="--tb:${esc(color)}" ${ext ? 'target="_blank" rel="noopener"' : ""}>
      <span class="tb-emoji" aria-hidden="true">${emoji}</span>
      <span class="tb-body"><strong>${esc(L === "en" ? en : fr)}${isNew ? ` <em class="tb-new">${esc(tx.isNew)}</em>` : ""}</strong>
        <small>${esc(L === "en" ? den : dfr)}</small><span class="tb-players">👥 ${esc(players)}</span></span>
      <span class="tb-go" aria-hidden="true">${ext ? "↗" : "▶"}</span></a>`;
  }
  const SECTIONS = [["online", ONLINE], ["phone", PHONE], ["solo", SOLO]];
  /** La recherche et les filtres portent sur toute la boîte ; une section vide disparaît. */
  function drawList() {
    const words = norm(q).split(/\s+/).filter(Boolean);
    const html = SECTIONS.map(([k, list]) => {
      const hit = list.filter((g) => (filter === "all" || filter === k || g[8].split(" ").includes(filter)) && words.every((w) => norm(g.slice(1, 5).join(" ")).includes(w)));
      if (!hit.length) return "";
      return `<h2 class="tb-h">${esc(tx[k])}</h2>${tx[k + "Lead"] && !words.length ? `<p class="card-meta">${esc(tx[k + "Lead"])}</p>` : ""}<div class="tb-grid ${k === "online" ? "is-big" : ""}" data-tbs="${k}">${hit.map((g) => tile(g, k !== "phone", k === "online")).join("")}</div>`;
    }).join("");
    c.$("#tbList").innerHTML = html || `<div class="empty">${esc(tx.none)}</div>`;
  }

  function render(ctx) {
    c = ctx;
    L = c.lang() === "fr" || String(c.lang()).startsWith("gcf") ? "fr" : "en";
    tx = TX[L];
    c.$("#tbTitle").textContent = tx.title;
    c.$("#tbLead").textContent = tx.lead;
    c.$("#tbRoot").innerHTML = `
      <div class="tb-tools">
        <input type="search" id="tbSearch" placeholder="${esc(tx.search)}" value="${esc(q)}" aria-label="${esc(tx.search)}">
        <div class="tb-filters" role="group">${Object.entries(tx.filters).map(([k, v]) => `<button type="button" class="chip ${filter === k ? "is-active" : ""}" data-tbf="${k}" aria-pressed="${filter === k}">${esc(v)}</button>`).join("")}</div>
      </div>
      <div id="tbList"></div>`;
    drawList();
    c.$("#tbSearch").oninput = (e) => { q = e.target.value; drawList(); };
    c.$("#tbRoot").querySelectorAll("[data-tbf]").forEach((b) => b.onclick = () => {
      filter = b.dataset.tbf;
      c.$("#tbRoot").querySelectorAll("[data-tbf]").forEach((x) => { x.classList.toggle("is-active", x === b); x.setAttribute("aria-pressed", x === b); });
      drawList();
    });
  }

  window.LEONE_TOYBOX = { render, PHONE, ONLINE, SOLO, phoneHref };
})();
