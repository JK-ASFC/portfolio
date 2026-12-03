/* LEONE — Paris & pronos, façon « Mon Petit Prono » : ligue « Loup Garou » (l'émission) et ligue « Paris LEONE ».
   Trois familles de pronostics (rôles, événements, issue du jeu) avec un barème, un bonus d'audace et un bonus de série.
   Pendant l'émission, l'organisateur ouvre les pronostics, les BLOQUE dès la révélation (définitif), donne la bonne
   réponse : les points et le classement (général + par épisode) se calculent tout seuls.
   Quatre onglets : Pronostics, Personnages, Classement, Mon profil. Partie privée possible avec un code. */
(function () {
  "use strict";
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  const CATS = ["role", "event", "outcome", ""];
  const TX = {
    fr: {
      leagues: { lg: "🐺 Loup Garou", leone: "🎯 Paris LEONE" },
      leads: { lg: "Ton Petit Prono version Loups-Garous : devine les rôles, les éliminations et le vainqueur pendant la Watch Party, et grimpe au classement !", leone: "Des paris pour s'amuser entre voisins : matchs, défis, soirées… L'organisateur les lance au fil du planning." },
      views: { pronos: "🎯 Pronostics", cast: "🎭 Personnages", board: "🏆 Classement", me: "👤 Mon profil" },
      cats: { role: "🎭 Les rôles", event: "⚡ Les événements", outcome: "🏆 L'issue du jeu", "": "🎯 Paris" },
      catShort: { role: "Rôle", event: "Événement", outcome: "Issue du jeu", "": "" },
      online: "Les paris demandent la base partagée du site.",
      joinT: "Rejoins la partie", pseudo: "Pseudo", pseudoPh: "ex. LoupSolitaire", join: "Je joue 🎯", pseudoHint: "Ton pseudo apparaît dans le classement : évite ton nom de famille et ton numéro d'appartement.",
      privateT: "🔒 Partie privée", privateHelp: "Entre le code donné par l'organisateur (ou ouvre le lien d'invitation).", code: "Code de la partie", codePh: "ex. LOUP42",
      rank: "{r}ᵉ sur {n}", rank1: "1ᵉʳ sur {n}", noRank: "Pas encore classé",
      rename: "Changer de pseudo", leave: "Quitter le jeu", leaveConfirm: "Quitter le jeu ? Ton pseudo et tous tes pronostics seront effacés.", left: "Tu as quitté le jeu.", joined: "C'est parti, {p} ! 🎯", renamed: "Pseudo changé ✓",
      rulesT: "Règles & barème",
      rules: ["L'organisateur ouvre les pronostics pendant l'émission (ou avant). Tu peux changer d'avis tant que c'est ouvert.",
        "Dès la révélation à l'écran, il les 🔒 bloque : ton pronostic est alors définitif.",
        "Il renseigne la bonne réponse : les points tombent tout seuls et le classement se met à jour.",
        "💎 Audace : +50 % si 25 % des joueurs ou moins ont trouvé (au moins 4 joueurs).",
        "🔥 Série : +5 points à chaque 3ᵉ bonne réponse d'affilée."],
      scaleT: "Barème", scale: [["Identifier un Loup-Garou", 10], ["Identifier un rôle spécial (Voyante, Sorcière…)", 15], ["Prédire le prochain éliminé", 10], ["Prédire un événement précis", 5], ["Trouver le camp gagnant", 20], ["Trouver le gagnant individuel", 30]],
      open: "🔥 Pronostics ouverts", locked: "🔒 Bloqués · en attente de la révélation", upcoming: "⏳ Bientôt", results: "📜 Derniers résultats",
      noOpen: "Aucun pronostic ouvert pour l'instant. L'organisateur les ouvre pendant l'émission : reste dans le coin !",
      pts: "+{n} pts", pt1: "+1 pt", bonus: "⭐ Bonus · facultatif", until: "Ouvert jusqu'au {x}", left2: "encore {x}", manual: "🔓 Ouvert jusqu'à la révélation", opensOn: "Ouverture le {x}",
      players: "{n} joueur(s) ont pronostiqué", picked: "Pronostic enregistré ✓", needJoin: "Rejoins d'abord la partie 👇",
      waiting: "🔒 Bloqué · en attente de la révélation", lost: "❌ Raté", missed: "Pas de pronostic", cancelled: "🚫 Annulé : aucun point", out: "éliminé·e",
      won: "✅ +{n} pts", rare: "💎 audace +{n}", streak: "🔥 série +{n}",
      col: { rank: "#", pseudo: "Joueur", pts: "Points", good: "Bons", bonus: "Bonus" }, you: "toi",
      general: "Général", byEp: "Par épisode", noBoard: "Le classement apparaîtra après la première révélation.", bonusHelp: "Bonus = 💎 audace + 🔥 série.",
      castEmpty: "L'organisateur n'a pas encore ajouté les candidats de l'émission.", inGame: "En jeu", isOut: "Éliminé·e",
      revealed: "Révélé", myPronos: "Mes pronostics", suspicion: "{p} % des joueurs l'ont désigné·e : « {t} »", noPronos: "Aucun pronostic sur ce personnage.",
      statPts: "points", statRank: "classement", statRate: "réussite", statBonus: "bonus", statStreak: "série en cours", statBest: "meilleure série",
      perEp: "Points par épisode", history: "Historique de mes pronostics", noHistory: "Tes pronostics apparaîtront ici.", joinFirst: "Rejoins la partie pour avoir ton profil.",
      live: "Mis à jour en direct",
      err: { BET_PSEUDO: "Ce pseudo est déjà pris : choisis-en un autre.", BET_JOIN: "Rejoins d'abord la partie.", BET_CODE: "Code de partie incorrect.", CLOSED: "Trop tard : les pronostics sont bloqués.", NOT_STARTED: "Ce pronostic n'est pas encore ouvert." },
      // organisateur
      aLiveT: "🎬 Pendant l'émission", aLiveHelp: "① Ouvre les pronostics → ② 🔒 bloque-les dès la révélation à l'écran → ③ coche la bonne réponse → les points tombent → ④ ouvre la manche suivante.",
      aOpenNow: "▶️ Ouvrir", aLock: "🔒 Bloquer", aLockRound: "🔒 Bloquer tout « {r} »", aOpenRound: "▶️ Ouvrir tout « {r} »", aLocked: "Pronostics bloqués 🔒", aOpened: "Pronostics ouverts ▶️", aLockConfirm: "Bloquer ? Plus personne ne pourra changer son pronostic.",
      aCodeT: "🔒 Partie privée", aCodeHelp: "Avec un code, seuls ceux qui ont le code (ou le lien d'invitation) voient et rejoignent la partie. Vide = ouvert à tous les résidents. Les joueurs déjà inscrits restent.", aCodeSave: "Enregistrer le code", aCodeSaved: "Code enregistré ✓", aCodeLink: "Lien d'invitation", aCopy: "Copier", aCopied: "Lien copié ✓",
      aCastT: "🐺 Candidats de l'émission", aCastHelp: "Ils servent de réponses aux pronostics. Coche « éliminé » au fil des épisodes : ils restent visibles mais barrés.", aSeason: "Saison", aSeasonPh: "ex. Saison 3", aAddPlayer: "＋ Candidat", aOut: "Éliminé", aSaveCast: "Enregistrer les candidats", aCastSaved: "Candidats enregistrés ✓",
      aNewT: "➕ Nouveau pronostic", aEditT: "✏️ Modifier le pronostic", aTpl: "Modèles", aRound: "Épisode / manche", aRoundPh: "ex. Épisode 3", aTitle: "Question", aDetail: "Précision (facultatif)", aOptions: "Réponses possibles (une par ligne)", aFillCast: "👥 Mettre les candidats encore en jeu",
      aCat: "Catégorie", aPoints: "Points", aBonus: "⭐ Pari bonus (facultatif, plus difficile)", aOpens: "Ouverture", aCloses: "Fermeture automatique (facultatif)", aClosesHelp: "Vide = tu le bloques toi-même avec 🔒 au moment de la révélation.", aSave: "Enregistrer", aCancelEdit: "Annuler", aSaved: "Pronostic enregistré ✓", aNeed: "Il faut une question, au moins 2 réponses (et une fermeture après l'ouverture).",
      aEpT: "📅 Préparer un épisode", aEpHelp: "Crée d'un coup les pronostics de l'épisode, avec les candidats encore en jeu.", aEpName: "Épisode", aEpWhen: "Ouverture", aEpNow: "Tout de suite", aEpLater: "À une date", aEpGo: "Créer les pronostics", aEpDone: "{n} pronostics créés ✓", aEpNeed: "Indique l'épisode et au moins 2 candidats.",
      aSeasonT: "🏆 Pronostics de saison", aSeasonHelp: "Camp gagnant, gagnant individuel, dernier survivant : ouverts dès maintenant, tu les bloqueras quand tu veux (ex. avant la finale).", aSeasonGo: "Créer les pronostics de saison", aSeasonRound: "Saison",
      aPlanT: "🗓️ Tous les pronostics", aToJudge: "⚖️ Bloqués : à révéler", aOpenL: "🔥 Ouverts", aSched: "⏳ Pas encore ouverts", aDone: "✅ Révélés / annulés", aNone: "Rien pour l'instant.",
      aJudgeHelp: "Coche la ou les bonnes réponses (plusieurs possibles, ex. tous les loups), puis valide.", aValidate: "✅ Révéler la réponse", aResolved: "Réponse enregistrée ✓ Points et classement à jour.", aPickOne: "Coche au moins une bonne réponse.",
      aEdit: "Modifier", aDup: "Dupliquer", aCancelBet: "Annuler", aRestore: "Rétablir", aDel: "Supprimer", aDelConfirm: "Supprimer ce pronostic et les réponses des joueurs ?", aReopen: "Corriger la réponse",
      aBets: "{n} pronostic(s)", aAnswer: "Réponse : {x}", aManual: "fermeture manuelle",
      tpl: {
        lg: [
          { k: "wolf", cat: "role", label: "🐺 Qui est Loup-Garou ?", title: "Qui est un Loup-Garou ?", points: 10, cast: true, ep: true },
          { k: "seer", cat: "role", label: "🔮 Qui est Voyante ?", title: "Qui est la Voyante ?", points: 15, cast: true, ep: true },
          { k: "witch", cat: "role", label: "🧪 Qui est Sorcière ?", title: "Qui est la Sorcière ?", points: 15, cast: true, ep: true },
          { k: "special", cat: "role", label: "🎭 Rôle spécial", title: "Qui a le rôle spécial « … » ?", points: 15, cast: true, ep: true },
          { k: "vote", cat: "event", label: "🗳️ Éliminé au vote", title: "Qui sera éliminé au prochain vote ?", points: 10, cast: true, ep: true },
          { k: "eaten", cat: "event", label: "🌙 Dévoré par les Loups", title: "Qui va être dévoré par les Loups ?", points: 10, cast: true, ep: true },
          { k: "seen", cat: "event", label: "👁️ Découvrir une identité", title: "Qui va découvrir l'identité d'un autre joueur ?", points: 5, cast: true, ep: true },
          { k: "saved", cat: "event", label: "🛡️ Qui sera sauvé ?", title: "Qui va être sauvé ?", points: 5, cast: true, ep: true },
          { k: "camp", cat: "outcome", label: "⚔️ Camp gagnant", title: "Quel camp gagnera : les Loups ou les Villageois ?", points: 20, options: ["🐺 Les Loups-Garous", "🧑‍🌾 Les Villageois"], season: true },
          { k: "winner", cat: "outcome", label: "👑 Gagnant de la partie", title: "Qui gagnera la partie ?", points: 30, cast: true, season: true },
          { k: "last", cat: "outcome", label: "🏁 Dernier survivant", title: "Qui ira le plus loin (dernier survivant) ?", points: 20, cast: true, season: true }
        ],
        leone: [
          { k: "yesno", cat: "", label: "✅ Oui / Non", title: "", points: 1, options: ["Oui", "Non"] },
          { k: "match", cat: "", label: "⚽ Match", title: "Qui va gagner le match ?", points: 2, options: ["Équipe 1", "Match nul", "Équipe 2"] },
          { k: "free", cat: "", label: "✍️ Pari libre", title: "", points: 1, options: [] }
        ]
      }
    },
    en: {
      leagues: { lg: "🐺 Werewolf", leone: "🎯 LEONE bets" },
      leads: { lg: "Predict the roles, the eliminations and the winner during the Watch Party, and climb the leaderboard!", leone: "Fun bets between neighbours: matches, challenges, parties… The organiser opens them along the schedule." },
      views: { pronos: "🎯 Predictions", cast: "🎭 Characters", board: "🏆 Leaderboard", me: "👤 My profile" },
      cats: { role: "🎭 Roles", event: "⚡ Events", outcome: "🏆 Outcome", "": "🎯 Bets" },
      catShort: { role: "Role", event: "Event", outcome: "Outcome", "": "" },
      online: "Bets need the site's shared database.",
      joinT: "Join the game", pseudo: "Nickname", pseudoPh: "e.g. LoneWolf", join: "I'm in 🎯", pseudoHint: "Your nickname shows on the leaderboard: avoid your surname and your apartment number.",
      privateT: "🔒 Private game", privateHelp: "Enter the code from the organiser (or open the invitation link).", code: "Game code", codePh: "e.g. WOLF42",
      rank: "#{r} of {n}", rank1: "#1 of {n}", noRank: "Not ranked yet",
      rename: "Change nickname", leave: "Leave the game", leaveConfirm: "Leave the game? Your nickname and all your predictions will be erased.", left: "You left the game.", joined: "Let's go, {p}! 🎯", renamed: "Nickname changed ✓",
      rulesT: "Rules & scoring",
      rules: ["The organiser opens predictions during (or before) the show. You can change your mind while they're open.",
        "As soon as it's revealed on screen, they get 🔒 locked: your prediction is final.",
        "The organiser enters the right answer: points are added and the leaderboard updates by itself.",
        "💎 Daring: +50% if 25% of players or fewer got it right (4 players minimum).",
        "🔥 Streak: +5 points for every 3rd right answer in a row."],
      scaleT: "Scoring", scale: [["Spot a Werewolf", 10], ["Spot a special role (Seer, Witch…)", 15], ["Predict the next eliminated", 10], ["Predict a specific event", 5], ["Find the winning side", 20], ["Find the individual winner", 30]],
      open: "🔥 Open predictions", locked: "🔒 Locked · waiting for the reveal", upcoming: "⏳ Coming soon", results: "📜 Latest results",
      noOpen: "No open predictions right now. The organiser opens them during the show: stay tuned!",
      pts: "+{n} pts", pt1: "+1 pt", bonus: "⭐ Bonus · optional", until: "Open until {x}", left2: "{x} left", manual: "🔓 Open until the reveal", opensOn: "Opens {x}",
      players: "{n} player(s) predicted", picked: "Prediction saved ✓", needJoin: "Join the game first 👇",
      waiting: "🔒 Locked · waiting for the reveal", lost: "❌ Missed", missed: "No prediction", cancelled: "🚫 Cancelled: no points", out: "eliminated",
      won: "✅ +{n} pts", rare: "💎 daring +{n}", streak: "🔥 streak +{n}",
      col: { rank: "#", pseudo: "Player", pts: "Points", good: "Right", bonus: "Bonus" }, you: "you",
      general: "Overall", byEp: "By episode", noBoard: "The leaderboard appears after the first reveal.", bonusHelp: "Bonus = 💎 daring + 🔥 streak.",
      castEmpty: "The organiser hasn't added the show's contestants yet.", inGame: "In the game", isOut: "Eliminated",
      revealed: "Revealed", myPronos: "My predictions", suspicion: "{p}% of players picked them: “{t}”", noPronos: "No prediction about this character.",
      statPts: "points", statRank: "rank", statRate: "success", statBonus: "bonus", statStreak: "current streak", statBest: "best streak",
      perEp: "Points per episode", history: "My prediction history", noHistory: "Your predictions will show here.", joinFirst: "Join the game to get your profile.",
      live: "Live updates",
      err: { BET_PSEUDO: "This nickname is taken: pick another one.", BET_JOIN: "Join the game first.", BET_CODE: "Wrong game code.", CLOSED: "Too late: predictions are locked.", NOT_STARTED: "This prediction isn't open yet." },
      aLiveT: "🎬 During the show", aLiveHelp: "① Open predictions → ② 🔒 lock them as soon as it's revealed on screen → ③ tick the right answer → points are added → ④ open the next round.",
      aOpenNow: "▶️ Open", aLock: "🔒 Lock", aLockRound: "🔒 Lock all “{r}”", aOpenRound: "▶️ Open all “{r}”", aLocked: "Predictions locked 🔒", aOpened: "Predictions open ▶️", aLockConfirm: "Lock? Nobody will be able to change their prediction.",
      aCodeT: "🔒 Private game", aCodeHelp: "With a code, only people with the code (or invitation link) can see and join. Empty = open to all residents. Existing players stay.", aCodeSave: "Save code", aCodeSaved: "Code saved ✓", aCodeLink: "Invitation link", aCopy: "Copy", aCopied: "Link copied ✓",
      aCastT: "🐺 Contestants of the show", aCastHelp: "They're the answers of predictions. Tick “eliminated” as episodes go: they stay visible but crossed out.", aSeason: "Season", aSeasonPh: "e.g. Season 3", aAddPlayer: "＋ Contestant", aOut: "Eliminated", aSaveCast: "Save contestants", aCastSaved: "Contestants saved ✓",
      aNewT: "➕ New prediction", aEditT: "✏️ Edit prediction", aTpl: "Templates", aRound: "Episode / round", aRoundPh: "e.g. Episode 3", aTitle: "Question", aDetail: "Details (optional)", aOptions: "Possible answers (one per line)", aFillCast: "👥 Use contestants still in the game",
      aCat: "Category", aPoints: "Points", aBonus: "⭐ Bonus bet (optional, harder)", aOpens: "Opens", aCloses: "Automatic close (optional)", aClosesHelp: "Empty = you lock it yourself with 🔒 at the reveal.", aSave: "Save", aCancelEdit: "Cancel", aSaved: "Prediction saved ✓", aNeed: "A question, at least 2 answers (and a close after the opening) are needed.",
      aEpT: "📅 Prepare an episode", aEpHelp: "Creates the episode's predictions at once, with the contestants still in the game.", aEpName: "Episode", aEpWhen: "Opening", aEpNow: "Right now", aEpLater: "At a date", aEpGo: "Create predictions", aEpDone: "{n} predictions created ✓", aEpNeed: "Enter the episode and at least 2 contestants.",
      aSeasonT: "🏆 Season predictions", aSeasonHelp: "Winning side, individual winner, last survivor: open now, lock them whenever you like (e.g. before the final).", aSeasonGo: "Create season predictions", aSeasonRound: "Season",
      aPlanT: "🗓️ All predictions", aToJudge: "⚖️ Locked: to reveal", aOpenL: "🔥 Open", aSched: "⏳ Not open yet", aDone: "✅ Revealed / cancelled", aNone: "Nothing yet.",
      aJudgeHelp: "Tick the right answer(s) (several allowed, e.g. all the wolves), then confirm.", aValidate: "✅ Reveal the answer", aResolved: "Answer saved ✓ Points and leaderboard updated.", aPickOne: "Tick at least one right answer.",
      aEdit: "Edit", aDup: "Duplicate", aCancelBet: "Cancel", aRestore: "Restore", aDel: "Delete", aDelConfirm: "Delete this prediction and the players' answers?", aReopen: "Fix the answer",
      aBets: "{n} prediction(s)", aAnswer: "Answer: {x}", aManual: "manual lock",
      tpl: {
        lg: [
          { k: "wolf", cat: "role", label: "🐺 Who is a Werewolf?", title: "Who is a Werewolf?", points: 10, cast: true, ep: true },
          { k: "seer", cat: "role", label: "🔮 Who is the Seer?", title: "Who is the Seer?", points: 15, cast: true, ep: true },
          { k: "witch", cat: "role", label: "🧪 Who is the Witch?", title: "Who is the Witch?", points: 15, cast: true, ep: true },
          { k: "special", cat: "role", label: "🎭 Special role", title: "Who has the special role “…”?", points: 15, cast: true, ep: true },
          { k: "vote", cat: "event", label: "🗳️ Voted out", title: "Who will be voted out next?", points: 10, cast: true, ep: true },
          { k: "eaten", cat: "event", label: "🌙 Devoured by the wolves", title: "Who will be devoured by the Werewolves?", points: 10, cast: true, ep: true },
          { k: "seen", cat: "event", label: "👁️ Discovers an identity", title: "Who will discover another player's identity?", points: 5, cast: true, ep: true },
          { k: "saved", cat: "event", label: "🛡️ Who will be saved?", title: "Who will be saved?", points: 5, cast: true, ep: true },
          { k: "camp", cat: "outcome", label: "⚔️ Winning side", title: "Which side will win: the Werewolves or the Villagers?", points: 20, options: ["🐺 The Werewolves", "🧑‍🌾 The Villagers"], season: true },
          { k: "winner", cat: "outcome", label: "👑 Game winner", title: "Who will win the game?", points: 30, cast: true, season: true },
          { k: "last", cat: "outcome", label: "🏁 Last survivor", title: "Who will go the furthest (last survivor)?", points: 20, cast: true, season: true }
        ],
        leone: [
          { k: "yesno", cat: "", label: "✅ Yes / No", title: "", points: 1, options: ["Yes", "No"] },
          { k: "match", cat: "", label: "⚽ Match", title: "Who will win the match?", points: 2, options: ["Team 1", "Draw", "Team 2"] },
          { k: "free", cat: "", label: "✍️ Free bet", title: "", points: 1, options: [] }
        ]
      }
    }
  };
  const T = (c) => TX[isFr(c) ? "fr" : "en"];
  const errTxt = (c, err) => (err && T(c).err[err.code]) || c.errMsg(err);
  const fmtDT = (c, d) => new Date(d).toLocaleString(c.locale(), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const leftTxt = (ms) => { const m = Math.max(0, Math.round(ms / 60e3)); if (m < 60) return `${m} min`; const h = Math.floor(m / 60); if (h < 48) return `${h} h ${String(m % 60).padStart(2, "0")}`; return `${Math.floor(h / 24)} j`; };
  const ptsTxt = (L, n) => (n === 1 ? L.pt1 : fill(L.pts, { n }));
  const toLocalInput = (d) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };
  const closeKey = (b) => b.closes_at || "9999";
  const gainOf = (b) => (b.gain ? b.gain.base + b.gain.rare + b.gain.streak : 0);
  const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true });
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* ignore */ } return null; };
  let league = store("leone.betsLeague") === "leone" ? "leone" : "lg";
  let view = ["pronos", "cast", "board", "me"].includes(store("leone.betsView")) ? store("leone.betsView") : "pronos";
  let boardRound = "";
  const setLeague = (l) => { league = l === "leone" ? "leone" : "lg"; store("leone.betsLeague", league); };
  const setView = (v) => { view = v; store("leone.betsView", v); };
  let liveTimer = 0;

  /* ================= Page résidents ================= */
  async function render(c, sub, extra) {
    if (sub === "lg" || sub === "leone") setLeague(sub);
    // lien d'invitation : #/paris/rejoindre/CODE
    if (sub === "rejoindre" && extra) { try { sessionStorage.setItem("leone.betsCode", String(extra).toUpperCase()); } catch (e) { /* ignore */ } setLeague("lg"); history.replaceState(null, "", "#/paris/lg"); }
    const L = T(c), root = c.$("#betsRoot");
    const lgTabs = `<nav class="cine-tabs" role="tablist">${["lg", "leone"].map((k) => `<button type="button" role="tab" class="cine-tab ${league === k ? "is-on" : ""}" aria-selected="${league === k}" data-league="${k}">${c.esc(L.leagues[k])}</button>`).join("")}</nav>`;
    if (!Store.remote) { root.innerHTML = lgTabs + `<p class="notice">${c.esc(L.online)}</p>`; bindTabs(c, root); return; }
    let d, set;
    try { [d, set] = await Promise.all([Store.betsPublic(league), Store.betsSettings().catch(() => ({ lgPlayers: [] }))]); }
    catch (err) { root.innerHTML = lgTabs + `<div class="empty">${c.esc(errTxt(c, err))}</div>`; bindTabs(c, root); return; }
    const me = d.me, bets = d.bets || [], board = d.board || [];
    if (league !== "lg" && view === "cast") setView("pronos");
    const savedCode = (() => { try { return sessionStorage.getItem("leone.betsCode") || ""; } catch (e) { return ""; } })();
    const head = me ? meBar(c, L, me, board.length)
      : `<form class="panel bt-join" id="btJoin" novalidate><h2>${c.esc(d.private ? L.privateT : L.joinT)}</h2>
          ${d.private ? `<p class="card-meta">${c.esc(L.privateHelp)}</p><div class="field"><label for="bt_code">${c.esc(L.code)}</label><input id="bt_code" name="code" maxlength="12" autocapitalize="characters" autocomplete="off" value="${c.esc(savedCode)}" placeholder="${c.esc(L.codePh)}"></div>` : ""}
          <div class="rg-open"><input name="pseudo" maxlength="20" placeholder="${c.esc(L.pseudoPh)}" aria-label="${c.esc(L.pseudo)}" autocomplete="nickname"><button class="btn btn-primary" type="submit">${c.esc(L.join)}</button></div>
          <p class="card-meta">${c.esc(L.pseudoHint)}</p></form>`;
    const views = ["pronos", ...(league === "lg" ? ["cast"] : []), "board", "me"];
    const nOpen = bets.filter((b) => b.status === "open").length;
    root.innerHTML = `${lgTabs}
      <p class="lead-sm">${c.esc(L.leads[league])}${league === "lg" && set.season ? ` <strong>${c.esc(set.season)}</strong>` : ""}</p>
      ${head}
      ${d.private ? "" : `<nav class="bt-views" role="tablist">${views.map((v) => `<button type="button" role="tab" class="bt-view ${view === v ? "is-on" : ""}" aria-selected="${view === v}" data-view="${v}">${c.esc(L.views[v])}${v === "pronos" && nOpen ? ` <span class="bt-count">${nOpen}</span>` : ""}</button>`).join("")}</nav>
      <div class="bt-pane">${view === "cast" ? castView(c, L, bets, set)
        : view === "board" ? boardView(c, L, d)
        : view === "me" ? profileView(c, L, me, bets, board.length)
        : pronosView(c, L, bets, set)}</div>
      <p class="card-meta bt-live">🟢 ${c.esc(L.live)}</p>`}`;
    bindTabs(c, root);
    bindPublic(c, L, root, me);
    // classement en direct : on rafraîchit toutes les 30 s tant que la page est affichée (sauf pendant une saisie)
    clearInterval(liveTimer);
    liveTimer = setInterval(() => {
      const sec = root.closest(".view");
      if (!document.body.contains(root) || (sec && sec.hidden)) { clearInterval(liveTimer); return; }
      if (document.hidden || root.contains(document.activeElement) && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
      render(c);
    }, 30e3);
  }
  function meBar(c, L, me, n) {
    const rankTxt = me.rank ? fill(me.rank === 1 ? L.rank1 : L.rank, { r: me.rank, n }) : L.noRank;
    return `<section class="bt-me"><div class="bt-me-main"><span class="bt-avatar" aria-hidden="true">${c.esc(me.pseudo.slice(0, 1).toUpperCase())}</span>
      <div><strong>${c.esc(me.pseudo)}</strong><span>${c.esc(rankTxt)}</span></div>
      <span class="bt-score">${me.points}<small>pts</small></span></div></section>`;
  }
  function bindTabs(c, root) {
    const nav = root.querySelector(".cine-tabs");
    if (nav) nav.onclick = (e) => { const b = e.target.closest("[data-league]"); if (b && b.dataset.league !== league) { setLeague(b.dataset.league); history.replaceState(null, "", "#/paris/" + league); render(c); } };
    const vn = root.querySelector(".bt-views");
    if (vn) vn.onclick = (e) => { const b = e.target.closest("[data-view]"); if (b && b.dataset.view !== view) { setView(b.dataset.view); render(c); } };
  }
  function bindPublic(c, L, root, me) {
    const again = () => render(c);
    const join = c.$("#btJoin");
    if (join) join.onsubmit = async (e) => {
      e.preventDefault(); const p = join.pseudo.value.trim(); if (p.length < 2) { join.pseudo.focus(); return; }
      if (c.sensitiveOk && !c.sensitiveOk(p)) return;
      const code = join.code ? join.code.value.trim() : "";
      try { await Store.betsJoin(p, code); try { sessionStorage.removeItem("leone.betsCode"); } catch (x) { /* ignore */ } c.toast(fill(L.joined, { p })); again(); } catch (err) { c.toast(errTxt(c, err)); }
    };
    const ren = c.$("#btRename");
    if (ren) ren.onsubmit = async (e) => {
      e.preventDefault(); const p = ren.pseudo.value.trim(); if (p.length < 2) return;
      try { await Store.betsJoin(p); c.toast(L.renamed); again(); } catch (err) { c.toast(errTxt(c, err)); }
    };
    const lv = c.$("#btLeave");
    if (lv) lv.onclick = async () => { if (!confirm(L.leaveConfirm)) return; try { await Store.betsLeave(); c.toast(L.left); setView("pronos"); again(); } catch (err) { c.toast(errTxt(c, err)); } };
    const rs = c.$("#btRound");
    if (rs) rs.onchange = () => { boardRound = rs.value; again(); };
    root.querySelectorAll("[data-pick]").forEach((btn) => {
      btn.onclick = async () => {
        if (!me) { c.toast(L.needJoin); const f = c.$("#btJoin"); if (f) { f.scrollIntoView({ behavior: "smooth", block: "center" }); f.pseudo.focus(); } return; }
        try { await Store.betsPick(btn.dataset.pick, btn.dataset.choice); c.toast(L.picked); again(); } catch (err) { c.toast(errTxt(c, err)); again(); }
      };
    });
  }

  /* ---------- Onglet Pronostics ---------- */
  function pronosView(c, L, bets, set) {
    const outSet = new Set((set.lgPlayers || []).filter((p) => p.out).map((p) => p.name.toLowerCase()));
    const open = bets.filter((b) => b.status === "open").sort((a, b) => closeKey(a).localeCompare(closeKey(b)));
    const locked = bets.filter((b) => b.status === "closed");
    const soon = bets.filter((b) => b.status === "upcoming").sort((a, b) => a.opens_at.localeCompare(b.opens_at));
    const past = bets.filter((b) => b.status === "resolved" || b.status === "cancelled").slice(0, 8);
    const byCat = CATS.map((k) => [k, open.filter((b) => (b.cat || "") === k)]).filter(([, l]) => l.length);
    return `
      <details class="bt-rules"><summary>❓ ${c.esc(L.rulesT)}</summary><ol>${L.rules.map((r) => `<li>${c.esc(r)}</li>`).join("")}</ol>
        ${league === "lg" ? `<table class="bt-scale"><caption>${c.esc(L.scaleT)}</caption><tbody>${L.scale.map(([t, n]) => `<tr><td>${c.esc(t)}</td><td>+${n}</td></tr>`).join("")}</tbody></table>` : ""}</details>
      <h2 class="bt-h">${c.esc(L.open)} ${open.length ? `<span class="bt-count">${open.length}</span>` : ""}</h2>
      ${open.length ? byCat.map(([k, l]) => `${byCat.length > 1 || k ? `<h3 class="bt-cat">${c.esc(L.cats[k])}</h3>` : ""}<div class="bt-list">${l.map((b) => card(c, L, b, outSet)).join("")}</div>`).join("") : `<p class="card-meta">${c.esc(L.noOpen)}</p>`}
      ${locked.length ? `<h2 class="bt-h">${c.esc(L.locked)}</h2><div class="bt-list">${locked.map((b) => card(c, L, b, outSet)).join("")}</div>` : ""}
      ${soon.length ? `<h2 class="bt-h">${c.esc(L.upcoming)}</h2><ul class="bt-soon">${soon.map((b) => `<li>${b.bonus ? "⭐ " : ""}<strong>${c.esc(b.title)}</strong>${b.round ? ` · ${c.esc(b.round)}` : ""}<span class="card-meta">${c.esc(fill(L.opensOn, { x: fmtDT(c, b.opens_at) }))} · ${c.esc(ptsTxt(L, b.points))}</span></li>`).join("")}</ul>` : ""}
      ${past.length ? `<h2 class="bt-h">${c.esc(L.results)}</h2><div class="bt-list">${past.map((b) => card(c, L, b, outSet)).join("")}</div>` : ""}`;
  }
  function gainHTML(c, L, b) {
    const g = b.gain || { base: 0, rare: 0, streak: 0 };
    return `<strong class="bt-won">${c.esc(fill(L.won, { n: gainOf(b) }))}</strong>${g.rare ? ` <span class="bt-chip is-rare">${c.esc(fill(L.rare, { n: g.rare }))}</span>` : ""}${g.streak ? ` <span class="bt-chip is-streak">${c.esc(fill(L.streak, { n: g.streak }))}</span>` : ""}`;
  }
  function card(c, L, b, outSet) {
    const opts = b.options || [], ans = b.answers || [], counts = b.counts || null;
    const total = counts ? Object.values(counts).reduce((n, x) => n + x, 0) : 0;
    const isOpen = b.status === "open";
    let foot;
    if (isOpen) foot = (b.closes_at ? `⏳ ${c.esc(fill(L.until, { x: fmtDT(c, b.closes_at) }))} · ${c.esc(fill(L.left2, { x: leftTxt(new Date(b.closes_at) - Date.now()) }))}` : c.esc(L.manual)) + (b.total ? ` · ${c.esc(fill(L.players, { n: b.total }))}` : "");
    else if (b.status === "closed") foot = c.esc(L.waiting);
    else if (b.status === "cancelled") foot = c.esc(L.cancelled);
    else foot = b.mine == null ? c.esc(L.missed) : ans.includes(b.mine) ? gainHTML(c, L, b) : `<strong class="bt-lost">${c.esc(L.lost)}</strong>`;
    return `<article class="bt-card ${b.bonus ? "is-bonus" : ""} is-${c.esc(b.status)}">
      <div class="bt-head">${b.round ? `<span class="bt-round">${c.esc(b.round)}</span>` : ""}${b.cat ? `<span class="bt-catchip">${c.esc(L.catShort[b.cat])}</span>` : ""}<span class="bt-pts">${c.esc(ptsTxt(L, b.points))}</span>${b.bonus ? `<span class="bt-bonus">${c.esc(L.bonus)}</span>` : ""}</div>
      <h3>${c.esc(b.title)}</h3>${b.detail ? `<p class="card-meta">${c.esc(b.detail)}</p>` : ""}
      <div class="bt-opts">${opts.map((o, i) => {
        const mine = b.mine === i, right = ans.includes(i), out = outSet.has(String(o).toLowerCase());
        const n = counts ? counts[i] || 0 : 0, pct = total ? Math.round((n / total) * 100) : 0;
        return `<button type="button" class="bt-opt ${mine ? "is-mine" : ""} ${right ? "is-right" : ""} ${out ? "is-out" : ""}" ${isOpen ? `data-pick="${c.esc(b.id)}" data-choice="${i}"` : "disabled"} aria-pressed="${mine}">
          <span class="bt-opt-t">${right ? "✅ " : mine && b.status === "resolved" ? "❌ " : mine ? "✓ " : ""}${c.esc(o)}${out ? ` <small>(${c.esc(L.out)})</small>` : ""}</span>
          ${counts ? `<span class="cine-bar"><i style="width:${pct}%"></i></span><small>${pct} % · ${n}</small>` : ""}</button>`;
      }).join("")}</div>
      <p class="card-meta bt-foot">${foot}</p></article>`;
  }

  /* ---------- Onglet Personnages ---------- */
  const roleOf = (title) => String(title).replace(/^Qui (est|a|sera|va être|va|ira)\s+(un |une |la |le |l'|l’)?/i, "").replace(/^Who (is|has|will be|will)\s+(a |an |the )?/i, "").replace(/\s*\?\s*$/, "").replace(/^./, (x) => x.toUpperCase());
  function castView(c, L, bets, set) {
    const cast = set.lgPlayers || [];
    if (!cast.length) return `<p class="card-meta">${c.esc(L.castEmpty)}</p>`;
    const idx = (b, name) => (b.options || []).findIndex((o) => String(o).toLowerCase() === name.toLowerCase());
    // dernier pronostic de rôle bloqué : ce que pense le groupe
    const lastRole = bets.filter((b) => b.cat === "role" && b.counts && (b.status === "closed" || b.status === "resolved"))[0];
    const lastTotal = lastRole ? Object.values(lastRole.counts).reduce((n, x) => n + x, 0) : 0;
    return `<div class="bt-castgrid">${cast.map((p) => {
      const revealed = bets.filter((b) => b.status === "resolved" && (b.cat === "role" || b.cat === "event") && (b.answers || []).includes(idx(b, p.name)));
      const mine = bets.filter((b) => b.mine != null && b.mine === idx(b, p.name));
      const i = lastRole ? idx(lastRole, p.name) : -1, pct = i >= 0 && lastTotal ? Math.round(((lastRole.counts[i] || 0) / lastTotal) * 100) : 0;
      return `<article class="bt-person ${p.out ? "is-out" : ""}">
        <div class="bt-person-h"><span class="bt-avatar" aria-hidden="true">${c.esc(p.name.slice(0, 1).toUpperCase())}</span><div><strong>${c.esc(p.name)}</strong><span class="bt-state">${c.esc(p.out ? "🪦 " + L.isOut : "🟢 " + L.inGame)}</span></div></div>
        ${revealed.length ? `<ul class="bt-facts">${revealed.map((b) => `<li>${b.cat === "role" ? "🎭" : "⚡"} <strong>${c.esc(roleOf(b.title))}</strong>${b.round ? ` <small>· ${c.esc(b.round)}</small>` : ""}</li>`).join("")}</ul>` : ""}
        ${pct ? `<p class="card-meta">📊 ${c.esc(fill(L.suspicion, { p: pct, t: lastRole.title }))}</p>` : ""}
        <p class="bt-sub">${c.esc(L.myPronos)}</p>
        ${mine.length ? `<ul class="bt-facts">${mine.map((b) => `<li>${b.status === "resolved" ? ((b.answers || []).includes(b.mine) ? "✅" : "❌") : b.status === "open" ? "🎯" : "🔒"} ${c.esc(b.title)}${b.round ? ` <small>· ${c.esc(b.round)}</small>` : ""}</li>`).join("")}</ul>` : `<p class="card-meta">${c.esc(L.noPronos)}</p>`}
      </article>`;
    }).join("")}</div>`;
  }

  /* ---------- Onglet Classement ---------- */
  function boardView(c, L, d) {
    const rounds = Object.keys(d.rounds || {}).sort(natural);
    if (boardRound && !rounds.includes(boardRound)) boardRound = "";
    const list = boardRound ? d.rounds[boardRound] : d.board || [];
    return `<div class="bt-boardbar"><label for="btRound" class="card-meta">${c.esc(L.byEp)}</label>
        <select id="btRound"><option value="">🏆 ${c.esc(L.general)}</option>${rounds.map((r) => `<option value="${c.esc(r)}" ${r === boardRound ? "selected" : ""}>📺 ${c.esc(r)}</option>`).join("")}</select></div>
      ${list && list.length ? `<table class="bt-board"><thead><tr><th>${c.esc(L.col.rank)}</th><th>${c.esc(L.col.pseudo)}</th><th>${c.esc(L.col.pts)}</th><th>${c.esc(L.col.good)}</th><th>${c.esc(L.col.bonus)}</th></tr></thead>
        <tbody>${list.map((r) => `<tr class="${r.me ? "is-me" : ""}"><td>${r.rank <= 3 ? ["🥇", "🥈", "🥉"][r.rank - 1] : r.rank}</td><td>${c.esc(r.pseudo)}${r.me ? ` <small>(${c.esc(L.you)})</small>` : ""}</td><td><strong>${r.points}</strong></td><td>${r.good}/${r.played}</td><td>${r.bonus ? "+" + r.bonus : "—"}</td></tr>`).join("")}</tbody></table>
        <p class="card-meta">${c.esc(L.bonusHelp)}</p>`
        : `<p class="card-meta">${c.esc(L.noBoard)}</p>`}`;
  }

  /* ---------- Onglet Mon profil ---------- */
  function streaks(bets) {
    const seq = bets.filter((b) => b.status === "resolved" && b.mine != null).sort((a, b) => closeKey(a).localeCompare(closeKey(b)) || a.id.localeCompare(b.id));
    let cur = 0, best = 0;
    seq.forEach((b) => { if ((b.answers || []).includes(b.mine)) { cur++; best = Math.max(best, cur); } else cur = 0; });
    return { cur, best };
  }
  function profileView(c, L, me, bets, n) {
    if (!me) return `<p class="card-meta">${c.esc(L.joinFirst)}</p>`;
    const st = streaks(bets);
    const rate = me.played ? Math.round((me.good / me.played) * 100) : 0;
    const perEp = {};
    bets.filter((b) => b.status === "resolved" && b.mine != null).forEach((b) => { const k = b.round || "—"; perEp[k] = (perEp[k] || 0) + gainOf(b); });
    const eps = Object.keys(perEp).sort(natural), max = Math.max(1, ...eps.map((k) => perEp[k]));
    const hist = bets.filter((b) => b.mine != null);
    const stat = (v, l) => `<div class="bt-stat"><strong>${c.esc(v)}</strong><span>${c.esc(l)}</span></div>`;
    return `<div class="bt-stats">${stat(me.points, L.statPts)}${stat(me.rank ? (me.rank === 1 ? "1ᵉʳ" : me.rank + (isFr(c) ? "ᵉ" : "")) + " / " + n : "—", L.statRank)}${stat(rate + " %", L.statRate)}${stat("+" + (me.bonus || 0), L.statBonus)}${stat("🔥 " + st.cur, L.statStreak)}${stat(st.best, L.statBest)}</div>
      ${eps.length ? `<h3 class="bt-sub">${c.esc(L.perEp)}</h3><div class="bt-eps">${eps.map((k) => `<div class="bt-ep"><span>${c.esc(k)}</span><span class="cine-bar"><i style="width:${Math.round((perEp[k] / max) * 100)}%"></i></span><strong>${perEp[k]}</strong></div>`).join("")}</div>` : ""}
      <h3 class="bt-sub">${c.esc(L.history)}</h3>
      ${hist.length ? `<ul class="bt-hist">${hist.map((b) => {
        const opt = (b.options || [])[b.mine], ok = (b.answers || []).includes(b.mine);
        const res = b.status === "resolved" ? (ok ? gainHTML(c, L, b) : `<span class="bt-lost">${c.esc(L.lost)}</span>`) : b.status === "cancelled" ? c.esc(L.cancelled) : b.status === "closed" ? "🔒" : "🎯";
        return `<li><div><strong>${c.esc(b.title)}</strong><small>${b.round ? c.esc(b.round) + " · " : ""}${c.esc(opt || "")}</small></div><div class="bt-hist-r">${res}</div></li>`;
      }).join("")}</ul>` : `<p class="card-meta">${c.esc(L.noHistory)}</p>`}
      <details class="bt-me-more"><summary>⚙️ ${c.esc(L.rename)} · ${c.esc(L.leave)}</summary>
        <form class="rg-open" id="btRename" novalidate><input name="pseudo" maxlength="20" value="${c.esc(me.pseudo)}" aria-label="${c.esc(L.pseudo)}"><button class="btn btn-sm" type="submit">${c.esc(L.rename)}</button></form>
        <button class="btn btn-sm btn-danger" type="button" id="btLeave">${c.esc(L.leave)}</button></details>`;
  }

  /* ================= Organiser ================= */
  let editing = null;
  async function renderAdmin(c, tabs) {
    const L = T(c), root = c.$("#adminRoot");
    if (!Store.remote) { root.innerHTML = `${tabs}<p class="notice">${c.esc(L.online)}</p>`; return; }
    const [list, counts, set, pub, code] = await Promise.all([Store.betsAdminList(league), Store.betsAdminCounts().catch(() => ({})), Store.betsSettings(),
      Store.betsPublic(league).catch(() => ({ board: [] })), Store.betsCode().catch(() => "")]);
    const now = Date.now();
    const st = (b) => (b.cancelled ? "cancelled" : b.answers ? "resolved" : now < new Date(b.opens_at) ? "upcoming" : b.closes_at && now >= new Date(b.closes_at) ? "closed" : "open");
    const groups = { closed: [], open: [], upcoming: [], done: [] };
    list.forEach((b) => { const s = st(b); (s === "resolved" || s === "cancelled" ? groups.done : groups[s]).push(b); });
    groups.open.sort((a, b) => closeKey(a).localeCompare(closeKey(b))); groups.upcoming.sort((a, b) => a.opens_at.localeCompare(b.opens_at));
    const roundsOf = (l) => [...new Set(l.map((b) => b.round).filter(Boolean))];
    const cast = set.lgPlayers || [];
    const e = editing && editing.league === league ? editing : null;
    const tpls = L.tpl[league];
    const link = code ? `${location.origin}${location.pathname}#/paris/rejoindre/${code}` : "";
    const tplPick = (filter, name) => tpls.filter(filter).map((t) => `<label class="check"><input type="checkbox" data-${name}="${t.k}" ${["wolf", "vote", "eaten", "camp", "winner", "last"].includes(t.k) ? "checked" : ""}><span>${c.esc(t.label)} · ${c.esc(ptsTxt(L, t.points))}</span></label>`).join("");
    root.innerHTML = `${tabs}
      <div class="bt-admin">
        <nav class="cine-tabs">${["lg", "leone"].map((k) => `<button type="button" class="cine-tab ${league === k ? "is-on" : ""}" data-aleague="${k}">${c.esc(L.leagues[k])}</button>`).join("")}
          <a class="btn btn-sm" href="#/paris/${league}" target="_blank" rel="noopener">👁️ ${isFr(c) ? "Voir la page" : "View page"}</a></nav>

        <section class="panel bt-live-panel"><h2>${c.esc(L.aLiveT)}</h2><p class="card-meta">${c.esc(L.aLiveHelp)}</p>
          ${groups.closed.length ? `<h3>${c.esc(L.aToJudge)} <span class="bt-count">${groups.closed.length}</span></h3><p class="card-meta">${c.esc(L.aJudgeHelp)}</p>${groups.closed.map((b) => adminRow(c, L, b, counts[b.id], "judge")).join("")}` : ""}
          <h3>${c.esc(L.aOpenL)}</h3>
          ${roundsOf(groups.open).length ? `<div class="btn-row">${roundsOf(groups.open).map((r) => `<button class="btn btn-sm btn-primary" data-lockround="${c.esc(r)}">${c.esc(fill(L.aLockRound, { r }))}</button>`).join("")}</div>` : ""}
          ${groups.open.length ? groups.open.map((b) => adminRow(c, L, b, counts[b.id], "open")).join("") : `<p class="card-meta">${c.esc(L.aNone)}</p>`}
          <h3>${c.esc(L.aSched)}</h3>
          ${roundsOf(groups.upcoming).length ? `<div class="btn-row">${roundsOf(groups.upcoming).map((r) => `<button class="btn btn-sm" data-openround="${c.esc(r)}">${c.esc(fill(L.aOpenRound, { r }))}</button>`).join("")}</div>` : ""}
          ${groups.upcoming.length ? groups.upcoming.map((b) => adminRow(c, L, b, counts[b.id], "upcoming")).join("") : `<p class="card-meta">${c.esc(L.aNone)}</p>`}
          <details><summary><h3 class="bt-inline">${c.esc(L.aDone)} (${groups.done.length})</h3></summary>${groups.done.map((b) => adminRow(c, L, b, counts[b.id], "done")).join("")}</details>
        </section>

        ${league === "lg" ? `<section class="panel"><h2>${c.esc(L.aEpT)}</h2><p class="card-meta">${c.esc(L.aEpHelp)}</p>
          <form class="form" id="btEp" novalidate>
            <div class="row"><div class="field"><label for="ep_name">${c.esc(L.aEpName)}</label><input type="text" id="ep_name" maxlength="60" placeholder="${c.esc(L.aRoundPh)}"></div>
              <div class="field"><label for="ep_at">${c.esc(L.aEpWhen)}</label><input type="datetime-local" id="ep_at" value=""><small>${c.esc(L.aEpNow)} ${isFr(c) ? "si vide" : "if empty"}</small></div></div>
            <div class="bt-tplpick">${tplPick((t) => t.ep, "eptpl")}</div>
            <div class="btn-row"><button class="btn btn-primary" type="submit">${c.esc(L.aEpGo)}</button></div>
          </form></section>

        <section class="panel"><h2>${c.esc(L.aSeasonT)}</h2><p class="card-meta">${c.esc(L.aSeasonHelp)}</p>
          <div class="bt-tplpick" id="btSeasonPick">${tplPick((t) => t.season, "setpl")}</div>
          <div class="btn-row"><button class="btn" type="button" id="btSeason">${c.esc(L.aSeasonGo)}</button></div></section>

        <section class="panel"><h2>${c.esc(L.aCastT)}</h2><p class="card-meta">${c.esc(L.aCastHelp)}</p>
          <div class="field"><label for="bt_season">${c.esc(L.aSeason)}</label><input type="text" id="bt_season" maxlength="60" value="${c.esc(set.season || "")}" placeholder="${c.esc(L.aSeasonPh)}"></div>
          <div class="bt-cast" id="btCast">${cast.map((p) => castRow(c, L, p)).join("")}</div>
          <div class="btn-row"><button class="btn btn-sm" type="button" id="btAddP">${c.esc(L.aAddPlayer)}</button><button class="btn btn-sm btn-primary" type="button" id="btSaveCast">${c.esc(L.aSaveCast)}</button></div>
        </section>` : ""}

        <section class="panel" id="btFormBox"><h2>${c.esc(e && e.id ? L.aEditT : L.aNewT)}</h2>
          <p class="bt-tpls"><span class="card-meta">${c.esc(L.aTpl)} :</span> ${tpls.map((t) => `<button type="button" class="chip" data-tpl="${t.k}">${c.esc(t.label)}</button>`).join("")}</p>
          <form class="form" id="btForm" novalidate>
            <div class="row-3"><div class="field"><label for="bf_round">${c.esc(L.aRound)}</label><input type="text" id="bf_round" maxlength="60" value="${c.esc(e ? e.round : "")}" placeholder="${c.esc(L.aRoundPh)}"></div>
              <div class="field"><label for="bf_cat">${c.esc(L.aCat)}</label><select id="bf_cat">${CATS.map((k) => `<option value="${k}" ${(e ? e.cat || "" : league === "lg" ? "role" : "") === k ? "selected" : ""}>${c.esc(L.cats[k])}</option>`).join("")}</select></div>
              <div class="field"><label for="bf_points">${c.esc(L.aPoints)}</label><input type="number" id="bf_points" min="1" max="50" value="${e ? e.points : league === "lg" ? 10 : 1}"></div></div>
            <div class="field"><label for="bf_title">${c.esc(L.aTitle)}</label><input type="text" id="bf_title" maxlength="140" value="${c.esc(e ? e.title : "")}"></div>
            <div class="field"><label for="bf_detail">${c.esc(L.aDetail)}</label><input type="text" id="bf_detail" maxlength="400" value="${c.esc(e ? e.detail : "")}"></div>
            <div class="field"><label for="bf_opts">${c.esc(L.aOptions)}</label><textarea id="bf_opts" rows="5">${c.esc(e ? (e.options || []).join("\n") : "")}</textarea>
              ${league === "lg" ? `<button type="button" class="btn btn-sm" id="bfCast">${c.esc(L.aFillCast)}</button>` : ""}</div>
            <label class="check"><input type="checkbox" id="bf_bonus" ${e && e.bonus ? "checked" : ""}><span>${c.esc(L.aBonus)}</span></label>
            <div class="row"><div class="field"><label for="bf_opens">${c.esc(L.aOpens)}</label><input type="datetime-local" id="bf_opens" value="${toLocalInput(e && e.opens_at ? e.opens_at : new Date())}"></div>
              <div class="field"><label for="bf_closes">${c.esc(L.aCloses)}</label><input type="datetime-local" id="bf_closes" value="${e && e.closes_at ? toLocalInput(e.closes_at) : ""}"><small>${c.esc(L.aClosesHelp)}</small></div></div>
            <div class="btn-row"><button class="btn btn-primary" type="submit">${c.esc(L.aSave)}</button>${e ? `<button class="btn" type="button" id="bfCancel">${c.esc(L.aCancelEdit)}</button>` : ""}</div>
          </form></section>

        <section class="panel"><h2>${c.esc(L.aCodeT)}</h2><p class="card-meta">${c.esc(L.aCodeHelp)}</p>
          <form class="rg-open" id="btCode" novalidate><input type="text" id="bt_code_a" maxlength="12" value="${c.esc(code)}" placeholder="${c.esc(L.codePh)}" autocapitalize="characters" aria-label="${c.esc(L.code)}"><button class="btn" type="submit">${c.esc(L.aCodeSave)}</button></form>
          ${link ? `<p class="bt-link"><span class="card-meta">${c.esc(L.aCodeLink)} :</span> <code>${c.esc(link)}</code> <button class="btn btn-sm" type="button" id="btCopy" data-link="${c.esc(link)}">${c.esc(L.aCopy)}</button></p>` : ""}
        </section>

        <section class="panel"><h2>${c.esc(L.views.board)}</h2>
          ${(pub.board || []).length ? `<table class="bt-board"><tbody>${pub.board.map((r) => `<tr><td>${r.rank}</td><td>${c.esc(r.pseudo)}</td><td><strong>${r.points}</strong></td><td>${r.good}/${r.played}</td><td>${r.bonus ? "+" + r.bonus : ""}</td></tr>`).join("")}</tbody></table>` : `<p class="card-meta">${c.esc(L.noBoard)}</p>`}
        </section>
      </div>`;
    bindAdmin(c, L, tabs, list, cast, tpls, groups);
  }
  function castRow(c, L, p) {
    return `<div class="bt-castrow"><input type="text" class="bt-cname" maxlength="40" value="${c.esc(p.name || "")}" aria-label="Nom"><label class="check"><input type="checkbox" class="bt-cout" ${p.out ? "checked" : ""}><span>${c.esc(L.aOut)}</span></label><button type="button" class="btn btn-sm btn-danger" data-cdel>✕</button></div>`;
  }
  function adminRow(c, L, b, cnt, mode) {
    const by = (cnt && cnt.by) || {}, total = (cnt && cnt.total) || 0;
    const ans = b.answers || [];
    const when = mode === "upcoming" ? fmtDT(c, b.opens_at) : b.closes_at ? `${fmtDT(c, b.opens_at)} → ${fmtDT(c, b.closes_at)}` : `${fmtDT(c, b.opens_at)} → ${L.aManual}`;
    return `<div class="bt-arow ${b.cancelled ? "is-dim" : ""}" data-bid="${c.esc(b.id)}">
      <div class="bt-arow-h"><div><strong>${b.bonus ? "⭐ " : ""}${c.esc(b.title)}</strong>${b.round ? ` <span class="bt-round">${c.esc(b.round)}</span>` : ""}${b.cat ? ` <span class="bt-catchip">${c.esc(L.catShort[b.cat])}</span>` : ""} <span class="bt-pts">${c.esc(ptsTxt(L, b.points))}</span>
        <div class="card-meta">${c.esc(when)} · ${c.esc(fill(L.aBets, { n: total }))}${ans.length ? ` · ${c.esc(fill(L.aAnswer, { x: ans.map((i) => b.options[i]).join(", ") }))}` : ""}${b.cancelled ? ` · ${c.esc(L.cancelled)}` : ""}</div></div>
        <div class="admin-actions">${mode === "open" ? `<button class="btn btn-sm btn-primary" data-block>${c.esc(L.aLock)}</button>` : ""}${mode === "upcoming" ? `<button class="btn btn-sm btn-primary" data-bopen>${c.esc(L.aOpenNow)}</button>` : ""}
          <button class="btn btn-sm" data-bedit>${c.esc(L.aEdit)}</button><button class="btn btn-sm" data-bdup>${c.esc(L.aDup)}</button>
          ${mode === "done" && ans.length ? `<button class="btn btn-sm" data-breopen>${c.esc(L.aReopen)}</button>` : ""}
          <button class="btn btn-sm" data-bcancel="${b.cancelled ? "0" : "1"}">${c.esc(b.cancelled ? L.aRestore : L.aCancelBet)}</button><button class="btn btn-sm btn-danger" data-bdel>${c.esc(L.aDel)}</button></div></div>
      ${mode === "judge" ? `<div class="bt-judge">${b.options.map((o, i) => `<label class="check"><input type="checkbox" data-ans="${i}"><span>${c.esc(o)} <small>(${by[i] || 0})</small></span></label>`).join("")}
        <button class="btn btn-sm btn-primary" data-bjudge>${c.esc(L.aValidate)}</button></div>` : `<div class="bt-mini">${b.options.map((o, i) => `<span class="${ans.includes(i) ? "is-right" : ""}">${c.esc(o)} · ${by[i] || 0}</span>`).join("")}</div>`}
    </div>`;
  }
  function bindAdmin(c, L, tabs, list, cast, tpls, groups) {
    const root = c.$("#adminRoot");
    const again = () => renderAdmin(c, tabs);
    const find = (el) => list.find((b) => b.id === el.closest("[data-bid]").dataset.bid);
    const inCast = () => [...document.querySelectorAll(".bt-castrow")].map((r) => ({ name: r.querySelector(".bt-cname").value.trim(), out: r.querySelector(".bt-cout").checked })).filter((p) => p.name);
    const alive = () => (document.querySelector(".bt-castrow") ? inCast() : cast).filter((p) => !p.out).map((p) => p.name);
    const make = (x, round, opensAt) => Store.betsSave({ league, cat: x.cat, round, title: x.title, points: x.points, bonus: false, options: x.cast ? alive() : x.options, opensAt, closesAt: null });
    root.onclick = async (ev) => {
      const t = ev.target;
      const lg = t.closest("[data-aleague]");
      if (lg) { setLeague(lg.dataset.aleague); editing = null; return again(); }
      const tp = t.closest("[data-tpl]");
      if (tp) {
        const x = tpls.find((k) => k.k === tp.dataset.tpl);
        c.$("#bf_title").value = x.title; c.$("#bf_points").value = x.points; c.$("#bf_cat").value = x.cat || "";
        c.$("#bf_opts").value = (x.cast ? alive() : x.options || []).join("\n");
        if (x.season && !c.$("#bf_round").value) c.$("#bf_round").value = L.aSeasonRound;
        c.$("#bf_title").focus(); return;
      }
      if (t.closest("#bfCast")) { c.$("#bf_opts").value = alive().join("\n"); return; }
      if (t.closest("#bfCancel")) { editing = null; return again(); }
      if (t.closest("#btAddP")) { c.$("#btCast").insertAdjacentHTML("beforeend", castRow(c, L, { name: "", out: false })); c.$("#btCast .bt-castrow:last-child .bt-cname").focus(); return; }
      if (t.closest("[data-cdel]")) { t.closest(".bt-castrow").remove(); return; }
      const cp = t.closest("#btCopy");
      if (cp) { try { await navigator.clipboard.writeText(cp.dataset.link); c.toast(L.aCopied); } catch (e) { prompt(L.aCodeLink, cp.dataset.link); } return; }
      try {
        if (t.closest("#btSaveCast")) { await Store.betsSaveSettings({ season: c.$("#bt_season").value, lgPlayers: inCast() }); c.toast(L.aCastSaved); return again(); }
        if (t.closest("#btSeason")) {
          const chosen = [...document.querySelectorAll("[data-setpl]:checked")].map((x) => tpls.find((k) => k.k === x.dataset.setpl));
          if (!chosen.length || (chosen.some((x) => x.cast) && alive().length < 2)) { c.toast(L.aEpNeed); return; }
          for (const x of chosen) await make(x, L.aSeasonRound, new Date().toISOString());
          c.toast(fill(L.aEpDone, { n: chosen.length })); return again();
        }
        const lr = t.closest("[data-lockround]");
        if (lr) { if (!confirm(L.aLockConfirm)) return; await Store.betsLock(groups.open.filter((b) => b.round === lr.dataset.lockround).map((b) => b.id)); c.toast(L.aLocked); return again(); }
        const or = t.closest("[data-openround]");
        if (or) { await Store.betsOpenNow(groups.upcoming.filter((b) => b.round === or.dataset.openround).map((b) => b.id)); c.toast(L.aOpened); return again(); }
        if (t.closest("[data-block]")) { await Store.betsLock([find(t).id]); c.toast(L.aLocked); return again(); }
        if (t.closest("[data-bopen]")) { await Store.betsOpenNow([find(t).id]); c.toast(L.aOpened); return again(); }
        if (t.closest("[data-bedit]")) { editing = { ...find(t) }; again(); setTimeout(() => c.$("#btFormBox").scrollIntoView({ behavior: "smooth" }), 50); return; }
        if (t.closest("[data-bdup]")) { const b = find(t); editing = { ...b, id: null, answers: null, opens_at: null, closes_at: null }; again(); setTimeout(() => c.$("#btFormBox").scrollIntoView({ behavior: "smooth" }), 50); return; }
        if (t.closest("[data-bdel]")) { if (!confirm(L.aDelConfirm)) return; await Store.betsDelete(find(t).id); return again(); }
        const cb = t.closest("[data-bcancel]"); if (cb) { await Store.betsCancel(find(t).id, cb.dataset.bcancel === "1"); return again(); }
        if (t.closest("[data-breopen]")) { await Store.betsResolve(find(t).id, null); return again(); }
        if (t.closest("[data-bjudge]")) {
          const row = t.closest("[data-bid]"); const ans = [...row.querySelectorAll("[data-ans]:checked")].map((x) => Number(x.dataset.ans));
          if (!ans.length) { c.toast(L.aPickOne); return; }
          await Store.betsResolve(row.dataset.bid, ans); c.toast(L.aResolved); return again();
        }
      } catch (err) { c.toast(errTxt(c, err)); }
    };
    c.$("#btForm").onsubmit = async (ev) => {
      ev.preventDefault();
      const opts = c.$("#bf_opts").value.split("\n").map((x) => x.trim()).filter(Boolean);
      const o = c.$("#bf_opens").value, z = c.$("#bf_closes").value;
      const b = { id: editing && editing.id, league, cat: c.$("#bf_cat").value, round: c.$("#bf_round").value.trim(), title: c.$("#bf_title").value.trim(), detail: c.$("#bf_detail").value.trim(), options: opts,
        points: c.$("#bf_points").value, bonus: c.$("#bf_bonus").checked, opensAt: o ? new Date(o).toISOString() : new Date().toISOString(), closesAt: z ? new Date(z).toISOString() : null };
      if (b.title.length < 3 || opts.length < 2 || (b.closesAt && new Date(b.closesAt) <= new Date(b.opensAt))) { c.toast(L.aNeed); return; }
      try { await Store.betsSave(b); editing = null; c.toast(L.aSaved); again(); } catch (err) { c.toast(errTxt(c, err)); }
    };
    const ep = c.$("#btEp");
    if (ep) ep.onsubmit = async (ev) => {
      ev.preventDefault();
      const name = c.$("#ep_name").value.trim(), at = c.$("#ep_at").value;
      const chosen = [...ep.querySelectorAll("[data-eptpl]:checked")].map((x) => tpls.find((k) => k.k === x.dataset.eptpl));
      if (!name || !chosen.length || (chosen.some((x) => x.cast) && alive().length < 2)) { c.toast(L.aEpNeed); return; }
      try {
        const opensAt = at ? new Date(at).toISOString() : new Date().toISOString();
        for (const x of chosen) await make(x, name, opensAt);
        c.toast(fill(L.aEpDone, { n: chosen.length })); again();
      } catch (err) { c.toast(errTxt(c, err)); }
    };
    const cf = c.$("#btCode");
    if (cf) cf.onsubmit = async (ev) => {
      ev.preventDefault();
      try { await Store.betsSetCode(c.$("#bt_code_a").value); c.toast(L.aCodeSaved); again(); } catch (err) { c.toast(errTxt(c, err)); }
    };
  }
  window.LEONE_BETS = { render, renderAdmin };
})();
