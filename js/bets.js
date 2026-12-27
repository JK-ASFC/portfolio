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
  const SEASON = ["Saison", "Season"];
  // listes par défaut (modifiables dans Organiser) : rôles révélables et façons de quitter le jeu
  const DEF_ROLES = ["🐺 Loup-Garou", "🔮 Voyante", "🧪 Sorcière", "👧 Petite fille", "💘 Cupidon", "🏹 Chasseur", "🎖️ Élu Maire", "🧑‍🌾 Simple villageois"];
  const DEF_FATES = ["🗳️ Tué par les villageois", "🐺 Tué par les loups", "🧪 Tué par la sorcière", "💔 Tué par amour", "🏹 Tué par le chasseur", "🏁 Jusqu'à la finale"];
  // clé de comparaison : sans emoji, accents, espaces ni casse (« 🐺 Loup-Garou » → « loupgarou »)
  const norm = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const rolesOf = (set) => (set && set.lgRoles && set.lgRoles.length ? set.lgRoles : DEF_ROLES);
  const fatesOf = (set) => (set && set.lgFates && set.lgFates.length ? set.lgFates : DEF_FATES);
  let customCats = [];
  // casting de la saison 3 (Canal+) d'après la presse : 12 joueurs connus sur 15, à compléter dans Organiser
  const S3_CAST = [["Julian", "Ex-inspecteur des impôts"], ["Élisabeth", "Diplomate"], ["Lydia", "Rôliste"], ["Amir", "Avocat d'affaires"], ["Biliana", "Experte en sciences cognitives"],
    ["Franck", "Ex-arbitre international de football"], ["Douce", "Essayiste"], ["Joseph", "Mathématicien"], ["Shannen", ""], ["Hakan", "Éducateur spécialisé"], ["Caroline", "Neurochirurgienne"], ["Michèle", "Factrice"]];
  const avatar = (c, p, cls = "") => (p && p.photo ? `<img class="bt-avatar is-photo ${cls}" src="${c.esc(p.photo)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="bt-avatar ${cls}" aria-hidden="true">${c.esc(String((p && p.name) || "?").slice(0, 1).toUpperCase())}</span>`);
  let castByName = new Map();
  const catKeys = () => ["role", "event", "outcome", ...customCats.map((x) => x.k), ""];
  const catName = (L, k) => { const x = customCats.find((y) => y.k === k); return x ? `${x.emoji ? x.emoji + " " : ""}${x.label}` : L.cats[k] || ""; };
  const catChip = (L, k) => { const x = customCats.find((y) => y.k === k); return x ? `${x.emoji ? x.emoji + " " : ""}${x.label}` : L.catShort[k] || ""; };
  const isFiche = (b) => /^who:/.test(b.topic || "");
  /** Une fiche dupliquée puis renommée garde l'ancien personnage dans son lien : c'est le titre qui dit de qui on parle. */
  function topicOf(b, cast) {
    const m = /^who:([^:]+):(role|fate)$/.exec(b.topic || ""), title = norm(b.title);
    if (!m || title.includes(m[1])) return b.topic || "";
    const p = (cast || []).find((x) => title.includes(norm(x.name)));
    return p ? `who:${norm(p.name)}:${m[2]}` : b.topic;
  }
  /** Ce qu'une réponse révèle sur les personnages : [{ name, role } ou { name, fate, round }] */
  function factsOf(b, answers, set, roundNow) {
    const cast = set.lgPlayers || [], opts = (answers || []).map((i) => (b.options || [])[i]).filter(Boolean);
    const who = (n) => (cast.find((p) => norm(p.name) === norm(n)) || {}).name;
    const [kind, key, what] = String(b.topic || "").split(":");
    const from = (l, k) => l.find((x) => norm(x) === k), stays = (x) => /finale/.test(norm(x)); // « jusqu'à la finale » : pas une élimination
    if (kind === "role") { const role = from(rolesOf(set), key); return role ? opts.map(who).filter(Boolean).map((name) => ({ name, role })) : []; }
    if (kind === "fate") { const fate = from(fatesOf(set), key); return fate && !stays(fate) ? opts.map(who).filter(Boolean).map((name) => ({ name, fate, round: b.round || roundNow })) : []; }
    if (kind !== "who" || !who(key)) return [];
    return what === "role" ? opts.map((role) => ({ name: who(key), role })) : opts.filter((x) => !stays(x)).slice(0, 1).map((fate) => ({ name: who(key), fate, round: roundNow }));
  }
  const missing = (x, set) => { const p = (set.lgPlayers || []).find((y) => y.name === x.name); return p && (x.role ? !(p.roles || []).some((y) => norm(y) === norm(x.role)) : !p.out); };
  // Organiser : volet ouvert, filtre et recherche des questions (gardés quand la page se redessine)
  let aTab = "live", aState = "all", aQuery = "";
  // 📱 télécommande de soirée : affichée ou non, question en cours, rafraîchissement des votes, écran gardé allumé
  let aRemote = false, aStep = "", aSeen = "", remoteTimer = 0, wake = null;
  const NIGHT = 10 * 3600e3; // une question révélée reste dans la soirée pendant 10 h
  // affichages en grand (projecteur du cinéma, écran TV) pour une ligue : [mode, FR, EN]
  const TV_MODES = [["bets", "🏆 Classement", "🏆 Leaderboard"], ["cast", "🐺 Personnages", "🐺 Characters"], ["break", "☕ Entracte", "☕ Intermission"], ["trophies", "🏅 Trophées", "🏅 Awards"]];
  const TX = {
    fr: {
      leagues: { lg: "🐺 Loup Garou", leone: "🎯 Paris LEONE" },
      leads: { lg: "Ton Petit Prono version Loups-Garous : devine les rôles, les éliminations et le vainqueur pendant la Watch Party, et grimpe au classement !", leone: "Des paris pour s'amuser entre voisins : matchs, défis, soirées… L'organisateur les lance au fil du planning." },
      views: { pronos: "🎯 Pronostics", cast: "🎭 Personnages", board: "🏆 Classement", me: "👤 Mon profil" },
      cats: { role: "🎭 Les rôles", event: "⚡ Les événements", outcome: "🏆 L'issue du jeu", "": "🎯 Paris" },
      catShort: { role: "Rôle", event: "Événement", outcome: "Issue du jeu", "": "" },
      online: "Les paris demandent la base partagée du site.",
      adminRecovery: "Récupérer le compte d’un joueur", adminRecoveryHelp: "Saisis son pseudo exact. Transmets le nouveau code en privé au joueur. Il remplace son ancien code.", codeFor: "Code pour {p}",
      recovery: "Mon code de récupération", issue: "Générer un code personnel", saveCode: "Garde ce code pour retrouver ton pseudo, tes pronostics et tes points sur un autre appareil. Générer un nouveau code remplace le précédent.", restore: "Reprendre mon pseudo", personal: "Code personnel", restored: "Pseudo et pronostics récupérés.",
      joinT: "Rejoins la partie", pseudo: "Pseudo", pseudoPh: "ex. LoupSolitaire", join: "Je joue 🎯", pseudoHint: "Ton pseudo apparaît dans le classement : évite ton nom de famille et ton numéro d'appartement.",
      privateT: "🔒 Partie privée", privateHelp: "Entre le code donné par l'organisateur (ou ouvre le lien d'invitation).", code: "Code de la partie", codePh: "ex. LOUP42",
      rank: "{r}ᵉ sur {n}", rank1: "1ᵉʳ sur {n}", noRank: "Pas encore classé",
      rename: "Changer de pseudo", leave: "Quitter le jeu", leaveConfirm: "Quitter le jeu ? Ton pseudo et tous tes pronostics seront effacés.", left: "Tu as quitté le jeu.", joined: "C'est parti, {p} ! 🎯", renamed: "Pseudo changé ✓",
      rulesT: "Règles & barème",
      rules: ["L'organisateur ouvre les pronostics pendant l'émission (ou avant). Tu peux changer d'avis tant que c'est ouvert.",
        "Dès la révélation à l'écran, il les 🔒 bloque : ton pronostic est alors définitif.",
        "Il renseigne la bonne réponse : les points tombent tout seuls et le classement se met à jour.",
        "💎 Audace : +50 % si 25 % des joueurs ou moins ont trouvé (au moins 4 joueurs).",
        "🔥 Série : +5 points à chaque 3ᵉ bonne réponse d'affilée.",
        "⏩ Anticipation (rôles) : +5 points par épisode d'avance sur la révélation. Ex. Loup révélé à l'épisode 4 : trouvé à l'ép. 1 = 30 pts, ép. 2 = 25, ép. 3 = 20, ép. 4 = 15. Si tu changes d'avis, c'est la date de ton dernier choix qui compte.",
        "🤝 Arrivée en cours de saison : tu reçois la moitié des points gagnés en moyenne sur les questions déjà fermées avant ton premier pronostic (classement général seulement).",
        "🤫 Les pronostics restent secrets jusqu'au blocage : ensuite seulement, le baromètre montre ce que le groupe a pensé."],
      scaleT: "Barème", scale: [["Identifier un Loup-Garou (+5 par épisode d'avance)", 15], ["Identifier un rôle spécial (Voyante, Sorcière…)", 15], ["Prédire le prochain éliminé", 10], ["Prédire un événement précis", 5], ["Trouver le camp gagnant", 20], ["Trouver le gagnant individuel", 30]],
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
      secPast: "📜 Pronos passés & résolus", secLive: "🔥 Pronos en cours", secSeason: "🏆 Pronos de la saison", fiches: "🃏 Fiches personnages",
      pastSum: "{n} pronostic(s) tranché(s) · {p} pts gagnés", noLive: "Aucun pronostic en cours. L'organisateur les ouvre pendant l'émission : reste dans le coin !", noSeason: "Pas encore de pronostics sur toute la saison.", noPast: "Les résultats apparaîtront ici après les premières révélations.",
      early: "⏩ anticipation +{n}", baro: "📊 Baromètre : {p} % misent sur « {o} »", baroN: "{n} joueur(s)",
      statRoles: "rôles trouvés", statEarly: "anticipation", bestT: "💡 Mes meilleures intuitions", bestLine: "seulement {p} % avaient trouvé", noBest: "Tes coups de génie apparaîtront ici.",
      rolesT: "Rôle(s)", outOn: "{f} · {r}",
      err: { BET_RECOVERY: "Ce code personnel est incorrect.", BET_DEVICE: "Cet appareil a déjà un profil.", BET_PSEUDO: "Ce pseudo est déjà pris : choisis-en un autre.", BET_JOIN: "Rejoins d'abord la partie.", BET_CODE: "Code de partie incorrect.", CLOSED: "Trop tard : les pronostics sont bloqués.", NOT_STARTED: "Ce pronostic n'est pas encore ouvert." },
      // organisateur
      aNewLg: "＋ Nouvelle ligue", aLgHelp: "Une ligue de pronos pour une autre émission ou un événement : Koh-Lanta, Star Academy, matchs de foot, Eurovision… Elle a son propre classement et compte dans le classement de l'année.",
      aLgEmoji: "Emoji", aLgName: "Nom", aLgNamePh: "ex. Koh-Lanta", aLgLead: "Phrase d'accroche (facultatif)", aLgCreate: "Créer la ligue", aLgCreated: "Ligue créée ✓",
      aLgDel: "🗑️ Retirer cette ligue du site", aLgDelConfirm: "Retirer cette ligue ? Les paris restent enregistrés mais ne sont plus affichés.", aLgDeleted: "Ligue retirée",
      aLiveT: "🎬 Pendant l'émission", aLiveHelp: "① Ouvre les pronostics → ② 🔒 bloque-les dès la révélation à l'écran → ③ coche la bonne réponse → les points tombent → ④ ouvre la manche suivante.",
      aOpenNow: "▶️ Ouvrir", aLock: "🔒 Bloquer", aLockRound: "🔒 Bloquer tout « {r} »", aOpenRound: "▶️ Ouvrir tout « {r} »", aLocked: "Pronostics bloqués 🔒", aOpened: "Pronostics ouverts ▶️", aLockConfirm: "Bloquer ? Plus personne ne pourra changer son pronostic.",
      aCodeT: "🔒 Partie privée", aCodeHelp: "Avec un code, seuls ceux qui ont le code (ou le lien d'invitation) voient et rejoignent la partie. Vide = ouvert à tous les résidents. Les joueurs déjà inscrits restent.", aCodeSave: "Enregistrer le code", aCodeSaved: "Code enregistré ✓", aCodeLink: "Lien d'invitation", aCopy: "Copier", aCopied: "Lien copié ✓",
      aCastT: "🐺 Candidats de l'émission", aCastHelp: "Ils servent de réponses aux pronostics. Coche « éliminé » au fil des épisodes : ils restent visibles mais barrés. ▲ ▼ : change l'ordre d'affichage (puis « Enregistrer les candidats »).", aSeason: "Saison", aSeasonPh: "ex. Saison 3", aAddPlayer: "＋ Candidat", aOut: "Éliminé", aName: "Prénom", aJob: "Métier",
      aPhoto: "Ajouter une photo", aPhotoUrl: "Photo depuis une adresse web", aPhotoDel: "Retirer la photo", aPhotoUrlAsk: "Adresse de l'image (clic droit sur la photo → « Copier l'adresse de l'image »)", aPhotoBad: "Il faut une adresse qui commence par https://", aPhotoSending: "Envoi de la photo…", aPhotoSaved: "Photo enregistrée ✓", aPhotoGone: "Photo retirée ✓",
      cBkT: "💾 Sauvegarde des personnages", cBkHelp: "Garde tes candidats de côté (photo, métier, rôles, destin) pour ne jamais les perdre et les remettre en un clic. Un candidat retiré de la liste est automatiquement gardé ici quand tu enregistres.",
      cBkAll: "💾 Enregistrer tous les personnages comme modèles", cBkModels: "Personnages gardés ({n})", cBkIn: "dans la liste", cBkPut: "↩️ Remettre les cochés dans la liste",
      cBkPutAsk: "Remettre {n} personnage(s) dans la liste des candidats ?", cBkPut1: "{n} personnage(s) remis ✓", cBkAlready: "Ces personnages sont déjà dans la liste.",
      cBkSavedN: "{n} personnage(s) gardé(s) ✓", cBkKept: "Candidats enregistrés ✓ ({n} retiré(s), gardé(s) dans la sauvegarde)",
      cBkFileHelp: "Exporter : un fichier avec les candidats (photo, métier, rôles, destin), les personnages gardés, la saison, les rôles et destins. Importer : ajoute les personnages qui manquent, sans doublon.",
      cBkExported: "Sauvegarde téléchargée : {n} personnage(s) ✓", cBkBadFile: "Ce fichier n'est pas une sauvegarde des personnages LEONE.",
      cBkImpAsk: "Ajouter {n} candidat(s) à la liste et {m} personnage(s) gardé(s) ?", cBkImported: "Importé : {n} candidat(s) et {m} personnage(s) gardé(s) ✓",
      aBkT: "💾 Sauvegarde & modèles", aBkHelp: "Garde tes questions de côté pour ne jamais les perdre : enregistre-les comme modèles (pour les remettre en un clic) ou exporte un fichier de sauvegarde. Un prono supprimé est automatiquement gardé dans les modèles.",
      aBkAll: "💾 Enregistrer tous les pronos de cette ligue comme modèles", aBkModels: "Modèles de cette ligue ({n})", aBkNone: "Aucun modèle pour l'instant.", aBkTick: "Tout cocher",
      aBkPut: "↩️ Remettre les pronos cochés", aBkDel: "🗑️ Retirer des modèles", aBkPick: "Coche au moins un modèle.", aBkPutAsk: "Remettre {n} prono(s) ? Ils seront ouverts tout de suite (à bloquer toi-même).",
      aBkPut1: "{n} prono(s) remis en jeu ✓", aBkDelAsk: "Retirer {n} modèle(s) ? (les pronos en cours ne changent pas)", aBkSavedN: "{n} nouveau(x) modèle(s) enregistré(s) ✓", aBkSaved1: "Gardé dans les modèles ✓",
      aBkAlready: "Ce prono est déjà dans les modèles.", aBkKept: "Prono supprimé (gardé dans les modèles).", aBkOne: "💾 Modèle", aBkOneHelp: "Garder cette question dans les modèles",
      aBkFileT: "📁 Fichier de sauvegarde", aBkFileHelp: "Exporter : un fichier avec tous les pronos de toutes les ligues (questions, réponses, dates, ordre), les modèles et les ligues — sans les votes des joueurs. Importer : remet ce qui manque, sans créer de doublon.",
      aBkExport: "⬇️ Exporter (fichier)", aBkImport: "⬆️ Importer un fichier", aBkExported: "Sauvegarde téléchargée : {n} prono(s) ✓", aBkBadFile: "Ce fichier n'est pas une sauvegarde des Paris LEONE.",
      aBkNothing: "Rien à importer : tout est déjà là.", aBkImpAsk: "Importer {n} prono(s), {m} modèle(s) et {l} ligue(s) ?", aBkImported: "Importé : {n} prono(s) et {m} modèle(s) ✓",
      aOrderT: "↕️ Ordre d'affichage des pronos", aOrderHelp: "Monte ou descends les pronos avec ▲ ▼, puis enregistre : les joueurs les verront dans cet ordre (dans chaque rubrique). Les nouveaux pronos se placent à la fin tant que tu ne les ranges pas.",
      aOrderSave: "Enregistrer l'ordre", aOrderAuto: "↺ Ordre automatique", aOrderAutoAsk: "Revenir à l'ordre automatique (par date) pour cette ligue ?", aOrderSaved: "Ordre enregistré ✓",
      aOrdOpen: "ouvert", aOrdClosed: "à trancher", aOrdSoon: "à venir", aOrdDone: "passé", aUp: "Monter", aDown: "Descendre",
      aS3: "📥 Casting saison 3 (Canal+)", aS3Done: "{n} candidat(s) ajouté(s) : vérifie, complète (photos, 3 joueurs manquants) puis enregistre.", aSaveCast: "Enregistrer les candidats", aCastSaved: "Candidats enregistrés ✓",
      aNewT: "➕ Nouveau pronostic", aEditT: "✏️ Modifier le pronostic", aTpl: "Modèles", aRound: "Épisode / manche", aRoundPh: "ex. Épisode 3", aTitle: "Question", aDetail: "Précision (facultatif)", aOptions: "Réponses possibles (une par ligne)", aFillCast: "👥 Mettre les candidats encore en jeu",
      aCat: "Catégorie", aPoints: "Points", aBonus: "⭐ Pari bonus (facultatif, plus difficile)", aOpens: "Ouverture", aCloses: "Fermeture automatique (facultatif)", aClosesHelp: "Vide = tu le bloques toi-même avec 🔒 au moment de la révélation.", aSave: "Enregistrer", aCancelEdit: "Annuler", aSaved: "Pronostic enregistré ✓", aNeed: "Il faut une question, au moins 2 réponses (et une fermeture après l'ouverture).",
      aEpT: "📅 Préparer un épisode", aEpHelp: "Crée d'un coup les pronostics de l'épisode, avec les candidats encore en jeu.", aEpName: "Épisode", aEpWhen: "Ouverture", aEpNow: "Tout de suite", aEpLater: "À une date", aEpGo: "Créer les pronostics", aEpDone: "{n} pronostics créés ✓", aEpNeed: "Indique l'épisode et au moins 2 candidats.",
      aSeasonT: "🏆 Pronostics de saison", aSeasonHelp: "Camp gagnant, gagnant individuel, dernier survivant : ouverts dès maintenant, tu les bloqueras quand tu veux (ex. avant la finale).", aSeasonGo: "Créer les pronostics de saison", aSeasonRound: "Saison",
      aPlanT: "🗓️ Tous les pronostics", aToJudge: "⚖️ Bloqués : à révéler", aOpenL: "🔥 Ouverts", aSched: "⏳ Pas encore ouverts", aDone: "✅ Révélés / annulés", aNone: "Rien pour l'instant.",
      aJudgeHelp: "Coche la ou les bonnes réponses (plusieurs possibles, ex. tous les loups), puis valide.", aValidate: "✅ Révéler la réponse", aResolved: "Réponse enregistrée ✓ Points et classement à jour.", aPickOne: "Coche au moins une bonne réponse.",
      aEdit: "Modifier", aDup: "Dupliquer", aCancelBet: "Annuler", aRestore: "Rétablir", aDel: "Supprimer", aDelConfirm: "Supprimer ce pronostic et les réponses des joueurs ?", aReopen: "Corriger la réponse",
      aBets: "{n} pronostic(s)", aAnswer: "Réponse : {x}", aManual: "fermeture manuelle",
      aCatT: "🏷️ Catégories & listes", aCatHelp: "Crée tes propres catégories (emoji + nom) pour suivre les rebondissements : elles apparaissent dans « Nouveau pronostic ». Les rôles et les destins servent aux fiches pronos et aux boutons 🎭 Révéler / 🪦 Éliminer.",
      aCatEmoji: "Emoji", aCatLabel: "Nom de la catégorie", aAddCat: "＋ Catégorie", aRoles: "Rôles révélables (un par ligne)", aFates: "Façons de quitter le jeu (une par ligne)", aSaveCats: "Enregistrer", aCatsSaved: "Catégories et listes enregistrées ✓",
      aDelDone: "🗑️ Supprimer les {n} pronos passés et résolus", aDelDoneHelp: "Ils disparaissent de la page des joueurs (avec leurs points). Les questions sont gardées dans les modèles.",
      aDelDoneAsk: "Supprimer les {n} pronos passés et résolus ? Les points gagnés dessus seront retirés du classement. Les questions restent dans les modèles.", aDelDoneOk: "{n} prono(s) passé(s) supprimé(s) ✓ (gardés dans les modèles)",
      aZeroDel: "Supprimer aussi les {n} pronos passés et résolus (gardés dans les modèles)",
      aZeroT: "🔄 Remise à zéro de la ligue", aZero: "🔄 Remise à 0 des paris",
      aZeroHelp: "Nouvelle partie : les questions sont gardées, mais tous les pronostics des joueurs, les bonnes réponses et le classement repartent de zéro. Les pronos bloqués sont rouverts.",
      aZeroHelpLg: "Nouvelle partie : les questions et les personnages sont gardés, mais tous les pronostics des joueurs, les bonnes réponses, le classement et les rôles / destins / éliminations des personnages repartent de zéro. Les pronos bloqués sont rouverts.",
      aZeroAsk: "Remettre la ligue à zéro ? Tous les pronostics des joueurs et les bonnes réponses seront effacés (les questions restent). C'est définitif.",
      aZeroAskLg: "Remettre la ligue à zéro ? Tous les pronostics des joueurs, les bonnes réponses et les rôles identifiés des personnages seront effacés (questions et personnages restent). C'est définitif.",
      aZeroType: "Pour confirmer, écris ZERO en majuscules :", aZeroNo: "Remise à zéro annulée.", aZeroDone: "Remise à zéro faite ✓ {n} prono(s) réinitialisé(s), {p} pronostic(s) effacé(s).",
      aReset: "↺ Remise à 0", aResetHelp: "Effacer les rôles révélés, le destin et l'élimination de ce candidat", aResetAsk: "Remettre {p} à zéro ? Ses rôles révélés, son destin et son élimination seront effacés (les points déjà donnés aux pronos ne changent pas).",
      aResetDone: "{p} remis(e) à zéro ✓", aResetAll: "↺ Tout remettre à 0", aResetAllAsk: "Remettre TOUS les candidats à zéro (nouvelle partie) ? Rôles révélés, destins et éliminations seront effacés — les points déjà donnés aux pronos ne changent pas.", aResetAllDone: "Révélations remises à zéro ✓",
      aReveal: "🎭 Révéler", aEliminate: "🪦 Éliminer", aRevealRole: "Rôle révélé", aFate: "Comment ?", aOutRound: "Épisode", aNoRole: "— rôle pas révélé", aConfirm: "✅ Valider et distribuer les points", aActDone: "{p} : {n} pronostic(s) tranché(s), points distribués ✓",
      aCastActHelp: "🎭 Révéler / 🪦 Éliminer : tranche automatiquement les pronostics liés (Qui est Loup ?, fiches, éliminé au vote / dévoré de l'épisode…), bloque ceux encore ouverts et distribue les points, bonus d'anticipation compris. Un éliminé n'est plus proposé dans les nouveaux pronostics mais reste dans les anciens.",
      aFichesGo: "🃏 Créer les fiches pronos des candidats en jeu", aFichesHelp: "Pour chaque candidat en jeu : « quel rôle ? » (15 pts + anticipation) et « quel destin ? » (10 pts). Elles restent ouvertes jusqu'à la révélation : idéal pour les pronostics de moyen terme.", aFichesDone: "{n} fiches créées ✓", aFicheRole: "🎭 {p} : quel rôle ?", aFicheFate: "🪦 {p} : quel destin ?",
      tpl: {
        lg: [
          { k: "wolf", cat: "role", topic: "role:loupgarou", label: "🐺 Qui est Loup-Garou ?", title: "Qui est un Loup-Garou ?", points: 15, cast: true, ep: true },
          { k: "seer", cat: "role", topic: "role:voyante", label: "🔮 Qui est Voyante ?", title: "Qui est la Voyante ?", points: 15, cast: true, ep: true },
          { k: "witch", cat: "role", topic: "role:sorciere", label: "🧪 Qui est Sorcière ?", title: "Qui est la Sorcière ?", points: 15, cast: true, ep: true },
          { k: "special", cat: "role", label: "🎭 Rôle spécial", title: "Qui a le rôle spécial « … » ?", points: 15, cast: true, ep: true },
          { k: "mayor", cat: "role", topic: "role:elumaire", label: "🎖️ Qui sera Maire ?", title: "Qui sera élu Maire ?", points: 10, cast: true, ep: true },
          { k: "vote", cat: "event", topic: "fate:tueparlesvillageois", label: "🗳️ Éliminé au vote", title: "Qui sera éliminé au prochain vote ?", points: 10, cast: true, ep: true },
          { k: "eaten", cat: "event", topic: "fate:tueparlesloups", label: "🌙 Dévoré par les Loups", title: "Qui va être dévoré par les Loups ?", points: 10, cast: true, ep: true },
          { k: "seen", cat: "event", label: "👁️ Découvrir une identité", title: "Qui va découvrir l'identité d'un autre joueur ?", points: 5, cast: true, ep: true },
          { k: "saved", cat: "event", label: "🛡️ Qui sera sauvé ?", title: "Qui va être sauvé ?", points: 5, cast: true, ep: true },
          { k: "camp", cat: "outcome", label: "⚔️ Camp gagnant", title: "Quel camp gagnera : les Loups ou les Villageois ?", points: 20, options: ["🐺 Les Loups-Garous", "🧑‍🌾 Les Villageois"], season: true },
          { k: "winner", cat: "outcome", label: "👑 Gagnant de la partie", title: "Qui gagnera la partie ?", points: 30, cast: true, season: true },
          { k: "last", cat: "outcome", label: "🏁 Dernier survivant", title: "Qui ira le plus loin (dernier survivant) ?", points: 20, cast: true, season: true }
        ],
        leone: [
          { k: "yesno", cat: "", label: "✅ Oui / Non", title: "", points: 1, options: ["Oui", "Non"] },
          { k: "match", cat: "", label: "⚽ Match", title: "Qui va gagner le match ?", points: 2, options: ["Équipe 1", "Match nul", "Équipe 2"] },
          { k: "free", cat: "", label: "✍️ Pari libre", title: "", points: 1, options: [] },
          { k: "oscar", cat: "", label: "🏆 Oscars : meilleur film", title: "Quel film gagnera l'Oscar du meilleur film ?", points: 5, options: [] },
          { k: "oscarp", cat: "", label: "🎭 Oscars : meilleur acteur / actrice", title: "Qui gagnera l'Oscar du meilleur acteur ?", points: 3, options: [] },
          { k: "cesar", cat: "", label: "🇫🇷 César du meilleur film", title: "Quel film gagnera le César du meilleur film ?", points: 5, options: [] },
          { k: "cinestars", cat: "", label: "⭐ Ciné LEONE : la note du film", title: "Quelle note moyenne aura le film de la prochaine séance LEONE ?", points: 2, options: ["Moins de 3 ★", "De 3 à 4 ★", "Plus de 4 ★"] },
          { k: "cinecount", cat: "", label: "🙋 Ciné LEONE : combien de spectateurs ?", title: "Combien de personnes viendront à la prochaine séance LEONE ?", points: 2, options: ["Moins de 5", "De 5 à 10", "Plus de 10"] }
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
      adminRecovery: "Recover a player’s account", adminRecoveryHelp: "Enter the exact nickname. Send the new code privately to the player. It replaces their previous code.", codeFor: "Code for {p}",
      recovery: "My recovery code", issue: "Generate a personal code", saveCode: "Save this code to restore your nickname, predictions and points on another device. Generating a new code replaces the previous one.", restore: "Restore my nickname", personal: "Personal code", restored: "Your nickname and predictions have been restored.",
      joinT: "Join the game", pseudo: "Nickname", pseudoPh: "e.g. LoneWolf", join: "I'm in 🎯", pseudoHint: "Your nickname shows on the leaderboard: avoid your surname and your apartment number.",
      privateT: "🔒 Private game", privateHelp: "Enter the code from the organiser (or open the invitation link).", code: "Game code", codePh: "e.g. WOLF42",
      rank: "#{r} of {n}", rank1: "#1 of {n}", noRank: "Not ranked yet",
      rename: "Change nickname", leave: "Leave the game", leaveConfirm: "Leave the game? Your nickname and all your predictions will be erased.", left: "You left the game.", joined: "Let's go, {p}! 🎯", renamed: "Nickname changed ✓",
      rulesT: "Rules & scoring",
      rules: ["The organiser opens predictions during (or before) the show. You can change your mind while they're open.",
        "As soon as it's revealed on screen, they get 🔒 locked: your prediction is final.",
        "The organiser enters the right answer: points are added and the leaderboard updates by itself.",
        "💎 Daring: +50% if 25% of players or fewer got it right (4 players minimum).",
        "🔥 Streak: +5 points for every 3rd right answer in a row.",
        "⏩ Early call (roles): +5 points per episode ahead of the reveal. E.g. Werewolf revealed in episode 4: found in ep. 1 = 30 pts, ep. 2 = 25, ep. 3 = 20, ep. 4 = 15. If you change your mind, your last pick's date counts.",
        "🤝 Joining mid-season: you get half the average points earned on questions that closed before your first prediction (overall leaderboard only).",
        "🤫 Predictions stay secret until locked: only then does the barometer show what the group thought."],
      scaleT: "Scoring", scale: [["Spot a Werewolf (+5 per episode ahead)", 15], ["Spot a special role (Seer, Witch…)", 15], ["Predict the next eliminated", 10], ["Predict a specific event", 5], ["Find the winning side", 20], ["Find the individual winner", 30]],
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
      secPast: "📜 Past & settled predictions", secLive: "🔥 Current predictions", secSeason: "🏆 Season predictions", fiches: "🃏 Character cards",
      pastSum: "{n} settled prediction(s) · {p} pts won", noLive: "No current predictions. The organiser opens them during the show: stay tuned!", noSeason: "No whole-season predictions yet.", noPast: "Results show up here after the first reveals.",
      early: "⏩ early call +{n}", baro: "📊 Barometer: {p}% bet on “{o}”", baroN: "{n} player(s)",
      statRoles: "roles found", statEarly: "early calls", bestT: "💡 My best calls", bestLine: "only {p}% got it", noBest: "Your strokes of genius will show here.",
      rolesT: "Role(s)", outOn: "{f} · {r}",
      err: { BET_RECOVERY: "Incorrect personal code.", BET_DEVICE: "This device already has a profile.", BET_PSEUDO: "This nickname is taken: pick another one.", BET_JOIN: "Join the game first.", BET_CODE: "Wrong game code.", CLOSED: "Too late: predictions are locked.", NOT_STARTED: "This prediction isn't open yet." },
      aNewLg: "＋ New league", aLgHelp: "A predictions league for another show or event: Survivor, Star Academy, football matches, Eurovision… It has its own leaderboard and counts in the yearly ranking.",
      aLgEmoji: "Emoji", aLgName: "Name", aLgNamePh: "e.g. Survivor", aLgLead: "Tagline (optional)", aLgCreate: "Create the league", aLgCreated: "League created ✓",
      aLgDel: "🗑️ Remove this league from the site", aLgDelConfirm: "Remove this league? Bets stay saved but are no longer shown.", aLgDeleted: "League removed",
      aLiveT: "🎬 During the show", aLiveHelp: "① Open predictions → ② 🔒 lock them as soon as it's revealed on screen → ③ tick the right answer → points are added → ④ open the next round.",
      aOpenNow: "▶️ Open", aLock: "🔒 Lock", aLockRound: "🔒 Lock all “{r}”", aOpenRound: "▶️ Open all “{r}”", aLocked: "Predictions locked 🔒", aOpened: "Predictions open ▶️", aLockConfirm: "Lock? Nobody will be able to change their prediction.",
      aCodeT: "🔒 Private game", aCodeHelp: "With a code, only people with the code (or invitation link) can see and join. Empty = open to all residents. Existing players stay.", aCodeSave: "Save code", aCodeSaved: "Code saved ✓", aCodeLink: "Invitation link", aCopy: "Copy", aCopied: "Link copied ✓",
      aCastT: "🐺 Contestants of the show", aCastHelp: "They're the answers of predictions. Tick “eliminated” as episodes go: they stay visible but crossed out. ▲ ▼: change the display order (then “Save contestants”).", aSeason: "Season", aSeasonPh: "e.g. Season 3", aAddPlayer: "＋ Contestant", aOut: "Eliminated", aName: "First name", aJob: "Job",
      aPhoto: "Add a photo", aPhotoUrl: "Photo from a web address", aPhotoDel: "Remove the photo", aPhotoUrlAsk: "Image address (right-click the photo → “Copy image address”)", aPhotoBad: "The address must start with https://", aPhotoSending: "Uploading the photo…", aPhotoSaved: "Photo saved ✓", aPhotoGone: "Photo removed ✓",
      cBkT: "💾 Characters backup", cBkHelp: "Keep your contestants safe (photo, job, roles, fate) so you never lose them and can put them back in one click. A contestant removed from the list is automatically kept here when you save.",
      cBkAll: "💾 Save all characters as templates", cBkModels: "Kept characters ({n})", cBkIn: "in the list", cBkPut: "↩️ Put the ticked ones back in the list",
      cBkPutAsk: "Put {n} character(s) back in the contestants list?", cBkPut1: "{n} character(s) back ✓", cBkAlready: "These characters are already in the list.",
      cBkSavedN: "{n} character(s) kept ✓", cBkKept: "Contestants saved ✓ ({n} removed, kept in the backup)",
      cBkFileHelp: "Export: one file with the contestants (photo, job, roles, fate), the kept characters, the season, roles and fates. Import: adds the missing characters, without duplicates.",
      cBkExported: "Backup downloaded: {n} character(s) ✓", cBkBadFile: "This file is not a LEONE characters backup.",
      cBkImpAsk: "Add {n} contestant(s) to the list and {m} kept character(s)?", cBkImported: "Imported: {n} contestant(s) and {m} kept character(s) ✓",
      aBkT: "💾 Backup & templates", aBkHelp: "Keep your questions safe: save them as templates (to put them back in one click) or export a backup file. A deleted prediction is automatically kept in the templates.",
      aBkAll: "💾 Save all predictions of this league as templates", aBkModels: "Templates of this league ({n})", aBkNone: "No template yet.", aBkTick: "Tick all",
      aBkPut: "↩️ Put the ticked predictions back", aBkDel: "🗑️ Remove from templates", aBkPick: "Tick at least one template.", aBkPutAsk: "Put {n} prediction(s) back? They will open right away (lock them yourself).",
      aBkPut1: "{n} prediction(s) back in play ✓", aBkDelAsk: "Remove {n} template(s)? (running predictions don't change)", aBkSavedN: "{n} new template(s) saved ✓", aBkSaved1: "Kept in the templates ✓",
      aBkAlready: "This prediction is already in the templates.", aBkKept: "Prediction deleted (kept in the templates).", aBkOne: "💾 Template", aBkOneHelp: "Keep this question in the templates",
      aBkFileT: "📁 Backup file", aBkFileHelp: "Export: one file with every prediction of every league (questions, answers, dates, order), the templates and leagues — without players' votes. Import: puts back what's missing, without duplicates.",
      aBkExport: "⬇️ Export (file)", aBkImport: "⬆️ Import a file", aBkExported: "Backup downloaded: {n} prediction(s) ✓", aBkBadFile: "This file is not a LEONE bets backup.",
      aBkNothing: "Nothing to import: everything is already there.", aBkImpAsk: "Import {n} prediction(s), {m} template(s) and {l} league(s)?", aBkImported: "Imported: {n} prediction(s) and {m} template(s) ✓",
      aOrderT: "↕️ Display order of predictions", aOrderHelp: "Move predictions up or down with ▲ ▼, then save: players will see them in this order (within each section). New predictions go to the end until you place them.",
      aOrderSave: "Save order", aOrderAuto: "↺ Automatic order", aOrderAutoAsk: "Go back to the automatic order (by date) for this league?", aOrderSaved: "Order saved ✓",
      aOrdOpen: "open", aOrdClosed: "to judge", aOrdSoon: "upcoming", aOrdDone: "past", aUp: "Move up", aDown: "Move down",
      aS3: "📥 Season 3 cast (Canal+)", aS3Done: "{n} contestant(s) added: check, complete (photos, 3 missing players) then save.", aSaveCast: "Save contestants", aCastSaved: "Contestants saved ✓",
      aNewT: "➕ New prediction", aEditT: "✏️ Edit prediction", aTpl: "Templates", aRound: "Episode / round", aRoundPh: "e.g. Episode 3", aTitle: "Question", aDetail: "Details (optional)", aOptions: "Possible answers (one per line)", aFillCast: "👥 Use contestants still in the game",
      aCat: "Category", aPoints: "Points", aBonus: "⭐ Bonus bet (optional, harder)", aOpens: "Opens", aCloses: "Automatic close (optional)", aClosesHelp: "Empty = you lock it yourself with 🔒 at the reveal.", aSave: "Save", aCancelEdit: "Cancel", aSaved: "Prediction saved ✓", aNeed: "A question, at least 2 answers (and a close after the opening) are needed.",
      aEpT: "📅 Prepare an episode", aEpHelp: "Creates the episode's predictions at once, with the contestants still in the game.", aEpName: "Episode", aEpWhen: "Opening", aEpNow: "Right now", aEpLater: "At a date", aEpGo: "Create predictions", aEpDone: "{n} predictions created ✓", aEpNeed: "Enter the episode and at least 2 contestants.",
      aSeasonT: "🏆 Season predictions", aSeasonHelp: "Winning side, individual winner, last survivor: open now, lock them whenever you like (e.g. before the final).", aSeasonGo: "Create season predictions", aSeasonRound: "Season",
      aPlanT: "🗓️ All predictions", aToJudge: "⚖️ Locked: to reveal", aOpenL: "🔥 Open", aSched: "⏳ Not open yet", aDone: "✅ Revealed / cancelled", aNone: "Nothing yet.",
      aJudgeHelp: "Tick the right answer(s) (several allowed, e.g. all the wolves), then confirm.", aValidate: "✅ Reveal the answer", aResolved: "Answer saved ✓ Points and leaderboard updated.", aPickOne: "Tick at least one right answer.",
      aEdit: "Edit", aDup: "Duplicate", aCancelBet: "Cancel", aRestore: "Restore", aDel: "Delete", aDelConfirm: "Delete this prediction and the players' answers?", aReopen: "Fix the answer",
      aBets: "{n} prediction(s)", aAnswer: "Answer: {x}", aManual: "manual lock",
      aCatT: "🏷️ Categories & lists", aCatHelp: "Create your own categories (emoji + name) to follow the twists: they show up in “New prediction”. Roles and fates feed the character cards and the 🎭 Reveal / 🪦 Eliminate buttons.",
      aCatEmoji: "Emoji", aCatLabel: "Category name", aAddCat: "＋ Category", aRoles: "Roles that can be revealed (one per line)", aFates: "Ways to leave the game (one per line)", aSaveCats: "Save", aCatsSaved: "Categories and lists saved ✓",
      aDelDone: "🗑️ Delete the {n} past and resolved predictions", aDelDoneHelp: "They disappear from the players' page (with their points). Questions are kept in the templates.",
      aDelDoneAsk: "Delete the {n} past and resolved predictions? Points earned on them will be removed from the leaderboard. Questions stay in the templates.", aDelDoneOk: "{n} past prediction(s) deleted ✓ (kept in the templates)",
      aZeroDel: "Also delete the {n} past and resolved predictions (kept in the templates)",
      aZeroT: "🔄 Reset the league", aZero: "🔄 Reset the bets",
      aZeroHelp: "New game: questions are kept, but all players' predictions, right answers and the leaderboard start from zero. Locked predictions reopen.",
      aZeroHelpLg: "New game: questions and characters are kept, but all players' predictions, right answers, the leaderboard and characters' roles / fates / eliminations start from zero. Locked predictions reopen.",
      aZeroAsk: "Reset the league? All players' predictions and right answers will be erased (questions stay). This can't be undone.",
      aZeroAskLg: "Reset the league? All players' predictions, right answers and identified character roles will be erased (questions and characters stay). This can't be undone.",
      aZeroType: "To confirm, type ZERO in capitals:", aZeroNo: "Reset cancelled.", aZeroDone: "Reset done ✓ {n} prediction(s) reset, {p} pick(s) erased.",
      aReset: "↺ Reset", aResetHelp: "Clear this contestant's revealed roles, fate and elimination", aResetAsk: "Reset {p}? Revealed roles, fate and elimination will be cleared (points already given to predictions don't change).",
      aResetDone: "{p} reset ✓", aResetAll: "↺ Reset everyone", aResetAllAsk: "Reset ALL contestants (new game)? Revealed roles, fates and eliminations will be cleared — points already given to predictions don't change.", aResetAllDone: "Reveals reset ✓",
      aReveal: "🎭 Reveal", aEliminate: "🪦 Eliminate", aRevealRole: "Revealed role", aFate: "How?", aOutRound: "Episode", aNoRole: "— role not revealed", aConfirm: "✅ Confirm and award points", aActDone: "{p}: {n} prediction(s) settled, points awarded ✓",
      aCastActHelp: "🎭 Reveal / 🪦 Eliminate settle the related predictions automatically (Who's a Werewolf?, character cards, voted out / devoured in the episode…), lock those still open and award the points, early-call bonus included. Eliminated contestants are no longer offered in new predictions but stay in past ones.",
      aFichesGo: "🃏 Create character cards for contestants in the game", aFichesHelp: "For each contestant in the game: “which role?” (15 pts + early call) and “which fate?” (10 pts). They stay open until the reveal: perfect for mid-term predictions.", aFichesDone: "{n} cards created ✓", aFicheRole: "🎭 {p}: which role?", aFicheFate: "🪦 {p}: which fate?",
      tpl: {
        lg: [
          { k: "wolf", cat: "role", topic: "role:loupgarou", label: "🐺 Who is a Werewolf?", title: "Who is a Werewolf?", points: 15, cast: true, ep: true },
          { k: "seer", cat: "role", topic: "role:voyante", label: "🔮 Who is the Seer?", title: "Who is the Seer?", points: 15, cast: true, ep: true },
          { k: "witch", cat: "role", topic: "role:sorciere", label: "🧪 Who is the Witch?", title: "Who is the Witch?", points: 15, cast: true, ep: true },
          { k: "special", cat: "role", label: "🎭 Special role", title: "Who has the special role “…”?", points: 15, cast: true, ep: true },
          { k: "mayor", cat: "role", topic: "role:elumaire", label: "🎖️ Who'll be Mayor?", title: "Who will be elected Mayor?", points: 10, cast: true, ep: true },
          { k: "vote", cat: "event", topic: "fate:tueparlesvillageois", label: "🗳️ Voted out", title: "Who will be voted out next?", points: 10, cast: true, ep: true },
          { k: "eaten", cat: "event", topic: "fate:tueparlesloups", label: "🌙 Devoured by the wolves", title: "Who will be devoured by the Werewolves?", points: 10, cast: true, ep: true },
          { k: "seen", cat: "event", label: "👁️ Discovers an identity", title: "Who will discover another player's identity?", points: 5, cast: true, ep: true },
          { k: "saved", cat: "event", label: "🛡️ Who will be saved?", title: "Who will be saved?", points: 5, cast: true, ep: true },
          { k: "camp", cat: "outcome", label: "⚔️ Winning side", title: "Which side will win: the Werewolves or the Villagers?", points: 20, options: ["🐺 The Werewolves", "🧑‍🌾 The Villagers"], season: true },
          { k: "winner", cat: "outcome", label: "👑 Game winner", title: "Who will win the game?", points: 30, cast: true, season: true },
          { k: "last", cat: "outcome", label: "🏁 Last survivor", title: "Who will go the furthest (last survivor)?", points: 20, cast: true, season: true }
        ],
        leone: [
          { k: "yesno", cat: "", label: "✅ Yes / No", title: "", points: 1, options: ["Yes", "No"] },
          { k: "match", cat: "", label: "⚽ Match", title: "Who will win the match?", points: 2, options: ["Team 1", "Draw", "Team 2"] },
          { k: "free", cat: "", label: "✍️ Free bet", title: "", points: 1, options: [] },
          { k: "oscar", cat: "", label: "🏆 Oscars: best picture", title: "Which film will win the Oscar for Best Picture?", points: 5, options: [] },
          { k: "oscarp", cat: "", label: "🎭 Oscars: best actor / actress", title: "Who will win the Oscar for Best Actor?", points: 3, options: [] },
          { k: "cesar", cat: "", label: "🇫🇷 César for best film", title: "Which film will win the César for Best Film?", points: 5, options: [] },
          { k: "cinestars", cat: "", label: "⭐ LEONE cinema: the film's rating", title: "What average rating will the next LEONE screening get?", points: 2, options: ["Under 3 ★", "3 to 4 ★", "Over 4 ★"] },
          { k: "cinecount", cat: "", label: "🙋 LEONE cinema: how many viewers?", title: "How many people will come to the next LEONE screening?", points: 2, options: ["Under 5", "5 to 10", "Over 10"] }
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
  const gainOf = (b) => (b.gain ? b.gain.base + b.gain.rare + b.gain.streak + (b.gain.early || 0) : 0);
  const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true });
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* ignore */ } return null; };
  // ligues : « lg » (Loup Garou), « leone » et les ligues libres créées dans Organiser (Koh-Lanta, Star Ac, matchs…)
  let extraLeagues = [];
  const LG_RE = /^[a-z0-9]{2,12}$/;
  const leagueIds = () => ["lg", "leone", ...extraLeagues.map((x) => x.id)];
  const lgName = (L, k) => { const x = extraLeagues.find((y) => y.id === k); return x ? `${x.emoji || "🎯"} ${x.name}` : L.leagues[k] || k; };
  const lgLead = (L, k) => { const x = extraLeagues.find((y) => y.id === k); return x ? x.lead || L.leads.leone : L.leads[k] || ""; };
  let league = LG_RE.test(store("leone.betsLeague") || "") ? store("leone.betsLeague") : "lg";
  let view = ["pronos", "cast", "board", "me"].includes(store("leone.betsView")) ? store("leone.betsView") : "pronos";
  let boardRound = "";
  const setLeague = (l) => { league = LG_RE.test(l || "") ? l : "lg"; store("leone.betsLeague", league); };
  const lgTabsHTML = (c, L, attr) => `<nav class="cine-tabs" role="tablist">${leagueIds().map((k) => `<button type="button" role="tab" class="cine-tab ${league === k ? "is-on" : ""}" aria-selected="${league === k}" ${attr}="${k}">${c.esc(lgName(L, k))}</button>`).join("")}`;
  const setView = (v) => { view = v; store("leone.betsView", v); };
  let liveTimer = 0;

  /* ================= Page résidents ================= */
  let lastData = null;
  async function render(c, sub, extra) {
    if (sub && sub !== "rejoindre" && LG_RE.test(sub)) setLeague(sub);
    // lien d'invitation : #/paris/rejoindre/CODE
    if (sub === "rejoindre" && extra) { try { sessionStorage.setItem("leone.betsCode", String(extra).toUpperCase()); } catch (e) { /* ignore */ } setLeague("lg"); history.replaceState(null, "", "#/paris/lg"); }
    const L = T(c), root = c.$("#betsRoot");
    if (Store.remote) { const s0 = await Store.betsSettings().catch(() => ({})); extraLeagues = s0.leagues || []; }
    if (!leagueIds().includes(league)) setLeague("lg");
    const lgTabs = lgTabsHTML(c, L, "data-league") + `</nav>`;
    if (!Store.remote) { root.innerHTML = lgTabs + `<p class="notice">${c.esc(L.online)}</p>`; bindTabs(c, root); return; }
    let d, set;
    try { [d, set] = await Promise.all([Store.betsPublic(league), Store.betsSettings().catch(() => ({ lgPlayers: [] }))]); }
    catch (err) { root.innerHTML = lgTabs + `<div class="empty">${c.esc(errTxt(c, err))}</div>`; bindTabs(c, root); return; }
    const me = d.me, bets = (d.bets || []).map((b) => ({ ...b, topic: topicOf(b, set.lgPlayers) })), board = d.board || [];
    lastData = d;
    const awards = view === "board" && !d.private ? await Store.betsTrophies(league).catch(() => null) : null;
    customCats = set.cats || [];
    castByName = new Map((set.lgPlayers || []).map((p) => [norm(p.name), p]));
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
      <p class="lead-sm">${c.esc(lgLead(L, league))}${league === "lg" && set.season ? ` <strong>${c.esc(set.season)}</strong>` : ""}</p>
      ${head}
      ${league !== "lg" ? "" : me ? `<details class="panel" id="btRecovery"><summary>${c.esc(L.recovery)}</summary>
        <p>${c.esc(L.saveCode)}</p><button class="btn" type="button" id="btIssue">${c.esc(L.issue)}</button>
        <output aria-live="polite" id="btSecret"></output></details>`
        : `<form class="panel" id="btRecover"><label for="btPersonal">${c.esc(L.personal)}</label>
          <div class="rg-open"><input id="btPersonal" name="personal" required autocomplete="off" spellcheck="false">
          <button class="btn" type="submit">${c.esc(L.restore)}</button></div></form>`}
      ${d.private ? "" : `<nav class="bt-views" role="tablist">${views.map((v) => `<button type="button" role="tab" class="bt-view ${view === v ? "is-on" : ""}" aria-selected="${view === v}" data-view="${v}">${c.esc(L.views[v])}${v === "pronos" && nOpen ? ` <span class="bt-count">${nOpen}</span>` : ""}</button>`).join("")}</nav>
      <div class="bt-pane">${view === "cast" ? castView(c, L, bets, set)
        : view === "board" ? trophiesHTML(c, awards) + boardView(c, L, d)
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
      if (root.querySelector("#btRecovery[open]") || document.hidden || root.contains(document.activeElement) && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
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
    const shB = c.$("[data-btshare]", root);
    if (shB) shB.onclick = () => {
      const d = lastData || {}, list = boardRound ? (d.rounds || {})[boardRound] : d.board || [];
      LEONE_SHAREVIS.openBoard(c, { league: lgName(L, league).replace(/^\p{Extended_Pictographic}\s*/u, ""), sub: boardRound ? "📺 " + boardRound : "", list: (list || []).map(({ rank, pseudo, points }) => ({ rank, pseudo, points })), total: (list || []).length, hash: "#/paris/" + league });
    };
    const join = c.$("#btJoin");
    if (join) join.onsubmit = async (e) => {
      e.preventDefault(); const p = join.pseudo.value.trim(); if (p.length < 2) { join.pseudo.focus(); return; }
      if (c.sensitiveOk && !c.sensitiveOk(p)) return;
      const code = join.code ? join.code.value.trim() : "";
      try { await Store.betsJoin(p, code); try { sessionStorage.removeItem("leone.betsCode"); } catch (x) { /* ignore */ } c.toast(fill(L.joined, { p })); again(); } catch (err) { c.toast(errTxt(c, err)); }
    };
    const issue = c.$("#btIssue");
    if (issue) issue.onclick = async () => {
      issue.disabled = true;
      const output = c.$("#btSecret");
      try { output.textContent = await Store.betsIssueCode(); }
      catch (err) { c.toast(errTxt(c, err)); }
      finally { issue.disabled = false; }
    };
    const recover = c.$("#btRecover");
    if (recover) recover.onsubmit = async (e) => {
      e.preventDefault();
      try { await Store.betsRecover(recover.personal.value.trim()); c.toast(L.restored); again(); }
      catch (err) { c.toast(errTxt(c, err)); }
    };
    const ren = c.$("#btRename");
    if (ren) ren.onsubmit = async (e) => {
      e.preventDefault(); const p = ren.pseudo.value.trim(); if (p.length < 2) return;
      try { await Store.betsJoin(p); c.toast(L.renamed); again(); } catch (err) { c.toast(errTxt(c, err)); }
    };
    const lv = c.$("#btLeave");
    if (lv) lv.onclick = async () => { if (!confirm(L.leaveConfirm)) return; try { await Store.betsLeave(); c.toast(L.left); setView("pronos"); again(); } catch (err) { c.toast(errTxt(c, err)); } };
    root.querySelectorAll(".bt-sec").forEach((dt) => dt.addEventListener("toggle", () => { const f = foldGet(); f[dt.dataset.sec] = dt.open; store("leone.betsFold", JSON.stringify(f)); }));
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
  // sections repliables (mémorisées sur l'appareil) : passés & résolus, en cours, saison
  const foldGet = () => { try { return JSON.parse(store("leone.betsFold") || "{}") || {}; } catch (e) { return {}; } };
  function section(c, key, title, count, body, defOpen) {
    const f = foldGet(), open = key in f ? f[key] : defOpen;
    return `<details class="bt-sec" data-sec="${key}" ${open ? "open" : ""}><summary><h2 class="bt-h">${c.esc(title)}${count ? ` <span class="bt-count">${count}</span>` : ""}</h2></summary>${body}</details>`;
  }
  // ordre choisi par l'organisateur (les pronos sans ordre gardent l'ordre automatique, après les autres)
  const manual = (a, b) => (a.sort == null ? 1e9 : a.sort) - (b.sort == null ? 1e9 : b.sort);
  function pronosView(c, L, bets, set) {
    const outSet = new Set((set.lgPlayers || []).filter((p) => p.out).map((p) => p.name.toLowerCase()));
    const cards = (l) => `<div class="bt-list">${l.map((b) => card(c, L, b, outSet)).join("")}</div>`;
    const isSeason = (b) => SEASON.includes(b.round);
    const running = (b) => ["open", "closed", "upcoming"].includes(b.status);
    const order = { open: 0, closed: 1, upcoming: 2 };
    const sortRun = (l) => l.sort((a, b) => manual(a, b) || order[a.status] - order[b.status] || (a.status === "upcoming" ? a.opens_at.localeCompare(b.opens_at) : closeKey(a).localeCompare(closeKey(b))));
    const live = sortRun(bets.filter((b) => running(b) && !isSeason(b)));
    const season = sortRun(bets.filter((b) => running(b) && isSeason(b)));
    const past = bets.filter((b) => b.status === "resolved" || b.status === "cancelled").sort(manual);
    // en cours : par catégorie, les fiches personnages à part
    const groups = [...catKeys().map((k) => [catName(L, k), live.filter((b) => !isFiche(b) && (b.cat || "") === k)]), [L.fiches, live.filter(isFiche)]].filter(([, l]) => l.length);
    const nLive = live.filter((b) => b.status === "open").length, nSeason = season.filter((b) => b.status === "open").length;
    const won = past.reduce((n, b) => n + gainOf(b), 0), played = past.filter((b) => b.mine != null && b.status === "resolved").length;
    return `
      <details class="bt-rules"><summary>❓ ${c.esc(L.rulesT)}</summary><ol>${L.rules.map((r) => `<li>${c.esc(r)}</li>`).join("")}</ol>
        ${league === "lg" ? `<table class="bt-scale"><caption>${c.esc(L.scaleT)}</caption><tbody>${L.scale.map(([t, n]) => `<tr><td>${c.esc(t)}</td><td>+${n}</td></tr>`).join("")}</tbody></table>` : ""}</details>
      ${section(c, "past", L.secPast, 0, past.length ? `${played ? `<p class="card-meta bt-pastsum">${c.esc(fill(L.pastSum, { n: played, p: won }))}</p>` : ""}${cards(past)}` : `<p class="card-meta">${c.esc(L.noPast)}</p>`, false)}
      ${section(c, "live", L.secLive, nLive, live.length ? groups.map(([t, l]) => `${groups.length > 1 || t ? `<h3 class="bt-cat">${c.esc(t)}</h3>` : ""}${cards(l)}`).join("") : `<p class="card-meta">${c.esc(L.noLive)}</p>`, true)}
      ${league === "lg" || season.length ? section(c, "season", L.secSeason, nSeason, season.length ? cards(season) : `<p class="card-meta">${c.esc(L.noSeason)}</p>`, true) : ""}`;
  }
  function gainHTML(c, L, b) {
    const g = b.gain || { base: 0, rare: 0, streak: 0 };
    return `<strong class="bt-won">${c.esc(fill(L.won, { n: gainOf(b) }))}</strong>${g.rare ? ` <span class="bt-chip is-rare">${c.esc(fill(L.rare, { n: g.rare }))}</span>` : ""}${g.streak ? ` <span class="bt-chip is-streak">${c.esc(fill(L.streak, { n: g.streak }))}</span>` : ""}${g.early ? ` <span class="bt-chip is-early">${c.esc(fill(L.early, { n: g.early }))}</span>` : ""}`;
  }
  function card(c, L, b, outSet) {
    const opts = b.options || [], ans = b.answers || [], counts = b.counts || null;
    const total = counts ? Object.values(counts).reduce((n, x) => n + x, 0) : 0;
    const isOpen = b.status === "open";
    const top = counts ? opts.reduce((m, o, i) => ((counts[i] || 0) > (counts[m] || 0) ? i : m), 0) : -1;
    let foot;
    if (b.status === "upcoming") foot = `⏳ ${c.esc(fill(L.opensOn, { x: fmtDT(c, b.opens_at) }))}`;
    else if (isOpen) foot = (b.closes_at ? `⏳ ${c.esc(fill(L.until, { x: fmtDT(c, b.closes_at) }))} · ${c.esc(fill(L.left2, { x: leftTxt(new Date(b.closes_at) - Date.now()) }))}` : c.esc(L.manual)) + (b.total ? ` · ${c.esc(fill(L.players, { n: b.total }))}` : "");
    else if (b.status === "closed") foot = c.esc(L.waiting);
    else if (b.status === "cancelled") foot = c.esc(L.cancelled);
    else foot = b.mine == null ? c.esc(L.missed) : ans.includes(b.mine) ? gainHTML(c, L, b) : `<strong class="bt-lost">${c.esc(L.lost)}</strong>`;
    return `<article class="bt-card ${b.bonus ? "is-bonus" : ""} is-${c.esc(b.status)}">
      <div class="bt-head">${b.round ? `<span class="bt-round">${c.esc(b.round)}</span>` : ""}${b.cat && catChip(L, b.cat) ? `<span class="bt-catchip">${c.esc(catChip(L, b.cat))}</span>` : ""}<span class="bt-pts">${c.esc(ptsTxt(L, b.points))}</span>${b.bonus ? `<span class="bt-bonus">${c.esc(L.bonus)}</span>` : ""}</div>
      <h3>${c.esc(b.title)}</h3>${b.detail ? `<p class="card-meta">${c.esc(b.detail)}</p>` : ""}
      ${top >= 0 && total ? `<p class="bt-baro">${c.esc(fill(L.baro, { p: Math.round(((counts[top] || 0) / total) * 100), o: opts[top] }))} · ${c.esc(fill(L.baroN, { n: total }))}</p>` : ""}
      <div class="bt-opts">${opts.map((o, i) => {
        const mine = b.mine === i, right = ans.includes(i), out = outSet.has(String(o).toLowerCase());
        const n = counts ? counts[i] || 0 : 0, pct = total ? Math.round((n / total) * 100) : 0;
        return `<button type="button" class="bt-opt ${mine ? "is-mine" : ""} ${right ? "is-right" : ""} ${out ? "is-out" : ""}" ${isOpen ? `data-pick="${c.esc(b.id)}" data-choice="${i}"` : "disabled"} aria-pressed="${mine}">
          <span class="bt-opt-t">${castByName.has(norm(o)) && castByName.get(norm(o)).photo ? avatar(c, castByName.get(norm(o)), "is-mini") : ""}${right ? "✅ " : mine && b.status === "resolved" ? "❌ " : mine ? "✓ " : ""}${c.esc(o)}${out ? ` <small>(${c.esc(L.out)})</small>` : ""}</span>
          ${counts ? `<span class="cine-bar"><i style="width:${pct}%"></i></span><small>${pct} % · ${n}</small>` : ""}</button>`;
      }).join("")}</div>
      <p class="card-meta bt-foot">${foot}</p></article>`;
  }

  /* ---------- Onglet Personnages ---------- */
  const roleOf = (title) => String(title).replace(/^Qui (est|a|sera|va être|va|ira)\s+(un |une |la |le |l'|l’)?/i, "").replace(/^Who (is|has|will be|will)\s+(a |an |the )?/i, "").replace(/\s*\?\s*$/, "").replace(/^./, (x) => x.toUpperCase());
  function castView(c, L, bets, set) {
    const cast = set.lgPlayers || [];
    if (!cast.length) return `<p class="card-meta">${c.esc(L.castEmpty)}</p>`;
    const idx = (b, name) => (b.options || []).findIndex((o) => norm(o) === norm(name));
    // baromètre : dernier pronostic « Qui est Loup ? » (ou de rôle) bloqué — ce que pense le groupe
    const locked = (b) => b.counts && (b.status === "closed" || b.status === "resolved");
    const lastRole = bets.find((b) => locked(b) && b.topic === "role:loupgarou") || bets.find((b) => locked(b) && b.cat === "role" && !isFiche(b));
    const lastTotal = lastRole ? Object.values(lastRole.counts).reduce((n, x) => n + x, 0) : 0;
    return `<div class="bt-castgrid">${cast.map((p) => {
      const nm = norm(p.name);
      const roles = p.roles || [];
      // faits révélés : rôles et destin donnés par l'organisateur, plus les événements tranchés qui le/la concernent
      const events = bets.filter((b) => b.status === "resolved" && b.cat === "event" && !/^(who|fate):/.test(b.topic || "") && (b.answers || []).includes(idx(b, p.name)));
      const mine = bets.filter((b) => b.mine != null && (b.topic || "").startsWith(`who:${nm}:`) || (b.mine != null && b.mine === idx(b, p.name)));
      const i = lastRole ? idx(lastRole, p.name) : -1, pct = i >= 0 && lastTotal ? Math.round(((lastRole.counts[i] || 0) / lastTotal) * 100) : 0;
      return `<article class="bt-person ${p.out ? "is-out" : ""}">
        <div class="bt-person-h">${avatar(c, p, "is-big")}<div><strong>${c.esc(p.name)}</strong>${p.job ? `<span class="bt-job">${c.esc(p.job)}</span>` : ""}<span class="bt-state">${c.esc(p.out ? "🪦 " + L.isOut : "🟢 " + L.inGame)}</span></div></div>
        ${roles.length || p.fate || events.length ? `<ul class="bt-facts">${roles.map((r) => `<li>🎭 <strong>${c.esc(r)}</strong></li>`).join("")}
          ${p.fate ? `<li><strong>${c.esc(p.outRound ? fill(L.outOn, { f: p.fate, r: p.outRound }) : p.fate)}</strong></li>` : ""}
          ${events.map((b) => `<li>⚡ <strong>${c.esc(roleOf(b.title))}</strong>${b.round ? ` <small>· ${c.esc(b.round)}</small>` : ""}</li>`).join("")}</ul>` : ""}
        ${pct ? `<p class="card-meta">📊 ${c.esc(fill(L.suspicion, { p: pct, t: lastRole.title }))}</p>` : ""}
        <p class="bt-sub">${c.esc(L.myPronos)}</p>
        ${mine.length ? `<ul class="bt-facts">${mine.map((b) => `<li>${b.status === "resolved" ? ((b.answers || []).includes(b.mine) ? "✅" : "❌") : b.status === "open" ? "🎯" : "🔒"} ${c.esc(isFiche(b) ? (b.options || [])[b.mine] || "" : b.title)}${b.round ? ` <small>· ${c.esc(b.round)}</small>` : ""}</li>`).join("")}</ul>` : `<p class="card-meta">${c.esc(L.noPronos)}</p>`}
      </article>`;
    }).join("")}</div>`;
  }

  /* ---------- Onglet Classement ---------- */
  function trophiesHTML(c, d) {
    const l = d && d.shown === false ? [] : LEONE_BETSCREEN.trophyList(d, isFr(c));
    return l.length ? `<section class="bt-tro"><h3>🏅 ${c.esc(isFr(c) ? "Les trophées de la saison" : "Season awards")}</h3><ul>${l.map((x) => `<li><b aria-hidden="true">${x.emoji}</b><div><small>${c.esc(x.name)}</small><strong>${c.esc(x.pseudo)}</strong><span>${c.esc(x.detail)}</span></div></li>`).join("")}</ul></section>` : "";
  }
  function boardView(c, L, d) {
    const rounds = Object.keys(d.rounds || {}).sort(natural);
    if (boardRound && !rounds.includes(boardRound)) boardRound = "";
    const list = boardRound ? d.rounds[boardRound] : d.board || [];
    return `<div class="bt-boardbar"><label for="btRound" class="card-meta">${c.esc(L.byEp)}</label>
        <select id="btRound"><option value="">🏆 ${c.esc(L.general)}</option>${rounds.map((r) => `<option value="${c.esc(r)}" ${r === boardRound ? "selected" : ""}>📺 ${c.esc(r)}</option>`).join("")}</select></div>
      ${list && list.length ? `<table class="bt-board"><thead><tr><th>${c.esc(L.col.rank)}</th><th>${c.esc(L.col.pseudo)}</th><th>${c.esc(L.col.pts)}</th><th>${c.esc(L.col.good)}</th><th>${c.esc(L.col.bonus)}</th></tr></thead>
        <tbody>${list.map((r) => `<tr class="${r.me ? "is-me" : ""}"><td>${r.rank <= 3 ? ["🥇", "🥈", "🥉"][r.rank - 1] : r.rank}</td><td>${c.esc(r.pseudo)}${r.me ? ` <small>(${c.esc(L.you)})</small>` : ""}${r.welcome ? ` <small class="bt-welcome">🤝 +${r.welcome}</small>` : ""}</td><td><strong>${r.points}</strong></td><td>${r.good}/${r.played}</td><td>${r.bonus ? "+" + r.bonus : "—"}</td></tr>`).join("")}</tbody></table>
        <p class="card-meta">${c.esc(L.bonusHelp)}${list.some((r) => r.welcome) ? " " + c.esc(isFr(c) ? "🤝 = coup de pouce à ceux qui sont arrivés en cours de saison." : "🤝 = head start for players who joined mid-season.") : ""}</p>
        <p><button type="button" class="btn btn-sm" data-btshare>${c.esc(LEONE_SHAREVIS.btn(c, "board"))}</button></p>`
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
    const right = hist.filter((b) => b.status === "resolved" && (b.answers || []).includes(b.mine));
    const nRoles = right.filter((b) => b.cat === "role").length;
    const early = right.reduce((n, b) => n + ((b.gain && b.gain.early) || 0), 0);
    // meilleures intuitions : les bonnes réponses que le moins de joueurs ont trouvées (puis les plus rentables)
    const share = (b) => { const t = b.counts ? Object.values(b.counts).reduce((n, x) => n + x, 0) : 0; return t ? Math.round(((b.counts[b.mine] || 0) / t) * 100) : 100; };
    const best = [...right].sort((a, b) => share(a) - share(b) || gainOf(b) - gainOf(a)).slice(0, 3);
    const stat = (v, l) => `<div class="bt-stat"><strong>${c.esc(v)}</strong><span>${c.esc(l)}</span></div>`;
    return `<div class="bt-stats">${stat(me.points, L.statPts)}${stat(me.rank ? (me.rank === 1 ? "1ᵉʳ" : me.rank + (isFr(c) ? "ᵉ" : "")) + " / " + n : "—", L.statRank)}${stat(rate + " %", L.statRate)}${stat("+" + (me.bonus || 0), L.statBonus)}${me.welcome ? stat("🤝 +" + me.welcome, isFr(c) ? "coup de pouce" : "head start") : ""}${stat("🔥 " + st.cur, L.statStreak)}${stat(st.best, L.statBest)}${league === "lg" ? stat("🎭 " + nRoles, L.statRoles) + stat("⏩ +" + early, L.statEarly) : ""}</div>
      <h3 class="bt-sub">${c.esc(L.bestT)}</h3>
      ${best.length ? `<ul class="bt-hist bt-best">${best.map((b) => `<li><div><strong>${c.esc((b.options || [])[b.mine] || "")}</strong><small>${c.esc(b.title)}${b.round ? " · " + c.esc(b.round) : ""}${share(b) < 100 ? " · " + c.esc(fill(L.bestLine, { p: share(b) })) : ""}</small></div><div class="bt-hist-r">${gainHTML(c, L, b)}</div></li>`).join("")}</ul>` : `<p class="card-meta">${c.esc(L.noBest)}</p>`}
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
    clearInterval(remoteTimer);
    const [list, counts, set, pub, code, awards] = await Promise.all([Store.betsAdminList(league), Store.betsAdminCounts().catch(() => ({})), Store.betsSettings(),
      Store.betsPublic(league).catch(() => ({ board: [] })), Store.betsCode().catch(() => ""), Store.betsTrophies(league, true).catch(() => null)]);
    const now = Date.now(), t = (a, b) => (isFr(c) ? a : b);
    list.forEach((b) => { b.topic = topicOf(b, set.lgPlayers); });
    const st = (b) => (b.cancelled ? "cancelled" : b.answers ? "resolved" : now < new Date(b.opens_at) ? "upcoming" : b.closes_at && now >= new Date(b.closes_at) ? "closed" : "open");
    const groups = { closed: [], open: [], upcoming: [], done: [] };
    list.forEach((b) => { const s = st(b); (s === "resolved" || s === "cancelled" ? groups.done : groups[s]).push(b); });
    groups.open.sort((a, b) => closeKey(a).localeCompare(closeKey(b))); groups.upcoming.sort((a, b) => a.opens_at.localeCompare(b.opens_at));
    const roundsOf = (l) => [...new Set(l.map((b) => b.round).filter(Boolean))];
    // personnages gardés de côté (modèles), et ceux déjà dans le casting
    const castModels = set.castModels || [];
    const inCastNow = new Set((set.lgPlayers || []).map((p) => norm(p.name)));
    // modèles de cette ligue (avec leur position dans la liste complète)
    const models = (set.models || []).map((m, i) => ({ ...m, i })).filter((m) => m.league === league);
    // pronos affichés (en cours, à venir, puis passés) dans l'ordre vu par les joueurs
    const stOrd = { open: 0, closed: 1, upcoming: 2, resolved: 3, cancelled: 3 };
    const ordList = list.slice().sort((a, b) => (stOrd[st(a)] === 3) - (stOrd[st(b)] === 3) || manual(a, b) || stOrd[st(a)] - stOrd[st(b)] || closeKey(a).localeCompare(closeKey(b)));
    const cast = set.lgPlayers || [];
    customCats = set.cats || [];
    castByName = new Map((set.lgPlayers || []).map((p) => [norm(p.name), p]));
    const e = editing && editing.league === league ? editing : null;
    extraLeagues = set.leagues || [];
    if (!leagueIds().includes(league)) setLeague("lg");
    const tpls = L.tpl[league] || L.tpl.leone;
    const isExtra = extraLeagues.some((x) => x.id === league);
    const link = code ? `${location.origin}${location.pathname}#/paris/rejoindre/${code}` : "";
    const tplPick = (filter, name) => tpls.filter(filter).map((t) => `<label class="check"><input type="checkbox" data-${name}="${t.k}" ${["wolf", "vote", "eaten", "camp", "winner", "last"].includes(t.k) ? "checked" : ""}><span>${c.esc(t.label)} · ${c.esc(ptsTxt(L, t.points))}</span></label>`).join("");
    // questions : hors fiches d'un côté, fiches rangées par personnage de l'autre
    const modeOf = { open: "open", closed: "judge", upcoming: "upcoming", resolved: "done", cancelled: "done" };
    const row = (b) => adminRow(c, L, b, counts[b.id], modeOf[st(b)]);
    const plain = (l) => l.filter((b) => !isFiche(b)), openQ = plain(groups.open), soonQ = plain(groups.upcoming);
    const roundNow = roundAt(list, now), facts = missingFacts(list, set);
    const fiches = [...list.filter(isFiche).reduce((m, b) => { const k = b.topic.split(":")[1]; return m.set(k, [...(m.get(k) || []), b]); }, new Map())];
    const byRound = (l) => { const m = new Map(); l.forEach((b) => m.set(b.round || "", [...(m.get(b.round || "") || []), b])); return [...m]; };
    const panes = [["live", t("🎬 Soirée", "🎬 Show night"), groups.closed.length], ...(league === "lg" ? [["cast", t("👥 Personnages", "👥 Characters"), 0]] : []), ["quest", "📝 Questions", 0], ["set", t("⚙️ Réglages", "⚙️ Settings"), 0]];
    if (!panes.some((p) => p[0] === aTab)) aTab = "live";
    const pane = (k, html) => `<div class="bt-apane" data-apane="${k}" ${aTab === k ? "" : "hidden"}>${html}</div>`;
    const states = [["all", t("Toutes", "All"), list.length], ["closed", t("À révéler", "To reveal"), groups.closed.length], ["open", t("Ouvertes", "Open"), groups.open.length], ["upcoming", t("À venir", "Upcoming"), groups.upcoming.length], ["done", t("Passées", "Past"), groups.done.length]];
    const stateOf = (b) => (["resolved", "cancelled"].includes(st(b)) ? "done" : st(b));
    const item = (b) => `<div data-qs="${stateOf(b)}" data-qw="${c.esc(norm([b.title, b.round, catChip(L, b.cat)].join(" ")))}">${row(b)}</div>`;
    // 📱 télécommande : les questions de la soirée une par une, épisode par épisode, celles de saison à la fin
    const steps = list.filter((b) => !isFiche(b) && !b.cancelled && (!b.answers || now - new Date(b.revealed_at || 0) < NIGHT))
      .sort((a, b) => SEASON.includes(a.round) - SEASON.includes(b.round) || natural(a.round || "", b.round || "") || manual(a, b) || a.opens_at.localeCompare(b.opens_at) || a.id.localeCompare(b.id));
    if (!steps.some((b) => b.id === aStep)) aStep = (steps.find((b) => !b.answers) || steps[0] || {}).id || "";
    const pos = steps.findIndex((b) => b.id === aStep), cur = steps[pos];
    const nextOne = steps.slice(pos + 1).find((b) => !b.answers) || steps.find((b) => !b.answers && b.id !== aStep);
    const remote = !aRemote ? "" : `<section class="panel bt-remote">
        <div class="bt-rm-top"><h2>📱 ${c.esc(t("Télécommande", "Remote"))}</h2><button type="button" class="btn btn-sm" data-remote="0">✕ ${c.esc(t("Fermer", "Close"))}</button></div>
        ${cur ? `<div class="bt-rm-nav"><button type="button" class="btn" data-rstep="-1" ${pos ? "" : "disabled"} aria-label="${c.esc(t("Question précédente", "Previous question"))}">◀</button><strong>${pos + 1} / ${steps.length}</strong><button type="button" class="btn" data-rstep="1" ${pos < steps.length - 1 ? "" : "disabled"} aria-label="${c.esc(t("Question suivante", "Next question"))}">▶</button></div>
          ${row(cur)}
          ${cur.answers && nextOne ? `<button type="button" class="btn btn-primary bt-rm-next" data-rgo="${c.esc(nextOne.id)}">➡️ ${c.esc(t("Suite : ", "Next: ") + nextOne.title)}</button>` : ""}
          ${steps.every((b) => b.answers) ? `<p class="app-ok">🎉 ${c.esc(t("Toutes les questions de la soirée sont révélées.", "All of tonight's questions are revealed."))}</p>` : ""}`
        : `<p class="card-meta">${c.esc(t("Aucune question pour la soirée.", "No question for tonight."))}</p><button type="button" class="btn btn-primary" data-rprep>📅 ${c.esc(t("Préparer un épisode", "Prepare an episode"))}</button>`}
        ${league === "lg" && cast.length ? `<details class="bt-box bt-rm-cast"><summary>🐺 ${c.esc(t("Un personnage est révélé ou éliminé", "A character is revealed or eliminated"))}</summary><div class="bt-quick">${cast.map((p, i) => (p.out ? "" : quickRow(c, L, p, i))).join("")}</div></details>` : ""}
        <h3>📽️ ${c.esc(t("Au projecteur", "On the projector"))}</h3>
        <div class="bt-rm-tv">${TV_MODES.filter((x) => (x[0] !== "cast" || league === "lg") && x[0] !== "trophies").map(([k, fr, en]) => `<button type="button" class="btn" aria-pressed="false" data-proj="${k}">${c.esc(t(fr, en))}</button>`).join("")}<button type="button" class="btn" data-proj="">🎬 ${c.esc(t("Revenir à l'épisode", "Back to the episode"))}</button></div>
        <p class="bt-rm-state" id="btProj" role="status"></p>
        <p class="card-meta">${c.esc(t("L'épisode se met en pause tout seul, puis reprend avec « Revenir à l'épisode ». Compte environ 5 secondes.", "The episode pauses by itself, then resumes with “Back to the episode”. Allow about 5 seconds."))} <a href="#/admin/regie">${c.esc(t("Régie", "Control room"))}</a></p></section>`;
    root.innerHTML = `${tabs}
      <div class="bt-admin ${aRemote ? "is-remote" : ""}">
        ${lgTabsHTML(c, L, "data-aleague")}
          <button type="button" class="btn btn-sm" id="btNewLg">${c.esc(L.aNewLg)}</button>
          <a class="btn btn-sm" href="#/paris/${league}" target="_blank" rel="noopener">👁️ ${isFr(c) ? "Voir la page" : "View page"}</a></nav>
        <form class="panel form bt-newlg" id="btLgForm" hidden novalidate><h2>${c.esc(L.aNewLg)}</h2><p class="card-meta">${c.esc(L.aLgHelp)}</p>
          <div class="row"><div class="field"><label for="lg_emoji">${c.esc(L.aLgEmoji)}</label><input id="lg_emoji" maxlength="4" value="🏝️"></div>
            <div class="field"><label for="lg_name">${c.esc(L.aLgName)}</label><input id="lg_name" maxlength="30" placeholder="${c.esc(L.aLgNamePh)}"></div></div>
          <div class="field"><label for="lg_lead">${c.esc(L.aLgLead)}</label><input id="lg_lead" maxlength="160"></div>
          <div class="btn-row"><button class="btn btn-primary" type="submit">${c.esc(L.aLgCreate)}</button></div></form>
        ${isExtra ? `<p class="card-meta bt-lgdel"><button type="button" class="linkish" id="btDelLg">${c.esc(L.aLgDel)}</button></p>` : ""}
        <nav class="bt-atabs" role="tablist">${panes.map(([k, n, x]) => `<button type="button" role="tab" class="bt-atab ${aTab === k ? "is-on" : ""}" aria-selected="${aTab === k}" data-atab="${k}">${c.esc(n)}${x ? ` <span class="bt-count">${x}</span>` : ""}</button>`).join("")}</nav>

        ${pane("live", aRemote ? remote : `
        <button type="button" class="btn btn-primary bt-rm-open" data-remote="1">📱 ${c.esc(t("Télécommande de soirée", "Show night remote"))}<small>${c.esc(t("Ouvrir, bloquer, révéler, étape par étape", "Open, lock, reveal, step by step"))}</small></button>
        ${facts.length ? `<section class="panel bt-fix"><h2>🔧 ${c.esc(t("Personnages à mettre à jour", "Characters to update"))}</h2>
          <p class="card-meta">${c.esc(t("Ces réponses sont validées, mais la fiche du personnage ne le dit pas encore.", "These answers are confirmed, but the character sheet doesn't show them yet."))}</p>
          <ul>${facts.map((x) => `<li>${c.esc(factTxt(c, x))}</li>`).join("")}</ul>
          <button type="button" class="btn btn-primary btn-sm" id="btFix">${c.esc(t("Tout mettre à jour", "Update them all"))}</button></section>` : ""}
        ${groups.closed.length ? `<section class="panel bt-live-panel"><h2>${c.esc(L.aToJudge)} <span class="bt-count">${groups.closed.length}</span></h2><p class="card-meta">${c.esc(t("Touche la bonne réponse (plusieurs possibles), puis valide.", "Tap the right answer (several allowed), then confirm."))}</p>${groups.closed.map(row).join("")}</section>` : ""}
        <section class="panel"><h2>${c.esc(L.aOpenL)}${openQ.length ? ` <span class="bt-count">${openQ.length}</span>` : ""}</h2>
          ${openQ.length ? byRound(openQ).map(([r, l]) => `<div class="bt-rhead"><h3>${c.esc(r || t("Sans épisode", "No episode"))}</h3>${r && l.length > 1 ? `<button class="btn btn-sm" data-lockround="${c.esc(r)}">${c.esc(fill(L.aLockRound, { r }))}</button>` : ""}</div>${l.map(row).join("")}`).join("") : `<p class="card-meta">${c.esc(t("Aucune question ouverte. Prépare l'épisode dans « Questions ».", "No open question. Prepare the episode in “Questions”."))}</p>`}
          ${soonQ.length ? `<h2>${c.esc(L.aSched)} <span class="bt-count">${soonQ.length}</span></h2>${byRound(soonQ).map(([r, l]) => `<div class="bt-rhead"><h3>${c.esc(r || t("Sans épisode", "No episode"))}</h3>${r && l.length > 1 ? `<button class="btn btn-sm btn-primary" data-openround="${c.esc(r)}">${c.esc(fill(L.aOpenRound, { r }))}</button>` : ""}</div>${l.map(row).join("")}`).join("")}` : ""}
        </section>
        ${league === "lg" && cast.length ? `<section class="panel"><h2>🐺 ${c.esc(t("Un personnage est révélé ou éliminé ?", "Someone revealed or eliminated?"))}</h2>
          <p class="card-meta">${c.esc(t("Les questions liées sont tranchées et les points distribués tout seuls.", "Linked questions are settled and points are given automatically."))}</p>
          <div class="bt-quick">${cast.map((p, i) => quickRow(c, L, p, i)).join("")}</div></section>` : ""}
        <section class="panel"><h2>${c.esc(L.views.board)}</h2>
          ${(pub.board || []).length ? `<table class="bt-board"><tbody>${pub.board.map((r) => `<tr><td>${r.rank}</td><td>${c.esc(r.pseudo)}</td><td><strong>${r.points}</strong></td><td>${r.good}/${r.played}</td><td>${r.bonus ? "+" + r.bonus : ""}${r.welcome ? ` 🤝 +${r.welcome}` : ""}</td></tr>`).join("")}</tbody></table>` : `<p class="card-meta">${c.esc(L.noBoard)}</p>`}
        </section>`)}

        ${league === "lg" ? pane("cast", `<section class="panel"><h2>${c.esc(L.aCastT)}</h2><p class="card-meta">${c.esc(L.aCastHelp)}</p>
          <div class="field"><label for="bt_season">${c.esc(L.aSeason)}</label><input type="text" id="bt_season" maxlength="60" value="${c.esc(set.season || "")}" placeholder="${c.esc(L.aSeasonPh)}"></div>
          <div class="bt-cast" id="btCast">${cast.map((p, i) => castRow(c, L, p, i)).join("")}</div>
          <div class="btn-row"><button class="btn btn-sm" type="button" id="btAddP">${c.esc(L.aAddPlayer)}</button><button class="btn btn-sm" type="button" id="btS3">${c.esc(L.aS3)}</button><button class="btn btn-sm btn-primary" type="button" id="btSaveCast">${c.esc(L.aSaveCast)}</button>${cast.some((p) => p.out || (p.roles || []).length || p.fate) ? `<button class="btn btn-sm" type="button" id="btResetAll">${c.esc(L.aResetAll)}</button>` : ""}</div>
          <details class="bt-backup" id="btCastBk"><summary><h3 class="bt-inline">${c.esc(L.cBkT)}</h3></summary>
            <p class="card-meta">${c.esc(L.cBkHelp)}</p>
            <div class="btn-row"><button class="btn btn-primary btn-sm" type="button" id="btCastToModels">${c.esc(L.cBkAll)}</button></div>
            <h4>${c.esc(fill(L.cBkModels, { n: castModels.length }))}</h4>
            ${castModels.length ? `<ul class="bt-models" id="btCModels">${castModels.map((p, i) => `<li><label class="check"><input type="checkbox" data-cmi="${i}"><span class="bt-cmodel">${avatar(c, p)}<span><strong>${c.esc(p.name)}</strong>${p.job ? ` <small class="card-meta">${c.esc(p.job)}</small>` : ""}${inCastNow.has(norm(p.name)) ? ` <span class="bt-round">${c.esc(L.cBkIn)}</span>` : ""}${p.out ? " 🪦" : ""}${(p.roles || []).length ? ` <small class="card-meta">🎭 ${c.esc(p.roles.join(", "))}</small>` : ""}</span></span></label></li>`).join("")}</ul>
              <div class="btn-row"><button class="btn btn-sm" type="button" id="btCMAll">${c.esc(L.aBkTick)}</button><button class="btn btn-sm btn-primary" type="button" id="btCMPut">${c.esc(L.cBkPut)}</button><button class="btn btn-sm btn-danger" type="button" id="btCMDel">${c.esc(L.aBkDel)}</button></div>`
            : `<p class="card-meta">${c.esc(L.aBkNone)}</p>`}
            <h4>${c.esc(L.aBkFileT)}</h4><p class="card-meta">${c.esc(L.cBkFileHelp)}</p>
            <div class="btn-row"><button class="btn btn-sm" type="button" id="btCastExport">${c.esc(L.aBkExport)}</button>
              <label class="btn btn-sm">${c.esc(L.aBkImport)}<input type="file" accept="application/json,.json" id="btCastImport" hidden></label></div>
          </details>
          <h3>${c.esc(L.fiches)}</h3><p class="card-meta">${c.esc(L.aFichesHelp)}</p>
          <div class="btn-row"><button class="btn" type="button" id="btFiches">${c.esc(L.aFichesGo)}</button></div>
        </section>`) : ""}

        ${pane("quest", `
        <section class="panel" id="btFormBox"><details class="bt-box" ${e ? "open" : ""}><summary><h2 class="bt-inline">${c.esc(e && e.id ? L.aEditT : L.aNewT)}</h2></summary>
          <p class="bt-tpls"><span class="card-meta">${c.esc(L.aTpl)} :</span> ${tpls.map((t) => `<button type="button" class="chip" data-tpl="${t.k}">${c.esc(t.label)}</button>`).join("")}</p>
          <form class="form" id="btForm" novalidate>
            <div class="row-3"><div class="field"><label for="bf_round">${c.esc(L.aRound)}</label><input type="text" id="bf_round" maxlength="60" value="${c.esc(e ? e.round : "")}" placeholder="${c.esc(L.aRoundPh)}"></div>
              <div class="field"><label for="bf_cat">${c.esc(L.aCat)}</label><select id="bf_cat">${catKeys().map((k) => `<option value="${k}" ${(e ? e.cat || "" : league === "lg" ? "role" : "") === k ? "selected" : ""}>${c.esc(catName(L, k))}</option>`).join("")}</select></div>
              <div class="field"><label for="bf_points">${c.esc(L.aPoints)}</label><input type="number" id="bf_points" min="1" max="50" value="${e ? e.points : league === "lg" ? 10 : 1}"></div></div>
            <div class="field"><label for="bf_title">${c.esc(L.aTitle)}</label><input type="text" id="bf_title" maxlength="140" value="${c.esc(e ? e.title : "")}"></div>
            <div class="field"><label for="bf_detail">${c.esc(L.aDetail)}</label><input type="text" id="bf_detail" maxlength="400" value="${c.esc(e ? e.detail : "")}"></div>
            <div class="field"><label for="bf_opts">${c.esc(L.aOptions)}</label><textarea id="bf_opts" rows="5">${c.esc(e ? (e.options || []).join("\n") : "")}</textarea>
              ${league === "lg" ? `<button type="button" class="btn btn-sm" id="bfCast">${c.esc(L.aFillCast)}</button>` : ""}</div>
            <label class="check"><input type="checkbox" id="bf_bonus" ${e && e.bonus ? "checked" : ""}><span>${c.esc(L.aBonus)}</span></label>
            <div class="row"><div class="field"><label for="bf_opens">${c.esc(L.aOpens)}</label><input type="datetime-local" id="bf_opens" value="${toLocalInput(e && e.opens_at ? e.opens_at : new Date())}"></div>
              <div class="field"><label for="bf_closes">${c.esc(L.aCloses)}</label><input type="datetime-local" id="bf_closes" value="${e && e.closes_at ? toLocalInput(e.closes_at) : ""}"><small>${c.esc(L.aClosesHelp)}</small></div></div>
            <div class="btn-row"><button class="btn btn-primary" type="submit">${c.esc(L.aSave)}</button>${e ? `<button class="btn" type="button" id="bfCancel">${c.esc(L.aCancelEdit)}</button>` : ""}</div>
          </form></details></section>
        ${league === "lg" ? `<section class="panel"><details class="bt-box"><summary><h2 class="bt-inline">${c.esc(L.aEpT)}</h2></summary><p class="card-meta">${c.esc(L.aEpHelp)}</p>
          <form class="form" id="btEp" novalidate>
            <div class="row"><div class="field"><label for="ep_name">${c.esc(L.aEpName)}</label><input type="text" id="ep_name" maxlength="60" placeholder="${c.esc(L.aRoundPh)}"></div>
              <div class="field"><label for="ep_at">${c.esc(L.aEpWhen)}</label><input type="datetime-local" id="ep_at" value=""><small>${c.esc(L.aEpNow)} ${isFr(c) ? "si vide" : "if empty"}</small></div></div>
            <div class="bt-tplpick">${tplPick((t) => t.ep, "eptpl")}</div>
            <div class="btn-row"><button class="btn btn-primary" type="submit">${c.esc(L.aEpGo)}</button></div>
          </form></details></section>
        <section class="panel"><details class="bt-box"><summary><h2 class="bt-inline">${c.esc(L.aSeasonT)}</h2></summary><p class="card-meta">${c.esc(L.aSeasonHelp)}</p>
          <div class="bt-tplpick" id="btSeasonPick">${tplPick((t) => t.season, "setpl")}</div>
          <div class="btn-row"><button class="btn" type="button" id="btSeason">${c.esc(L.aSeasonGo)}</button></div></details></section>` : ""}
        <section class="panel"><h2>${c.esc(L.aPlanT)}</h2>
          <div class="bt-qbar"><input type="text" id="btQ" value="${c.esc(aQuery)}" enterkeyhint="search" placeholder="🔍 ${c.esc(t("Chercher une question ou un personnage", "Find a question or a character"))}" aria-label="${c.esc(t("Chercher", "Search"))}">
            <div class="filters">${states.filter((x) => x[0] === "all" || x[2]).map(([k, n, x]) => `<button type="button" class="chip ${aState === k ? "is-active" : ""}" aria-pressed="${aState === k}" data-qstate="${k}">${c.esc(n)} · ${x}</button>`).join("")}</div></div>
          <div id="btQList">
            ${byRound(plain(ordList)).map(([r, l]) => `<div class="bt-qgroup"><h3>${c.esc(r || t("Sans épisode", "No episode"))}</h3>${l.map(item).join("")}</div>`).join("")}
            ${fiches.length ? `<div class="bt-qgroup"><h3>${c.esc(L.fiches)}</h3>${fiches.map(([k, l]) => { const p = cast.find((x) => norm(x.name) === k) || { name: k }, done = l.filter((b) => stateOf(b) === "done").length;
              return `<details class="bt-qwho"><summary>${avatar(c, p)}<span><strong>${c.esc(p.name)}</strong><small>${c.esc(t(`${l.length} question(s), ${done} passée(s)`, `${l.length} question(s), ${done} past`))} · ${c.esc(fill(L.aBets, { n: l.reduce((n, b) => n + ((counts[b.id] || {}).total || 0), 0) }))}</small></span></summary>${l.map(item).join("")}</details>`; }).join("")}</div>` : ""}
            <p class="empty" id="btQNone" hidden>${c.esc(t("Aucune question ne correspond.", "No matching question."))}</p>
          </div>
          ${groups.done.length ? `<details class="bt-box"><summary>${c.esc(t("Faire le ménage", "Clean up"))}</summary><p class="card-meta">${c.esc(L.aDelDoneHelp)}</p><button class="btn btn-danger btn-sm" type="button" id="btDelDone">${c.esc(fill(L.aDelDone, { n: groups.done.length }))}</button></details>` : ""}
        </section>
        <section class="panel"><details class="bt-orderbox" id="btOrderBox"><summary><h2 class="bt-inline">${c.esc(L.aOrderT)}</h2></summary>
          <p class="card-meta">${c.esc(L.aOrderHelp)}</p>
          ${ordList.length ? `<ol class="bt-order" id="btOrder">${ordList.map((b) => orderRow(c, L, b, st(b))).join("")}</ol>
          <div class="btn-row"><button class="btn btn-primary btn-sm" type="button" id="btSaveOrder">${c.esc(L.aOrderSave)}</button><button class="btn btn-sm" type="button" id="btAutoOrder">${c.esc(L.aOrderAuto)}</button></div>` : `<p class="card-meta">${c.esc(L.aNone)}</p>`}
        </details></section>`)}

        ${pane("set", `
        <section class="panel"><h2>🏅 ${c.esc(t("Trophées de fin de saison", "End-of-season awards"))}</h2>
          <p class="card-meta">${c.esc(t("Calculés avec les réponses déjà révélées. Toi seul les vois jusqu'à ce que tu les dévoiles, dans l'onglet Classement des joueurs.", "Worked out from the answers revealed so far. Only you can see them until you reveal them in the players' leaderboard tab."))}</p>
          ${trophiesHTML(c, awards && { ...awards, shown: true }) || `<p class="card-meta">${c.esc(t("Pas encore assez de réponses révélées.", "Not enough revealed answers yet."))}</p>`}
          <div class="btn-row">${(set.trophies || []).includes(league) ? `<button type="button" class="btn btn-sm" data-trophies="0">🙈 ${c.esc(t("Cacher les trophées", "Hide the awards"))}</button><button type="button" class="btn btn-sm" data-proj="trophies">📽️ ${c.esc(t("Afficher au projecteur", "Show on the projector"))}</button>` : `<button type="button" class="btn btn-sm btn-primary" data-trophies="1">🎉 ${c.esc(t("Dévoiler les trophées", "Reveal the awards"))}</button>`}</div></section>
        <section class="panel"><h2>🤝 ${c.esc(t("Coup de pouce aux nouveaux", "Head start for newcomers"))}</h2>
          <label class="check"><input type="checkbox" id="btWelcome" ${(set.welcomeOff || []).includes(league) ? "" : "checked"}><span>${c.esc(t("Donner aux nouveaux la moitié des points gagnés en moyenne sur les questions fermées avant leur arrivée (classement général seulement).", "Give newcomers half the average points earned on questions that closed before they joined (overall leaderboard only)."))}</span></label></section>
        <section class="panel"><h2>${c.esc(L.aCodeT)}</h2><p class="card-meta">${c.esc(L.aCodeHelp)}</p>
          <form class="rg-open" id="btCode" novalidate><input type="text" id="bt_code_a" maxlength="12" value="${c.esc(code)}" placeholder="${c.esc(L.codePh)}" autocapitalize="characters" aria-label="${c.esc(L.code)}"><button class="btn" type="submit">${c.esc(L.aCodeSave)}</button></form>
          ${link ? `<p class="bt-link"><span class="card-meta">${c.esc(L.aCodeLink)} :</span> <code>${c.esc(link)}</code> <button class="btn btn-sm" type="button" id="btCopy" data-link="${c.esc(link)}">${c.esc(L.aCopy)}</button></p>` : ""}
        </section>
        <section class="panel"><h2>${c.esc(L.aCatT)}</h2><p class="card-meta">${c.esc(L.aCatHelp)}</p>
          <div class="bt-cats" id="btCats">${customCats.map((x) => catRow(c, L, x)).join("")}</div>
          <div class="btn-row"><button class="btn btn-sm" type="button" id="btAddCat">${c.esc(L.aAddCat)}</button></div>
          ${league === "lg" ? `<div class="row"><div class="field"><label for="bt_roles">${c.esc(L.aRoles)}</label><textarea id="bt_roles" rows="8">${c.esc(rolesOf(set).join("\n"))}</textarea></div>
            <div class="field"><label for="bt_fates">${c.esc(L.aFates)}</label><textarea id="bt_fates" rows="8">${c.esc(fatesOf(set).join("\n"))}</textarea></div></div>` : ""}
          <div class="btn-row"><button class="btn btn-sm btn-primary" type="button" id="btSaveCats">${c.esc(L.aSaveCats)}</button></div>
        </section>
        <section class="panel bt-backup"><details id="btBackupBox"><summary><h2 class="bt-inline">${c.esc(L.aBkT)}</h2></summary>
          <p class="card-meta">${c.esc(L.aBkHelp)}</p>
          <div class="btn-row"><button class="btn btn-primary btn-sm" type="button" id="btToModels">${c.esc(L.aBkAll)}</button></div>
          <h3>${c.esc(fill(L.aBkModels, { n: models.length }))}</h3>
          ${models.length ? `<ul class="bt-models" id="btModels">${models.map((m) => `<li><label class="check"><input type="checkbox" data-mi="${m.i}"><span><strong>${m.bonus ? "⭐ " : ""}${c.esc(m.title)}</strong>${m.round ? ` <span class="bt-round">${c.esc(m.round)}</span>` : ""} <small class="card-meta">${c.esc(ptsTxt(L, m.points))} · ${c.esc(m.options.slice(0, 4).join(", "))}${m.options.length > 4 ? "…" : ""}</small></span></label></li>`).join("")}</ul>
            <div class="btn-row"><button class="btn btn-sm" type="button" id="btMAll">${c.esc(L.aBkTick)}</button><button class="btn btn-sm btn-primary" type="button" id="btMPut">${c.esc(L.aBkPut)}</button><button class="btn btn-sm btn-danger" type="button" id="btMDel">${c.esc(L.aBkDel)}</button></div>`
          : `<p class="card-meta">${c.esc(L.aBkNone)}</p>`}
          <h3>${c.esc(L.aBkFileT)}</h3><p class="card-meta">${c.esc(L.aBkFileHelp)}</p>
          <div class="btn-row"><button class="btn btn-sm" type="button" id="btExport">${c.esc(L.aBkExport)}</button>
            <label class="btn btn-sm">${c.esc(L.aBkImport)}<input type="file" accept="application/json,.json" id="btImport" hidden></label></div>
        </details></section>
        ${league === "lg" && Store.adminRole === "admin" ? `<section class="panel"><h2>${c.esc(L.adminRecovery)}</h2>
          <p class="card-meta">${c.esc(L.adminRecoveryHelp)}</p>
          <form id="btAdminRecover"><label for="btAdminPseudo">${c.esc(L.pseudo)}</label>
            <div class="rg-open"><input id="btAdminPseudo" name="pseudo" required minlength="2" maxlength="20" autocomplete="off">
            <button type="submit" class="btn">${c.esc(L.issue)}</button></div>
            <output aria-live="polite"></output></form></section>` : ""}
        ${list.length ? `<section class="panel"><div class="bt-reset"><h3>${c.esc(L.aZeroT)}</h3><p class="card-meta">${c.esc(league === "lg" ? L.aZeroHelpLg : L.aZeroHelp)}</p>
            ${groups.done.length ? `<label class="check"><input type="checkbox" id="btZeroDone" checked><span>${c.esc(fill(L.aZeroDel, { n: groups.done.length }))}</span></label>` : ""}
            <button class="btn btn-danger btn-sm" type="button" id="btZero">${c.esc(L.aZero)}</button></div></section>` : ""}`)}
      </div>`;
    filterQ(c);
    bindAdmin(c, L, tabs, list, set, tpls, groups, st, steps);
    // télécommande : la question reste en haut de l'écran à chaque étape (ouvrir, bloquer, révéler, suivante)
    const seen = aRemote && cur ? cur.id + st(cur) : "", rmBox = root.querySelector(".bt-remote");
    if (rmBox && seen !== aSeen) window.scrollTo({ top: rmBox.getBoundingClientRect().top + window.scrollY - 90 });
    aSeen = seen;
  }
  /** Épisode en cours à une date : le dernier dont les questions étaient ouvertes. */
  function roundAt(list, at) {
    const l = list.filter((b) => b.round && !SEASON.includes(b.round) && new Date(b.opens_at) <= at).sort((a, b) => b.opens_at.localeCompare(a.opens_at));
    return l.length ? l[0].round : "";
  }
  /** Réponses validées que les fiches des personnages ne montrent pas encore. */
  function missingFacts(list, set) {
    const seen = new Set();
    return list.filter((b) => !b.cancelled && b.answers).flatMap((b) => factsOf(b, b.answers, set, roundAt(list, new Date(b.revealed_at || Date.now()))))
      .filter((x) => { const k = x.name + (x.role ? "r" + norm(x.role) : "f"); return missing(x, set) && !seen.has(k) && seen.add(k); });
  }
  const factTxt = (c, x) => (x.role ? `${x.name} : ${x.role}` : `${x.name} : ${isFr(c) ? "éliminé(e)" : "eliminated"}, ${x.fate}${x.round ? ` (${x.round})` : ""}`);
  /** Personnage dans le volet Soirée : ce qu'on sait, et les deux actions. */
  function quickRow(c, L, p, i) {
    const known = [...(p.roles || []), p.out ? [p.fate, p.outRound].filter(Boolean).join(", ") || L.isOut : ""].filter(Boolean).join(" · ");
    return `<div class="bt-qk ${p.out ? "is-out" : ""}" data-ci="${i}">${avatar(c, p)}<span class="bt-qk-n"><strong>${c.esc(p.name)}</strong>${known ? `<small>${c.esc(known)}</small>` : ""}</span>
      <span class="bt-qk-a"><button type="button" class="btn btn-sm" data-cact="role">${c.esc(L.aReveal)}</button>${p.out ? "" : `<button type="button" class="btn btn-sm" data-cact="out">${c.esc(L.aEliminate)}</button>`}</span></div>`;
  }
  /** Filtre et recherche de la liste des questions. */
  function filterQ(c) {
    const box = c.$("#btQList"); if (!box) return;
    const w = norm(aQuery); let any = false;
    box.querySelectorAll("[data-qs]").forEach((x) => { x.hidden = !((aState === "all" || x.dataset.qs === aState) && (!w || x.dataset.qw.includes(w))); if (!x.hidden) any = true; });
    box.querySelectorAll(".bt-qwho").forEach((x) => { x.hidden = !x.querySelector("[data-qs]:not([hidden])"); if (w) x.open = !x.hidden; });
    box.querySelectorAll(".bt-qgroup").forEach((x) => { x.hidden = !x.querySelector("[data-qs]:not([hidden])"); });
    c.$("#btQNone").hidden = any;
  }
  function orderRow(c, L, b, s) {
    const lab = { open: L.aOrdOpen, closed: L.aOrdClosed, upcoming: L.aOrdSoon, resolved: L.aOrdDone, cancelled: L.aOrdDone }[s];
    return `<li class="bt-ordrow ${s === "resolved" || s === "cancelled" ? "is-dim" : ""}" data-oid="${c.esc(b.id)}"><span class="bt-ordtxt"><strong>${b.bonus ? "⭐ " : ""}${c.esc(b.title)}</strong> <small>${c.esc(lab)}${b.round ? " · " + c.esc(b.round) : ""}</small></span>
      <span class="bt-move"><button type="button" class="btn btn-sm" data-mv="-1" aria-label="${c.esc(L.aUp)}">▲</button><button type="button" class="btn btn-sm" data-mv="1" aria-label="${c.esc(L.aDown)}">▼</button></span></li>`;
  }
  function castRow(c, L, p, i) {
    const facts = [...(p.roles || []).map((r) => "🎭 " + r), p.fate ? (p.outRound ? fill(L.outOn, { f: p.fate, r: p.outRound }) : p.fate) : ""].filter(Boolean);
    return `<div class="bt-castrow" ${i != null ? `data-ci="${i}"` : ""} data-photo="${c.esc(p.photo || "")}"><span class="bt-move"><button type="button" class="btn btn-sm" data-cmv="-1" aria-label="${c.esc(L.aUp)}">▲</button><button type="button" class="btn btn-sm" data-cmv="1" aria-label="${c.esc(L.aDown)}">▼</button></span>${avatar(c, p)}
      <label class="btn btn-sm bt-cpick" title="${c.esc(L.aPhoto)}">📷<input type="file" accept="image/*" class="bt-cfile" hidden></label><button type="button" class="btn btn-sm" data-curl title="${c.esc(L.aPhotoUrl)}">🔗</button>${p.photo ? `<button type="button" class="btn btn-sm" data-cnophoto title="${c.esc(L.aPhotoDel)}">🚫</button>` : ""}
      <input type="text" class="bt-cname" maxlength="40" value="${c.esc(p.name || "")}" aria-label="Nom" placeholder="${c.esc(L.aName)}"><input type="text" class="bt-cjob" maxlength="60" value="${c.esc(p.job || "")}" aria-label="${c.esc(L.aJob)}" placeholder="${c.esc(L.aJob)}"><label class="check"><input type="checkbox" class="bt-cout" ${p.out ? "checked" : ""}><span>${c.esc(L.aOut)}</span></label>
      ${i != null ? `${facts.length || p.out ? `<button type="button" class="btn btn-sm" data-creset title="${c.esc(L.aResetHelp)}">${c.esc(L.aReset)}</button>` : ""}` : ""}
      <button type="button" class="btn btn-sm btn-danger" data-cdel>✕</button>
      ${facts.length ? `<small class="bt-cfacts">${c.esc(facts.join(" · "))}</small>` : ""}</div>`;
  }
  function catRow(c, L, x) {
    return `<div class="bt-catrow" data-k="${c.esc(x.k || "")}"><input type="text" class="bt-cemoji" maxlength="8" value="${c.esc(x.emoji || "")}" placeholder="🎲" aria-label="${c.esc(L.aCatEmoji)}"><input type="text" class="bt-clabel" maxlength="40" value="${c.esc(x.label || "")}" placeholder="${c.esc(L.aCatLabel)}" aria-label="${c.esc(L.aCatLabel)}"><button type="button" class="btn btn-sm btn-danger" data-catdel>✕</button></div>`;
  }
  // mini-formulaire sous un candidat : révéler un rôle ou éliminer (destin + épisode + rôle révélé)
  function actBox(c, L, kind, set, rounds) {
    const opt = (l) => l.map((x) => `<option value="${c.esc(x)}">${c.esc(x)}</option>`).join("");
    return `<div class="bt-act" data-kind="${kind}">
      ${kind === "out" ? `<div class="field"><label>${c.esc(L.aFate)}</label><select class="bt-a-fate">${opt(fatesOf(set))}</select></div>
        <div class="field"><label>${c.esc(L.aOutRound)}</label><select class="bt-a-round">${opt(rounds)}</select></div>` : ""}
      <div class="field"><label>${c.esc(L.aRevealRole)}</label><select class="bt-a-role">${kind === "out" ? `<option value="">${c.esc(L.aNoRole)}</option>` : ""}${opt(rolesOf(set))}</select></div>
      <button type="button" class="btn btn-sm btn-primary" data-cgo>${c.esc(L.aConfirm)}</button></div>`;
  }
  function adminRow(c, L, b, cnt, mode) {
    const by = (cnt && cnt.by) || {}, total = (cnt && cnt.total) || 0, t = (x, y) => (isFr(c) ? x : y);
    const ans = b.answers || [], opts = b.options || [];
    const face = (o) => (castByName.has(norm(o)) ? avatar(c, castByName.get(norm(o)), "is-mini") : "");
    const state = b.cancelled ? ["off", L.cancelled] : { open: ["open", t("Ouverte", "Open")], judge: ["judge", t("À révéler", "To reveal")], upcoming: ["soon", t("À venir", "Upcoming")], done: ["done", t("Révélée", "Revealed")] }[mode];
    const when = mode === "upcoming" ? t("ouvre ", "opens ") + fmtDT(c, b.opens_at) : mode === "open" ? (b.closes_at ? t("ferme ", "closes ") + fmtDT(c, b.closes_at) : t("ouverte depuis ", "open since ") + fmtDT(c, b.opens_at)) : b.closes_at ? t("bloquée ", "locked ") + fmtDT(c, b.closes_at) : "";
    // votes : les réponses choisies et les bonnes réponses, de la plus votée à la moins votée
    const shown = opts.map((o, i) => ({ o, i, n: by[i] || 0 })).filter((x) => x.n || ans.includes(x.i)).sort((x, y) => y.n - x.n), rest = opts.length - shown.length;
    const votes = shown.length ? `<ul class="bt-votes">${shown.map((x) => `<li class="${ans.includes(x.i) ? "is-right" : ""}"><span class="bt-vname">${face(x.o)}${ans.includes(x.i) ? "✅ " : ""}${c.esc(x.o)}</span><span class="cine-bar"><i style="width:${total ? Math.round((x.n / total) * 100) : 0}%"></i></span><b>${x.n}</b></li>`).join("")}</ul>` : "";
    const foot = rest ? `<details class="bt-rest"><summary>${c.esc(shown.length ? t(`${rest} réponse(s) sans vote`, `${rest} answer(s) without votes`) : t(`Voir les ${rest} réponses`, `See the ${rest} answers`))}</summary><p>${opts.filter((o, i) => !shown.some((x) => x.i === i)).map((o) => c.esc(o)).join(", ")}</p></details>` : "";
    return `<article class="bt-arow is-${state[0]}" data-bid="${c.esc(b.id)}">
      <div class="bt-arow-t"><span class="bt-st">${c.esc(state[1])}</span>${b.round ? `<span class="bt-round">${c.esc(b.round)}</span>` : ""}${b.cat && catChip(L, b.cat) ? `<span class="bt-catchip">${c.esc(catChip(L, b.cat))}</span>` : ""}<span class="bt-pts">${c.esc(ptsTxt(L, b.points))}</span></div>
      <h4>${b.bonus ? "⭐ " : ""}${c.esc(b.title)}</h4>${b.detail ? `<p class="card-meta">${c.esc(b.detail)}</p>` : ""}
      <p class="card-meta">${c.esc([fill(L.aBets, { n: total }), when].filter(Boolean).join(" · "))}</p>
      ${mode === "judge" ? `<div class="bt-judge">${opts.map((o, i) => `<label class="bt-jopt"><input type="checkbox" data-ans="${i}">${face(o)}<span>${c.esc(o)}</span><small>${by[i] || 0}</small></label>`).join("")}</div>` : votes + foot}
      <div class="bt-acts">${mode === "open" ? `<button class="btn btn-sm btn-primary" data-block>${c.esc(L.aLock)}</button>` : ""}${mode === "upcoming" ? `<button class="btn btn-sm btn-primary" data-bopen>${c.esc(L.aOpenNow)}</button>` : ""}${mode === "judge" ? `<button class="btn btn-sm btn-primary" data-bjudge>${c.esc(L.aValidate)}</button>` : ""}
        <button class="btn btn-sm" data-bedit>✏️ ${c.esc(L.aEdit)}</button>
        <details class="bt-more"><summary class="btn btn-sm">${c.esc(t("Plus", "More"))}</summary><div>
          <button class="btn btn-sm" data-bdup>${c.esc(L.aDup)}</button><button class="btn btn-sm" data-bmodel title="${c.esc(L.aBkOneHelp)}">${c.esc(L.aBkOne)}</button>
          ${mode === "done" && ans.length ? `<button class="btn btn-sm" data-breopen>${c.esc(L.aReopen)}</button>` : ""}
          <button class="btn btn-sm" data-bcancel="${b.cancelled ? "0" : "1"}">${c.esc(b.cancelled ? L.aRestore : t("Annuler la question", "Cancel the question"))}</button><button class="btn btn-sm btn-danger" data-bdel>${c.esc(L.aDel)}</button></div></details></div>
    </article>`;
  }
  function bindAdmin(c, L, tabs, list, set, tpls, groups, st, steps) {
    const root = c.$("#adminRoot");
    const again = () => renderAdmin(c, tabs);
    const recovery = c.$("#btAdminRecover");
    if (recovery) {
      const output = recovery.querySelector("output");
      recovery.oninput = () => { output.textContent = ""; };
      recovery.onsubmit = async (e) => {
        e.preventDefault();
        const pseudo = recovery.pseudo.value.trim();
        const button = recovery.querySelector("button");
        button.disabled = true;
        recovery.pseudo.readOnly = true;
        output.textContent = "";
        try {
          const code = await Store.betsAdminIssueCode(pseudo);
          output.textContent = fill(L.codeFor, { p: pseudo }) + " · " + code;
        } catch (err) { c.toast(errTxt(c, err)); }
        finally { button.disabled = false; recovery.pseudo.readOnly = false; }
      };
    }
    const lgf = c.$("#btLgForm");
    if (lgf) lgf.onsubmit = async (ev) => {
      ev.preventDefault();
      const name = c.$("#lg_name").value.trim(); if (name.length < 2) { c.$("#lg_name").focus(); return; }
      let id = norm(name).replace(/[^a-z0-9]/g, "").slice(0, 10) || "ligue";
      if (id.length < 2) id += "xx";
      while (leagueIds().includes(id)) id = id.slice(0, 9) + Math.floor(Math.random() * 10);
      try {
        await saveSet({ leagues: [...extraLeagues, { id, emoji: c.$("#lg_emoji").value.trim() || "🎯", name, lead: c.$("#lg_lead").value.trim() }] });
        setLeague(id); c.toast(L.aLgCreated); again();
      } catch (err) { c.toast(errTxt(c, err)); }
    };
    const cast = set.lgPlayers || [];
    const find = (el) => list.find((b) => b.id === el.closest("[data-bid]").dataset.bid);
    // candidats tels qu'à l'écran, en gardant rôles et destin déjà enregistrés
    const inCast = () => [...document.querySelectorAll(".bt-castrow")].map((r) => ({ ...(cast[r.dataset.ci] || {}), name: r.querySelector(".bt-cname").value.trim(), job: r.querySelector(".bt-cjob").value.trim(), photo: r.dataset.photo || "", out: r.querySelector(".bt-cout").checked })).filter((p) => p.name);
    // photo : enregistrée tout de suite (avec le reste de la liste), l'ancienne est supprimée du stockage
    async function setPhoto(row, url) {
      const old = row.dataset.photo;
      row.dataset.photo = url;
      if (!row.querySelector(".bt-cname").value.trim()) { c.toast(L.aName); return; }
      await saveSet({ season: c.$("#bt_season").value });
      if (old && old !== url) Store.betsRemovePhoto(old);
      c.toast(url ? L.aPhotoSaved : L.aPhotoGone); again();
    }
    root.onchange = async (ev) => {
      const f = ev.target.closest(".bt-cfile");
      if (!f || !f.files[0]) return;
      try { c.toast(L.aPhotoSending); await setPhoto(f.closest(".bt-castrow"), await Store.betsUploadPhoto(f.files[0])); } catch (err) { c.toast(errTxt(c, err)); }
    };
    const curCast = () => (document.querySelector(".bt-castrow") ? inCast() : cast);
    // candidats encore en jeu ; pour « Qui est <rôle> ? », sans ceux dont ce rôle est déjà révélé
    const alive = (topic) => curCast().filter((p) => !p.out && !(topic && /^role:/.test(topic) && (p.roles || []).some((r) => "role:" + norm(r) === topic))).map((p) => p.name);
    const make = (x, round, opensAt) => Store.betsSave({ league, cat: x.cat, topic: x.topic || "", round, title: x.title, points: x.points, bonus: false, options: x.cast ? alive(x.topic) : x.options, opensAt, closesAt: null });
    const saveSet = (patch) => Store.betsSaveSettings({ ...set, lgPlayers: curCast(), ...patch });
    // ajoute des pronos aux modèles (sans doublon) ; renvoie le nombre ajouté
    const mKey = (m) => [m.league, norm(m.title), norm(m.round || ""), (m.options || []).map(norm).join("|")].join("§");
    async function addModels(bets) {
      const have = new Set((set.models || []).map(mKey)), add = [];
      bets.forEach((b) => { const m = { league: b.league || league, round: b.round || "", title: b.title, detail: b.detail || "", options: b.options || [], points: b.points, bonus: !!b.bonus, cat: b.cat || "", topic: b.topic || "", saved: new Date().toISOString().slice(0, 10) }; if (!have.has(mKey(m))) { have.add(mKey(m)); add.push(m); } });
      if (add.length) { const r = await saveSet({ models: [...(set.models || []), ...add] }); set.models = r.models; }
      return add.length;
    }
    // personnages : gardés de côté (sans doublon de prénom) ; renvoie le nombre ajouté ou mis à jour
    async function addCastModels(players) {
      const list = [...(set.castModels || [])];
      let n = 0;
      players.filter((p) => p && p.name).forEach((p) => {
        const i = list.findIndex((x) => norm(x.name) === norm(p.name));
        const m = { name: p.name, job: p.job || "", photo: p.photo || "", out: !!p.out, roles: p.roles || [], fate: p.fate || "", outRound: p.outRound || "" };
        if (i < 0) { list.push(m); n++; } else if (JSON.stringify(list[i]) !== JSON.stringify(m)) { list[i] = m; n++; }
      });
      if (n) { const r = await saveSet({ castModels: list }); set.castModels = r.castModels; }
      return n;
    }
    const cimp = c.$("#btCastImport");
    if (cimp) cimp.onchange = async () => {
      const f = cimp.files[0]; cimp.value = ""; if (!f) return;
      let d; try { d = JSON.parse(await f.text()); } catch (e) { c.toast(L.cBkBadFile); return; }
      // accepte aussi la sauvegarde complète des Paris si elle contient des personnages
      if (!d || !["leone-personnages", "leone-paris"].includes(d.app) || !(Array.isArray(d.players) || Array.isArray(d.castModels))) { c.toast(L.cBkBadFile); return; }
      try {
        const have = new Set(curCast().map((p) => norm(p.name)));
        const fresh = (d.players || []).filter((p) => p && p.name && !have.has(norm(p.name)));
        const mHave = new Set((set.castModels || []).map((p) => norm(p.name)));
        const mNew = (d.castModels || []).filter((p) => p && p.name && !mHave.has(norm(p.name)));
        if (!fresh.length && !mNew.length) { c.toast(L.aBkNothing); return; }
        if (!confirm(fill(L.cBkImpAsk, { n: fresh.length, m: mNew.length }))) return;
        const r = await saveSet({ lgPlayers: [...curCast(), ...fresh], castModels: [...(set.castModels || []), ...mNew], ...(!set.season && d.season ? { season: d.season } : {}) });
        set.castModels = r.castModels;
        c.toast(fill(L.cBkImported, { n: fresh.length, m: mNew.length })); again();
      } catch (err) { c.toast(errTxt(c, err)); }
    };
    // import d'un fichier de sauvegarde
    const imp = c.$("#btImport");
    if (imp) imp.onchange = async () => {
      const f = imp.files[0]; imp.value = ""; if (!f) return;
      let d; try { d = JSON.parse(await f.text()); } catch (e) { c.toast(L.aBkBadFile); return; }
      if (!d || d.app !== "leone-paris" || !Array.isArray(d.bets)) { c.toast(L.aBkBadFile); return; }
      try {
        const cur = await Store.betsAdminAll();
        const k = (b) => [b.league, norm(b.title), norm(b.round || ""), new Date(b.opens_at).getTime()].join("§");
        const have = new Set(cur.map(k)), fresh = d.bets.filter((b) => b && b.title && !have.has(k(b)));
        const mHave = new Set((set.models || []).map(mKey)), mNew = (d.models || []).filter((m) => m && m.title && !mHave.has(mKey(m)));
        const lgNew = (d.leagues || []).filter((x) => x && x.id && !leagueIds().includes(x.id));
        if (!fresh.length && !mNew.length && !lgNew.length) { c.toast(L.aBkNothing); return; }
        if (!confirm(fill(L.aBkImpAsk, { n: fresh.length, m: mNew.length, l: lgNew.length }))) return;
        if (lgNew.length || mNew.length) { const r = await saveSet({ leagues: [...extraLeagues, ...lgNew], models: [...(set.models || []), ...mNew] }); set.models = r.models; extraLeagues = r.leagues; }
        const n = fresh.length ? await Store.betsRestore(fresh) : 0;
        c.toast(fill(L.aBkImported, { n, m: mNew.length })); again();
      } catch (err) { c.toast(errTxt(c, err)); }
    };
    const lines = (id) => c.$(id).value.split("\n").map((x) => x.trim()).filter(Boolean);
    // 🎭 / 🪦 : tranche les pronostics liés au candidat (ajoute la bonne réponse, bloque ceux encore ouverts)
    async function settle(name, { role, fate, round }) {
      const nm = norm(name), lock = [];
      let n = 0;
      for (const b of list) {
        if (b.cancelled || st(b) === "upcoming") continue;
        let i = -1;
        const byName = () => b.options.findIndex((o) => norm(o) === nm), byVal = (v) => b.options.findIndex((o) => norm(o) === norm(v));
        if (role && b.topic === "role:" + norm(role)) i = byName();
        else if (role && b.topic === `who:${nm}:role`) i = byVal(role);
        else if (fate && b.topic === "fate:" + norm(fate) && b.round === round) i = byName();
        else if (fate && b.topic === `who:${nm}:fate`) i = byVal(fate);
        if (fate && b.topic === `who:${nm}:role` && st(b) === "open") lock.push(b.id); // éliminé : sa fiche « quel rôle ? » est figée
        if (i < 0 || (b.answers || []).includes(i)) continue;
        if (st(b) === "open") lock.push(b.id);
        const next = [...(b.answers || []), i].sort((x, y) => x - y);
        await Store.betsResolve(b.id, next); b.answers = next; n++; // gardé ici : un 2e personnage peut toucher la même question
      }
      if (lock.length) await Store.betsLock(lock);
      return n;
    }
    /** Reporte des révélations sur les personnages et tranche les questions liées ; renvoie le nombre de questions. */
    async function applyFacts(facts) {
      let n = 0, next = curCast();
      for (const x of facts) {
        n += await settle(x.name, x);
        next = next.map((p) => (p.name !== x.name ? p : x.role ? { ...p, roles: [...(p.roles || []), x.role] } : { ...p, out: true, fate: x.fate, outRound: x.round || "" }));
      }
      const saved = await Store.betsSaveSettings({ ...set, lgPlayers: next });
      set.lgPlayers = saved.lgPlayers;
      return n;
    }
    const ask = (facts, fr, en) => confirm(`${isFr(c) ? fr : en}\n\n${facts.map((x) => "• " + factTxt(c, x)).join("\n")}`);
    const toForm = () => { aTab = "quest"; aRemote = false; again(); setTimeout(() => { const b = c.$("#btFormBox"); if (b) b.scrollIntoView({ behavior: "smooth" }); }, 600); };
    // projecteur du cinéma : la régie ouvre la page demandée, ou rend la main à l'épisode (#retour)
    const SCREEN = location.origin + location.pathname.replace(/[^/]*$/, "") + "cinema.html#";
    const showProj = (mode) => Store.cinemaCommand("openurl", SCREEN + (mode ? `paris/${league}/${mode}` : "retour"));
    async function projState() {
      const t = (a, b) => (isFr(c) ? a : b);
      const box = root.querySelector("#btProj"); if (!box) return;
      const r = await Store.regieStatus().catch(() => null); if (!document.contains(box)) return;
      let s = {}; try { s = JSON.parse(r.status) || {}; } catch (e) { /* état illisible */ }
      const online = r && r.lastSeen && new Date(r.now) - new Date(r.lastSeen) < 60e3;
      const last = ((r && r.log) || []).find((x) => ["openurl", "app", "lobby", "film", "next", "preshow", "test", "endscreen", "home", "sleep"].includes(x.cmd));
      const ours = last && last.cmd === "openurl" && last.arg.startsWith(SCREEN) ? last : null;
      const on = ours && ours.ok !== false && ours.arg.startsWith(SCREEN + `paris/${league}/`) ? ours.arg.split("/").pop() : "";
      const isFull = online && s.adb && s.screen === "Awake";
      box.textContent = !r ? t("⚠️ État du projecteur inconnu.", "⚠️ Projector state unknown.")
        : !online ? t("⚠️ La régie ne répond pas : le projecteur ne changera pas.", "⚠️ The control program is offline: the projector won't change.")
        : ours && !ours.done_at ? t("⏳ Envoyé au projecteur…", "⏳ Sent to the projector…")
        : ours && ours.ok === false ? "⚠️ " + ours.result
        : !isFull ? t("💤 Projecteur éteint ou en veille.", "💤 Projector off or asleep.")
        : on ? t("🟢 Affiché au projecteur.", "🟢 Showing on the projector.") : t("🟢 Projecteur prêt.", "🟢 Projector ready.");
      root.querySelectorAll(".bt-rm-tv [data-proj]").forEach((b) => { const x = !!b.dataset.proj && b.dataset.proj === on && isFull; b.classList.toggle("is-on", x); b.setAttribute("aria-pressed", String(x)); });
    }
    // télécommande ouverte : écran gardé allumé, nombre de votes à jour toutes les 8 s (sans redessiner la page)
    if (aRemote) {
      projState();
      if (!wake && navigator.wakeLock) navigator.wakeLock.request("screen").then((w) => { wake = w; w.addEventListener("release", () => { wake = null; }); if (!aRemote) w.release(); }).catch(() => {});
      remoteTimer = setInterval(async () => {
        const box = root.querySelector(".bt-remote .bt-arow.is-open"), b = box && list.find((x) => x.id === box.dataset.bid);
        if (!document.body.contains(root) || !root.querySelector(".bt-remote")) return clearInterval(remoteTimer);
        if (!document.hidden) projState();
        if (!b || document.hidden || box.querySelector("details[open]")) return;
        const n = await Store.betsAdminCounts().catch(() => null);
        if (n && document.contains(box)) box.outerHTML = adminRow(c, L, b, n[b.id], "open");
      }, 8e3);
    } else if (wake) wake.release().catch(() => {});
    const wl = c.$("#btWelcome");
    if (wl) wl.onchange = async () => {
      try { await saveSet({ welcomeOff: [...(set.welcomeOff || []).filter((x) => x !== league), ...(wl.checked ? [] : [league])] }); c.toast(isFr(c) ? "Enregistré ✓" : "Saved ✓"); again(); } catch (err) { c.toast(errTxt(c, err)); }
    };
    const q = c.$("#btQ");
    if (q) q.oninput = () => { aQuery = q.value; filterQ(c); };
    root.onclick = async (ev) => {
      const t = ev.target;
      const tab = t.closest("[data-atab]");
      if (tab) {
        aTab = tab.dataset.atab;
        root.querySelectorAll("[data-atab]").forEach((x) => { const on = x === tab; x.classList.toggle("is-on", on); x.setAttribute("aria-selected", on); });
        root.querySelectorAll("[data-apane]").forEach((x) => { x.hidden = x.dataset.apane !== aTab; });
        return;
      }
      const qs = t.closest("[data-qstate]");
      if (qs) { aState = qs.dataset.qstate; root.querySelectorAll("[data-qstate]").forEach((x) => { const on = x === qs; x.classList.toggle("is-active", on); x.setAttribute("aria-pressed", on); }); return filterQ(c); }
      const rm = t.closest("[data-remote]");
      if (rm) { aRemote = rm.dataset.remote === "1"; aStep = ""; return again(); }
      const rs = t.closest("[data-rstep]"), rgo = t.closest("[data-rgo]");
      if (rs) { const nav = steps, i = nav.findIndex((b) => b.id === aStep); aStep = (nav[i + Number(rs.dataset.rstep)] || nav[i] || {}).id || ""; return again(); }
      if (rgo) { aStep = rgo.dataset.rgo; return again(); }
      if (t.closest("[data-rprep]")) { aRemote = false; aTab = "quest"; await again(); const f = c.$("#btEp"); if (f) { f.closest("details").open = true; f.scrollIntoView({ block: "center" }); } return; }
      const lg = t.closest("[data-aleague]");
      if (lg) { setLeague(lg.dataset.aleague); editing = null; return again(); }
      if (t.closest("#btNewLg")) { const f = c.$("#btLgForm"); f.hidden = !f.hidden; if (!f.hidden) c.$("#lg_name").focus(); return; }
      if (t.closest("#btDelLg")) {
        if (!confirm(L.aLgDelConfirm)) return;
        try { await saveSet({ leagues: extraLeagues.filter((x) => x.id !== league) }); setLeague("leone"); c.toast(L.aLgDeleted); return again(); } catch (err) { return c.toast(errTxt(c, err)); }
      }
      const tp = t.closest("[data-tpl]");
      if (tp) {
        const x = tpls.find((k) => k.k === tp.dataset.tpl);
        c.$("#bf_title").value = x.title; c.$("#bf_points").value = x.points; c.$("#bf_cat").value = x.cat || "";
        c.$("#bf_opts").value = (x.cast ? alive(x.topic) : x.options || []).join("\n");
        c.$("#bf_opts").dataset.topic = x.topic || "";
        if (x.season && !c.$("#bf_round").value) c.$("#bf_round").value = L.aSeasonRound;
        c.$("#bf_title").focus(); return;
      }
      if (t.closest("#bfCast")) { c.$("#bf_opts").value = alive().join("\n"); return; }
      if (t.closest("#bfCancel")) { editing = null; return again(); }
      if (t.closest("#btAddP")) { c.$("#btCast").insertAdjacentHTML("beforeend", castRow(c, L, { name: "", out: false })); c.$("#btCast .bt-castrow:last-child .bt-cname").focus(); return; }
      if (t.closest("[data-cdel]")) { t.closest(".bt-castrow").remove(); return; }
      const mv = t.closest("[data-mv], [data-cmv]");
      if (mv) {
        const cls = mv.dataset.mv ? ".bt-ordrow" : ".bt-castrow", row = mv.closest(cls), up = Number(mv.dataset.mv || mv.dataset.cmv) < 0;
        const box = row.nextElementSibling && row.nextElementSibling.classList.contains("bt-act") ? row.nextElementSibling : null;
        if (box) box.remove();
        let sib = up ? row.previousElementSibling : row.nextElementSibling;
        while (sib && !sib.matches(cls)) sib = up ? sib.previousElementSibling : sib.nextElementSibling;
        if (!sib) return;
        if (up) sib.before(row); else sib.after(row);
        row.classList.add("is-moved"); setTimeout(() => row.classList.remove("is-moved"), 600);
        mv.focus();
        const hint = mv.dataset.cmv ? c.$("#btSaveCast") : c.$("#btSaveOrder");
        if (hint) hint.classList.add("is-pending");
        return;
      }
      if (t.closest("#btS3")) {
        const have = new Set(curCast().map((p) => norm(p.name)));
        const add = S3_CAST.filter(([n]) => !have.has(norm(n)));
        add.forEach(([name, job]) => c.$("#btCast").insertAdjacentHTML("beforeend", castRow(c, L, { name, job, out: false })));
        if (!c.$("#bt_season").value) c.$("#bt_season").value = "Saison 3";
        c.toast(fill(L.aS3Done, { n: add.length })); return;
      }
      if (t.closest("#btAddCat")) { c.$("#btCats").insertAdjacentHTML("beforeend", catRow(c, L, {})); c.$("#btCats .bt-catrow:last-child .bt-clabel").focus(); return; }
      if (t.closest("[data-catdel]")) { t.closest(".bt-catrow").remove(); return; }
      const ca = t.closest("[data-cact]");
      if (ca) {
        const row = ca.closest("[data-ci]"), old = row.nextElementSibling;
        if (old && old.classList.contains("bt-act")) { const same = old.dataset.kind === ca.dataset.cact; old.remove(); if (same) return; }
        const rounds = [...new Set(list.filter((b) => b.round && !SEASON.includes(b.round) && st(b) !== "upcoming").sort((a, b) => b.opens_at.localeCompare(a.opens_at)).map((b) => b.round))];
        row.insertAdjacentHTML("afterend", actBox(c, L, ca.dataset.cact, set, rounds.length ? rounds : [""]));
        return;
      }
      const cp = t.closest("#btCopy");
      if (cp) { try { await navigator.clipboard.writeText(cp.dataset.link); c.toast(L.aCopied); } catch (e) { prompt(L.aCodeLink, cp.dataset.link); } return; }
      try {
        const show = t.closest("[data-proj]");
        if (show) { await showProj(show.dataset.proj); c.toast(isFr(c) ? "Envoyé au projecteur ✓" : "Sent to the projector ✓"); projState(); return setTimeout(projState, 5e3); }
        const tro = t.closest("[data-trophies]");
        if (tro) {
          const on = tro.dataset.trophies === "1";
          if (on && !confirm(isFr(c) ? "Dévoiler les trophées à tous les joueurs ?" : "Reveal the awards to all players?")) return;
          await saveSet({ trophies: [...(set.trophies || []).filter((x) => x !== league), ...(on ? [league] : [])] }); return again();
        }
        if (t.closest("[data-curl]")) {
          const row = t.closest(".bt-castrow"), u = (prompt(L.aPhotoUrlAsk, row.dataset.photo || "") || "").trim();
          if (!u) return;
          if (!/^https:\/\/\S+$/.test(u)) { c.toast(L.aPhotoBad); return; }
          return setPhoto(row, u);
        }
        if (t.closest("[data-cnophoto]")) return setPhoto(t.closest(".bt-castrow"), "");
        if (t.closest("#btSaveOrder")) {
          await Store.betsReorder(league, [...document.querySelectorAll(".bt-ordrow")].map((r) => r.dataset.oid));
          c.toast(L.aOrderSaved); return again();
        }
        if (t.closest("#btAutoOrder")) { if (!confirm(L.aOrderAutoAsk)) return; await Store.betsReorder(league, []); c.toast(L.aOrderSaved); return again(); }
        if (t.closest("#btSaveCast")) {
          const now = new Set(curCast().map((p) => norm(p.name))), gone = cast.filter((p) => !now.has(norm(p.name)));
          if (gone.length) await addCastModels(gone);
          await saveSet({ season: c.$("#bt_season").value }); c.toast(gone.length ? fill(L.cBkKept, { n: gone.length }) : L.aCastSaved); return again();
        }
        if (t.closest("#btCastToModels")) { const n = await addCastModels(curCast()); c.toast(fill(L.cBkSavedN, { n })); return again(); }
        if (t.closest("#btCMAll")) { const bx = [...root.querySelectorAll("[data-cmi]")], on = !bx.every((x) => x.checked); bx.forEach((x) => { x.checked = on; }); return; }
        if (t.closest("#btCMPut") || t.closest("#btCMDel")) {
          const idx = [...root.querySelectorAll("[data-cmi]:checked")].map((x) => Number(x.dataset.cmi));
          if (!idx.length) { c.toast(L.aBkPick); return; }
          if (t.closest("#btCMDel")) {
            if (!confirm(fill(L.aBkDelAsk, { n: idx.length }))) return;
            await saveSet({ castModels: (set.castModels || []).filter((p, i) => !idx.includes(i)) }); return again();
          }
          const have = new Set(curCast().map((p) => norm(p.name)));
          const add = idx.map((i) => set.castModels[i]).filter((p) => p && !have.has(norm(p.name)));
          if (!add.length) { c.toast(L.cBkAlready); return; }
          if (!confirm(fill(L.cBkPutAsk, { n: add.length }))) return;
          await saveSet({ lgPlayers: [...curCast(), ...add] }); c.toast(fill(L.cBkPut1, { n: add.length })); return again();
        }
        if (t.closest("#btCastExport")) {
          const data = { app: "leone-personnages", version: 1, exportedAt: new Date().toISOString(), season: c.$("#bt_season") ? c.$("#bt_season").value : set.season || "", players: curCast(), castModels: set.castModels || [], roles: rolesOf(set), fates: fatesOf(set) };
          const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }));
          const a = document.createElement("a"); a.href = url; a.download = `leone-personnages-${new Date().toISOString().slice(0, 10)}.json`;
          document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
          c.toast(fill(L.cBkExported, { n: data.players.length })); return;
        }
        if (t.closest("#btSaveCats")) {
          const cats = [...document.querySelectorAll(".bt-catrow")].map((r) => ({ k: r.dataset.k || "c" + Math.random().toString(36).slice(2, 8), emoji: r.querySelector(".bt-cemoji").value.trim(), label: r.querySelector(".bt-clabel").value.trim() })).filter((x) => x.label);
          await saveSet({ cats, ...(c.$("#bt_roles") ? { lgRoles: lines("#bt_roles"), lgFates: lines("#bt_fates") } : {}) });
          c.toast(L.aCatsSaved); return again();
        }
        // remise à zéro de la ligue : questions et personnages gardés, pronostics et réponses effacés
        if (t.closest("#btDelDone")) {
          if (!confirm(fill(L.aDelDoneAsk, { n: groups.done.length }))) return;
          await addModels(groups.done.filter((b) => !b.cancelled)).catch(() => 0);
          await Store.betsDeleteMany(groups.done.map((b) => b.id));
          c.toast(fill(L.aDelDoneOk, { n: groups.done.length })); return again();
        }
        if (t.closest("#btZero")) {
          if (!confirm(league === "lg" ? L.aZeroAskLg : L.aZeroAsk)) return;
          if (prompt(L.aZeroType) !== "ZERO") { c.toast(L.aZeroNo); return; }
          await addModels(list.filter((b) => !b.cancelled)).catch(() => 0); // les questions restent aussi dans les modèles
          const delDone = c.$("#btZeroDone") && c.$("#btZeroDone").checked ? groups.done.map((b) => b.id) : [];
          if (delDone.length) await Store.betsDeleteMany(delDone);
          const r = await Store.betsReset(league);
          if (league === "lg" && curCast().length) await saveSet({ lgPlayers: curCast().map((x) => ({ ...x, roles: [], fate: "", outRound: "", out: false })) });
          c.toast(fill(L.aZeroDone, { n: (r && r.bets) || 0, p: (r && r.picks) || 0 })); return again();
        }
        // remise à zéro des révélations (rôles, destin, élimination) : un candidat ou tous
        const rz = t.closest("[data-creset]"), rzAll = t.closest("#btResetAll");
        if (rz || rzAll) {
          const row = rz && rz.closest(".bt-castrow"), who = row ? row.querySelector(".bt-cname").value.trim() : "";
          if (!confirm(rz ? fill(L.aResetAsk, { p: who }) : L.aResetAllAsk)) return;
          const next = curCast().map((x) => (rzAll || norm(x.name) === norm(who) ? { ...x, roles: [], fate: "", outRound: "", out: false } : x));
          await saveSet({ lgPlayers: next, season: c.$("#bt_season") ? c.$("#bt_season").value : set.season });
          c.toast(rz ? fill(L.aResetDone, { p: who }) : L.aResetAllDone); return again();
        }
        const go = t.closest("[data-cgo]");
        if (go) {
          const box = go.closest(".bt-act"), row = box.previousElementSibling, i = Number(row.dataset.ci), p = cast[i];
          if (!p) return;
          const role = box.querySelector(".bt-a-role").value, out = box.dataset.kind === "out";
          const fate = out ? box.querySelector(".bt-a-fate").value : "", round = out ? box.querySelector(".bt-a-round").value : "";
          const n = await settle(p.name, { role, fate, round });
          const next = cast.map((x, j) => (j !== i ? x : { ...x, roles: role && !(x.roles || []).includes(role) ? [...(x.roles || []), role] : x.roles || [], ...(out ? { out: true, fate, outRound: round } : {}) }));
          await Store.betsSaveSettings({ ...set, lgPlayers: next });
          c.toast(fill(L.aActDone, { p: p.name, n })); return again();
        }
        if (t.closest("#btFix")) {
          const facts = missingFacts(list, set);
          if (!facts.length || !ask(facts, "Mettre à jour ces personnages ? Les questions liées seront aussi tranchées, avec leurs points.", "Update these characters? Linked questions will also be settled, with their points.")) return;
          const n = await applyFacts(facts);
          c.toast(isFr(c) ? `Personnages à jour ✓ ${n} question(s) tranchée(s)` : `Characters updated ✓ ${n} question(s) settled`); return again();
        }
        if (t.closest("#btFiches")) {
          const have = new Set(list.filter((b) => !b.cancelled && isFiche(b)).map((b) => b.topic));
          let n = 0;
          for (const p of curCast().filter((x) => !x.out)) {
            const nm = norm(p.name), at = new Date().toISOString();
            if (!have.has(`who:${nm}:role`)) { await Store.betsSave({ league, cat: "role", topic: `who:${nm}:role`, round: "", title: fill(L.aFicheRole, { p: p.name }), points: 15, bonus: false, options: rolesOf(set), opensAt: at, closesAt: null }); n++; }
            if (!have.has(`who:${nm}:fate`)) { await Store.betsSave({ league, cat: "event", topic: `who:${nm}:fate`, round: "", title: fill(L.aFicheFate, { p: p.name }), points: 10, bonus: false, options: fatesOf(set), opensAt: at, closesAt: null }); n++; }
          }
          c.toast(fill(L.aFichesDone, { n })); return again();
        }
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
        if (t.closest("[data-bedit]")) { editing = { ...find(t) }; return toForm(); }
        if (t.closest("[data-bdup]")) { const b = find(t); editing = { ...b, id: null, answers: null, opens_at: null, closes_at: null }; return toForm(); }
        if (t.closest("[data-bmodel]")) { const n = await addModels([find(t)]); c.toast(n ? L.aBkSaved1 : L.aBkAlready); return again(); }
        if (t.closest("[data-bdel]")) {
          if (!confirm(L.aDelConfirm)) return;
          const b = find(t);
          await addModels([b]).catch(() => 0); // filet de sécurité : la question reste dans les modèles
          await Store.betsDelete(b.id); c.toast(L.aBkKept); return again();
        }
        if (t.closest("#btToModels")) { const n = await addModels(list.filter((b) => !b.cancelled)); c.toast(fill(L.aBkSavedN, { n })); return again(); }
        if (t.closest("#btMAll")) { const bx = [...root.querySelectorAll("[data-mi]")], on = !bx.every((x) => x.checked); bx.forEach((x) => { x.checked = on; }); return; }
        if (t.closest("#btMPut") || t.closest("#btMDel")) {
          const idx = [...root.querySelectorAll("[data-mi]:checked")].map((x) => Number(x.dataset.mi));
          if (!idx.length) { c.toast(L.aBkPick); return; }
          if (t.closest("#btMDel")) {
            if (!confirm(fill(L.aBkDelAsk, { n: idx.length }))) return;
            await saveSet({ models: (set.models || []).filter((m, i) => !idx.includes(i)) }); return again();
          }
          if (!confirm(fill(L.aBkPutAsk, { n: idx.length }))) return;
          const now = new Date(Date.now() - 1000).toISOString();
          for (const i of idx) { const m = set.models[i]; await Store.betsSave({ ...m, league, opensAt: now, closesAt: null }); }
          c.toast(fill(L.aBkPut1, { n: idx.length })); Store.pushPoke(true); return again();
        }
        if (t.closest("#btExport")) {
          const all = await Store.betsAdminAll();
          const data = { app: "leone-paris", version: 1, exportedAt: new Date().toISOString(), bets: all, models: set.models || [], leagues: extraLeagues, cats: set.cats || [], season: set.season || "", players: set.lgPlayers || [], castModels: set.castModels || [] };
          const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }));
          const a = document.createElement("a"); a.href = url; a.download = `leone-paris-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
          document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
          c.toast(fill(L.aBkExported, { n: all.length })); return;
        }
        const cb = t.closest("[data-bcancel]"); if (cb) { await Store.betsCancel(find(t).id, cb.dataset.bcancel === "1"); return again(); }
        if (t.closest("[data-breopen]")) { await Store.betsResolve(find(t).id, null); return again(); }
        if (t.closest("[data-bjudge]")) {
          const row = t.closest("[data-bid]"); const ans = [...row.querySelectorAll("[data-ans]:checked")].map((x) => Number(x.dataset.ans));
          if (!ans.length) { c.toast(L.aPickOne); return; }
          const b = find(t);
          await Store.betsResolve(b.id, ans); b.answers = ans;
          const facts = league === "lg" ? factsOf(b, ans, set, roundAt(list, Date.now())).filter((x) => missing(x, set)) : [];
          if (facts.length && ask(facts, "Réponse enregistrée. Mettre aussi à jour les personnages et les questions liées ?", "Answer saved. Also update the characters and linked questions?")) await applyFacts(facts);
          c.toast(L.aResolved); return again();
        }
      } catch (err) { c.toast(errTxt(c, err)); }
    };
    c.$("#btForm").onsubmit = async (ev) => {
      ev.preventDefault();
      const opts = c.$("#bf_opts").value.split("\n").map((x) => x.trim()).filter(Boolean);
      const o = c.$("#bf_opens").value, z = c.$("#bf_closes").value;
      const b = { id: editing && editing.id, league, cat: c.$("#bf_cat").value, topic: editing ? editing.topic || "" : c.$("#bf_opts").dataset.topic || "", round: c.$("#bf_round").value.trim(), title: c.$("#bf_title").value.trim(), detail: c.$("#bf_detail").value.trim(), options: opts,
        points: c.$("#bf_points").value, bonus: c.$("#bf_bonus").checked, opensAt: o ? new Date(o).toISOString() : new Date().toISOString(), closesAt: z ? new Date(z).toISOString() : null };
      b.topic = topicOf(b, set.lgPlayers); // fiche dupliquée pour un autre personnage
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
  window.LEONE_BETS = { render, renderAdmin, TV_MODES };
})();
