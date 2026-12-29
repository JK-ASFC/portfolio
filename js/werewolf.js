/* LEONE — Loup Garou : tirage des cartes + voix du narrateur.
   Deux façons de distribuer :
     • « Chacun son téléphone » : l'hôte crée une partie (code de 4 lettres), les joueurs la rejoignent,
       l'hôte distribue ; chaque joueur ne voit que sa carte.
     • « Un seul téléphone » : on se passe le téléphone, chacun regarde sa carte puis la cache.
   Deux façons de mener la partie :
     • « Sans narrateur » : une voix (synthèse vocale du téléphone) annonce la nuit, les rôles et le jour.
       Les joueurs n'ont rien à toucher : tout se fait autour de la table (gestes, épaule touchée).
     • « Avec narrateur » : l'hôte est le narrateur ; il ne reçoit pas de carte et voit celle de chacun.
   Textes en français (et en anglais pour les autres langues). */
(function () {
  "use strict";

  /* ---------------- Rôles ---------------- */
  const ROLES = ["loup", "voyante", "sorciere", "chasseur", "cupidon", "petitefille", "villageois"];
  const R = {
    fr: {
      loup: ["🐺", "Loup-garou", "Chaque nuit, avec les autres loups-garous, tu élimines un joueur. Le jour, fais-toi passer pour un villageois.", "Camp des loups"],
      voyante: ["🔮", "Voyante", "Chaque nuit, tu découvres la carte d'un joueur de ton choix.", "Camp du village"],
      sorciere: ["🧪", "Sorcière", "Tu as deux potions pour toute la partie : une pour sauver la victime des loups, une pour éliminer un joueur.", "Camp du village"],
      chasseur: ["🏹", "Chasseur", "Quand tu es éliminé·e, tu désignes aussitôt un joueur qui part avec toi.", "Camp du village"],
      cupidon: ["💘", "Cupidon", "La première nuit, tu désignes deux amoureux. Si l'un meurt, l'autre meurt de chagrin.", "Camp du village"],
      petitefille: ["👧", "Petite fille", "Pendant le tour des loups-garous, tu peux entrouvrir les yeux pour les espionner… sans te faire repérer !", "Camp du village"],
      villageois: ["🧑‍🌾", "Villageois", "Pas de pouvoir, mais ta voix compte : démasque les loups-garous pendant les votes du jour.", "Camp du village"]
    },
    en: {
      loup: ["🐺", "Werewolf", "Each night, with the other werewolves, you eliminate a player. By day, pretend to be a villager.", "Werewolf team"],
      voyante: ["🔮", "Seer", "Each night, you see the card of a player of your choice.", "Village team"],
      sorciere: ["🧪", "Witch", "You have two potions for the whole game: one to save the werewolves' victim, one to eliminate a player.", "Village team"],
      chasseur: ["🏹", "Hunter", "When you are eliminated, you immediately pick a player who goes down with you.", "Village team"],
      cupidon: ["💘", "Cupid", "On the first night, you pick two lovers. If one dies, the other dies of grief.", "Village team"],
      petitefille: ["👧", "Little girl", "During the werewolves' turn, you may peek to spy on them… without getting caught!", "Village team"],
      villageois: ["🧑‍🌾", "Villager", "No power, but your vote counts: unmask the werewolves during the day.", "Village team"]
    }
  };

  /* ---------------- Textes ---------------- */
  const TX = {
    fr: {
      title: "Loup Garou : cartes & voix", lead: "Chaque joueur tire sa carte, puis une voix mène la partie. Personne n'a rien à toucher pendant le jeu.",
      createT: "Créer une partie", dist: "Distribution des cartes", distRoom: "Chacun son téléphone", distRoomH: "Les joueurs rejoignent la partie avec un code.",
      distLocal: "Un seul téléphone", distLocalH: "On se passe le téléphone pour regarder sa carte.",
      narr: "Qui mène la partie ?", narrAuto: "Sans narrateur", narrAutoH: "Une voix annonce la nuit et le jour. Tout le monde joue.",
      narrHuman: "Avec narrateur", narrHumanH: "Je suis le narrateur : je ne joue pas et je vois toutes les cartes.",
      yourName: "Ton prénom", create: "Créer la partie", joinT: "Rejoindre une partie", code: "Code de la partie", join: "Rejoindre",
      online: "Le mode « chacun son téléphone » demande la base partagée du site. Utilise « Un seul téléphone ».",
      roomCode: "Code de la partie", share: "Les joueurs scannent le QR code, ou entrent ce code dans Jeux → Boîte à Jeux → Loup Garou.", newGame2: "Créer plutôt une nouvelle partie",
      players: "Joueurs", nobody: "Personne pour l'instant…", leave: "Quitter la partie", remove: "Retirer", waiting: "En attente de la distribution des cartes…",
      comp: "Cartes en jeu", total: "{a} cartes pour {b} joueurs", deal: "Distribuer les cartes", dealHint: "Il faut exactement une carte par joueur (4 joueurs minimum) et au moins un loup-garou.",
      suggest: "Composition conseillée", tap: "Toucher pour voir ta carte", hide: "Cacher ma carte", yourCard: "Ta carte",
      again: "Nouvelle partie (mêmes joueurs)", againConfirm: "Redistribuer de nouvelles cartes ? Les cartes actuelles seront perdues.", quit: "Terminer",
      narratorT: "Toutes les cartes (narrateur)", showTable: "Afficher les cartes", hideTable: "Cacher les cartes",
      scriptT: "Aide-mémoire du narrateur", voiceT: "La voix du narrateur", night1: "▶ Première nuit", nightN: "▶ Nuit suivante", stop: "■ Arrêter",
      debate: "Durée du débat", pace: "Rythme", slow: "Lent", normal: "Normal", fast: "Rapide", min: "{n} min",
      soundHint: "Pose ce téléphone au centre de la table, volume à fond. La voix guide tout le monde.",
      noVoice: "Ce navigateur ne sait pas parler : le texte s'affiche à l'écran, le narrateur peut le lire.",
      names: "Prénoms des joueurs", namesPh: "Un prénom par ligne", next: "Continuer", passTo: "Passe le téléphone à", iam: "Je suis {x} : voir ma carte",
      hideNext: "Cacher et passer au suivant", allDealt: "Toutes les cartes sont distribuées !", allDealtH: "Pose le téléphone au centre de la table.",
      seerPick: "Voyante : touche le prénom du joueur dont tu veux voir la carte.", back: "← Retour",
      rulesT: "Règles express", rules: "La nuit, chacun ferme les yeux et seuls les rôles appelés les ouvrent. Le jour, le village débat et élimine un joueur par vote. Le village gagne quand tous les loups-garous sont éliminés ; les loups gagnent quand ils sont aussi nombreux que les autres.",
      err: { WW_NOT_FOUND: "Partie introuvable : vérifie le code.", WW_STARTED: "Les cartes ont déjà été distribuées dans cette partie.", WW_FULL: "La partie est complète (30 joueurs).", WW_NAME: "Ce prénom est déjà pris dans la partie : ajoute une initiale.", WW_COUNT: "Il faut exactement une carte par joueur (4 joueurs minimum).", WW_ONLINE: "Le mode « chacun son téléphone » demande la base partagée du site." }
    },
    en: {
      title: "Werewolf: cards & voice", lead: "Each player draws a card, then a voice runs the game. Nobody has to tap anything during play.",
      createT: "Create a game", dist: "Dealing the cards", distRoom: "Everyone on their phone", distRoomH: "Players join the game with a code.",
      distLocal: "One shared phone", distLocalH: "Pass the phone around to look at your card.",
      narr: "Who runs the game?", narrAuto: "No narrator", narrAutoH: "A voice announces night and day. Everyone plays.",
      narrHuman: "With a narrator", narrHumanH: "I'm the narrator: I don't play and I see every card.",
      yourName: "Your first name", create: "Create the game", joinT: "Join a game", code: "Game code", join: "Join",
      online: "“Everyone on their phone” needs the site's shared database. Use “One shared phone”.",
      roomCode: "Game code", share: "Players scan the QR code, or enter this code in Games → Game box → Werewolf.", newGame2: "Create a new game instead",
      players: "Players", nobody: "Nobody yet…", leave: "Leave the game", remove: "Remove", waiting: "Waiting for the cards to be dealt…",
      comp: "Cards in play", total: "{a} cards for {b} players", deal: "Deal the cards", dealHint: "You need exactly one card per player (at least 4 players) and at least one werewolf.",
      suggest: "Suggested set-up", tap: "Tap to see your card", hide: "Hide my card", yourCard: "Your card",
      again: "New game (same players)", againConfirm: "Deal new cards? The current cards will be lost.", quit: "End",
      narratorT: "All cards (narrator)", showTable: "Show the cards", hideTable: "Hide the cards",
      scriptT: "Narrator's cheat sheet", voiceT: "The narrator's voice", night1: "▶ First night", nightN: "▶ Next night", stop: "■ Stop",
      debate: "Debate time", pace: "Pace", slow: "Slow", normal: "Normal", fast: "Fast", min: "{n} min",
      soundHint: "Put this phone in the middle of the table, volume up. The voice guides everyone.",
      noVoice: "This browser can't speak: the text is shown on screen so someone can read it.",
      names: "Players' first names", namesPh: "One name per line", next: "Continue", passTo: "Pass the phone to", iam: "I'm {x}: show my card",
      hideNext: "Hide and pass it on", allDealt: "All cards are dealt!", allDealtH: "Put the phone in the middle of the table.",
      seerPick: "Seer: tap the name of the player whose card you want to see.", back: "← Back",
      rulesT: "Quick rules", rules: "At night everyone closes their eyes and only the roles called open them. By day the village debates and votes one player out. The village wins when all werewolves are out; the werewolves win when they equal the others in number.",
      err: { WW_NOT_FOUND: "Game not found: check the code.", WW_STARTED: "Cards have already been dealt in this game.", WW_FULL: "The game is full (30 players).", WW_NAME: "This name is already taken in the game: add an initial.", WW_COUNT: "You need exactly one card per player (at least 4 players).", WW_ONLINE: "“Everyone on their phone” needs the site's shared database." }
    }
  };

  /* ---------------- Script de la voix ---------------- */
  // chaque ligne : [texte, pause en secondes après la phrase, étape (pour l'écran)]
  const S = {
    fr: {
      fall: ["La nuit tombe sur la résidence. Tout le monde ferme les yeux.", 4],
      cupid: [["Cupidon, ouvre les yeux. Touche l'épaule des deux joueurs qui seront amoureux.", 15], ["Cupidon, ferme les yeux.", 3],
              ["Amoureux : si on t'a touché l'épaule, ouvre les yeux et regarde ton amoureux.", 10], ["Amoureux, fermez les yeux.", 3]],
      seer: [["Voyante, ouvre les yeux. Touche l'épaule du joueur dont tu veux voir la carte.", 6],
             ["Toi qui as été touché, sans ouvrir les yeux, affiche ta carte sur ton téléphone et tourne l'écran vers la voyante.", 12],
             ["Cache ta carte. Voyante, ferme les yeux.", 3]],
      seerLocal: [["Voyante, ouvre les yeux. Prends le téléphone et touche le prénom du joueur dont tu veux voir la carte.", 15], ["Repose le téléphone. Voyante, ferme les yeux.", 3]],
      wolves: [["Loups-garous, ouvrez les yeux. Reconnaissez-vous, et choisissez en silence votre victime.", 22],
               ["Un loup-garou touche doucement l'épaule de la victime.", 6], ["Loups-garous, fermez les yeux.", 3]],
      girl: ["Petite fille, pendant ce temps, tu as peut-être espionné… chut !", 2],
      witch: [["Sorcière, ouvre les yeux. Toi que les loups-garous ont touché, lève discrètement la main, sans ouvrir les yeux.", 6],
              ["Sorcière, tu peux sauver la victime en lui touchant l'épaule. Tu peux aussi éliminer un autre joueur en lui touchant deux fois l'épaule. Chaque potion ne sert qu'une fois dans la partie.", 15],
              ["Baisse la main. Sorcière, ferme les yeux.", 3]],
      dawn: ["Le jour se lève sur la résidence. Tout le monde ouvre les yeux.", 3],
      dead: ["Si les loups-garous t'ont touché cette nuit sans que la sorcière te sauve, ou si la sorcière t'a touché deux fois, tu es éliminé : montre ta carte.", 8],
      deadNoWitch: ["Si les loups-garous t'ont touché cette nuit, tu es éliminé : montre ta carte.", 8],
      hunter: ["Si le chasseur est éliminé, il désigne aussitôt un joueur qui part avec lui.", 4],
      lovers: ["Si un amoureux est éliminé, l'autre meurt de chagrin.", 3],
      debate: ["Place au débat : vous avez {n} minutes pour démasquer les loups-garous.", 0],
      oneMin: ["Plus qu'une minute !", 0],
      vote: [["Le temps est écoulé. À trois, chacun pointe du doigt le joueur qu'il veut éliminer. Un… deux… trois !", 5],
             ["Le joueur le plus désigné est éliminé et montre sa carte.", 6],
             ["Quand vous êtes prêts, lancez la nuit suivante.", 0]]
    },
    en: {
      fall: ["Night falls on the residence. Everyone, close your eyes.", 4],
      cupid: [["Cupid, open your eyes. Touch the shoulders of the two players who will be lovers.", 15], ["Cupid, close your eyes.", 3],
              ["Lovers: if your shoulder was touched, open your eyes and look at your lover.", 10], ["Lovers, close your eyes.", 3]],
      seer: [["Seer, open your eyes. Touch the shoulder of the player whose card you want to see.", 6],
             ["If you were touched, keep your eyes closed, show your card on your phone and turn the screen towards the seer.", 12],
             ["Hide your card. Seer, close your eyes.", 3]],
      seerLocal: [["Seer, open your eyes. Take the phone and tap the name of the player whose card you want to see.", 15], ["Put the phone down. Seer, close your eyes.", 3]],
      wolves: [["Werewolves, open your eyes. Recognise each other and silently choose your victim.", 22],
               ["One werewolf gently touches the victim's shoulder.", 6], ["Werewolves, close your eyes.", 3]],
      girl: ["Little girl, you may have been spying… shh!", 2],
      witch: [["Witch, open your eyes. If the werewolves touched you, quietly raise your hand, eyes closed.", 6],
              ["Witch, you can save the victim by touching their shoulder. You can also eliminate another player by touching their shoulder twice. Each potion works only once per game.", 15],
              ["Lower your hand. Witch, close your eyes.", 3]],
      dawn: ["Day breaks on the residence. Everyone, open your eyes.", 3],
      dead: ["If the werewolves touched you tonight and the witch didn't save you, or if the witch touched you twice, you are out: show your card.", 8],
      deadNoWitch: ["If the werewolves touched you tonight, you are out: show your card.", 8],
      hunter: ["If the hunter is out, they immediately pick a player who goes down with them.", 4],
      lovers: ["If a lover is out, the other dies of grief.", 3],
      debate: ["Time to debate: you have {n} minutes to unmask the werewolves.", 0],
      oneMin: ["One minute left!", 0],
      vote: [["Time's up. On three, everyone points at the player they want out. One… two… three!", 5],
             ["The player with the most fingers pointed is out and shows their card.", 6],
             ["When you're ready, start the next night.", 0]]
    }
  };

  /* ---------------- Outils ---------------- */
  let c = null, L = "fr", tx = TX.fr;
  const esc = (s) => c.esc(s);
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  const role = (k) => R[L][k] || ["❓", k, "", ""];
  const errText = (err) => (err && err.code && tx.err[err.code]) || c.errMsg(err);
  const LS_ROOM = "leone.ww.room";
  const lsGet = (k) => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } };
  const lsSet = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* ignore */ } };

  function suggest(n) {
    const r = { loup: n <= 6 ? 1 : n <= 11 ? 2 : n <= 16 ? 3 : 4, voyante: n >= 4 ? 1 : 0, sorciere: n >= 6 ? 1 : 0, chasseur: n >= 7 ? 1 : 0,
      cupidon: n >= 9 ? 1 : 0, petitefille: n >= 11 ? 1 : 0, villageois: 0 };
    r.villageois = Math.max(0, n - ROLES.reduce((s, k) => s + r[k], 0));
    return r;
  }
  const deckSize = (comp) => ROLES.reduce((s, k) => s + (comp[k] || 0), 0);
  function shuffle(a) {
    const r = new Uint32Array(a.length); crypto.getRandomValues(r);
    for (let i = a.length - 1; i > 0; i--) { const j = r[i] % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /* ---------------- État de la page ---------------- */
  const st = {
    screen: "menu",          // menu | room | local
    room: "", last: "", data: null, timer: 0,
    comp: null, compTouched: false, revealed: false, tableShown: false,
    local: null              // { mode, players:[{name, role}], step, idx }
  };
  let mode = { dist: "room", narr: "auto" };

  /* ---------------- Rendu principal ---------------- */
  async function render(ctx, sub) {
    c = ctx;
    L = c.lang() === "fr" || String(c.lang()).startsWith("gcf") ? "fr" : "en";
    tx = TX[L];
    const root = c.$("#wwRoot");
    c.$("#wwTitle").textContent = tx.title;
    c.$("#wwLead").textContent = tx.lead;
    st.prefill = sub && /^[A-Za-z]{4}$/.test(sub) ? sub.toUpperCase() : "";
    if (st.screen === "local" && st.local && !st.prefill) return renderLocal();
    const saved = lsGet(LS_ROOM);
    if (saved && Store.remote && (!st.prefill || st.prefill === saved)) { // un QR scanné passe avant une ancienne partie
      st.screen = "room"; st.room = saved; return renderRoom(true); }
    stopPoll(); st.screen = "menu";
    root.innerHTML = menuHTML();
    bindMenu();
  }

  function radio(name, val, cur, label, hint) {
    return `<label class="ww-opt ${cur === val ? "is-on" : ""}"><input type="radio" name="${name}" value="${val}" ${cur === val ? "checked" : ""}>
      <span><strong>${esc(label)}</strong><small>${esc(hint)}</small></span></label>`;
  }
  function menuHTML() {
    const remote = Store.remote, invited = remote && st.prefill;
    if (!remote) mode.dist = "local";
    return `
      <div class="ww-grid">
        <form class="panel form" id="wwCreate" novalidate autocomplete="off" ${invited ? "hidden" : ""}>
          <h2>🃏 ${esc(tx.createT)}</h2>
          <fieldset class="ww-set"><legend>${esc(tx.dist)}</legend>
            ${radio("dist", "room", mode.dist, tx.distRoom, remote ? tx.distRoomH : tx.online)}
            ${radio("dist", "local", mode.dist, tx.distLocal, tx.distLocalH)}</fieldset>
          <fieldset class="ww-set"><legend>${esc(tx.narr)}</legend>
            ${radio("narr", "auto", mode.narr, tx.narrAuto, tx.narrAutoH)}
            ${radio("narr", "narrator", mode.narr, tx.narrHuman, tx.narrHumanH)}</fieldset>
          <div class="field" id="wwNameF" ${mode.dist === "room" && mode.narr === "auto" ? "" : "hidden"}><label for="ww_name">${esc(tx.yourName)}</label><input type="text" id="ww_name" maxlength="30" autocomplete="given-name"></div>
          <div class="btn-row"><button class="btn btn-primary" type="submit">${esc(tx.create)}</button></div>
        </form>
        <form class="panel form" id="wwJoin" novalidate autocomplete="off" ${remote ? "" : "hidden"}>
          <h2>🚪 ${esc(tx.joinT)}</h2>
          <div class="field"><label for="ww_code">${esc(tx.code)}</label><input type="text" id="ww_code" class="ww-code-in" maxlength="4" autocapitalize="characters" spellcheck="false" value="${esc(st.prefill || "")}"></div>
          <div class="field"><label for="ww_jname">${esc(tx.yourName)}</label><input type="text" id="ww_jname" maxlength="30" autocomplete="given-name"></div>
          <div class="btn-row"><button class="btn btn-primary" type="submit">${esc(tx.join)}</button></div>
          ${invited ? `<p><button type="button" class="linklike" id="wwNew">${esc(tx.newGame2)}</button></p>` : ""}
        </form>
      </div>
      <details class="panel ww-rules"><summary>📜 ${esc(tx.rulesT)}</summary><p>${esc(tx.rules)}</p>
        <ul class="ww-roles">${ROLES.map((k) => `<li><span class="ww-ico">${role(k)[0]}</span><strong>${esc(role(k)[1])}</strong> — ${esc(role(k)[2])}</li>`).join("")}</ul></details>`;
  }

  function bindMenu() {
    const f = c.$("#wwCreate"), nw = c.$("#wwNew");
    if (nw) nw.onclick = () => { location.hash = "#/loup-garou"; };
    f.onchange = (e) => {
      if (e.target.type !== "radio") return; // sinon le prénom écrit s'efface quand on touche « Créer »
      mode = { dist: f.dist.value, narr: f.narr.value };
      if (mode.dist === "room" && !Store.remote) { mode.dist = "local"; c.toast(tx.online); }
      c.$("#wwRoot").innerHTML = menuHTML(); bindMenu();
    };
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (mode.dist === "local") {
        st.local = { mode: mode.narr, players: [], step: "names", idx: 0, names: "" };
        st.screen = "local"; st.comp = null; st.compTouched = false;
        return renderLocal();
      }
      const name = mode.narr === "auto" ? c.$("#ww_name").value.trim() : "";
      if (mode.narr === "auto" && !name) { c.toast(c.t("form.needName")); c.$("#ww_name").focus(); return; }
      try {
        const r = await Store.wwCreate(mode.narr, name);
        enterRoom(r.code);
      } catch (err) { c.toast(errText(err)); }
    };
    const j = c.$("#wwJoin");
    j.onsubmit = async (e) => {
      e.preventDefault();
      const code = c.$("#ww_code").value.trim().toUpperCase(), name = c.$("#ww_jname").value.trim();
      if (!/^[A-Z]{4}$/.test(code)) { c.toast(tx.err.WW_NOT_FOUND); return; }
      if (!name) { c.toast(c.t("form.needName")); return; }
      try { await Store.wwJoin(code, name); enterRoom(code); } catch (err) { c.toast(errText(err)); }
    };
  }

  /* ---------------- Partie en ligne ---------------- */
  function enterRoom(code) {
    lsSet(LS_ROOM, code); st.prefill = "";
    st.screen = "room"; st.room = code; st.last = ""; st.revealed = false; st.tableShown = false; st.comp = null; st.compTouched = false;
    renderRoom(true);
  }
  function exitRoom() {
    stopPoll(); Voice.stop();
    lsSet(LS_ROOM, ""); st.screen = "menu"; st.room = ""; st.data = null;
    if (/^#\/loup-garou\/[A-Z]{4}/i.test(location.hash)) history.replaceState(null, "", "#/loup-garou");
    c.$("#wwRoot").innerHTML = menuHTML(); bindMenu();
  }
  function stopPoll() { clearInterval(st.timer); st.timer = 0; }
  function startPoll() {
    stopPoll();
    st.timer = setInterval(() => {
      if (!/^#\/loup-garou/.test(location.hash) || st.screen !== "room") return stopPoll();
      if (Voice.busy()) return; // pas de redessin pendant que la voix parle
      renderRoom(false);
    }, 3000);
  }

  async function renderRoom(force) {
    let d;
    try { d = await Store.wwState(st.room); }
    catch (err) { if (err.code === "WW_NOT_FOUND") { c.toast(errText(err)); return exitRoom(); } if (force) c.toast(errText(err)); return; }
    const sig = JSON.stringify(d);
    if (!force && sig === st.last) return;
    if (st.data && st.data.status !== d.status) { st.revealed = false; st.tableShown = false; }
    st.last = sig; st.data = d;
    if (!d.host && !d.me) { c.toast(tx.err.WW_NOT_FOUND); return exitRoom(); }
    const n = d.players.length;
    if (!st.compTouched || !st.comp) st.comp = suggest(n);
    const dealt = d.status === "dealt";
    if (/^#\/loup-garou(\/|$)/.test(location.hash) && location.hash !== `#/loup-garou/${d.code}`) history.replaceState(null, "", `#/loup-garou/${d.code}`); // le QR de la page mène à cette partie
    const root = c.$("#wwRoot");
    root.innerHTML = `
      <div class="ww-room">
        <div class="panel ww-codecard"><span>${esc(tx.roomCode)}</span><strong>${esc(d.code)}</strong>${dealt ? "" : `${LEONE_INVITE.img(`#/loup-garou/${d.code}`, `🃏 ${tx.title}`, d.code)}<small>${esc(tx.share)}</small>`}</div>
        ${dealt && d.me && d.me.role ? cardHTML(d.me.role) : ""}
        ${dealt && d.host && d.mode === "auto" ? voiceHTML(false) : ""}
        ${dealt && d.host && d.mode === "narrator" ? narratorHTML(d.table || []) : ""}
        ${dealt ? compSummary(d.roles) : ""}
        <div class="panel"><h2>👥 ${esc(tx.players)} (${n})</h2>
          ${n ? `<ul class="ww-players">${d.players.map((p) => `<li>${esc(p.name)}${p.me ? " ⭐" : ""}${d.host && !dealt && !p.me ? ` <button class="btn btn-sm btn-danger" data-wwkick="${esc(p.id)}">${esc(tx.remove)}</button>` : ""}</li>`).join("")}</ul>` : `<p class="card-meta">${esc(tx.nobody)}</p>`}
          ${!dealt && !d.host ? `<p class="ww-wait">⏳ ${esc(tx.waiting)}</p>` : ""}
        </div>
        ${!dealt && d.host ? compEditor(n) : ""}
        <div class="btn-row">
          ${dealt && d.host ? `<button class="btn" id="wwAgain">🔄 ${esc(tx.again)}</button>` : ""}
          ${d.host ? `<button class="btn btn-sm" id="wwQuit">${esc(tx.quit)}</button>` : !dealt ? `<button class="btn btn-sm btn-danger" id="wwLeave">${esc(tx.leave)}</button>` : `<button class="btn btn-sm" id="wwQuit">${esc(tx.quit)}</button>`}
        </div>
      </div>`;
    bindRoom(n);
    if (!st.timer) startPoll();
  }

  function cardHTML(k) {
    const r = role(k);
    return `<div class="panel ww-cardwrap"><p class="eyebrow">${esc(tx.yourCard)}</p>
      <button type="button" class="ww-card ${st.revealed ? "is-up" : ""}" id="wwCard" aria-pressed="${st.revealed}">
        <span class="ww-back"><span class="ww-moon" aria-hidden="true">🌕</span>${esc(tx.tap)}</span>
        <span class="ww-front ww-team-${k === "loup" ? "wolf" : "village"}"><span class="ww-big">${r[0]}</span><strong>${esc(r[1])}</strong><small>${esc(r[3])}</small><span class="ww-desc">${esc(r[2])}</span><em>${esc(tx.hide)}</em></span>
      </button></div>`;
  }
  function compSummary(roles) {
    if (!roles) return "";
    return `<div class="panel"><h2>🃏 ${esc(tx.comp)}</h2><div class="ww-compsum">${ROLES.filter((k) => roles[k] > 0).map((k) => `<span class="santa-chip">${role(k)[0]} ${roles[k]} × ${esc(role(k)[1])}</span>`).join("")}</div></div>`;
  }
  function compEditor(n) {
    const total = deckSize(st.comp), ok = n >= 4 && total === n && st.comp.loup >= 1;
    return `<div class="panel"><h2>🃏 ${esc(tx.comp)}</h2>
      <div class="ww-comp">${ROLES.map((k) => `<div class="ww-comprow"><span class="ww-ico">${role(k)[0]}</span><span>${esc(role(k)[1])}</span>
        <span class="ww-step"><button type="button" class="btn btn-sm" data-wwc="${k}" data-d="-1" aria-label="−">−</button><output>${st.comp[k] || 0}</output><button type="button" class="btn btn-sm" data-wwc="${k}" data-d="1" aria-label="+">+</button></span></div>`).join("")}</div>
      <p class="${ok ? "ww-ok" : "ww-bad"}">${ok ? "✓" : "⚠"} ${esc(fill(tx.total, { a: total, b: n }))}</p>
      <div class="btn-row"><button type="button" class="btn btn-sm" id="wwSuggest">✨ ${esc(tx.suggest)}</button>
        <button type="button" class="btn btn-primary" id="wwDeal" ${ok ? "" : "disabled"}>🃏 ${esc(tx.deal)}</button></div>
      ${ok ? "" : `<p class="card-meta">${esc(tx.dealHint)}</p>`}</div>`;
  }
  function narratorHTML(table) {
    return `<div class="panel ww-narr"><h2>🎙️ ${esc(tx.narratorT)}</h2>
      <button type="button" class="btn btn-sm" id="wwTable">${esc(st.tableShown ? tx.hideTable : tx.showTable)}</button>
      ${st.tableShown ? `<ul class="ww-table">${table.map((p) => `<li><span class="ww-ico">${role(p.role)[0]}</span><strong>${esc(p.name)}</strong> — ${esc(role(p.role)[1])}</li>`).join("")}</ul>` : ""}
    </div>${voiceHTML(true)}`;
  }

  function bindRoom(n) {
    const card = c.$("#wwCard");
    if (card) card.onclick = () => { st.revealed = !st.revealed; card.classList.toggle("is-up", st.revealed); card.setAttribute("aria-pressed", String(st.revealed)); };
    const tb = c.$("#wwTable");
    if (tb) tb.onclick = () => { st.tableShown = !st.tableShown; renderRoom(true); };
    c.$("#wwRoot").querySelectorAll("[data-wwc]").forEach((b) => {
      b.onclick = () => { const k = b.dataset.wwc; st.comp[k] = Math.max(0, Math.min(30, (st.comp[k] || 0) + Number(b.dataset.d))); st.compTouched = true; renderRoom(true); };
    });
    const sg = c.$("#wwSuggest");
    if (sg) sg.onclick = () => { st.comp = suggest(n); st.compTouched = false; renderRoom(true); };
    const deal = c.$("#wwDeal");
    if (deal) deal.onclick = async () => { deal.disabled = true; try { await Store.wwDeal(st.room, st.comp); st.compTouched = false; renderRoom(true); } catch (err) { deal.disabled = false; c.toast(errText(err)); } };
    const again = c.$("#wwAgain");
    if (again) again.onclick = async () => { if (!confirm(tx.againConfirm)) return; Voice.stop(); try { await Store.wwReset(st.room); renderRoom(true); } catch (err) { c.toast(errText(err)); } };
    const quit = c.$("#wwQuit");
    if (quit) quit.onclick = exitRoom;
    const leave = c.$("#wwLeave");
    if (leave) leave.onclick = async () => { try { await Store.wwLeave(st.room); } catch (err) { /* ignore */ } exitRoom(); };
    c.$("#wwRoot").querySelectorAll("[data-wwkick]").forEach((b) => { b.onclick = async () => { try { await Store.wwLeave(st.room, b.dataset.wwkick); renderRoom(true); } catch (err) { c.toast(errText(err)); } }; });
    bindVoice(st.data && st.data.roles, false);
  }

  /* ---------------- Un seul téléphone ---------------- */
  function renderLocal() {
    const g = st.local, root = c.$("#wwRoot");
    if (g.step === "names") {
      const names = g.names.split("\n").map((s) => s.trim()).filter(Boolean);
      const n = names.length;
      if (!st.compTouched || !st.comp) st.comp = suggest(n);
      root.innerHTML = `
        <div class="panel form"><h2>👥 ${esc(tx.names)}</h2>
          <div class="field"><textarea id="wwNames" rows="7" placeholder="${esc(tx.namesPh)}">${esc(g.names)}</textarea></div></div>
        ${compEditor(n).replace(`id="wwDeal"`, `id="wwLocalDeal"`)}
        <div class="btn-row"><button class="btn btn-sm" id="wwBack">${esc(tx.back)}</button></div>`;
      const ta = c.$("#wwNames");
      ta.oninput = () => { g.names = ta.value; const pos = ta.selectionStart; renderLocal(); const t2 = c.$("#wwNames"); t2.focus(); t2.setSelectionRange(pos, pos); };
      root.querySelectorAll("[data-wwc]").forEach((b) => { b.onclick = () => { const k = b.dataset.wwc; st.comp[k] = Math.max(0, Math.min(30, (st.comp[k] || 0) + Number(b.dataset.d))); st.compTouched = true; renderLocal(); }; });
      c.$("#wwSuggest").onclick = () => { st.compTouched = false; st.comp = null; renderLocal(); };
      c.$("#wwBack").onclick = () => { st.local = null; st.screen = "menu"; root.innerHTML = menuHTML(); bindMenu(); };
      const deal = c.$("#wwLocalDeal");
      if (deal) deal.onclick = () => {
        const uniq = new Set(names.map((s) => s.toLowerCase()));
        if (uniq.size !== names.length) { c.toast(tx.err.WW_NAME); return; }
        const deck = shuffle(ROLES.flatMap((k) => Array(st.comp[k] || 0).fill(k)));
        g.players = names.map((name, i) => ({ name, role: deck[i] }));
        g.roles = { ...st.comp };
        g.step = "pass"; g.idx = 0; g.shown = false;
        renderLocal();
      };
      return;
    }
    if (g.step === "pass") {
      const p = g.players[g.idx];
      if (!p) { g.step = "play"; return renderLocal(); }
      root.innerHTML = g.shown ? `
        <div class="panel ww-cardwrap"><p class="eyebrow">${esc(p.name)}</p>
          <div class="ww-card is-up is-static"><span class="ww-front ww-team-${p.role === "loup" ? "wolf" : "village"}"><span class="ww-big">${role(p.role)[0]}</span><strong>${esc(role(p.role)[1])}</strong><small>${esc(role(p.role)[3])}</small><span class="ww-desc">${esc(role(p.role)[2])}</span></span></div>
          <div class="btn-row ww-center"><button class="btn btn-primary" id="wwHideNext">🙈 ${esc(tx.hideNext)}</button></div></div>`
        : `<div class="panel ww-pass"><p>${esc(tx.passTo)}</p><strong class="ww-passname">${esc(p.name)}</strong>
          <p class="card-meta">${g.idx + 1} / ${g.players.length}</p>
          <button class="btn btn-primary" id="wwShow">👀 ${esc(fill(tx.iam, { x: p.name }))}</button></div>`;
      const sh = c.$("#wwShow"); if (sh) sh.onclick = () => { g.shown = true; renderLocal(); };
      const hn = c.$("#wwHideNext"); if (hn) hn.onclick = () => { g.shown = false; g.idx++; renderLocal(); };
      return;
    }
    // play
    root.innerHTML = `
      <div class="panel ww-pass"><strong class="ww-passname">✅ ${esc(tx.allDealt)}</strong><p>${esc(tx.allDealtH)}</p></div>
      ${g.mode === "narrator" ? `<div class="panel ww-narr"><h2>🎙️ ${esc(tx.narratorT)}</h2>
          <button type="button" class="btn btn-sm" id="wwTable">${esc(st.tableShown ? tx.hideTable : tx.showTable)}</button>
          ${st.tableShown ? `<ul class="ww-table">${g.players.map((p) => `<li><span class="ww-ico">${role(p.role)[0]}</span><strong>${esc(p.name)}</strong> — ${esc(role(p.role)[1])}</li>`).join("")}</ul>` : ""}</div>` : ""}
      ${voiceHTML(g.mode === "narrator")}
      ${compSummary(g.roles)}
      <div id="wwSeer" class="panel ww-seer" hidden><p><strong>🔮 ${esc(tx.seerPick)}</strong></p>
        <div class="ww-seerlist">${g.players.map((p, i) => `<button type="button" class="btn btn-sm" data-wwseer="${i}">${esc(p.name)}</button>`).join("")}</div>
        <p class="ww-seerres" id="wwSeerRes" aria-live="polite"></p></div>
      <div class="btn-row"><button class="btn" id="wwLocalAgain">🔄 ${esc(tx.again)}</button><button class="btn btn-sm" id="wwLocalEnd">${esc(tx.quit)}</button></div>`;
    const tb = c.$("#wwTable");
    if (tb) tb.onclick = () => { st.tableShown = !st.tableShown; renderLocal(); };
    root.querySelectorAll("[data-wwseer]").forEach((b) => {
      b.onclick = () => {
        const p = g.players[Number(b.dataset.wwseer)], out = c.$("#wwSeerRes");
        out.textContent = `${p.name} : ${role(p.role)[0]} ${role(p.role)[1]}`;
        setTimeout(() => { out.textContent = ""; }, 4000);
      };
    });
    c.$("#wwLocalAgain").onclick = () => { if (!confirm(tx.againConfirm)) return; Voice.stop(); g.step = "names"; st.tableShown = false; renderLocal(); };
    c.$("#wwLocalEnd").onclick = () => { Voice.stop(); st.local = null; st.screen = "menu"; root.innerHTML = menuHTML(); bindMenu(); };
    bindVoice(g.roles, true);
  }

  /* ---------------- Voix ---------------- */
  let settings = { minutes: 3, pace: 1 };
  function voiceHTML(narrator) {
    const can = "speechSynthesis" in window;
    const sc = S[L];
    return `<div class="panel ww-voice">
      <h2>🔊 ${esc(narrator ? tx.scriptT : tx.voiceT)}</h2>
      ${narrator ? "" : `<p class="card-meta">${esc(tx.soundHint)}</p>`}
      ${can ? "" : `<p class="notice">${esc(tx.noVoice)}</p>`}
      <div class="ww-voicebar">
        <label>${esc(tx.debate)} <select id="wwMin">${[2, 3, 5, 8].map((m) => `<option value="${m}" ${settings.minutes === m ? "selected" : ""}>${esc(fill(tx.min, { n: m }))}</option>`).join("")}</select></label>
        <label>${esc(tx.pace)} <select id="wwPace">${[[1.35, tx.slow], [1, tx.normal], [0.75, tx.fast]].map(([v, l]) => `<option value="${v}" ${settings.pace === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
      </div>
      <div class="btn-row"><button class="btn btn-primary" id="wwNight1">${esc(tx.night1)}</button><button class="btn" id="wwNightN">${esc(tx.nightN)}</button><button class="btn btn-sm" id="wwStop">${esc(tx.stop)}</button></div>
      <div class="ww-sub" id="wwSub" aria-live="polite">${narrator ? esc(sc.fall[0]) : ""}</div>
      <div class="ww-pausebar" aria-hidden="true"><i id="wwPause"></i></div>
    </div>`;
  }
  function bindVoice(roles, local) {
    const n1 = c.$("#wwNight1");
    if (!n1) return;
    c.$("#wwMin").onchange = (e) => { settings.minutes = Number(e.target.value); };
    c.$("#wwPace").onchange = (e) => { settings.pace = Number(e.target.value); };
    const go = (first) => Voice.play(buildScript(roles || {}, first, local), local);
    n1.onclick = () => go(true);
    c.$("#wwNightN").onclick = () => go(false);
    c.$("#wwStop").onclick = () => Voice.stop();
  }

  function buildScript(roles, first, local) {
    const sc = S[L], has = (k) => (roles[k] || 0) > 0, out = [];
    const add = (line, extra = {}) => out.push({ text: fill(line[0], { n: settings.minutes }), pause: line[1], ...extra });
    add(sc.fall);
    if (first && has("cupidon")) sc.cupid.forEach((l) => add(l));
    if (has("voyante")) (local ? sc.seerLocal : sc.seer).forEach((l, i) => add(l, local && i === 0 ? { seer: true } : {}));
    sc.wolves.forEach((l) => add(l));
    if (has("sorciere")) sc.witch.forEach((l) => add(l));
    add(sc.dawn);
    add(has("sorciere") ? sc.dead : sc.deadNoWitch);
    if (has("chasseur")) add(sc.hunter);
    if (has("cupidon")) add(sc.lovers);
    add(sc.debate, { debate: settings.minutes * 60 });
    sc.vote.forEach((l) => add(l));
    return out;
  }

  const Voice = (() => {
    let run = 0, speaking = false, wake = null, ac = null;
    const sub = (t) => { const el = document.getElementById("wwSub"); if (el) el.textContent = t; };
    const bar = (p) => { const el = document.getElementById("wwPause"); if (el) el.style.transform = `scaleX(${p})`; };
    function chime() {
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = "sine"; o.frequency.value = 660; g.gain.setValueAtTime(0.0001, ac.currentTime);
        g.gain.exponentialRampToValueAtTime(0.15, ac.currentTime + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.6);
        o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.65);
      } catch (e) { /* pas de son */ }
    }
    function pickVoice() {
      const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
      const want = L === "fr" ? "fr" : "en";
      return vs.find((v) => v.lang && v.lang.toLowerCase().startsWith(want + "-") && /google|natural|premium|enhanced/i.test(v.name))
        || vs.find((v) => v.lang && v.lang.toLowerCase().startsWith(want)) || null;
    }
    function say(text, id) {
      return new Promise((resolve) => {
        if (!("speechSynthesis" in window)) return setTimeout(resolve, 900 + text.length * 55);
        const u = new SpeechSynthesisUtterance(text);
        u.lang = L === "fr" ? "fr-FR" : "en-GB"; u.rate = 0.92; u.pitch = 0.9;
        const v = pickVoice(); if (v) u.voice = v;
        let done = false; const end = () => { if (!done) { done = true; resolve(); } };
        u.onend = end; u.onerror = end;
        setTimeout(end, 2500 + text.length * 95); // filet de sécurité si « onend » ne vient pas
        speechSynthesis.speak(u);
        if (id !== run) end();
      });
    }
    function wait(sec, id) {
      return new Promise((resolve) => {
        const ms = sec * 1000, t0 = Date.now();
        const tick = () => {
          if (id !== run) return resolve();
          const p = Math.min(1, (Date.now() - t0) / ms); bar(1 - p);
          if (p >= 1) return resolve();
          setTimeout(tick, 200);
        };
        tick();
      });
    }
    async function play(lines, local) {
      stop();
      const id = ++run; speaking = true;
      try { if (navigator.wakeLock) wake = await navigator.wakeLock.request("screen"); } catch (e) { wake = null; }
      chime();
      for (const l of lines) {
        if (id !== run) break;
        const seer = document.getElementById("wwSeer");
        if (seer) seer.hidden = !l.seer;
        sub(l.text);
        await say(l.text, id);
        if (l.debate) {
          const total = l.debate;
          if (total > 60) { await wait((total - 60) * 1, id); if (id !== run) break; chime(); sub(S[L].oneMin[0]); await say(S[L].oneMin[0], id); await wait(60, id); }
          else await wait(total, id);
          chime();
        } else if (l.pause) await wait(l.pause * settings.pace, id);
      }
      const seer = document.getElementById("wwSeer"); if (seer) seer.hidden = true;
      if (id === run) { speaking = false; bar(0); release(); }
    }
    function release() { try { if (wake) wake.release(); } catch (e) { /* ignore */ } wake = null; }
    function stop() { run++; speaking = false; try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } bar(0); release(); }
    return { play, stop, busy: () => speaking };
  })();

  window.addEventListener("hashchange", () => { if (!/^#\/loup-garou/.test(location.hash)) { Voice.stop(); stopPoll(); } });
  window.LEONE_WW = { render, _suggest: suggest, _script: (roles, first, local) => buildScript(roles, first, local) };
})();
