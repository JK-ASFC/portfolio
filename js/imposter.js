/* LEONE — L'Imposteur (Boîte à Jeux).
   Tout le monde reçoit le même mot secret… sauf l'imposteur. Chacun donne un indice, on débat, on vote.
   Deux façons de jouer :
     • « Chacun son téléphone » (en ligne, code de 4 lettres) : le serveur tire le mot, chaque téléphone ne voit que le sien,
       indices écrits ou à voix haute, vote sur les téléphones, points cumulés d'une manche à l'autre ;
     • « Un seul téléphone » : on se passe le téléphone pour découvrir son mot, puis on joue autour de la table.
   Variantes : Classique, Undercover, Mr White, Questions, + option Chaos (nombre d'imposteurs secret, peut-être zéro). */
(function () {
  "use strict";

  const TX = {
    fr: {
      title: "L'Imposteur", lead: "Tout le monde a le même mot secret… sauf l'imposteur. Donnez un indice, débattez, votez !",
      createT: "Créer une partie", how: "Comment jouer ?", howRoom: "Chacun son téléphone", howRoomH: "Les joueurs rejoignent avec un code. Le mot est tiré par le serveur : même l'hôte ne le connaît pas.",
      howLocal: "Un seul téléphone", howLocalH: "On se passe le téléphone pour découvrir son mot.", online: "Le jeu en ligne demande la base partagée du site : utilise « Un seul téléphone ».",
      yourName: "Ton prénom", create: "Créer la partie", joinT: "Rejoindre une partie", code: "Code de la partie", join: "Rejoindre", start: "Commencer",
      roomCode: "Code de la partie", share: "Les autres scannent le QR code, ou entrent ce code dans Boîte à Jeux → L'Imposteur.", newGame2: "Créer plutôt une nouvelle partie", copyLink: "🔗 Copier le lien", copied: "Lien copié ✓",
      players: "Joueurs", leave: "Quitter", remove: "Retirer", waiting: "L'hôte prépare la partie…", closeConfirm: "Fermer la partie pour tout le monde ?",
      settings: "Réglages de la manche", mode: "Variante", imps: "Imposteurs", whites: "Mr White", cat: "Thème", random: "🎲 Au hasard (surtout des mots rigolos)", adult: "🔞 Glisser un truc coquin de temps en temps (-18, entre adultes)",
      hint: "L'imposteur connaît le thème (plus facile)", chaos: "🌀 Chaos : nombre d'imposteurs secret (peut-être aucun !)",
      clueMode: "Indices", clueWritten: "✍️ Écrits sur les téléphones", clueOral: "🗣️ À voix haute", timer: "Chrono du débat", noTimer: "Sans chrono",
      reveal: "Dévoiler le rôle de la personne éliminée", needPlayers: "Il faut au moins 3 joueurs, et plus de civils que d'imposteurs.",
      modes: {
        classic: ["🕵️ Classique", "L'imposteur n'a pas de mot et le sait. Démasqué, il peut encore gagner en devinant le mot."],
        undercover: ["🎭 Undercover", "L'imposteur a un mot proche (« Chat » / « Lion ») et ne sait pas qu'il est l'imposteur !"],
        white: ["👻 Undercover + Mr White", "Undercover avec, en plus, Mr White : sans mot, il bluffe et peut gagner en devinant le mot."],
        questions: ["❓ Questions", "Chacun répond à une question ; l'imposteur a reçu une autre question… sans le savoir."]
      },
      round: "Tour {n}", yourWord: "Ton mot secret", yourQ: "Ta question", tapShow: "👆 Touche pour voir (cache l'écran aux autres)", tapHide: "🙈 Cacher",
      youImp: "🕵️ Tu es l'IMPOSTEUR", youImpH: "Tu n'as pas de mot. Écoute les autres et bluffe !", youWhite: "👻 Tu es MR WHITE", youWhiteH: "Pas de mot pour toi : fais semblant… et devine le mot si on te démasque !",
      theme: "Thème : {x}", noTheme: "Tu ne connais même pas le thème…", eliminatedMe: "☠️ Tu as été éliminé·e : regarde la suite sans rien dire !",
      clueT: "Ton indice", clueH: "Un seul mot ou une courte phrase, en lien avec ton mot. Ni trop facile, ni trop vague !", answerT: "Ta réponse", answerH: "Réponds à ta question (court).",
      send: "Envoyer", sent: "Envoyé ✓ En attente des autres…", cluedOf: "{a} / {b} ont répondu", toVote: "🗳️ Passer au vote",
      oralT: "🗣️ À vous de parler", oralH: "Dans cet ordre, chacun dit un indice à voix haute. Puis on débat et on vote.",
      voteT: "🗳️ Qui est l'imposteur ?", voteH: "Vote pour la personne la plus suspecte.", votedOf: "{a} / {b} ont voté", nobodyImp: "🙅 Il n'y a pas d'imposteur", tally: "📊 Dépouiller maintenant",
      youVoted: "Tu as voté ✓ (tu peux changer jusqu'à la fin)", cluesTable: "Indices", answersTable: "Réponses", realQ: "La question des civils était : « {x} »",
      guessT: "🎯 Dernière chance !", guessH: "Tu as été démasqué·e. Devine le mot des civils pour gagner quand même :", guessPh: "Le mot…", guessBtn: "Deviner",
      guessWait: "🎯 {x} essaie de deviner le mot…", skipGuess: "Passer",
      tie: "⚖️ Égalité : personne n'est éliminé.", noneWon: "🙅 La majorité pense qu'il n'y a pas d'imposteur…", out: "☠️ {x} est éliminé·e", wasRole: "C'était : {x}",
      guessed: "🎯 {x} a proposé « {y} »", guessOk: "… et c'est le bon mot !", guessKo: "… raté !", nextRound: "▶️ Tour suivant",
      winCivils: "🎉 Les civils gagnent !", winImps: "🕵️ Les imposteurs gagnent !", winNobody: "🌀 Il n'y avait aucun imposteur… personne ne gagne !", winNone: "Manche terminée",
      secretWas: "Mot des civils : {a} · Mot proche : {b}", qWas: "Question des civils : « {a} » · Question de l'imposteur : « {b} »",
      replay: "🔁 Rejouer (mêmes réglages)", toLobby: "⚙️ Changer les réglages", resetScores: "Remettre les points à zéro", endNow: "Arrêter et tout révéler",
      scores: "🏆 Points", pts: "{n} pts", alive: "en jeu", dead: "éliminé·e",
      roles: { civil: "🙂 Civil", imposter: "🕵️ Imposteur", undercover: "🎭 Undercover", white: "👻 Mr White" },
      rulesT: "Règles et points", rules: [
        "Chaque joueur découvre son mot en secret. L'imposteur, lui, n'a pas le bon mot (ou pas de mot du tout).",
        "À tour de rôle, chacun donne un indice : assez précis pour prouver qu'on connaît le mot, assez vague pour ne pas le donner à l'imposteur.",
        "Puis on vote. La personne la plus votée est éliminée. Égalité = personne.",
        "Les civils gagnent quand tous les imposteurs sont éliminés. Les imposteurs gagnent s'ils sont aussi nombreux que les civils.",
        "Imposteur classique ou Mr White démasqué : il peut encore voler la victoire en devinant le mot.",
        "Points : civils gagnants +2, imposteurs gagnants +3, bonne devinette +2."
      ],
      // un seul téléphone
      localNames: "👥 Joueurs (un prénom par ligne)", localGo: "C'est parti !", passTo: "Passe le téléphone à", noPeek: "Les autres, on ne regarde pas 👀",
      seeMine: "👆 Voir mon mot", hideNext: "🙈 J'ai retenu, je cache", starts: "{x} commence !", debateT: "🗣️ Indices et débat",
      debateH: "Chacun dit un indice à voix haute, dans l'ordre. Faites 1 ou 2 tours, débattez, puis votez à main levée.",
      whoOut: "Qui a reçu le plus de votes ?", tieBtn: "⚖️ Égalité", didGuess: "{x} a-t-il/elle deviné le mot ?", yes: "Oui", no: "Non",
      revealAll: "🔎 Tout révéler", newGame: "🔁 Nouvelle partie", back: "← Retour", chrono: "⏱️ Chrono", stop: "Stop",
      err: { IMP_NOT_FOUND: "Partie introuvable (vérifie le code).", IMP_STARTED: "La partie a déjà commencé.", IMP_FULL: "La partie est complète (20 joueurs).",
             IMP_NAME: "Ce prénom est déjà pris dans la partie.", IMP_COUNT: "Il faut au moins 3 joueurs, et plus de civils que d'imposteurs.", AUTH: "Seul l'hôte peut faire ça." }
    },
    en: {
      title: "The Impostor", lead: "Everyone gets the same secret word… except the impostor. Give a clue, debate, vote!",
      createT: "Create a game", how: "How do you play?", howRoom: "Everyone on their phone", howRoomH: "Players join with a code. The server picks the word: even the host doesn't know it.",
      howLocal: "One phone", howLocalH: "Pass the phone around to see your word.", online: "Online play needs the site's shared database: use “One phone”.",
      yourName: "Your first name", create: "Create the game", joinT: "Join a game", code: "Game code", join: "Join", start: "Start",
      roomCode: "Game code", share: "Others scan the QR code, or enter this code in Game box → The Impostor.", newGame2: "Create a new game instead", copyLink: "🔗 Copy link", copied: "Link copied ✓",
      players: "Players", leave: "Leave", remove: "Remove", waiting: "The host is setting up the game…", closeConfirm: "Close the game for everyone?",
      settings: "Round settings", mode: "Variant", imps: "Impostors", whites: "Mr White", cat: "Theme", random: "🎲 Random (mostly funny words)", adult: "🔞 Slip in something naughty now and then (18+, adults only)",
      hint: "The impostor knows the theme (easier)", chaos: "🌀 Chaos: secret number of impostors (maybe none!)",
      clueMode: "Clues", clueWritten: "✍️ Typed on phones", clueOral: "🗣️ Out loud", timer: "Debate timer", noTimer: "No timer",
      reveal: "Reveal the role of the eliminated player", needPlayers: "You need at least 3 players, and more civilians than impostors.",
      modes: {
        classic: ["🕵️ Classic", "The impostor has no word and knows it. Once caught, they can still win by guessing the word."],
        undercover: ["🎭 Undercover", "The impostor gets a close word (“Cat” / “Lion”) and doesn't know they're the impostor!"],
        white: ["👻 Undercover + Mr White", "Undercover plus Mr White: no word, bluffs, and can win by guessing the word."],
        questions: ["❓ Questions", "Everyone answers a question; the impostor got a different one… without knowing."]
      },
      round: "Round {n}", yourWord: "Your secret word", yourQ: "Your question", tapShow: "👆 Tap to see (hide the screen from others)", tapHide: "🙈 Hide",
      youImp: "🕵️ You are the IMPOSTOR", youImpH: "You have no word. Listen to the others and bluff!", youWhite: "👻 You are MR WHITE", youWhiteH: "No word for you: pretend… and guess the word if you get caught!",
      theme: "Theme: {x}", noTheme: "You don't even know the theme…", eliminatedMe: "☠️ You've been eliminated: watch quietly!",
      clueT: "Your clue", clueH: "One word or a short phrase linked to your word. Not too easy, not too vague!", answerT: "Your answer", answerH: "Answer your question (short).",
      send: "Send", sent: "Sent ✓ Waiting for the others…", cluedOf: "{a} / {b} answered", toVote: "🗳️ Go to the vote",
      oralT: "🗣️ Your turn to talk", oralH: "In this order, everyone says a clue out loud. Then debate and vote.",
      voteT: "🗳️ Who's the impostor?", voteH: "Vote for the most suspicious player.", votedOf: "{a} / {b} voted", nobodyImp: "🙅 There's no impostor", tally: "📊 Count the votes now",
      youVoted: "You voted ✓ (you can change until the end)", cluesTable: "Clues", answersTable: "Answers", realQ: "The civilians' question was: “{x}”",
      guessT: "🎯 Last chance!", guessH: "You've been caught. Guess the civilians' word to win anyway:", guessPh: "The word…", guessBtn: "Guess",
      guessWait: "🎯 {x} is trying to guess the word…", skipGuess: "Skip",
      tie: "⚖️ Tie: nobody is eliminated.", noneWon: "🙅 Most think there's no impostor…", out: "☠️ {x} is eliminated", wasRole: "They were: {x}",
      guessed: "🎯 {x} guessed “{y}”", guessOk: "… and that's the word!", guessKo: "… wrong!", nextRound: "▶️ Next round",
      winCivils: "🎉 The civilians win!", winImps: "🕵️ The impostors win!", winNobody: "🌀 There was no impostor… nobody wins!", winNone: "Round over",
      secretWas: "Civilians' word: {a} · Close word: {b}", qWas: "Civilians' question: “{a}” · Impostor's question: “{b}”",
      replay: "🔁 Play again (same settings)", toLobby: "⚙️ Change settings", resetScores: "Reset scores", endNow: "Stop and reveal everything",
      scores: "🏆 Scores", pts: "{n} pts", alive: "playing", dead: "out",
      roles: { civil: "🙂 Civilian", imposter: "🕵️ Impostor", undercover: "🎭 Undercover", white: "👻 Mr White" },
      rulesT: "Rules and points", rules: [
        "Each player sees their word in secret. The impostor doesn't have the right word (or no word at all).",
        "In turn, everyone gives a clue: precise enough to prove you know the word, vague enough not to give it away.",
        "Then vote. The player with the most votes is out. Tie = nobody.",
        "Civilians win when all impostors are out. Impostors win when they're as many as the civilians.",
        "A caught classic impostor or Mr White can still steal the win by guessing the word.",
        "Points: winning civilians +2, winning impostors +3, correct guess +2."
      ],
      localNames: "👥 Players (one name per line)", localGo: "Let's go!", passTo: "Pass the phone to", noPeek: "Everyone else, don't look 👀",
      seeMine: "👆 See my word", hideNext: "🙈 Got it, hide", starts: "{x} starts!", debateT: "🗣️ Clues and debate",
      debateH: "Everyone says a clue out loud, in order. Do 1 or 2 rounds, debate, then vote by show of hands.",
      whoOut: "Who got the most votes?", tieBtn: "⚖️ Tie", didGuess: "Did {x} guess the word?", yes: "Yes", no: "No",
      revealAll: "🔎 Reveal everything", newGame: "🔁 New game", back: "← Back", chrono: "⏱️ Timer", stop: "Stop",
      err: { IMP_NOT_FOUND: "Game not found (check the code).", IMP_STARTED: "The game has already started.", IMP_FULL: "The game is full (20 players).",
             IMP_NAME: "That name is already taken in this game.", IMP_COUNT: "You need at least 3 players, and more civilians than impostors.", AUTH: "Only the host can do that." }
    }
  };

  const LS_ROOM = "leone.imp.room", LS_SET = "leone.imp.settings", LS_NAMES = "leone.imp.names", LS_ME = "leone.imp.name";
  const DEF = { mode: "classic", imps: 1, whites: 1, hint: true, chaos: false, cat: "random", adult: false, clueMode: "written", timer: 0, reveal: true };
  let c, L = "fr", tx = TX.fr;
  const st = { screen: "menu", room: "", data: null, last: "", timer: 0, tick: 0, shown: false, how: "room", prefill: "", skew: 0, local: null, chrono: 0 };

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m]);
  const fmt = (s, v = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => (k in v ? v[k] : `{${k}}`));
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } };
  const settings = () => ({ ...DEF, ...lsGet(LS_SET, {}) });
  const W = () => window.LEONE_IMP_WORDS || { cats: [], questions: [] };
  const catName = (cat) => cat ? `${cat.emoji || ""} ${L === "en" ? cat.en || cat.name : cat.fr || cat.name}`.trim() : "";
  const errText = (err) => (err && tx.err[err.code]) || c.errMsg(err);
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const vibrate = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* ignore */ } };

  /* ---------------- Rendu principal ---------------- */
  async function render(ctx, sub) {
    c = ctx;
    L = c.lang() === "fr" || String(c.lang()).startsWith("gcf") ? "fr" : "en";
    tx = TX[L];
    c.$("#impTitle").textContent = tx.title;
    c.$("#impLead").textContent = tx.lead;
    st.prefill = sub && /^[A-Za-z]{4}$/.test(sub) ? sub.toUpperCase() : "";
    if (st.screen === "local" && st.local && !st.prefill) return renderLocal();
    const saved = lsGet(LS_ROOM, "");
    if (saved && Store.remote && !st.prefill) { st.screen = "room"; st.room = saved; return renderRoom(true); }
    if (saved && st.prefill && saved === st.prefill && Store.remote) { st.screen = "room"; st.room = saved; return renderRoom(true); }
    showMenu();
  }
  const root = () => c.$("#impRoot");

  function rulesHTML() {
    return `<details class="panel ww-rules"><summary>📜 ${esc(tx.rulesT)}</summary><ol>${tx.rules.map((r) => `<li>${esc(r)}</li>`).join("")}</ol>
      <ul class="ww-roles">${Object.values(tx.modes).map((m) => `<li><strong>${esc(m[0])}</strong> — ${esc(m[1])}</li>`).join("")}</ul></details>`;
  }
  function opt(name, val, cur, label, hint) {
    return `<label class="ww-opt ${cur === val ? "is-on" : ""}"><input type="radio" name="${name}" value="${val}" ${cur === val ? "checked" : ""}>
      <span><strong>${esc(label)}</strong>${hint ? `<small>${esc(hint)}</small>` : ""}</span></label>`;
  }

  function showMenu() {
    stopPoll(); st.screen = "menu";
    const remote = Store.remote;
    if (!remote) st.how = "local";
    const name = lsGet(LS_ME, ""), invited = remote && st.prefill; // arrivé par un QR ou un lien : seulement « Rejoindre »
    root().innerHTML = `
      <div class="ww-grid">
        <form class="panel form" id="impCreate" novalidate autocomplete="off" ${invited ? "hidden" : ""}>
          <h2>🕵️ ${esc(tx.createT)}</h2>
          <fieldset class="ww-set"><legend>${esc(tx.how)}</legend>
            ${opt("how", "room", st.how, tx.howRoom, remote ? tx.howRoomH : tx.online)}
            ${opt("how", "local", st.how, tx.howLocal, tx.howLocalH)}</fieldset>
          <div class="field" ${st.how === "room" ? "" : "hidden"}><label for="imp_name">${esc(tx.yourName)}</label><input type="text" id="imp_name" maxlength="30" autocomplete="given-name" value="${esc(name)}"></div>
          <div class="btn-row"><button class="btn btn-primary" type="submit">${esc(tx.create)}</button></div>
        </form>
        <form class="panel form" id="impJoin" novalidate autocomplete="off" ${remote ? "" : "hidden"}>
          <h2>🚪 ${esc(tx.joinT)}</h2>
          <div class="field"><label for="imp_code">${esc(tx.code)}</label><input type="text" id="imp_code" class="ww-code-in" maxlength="4" autocapitalize="characters" spellcheck="false" value="${esc(st.prefill || "")}"></div>
          <div class="field"><label for="imp_jname">${esc(tx.yourName)}</label><input type="text" id="imp_jname" maxlength="30" autocomplete="given-name" value="${esc(name)}"></div>
          <div class="btn-row"><button class="btn btn-primary" type="submit">${esc(tx.join)}</button></div>
          ${invited ? `<p><button type="button" class="linklike" id="impNew">${esc(tx.newGame2)}</button></p>` : ""}
        </form>
      </div>${rulesHTML()}`;
    const nw = c.$("#impNew"); if (nw) nw.onclick = () => { location.hash = "#/imposteur"; };
    const f = c.$("#impCreate");
    f.onchange = (e) => { if (e.target.name === "how") { st.how = f.how.value; if (st.how === "room" && !remote) { st.how = "local"; c.toast(tx.online); } showMenu(); } };
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (st.how === "local") return startLocal();
      const nm = c.$("#imp_name").value.trim();
      if (!nm) { c.toast(c.t("form.needName")); c.$("#imp_name").focus(); return; }
      lsSet(LS_ME, nm);
      try { const r = await Store.impCreate(nm, L); enterRoom(r.code); } catch (err) { c.toast(errText(err)); }
    };
    c.$("#impJoin").onsubmit = async (e) => {
      e.preventDefault();
      const code = c.$("#imp_code").value.trim().toUpperCase(), nm = c.$("#imp_jname").value.trim();
      if (!/^[A-Z]{4}$/.test(code)) { c.toast(tx.err.IMP_NOT_FOUND); return; }
      if (!nm) { c.toast(c.t("form.needName")); return; }
      lsSet(LS_ME, nm);
      try { await Store.impJoin(code, nm); enterRoom(code); } catch (err) { c.toast(errText(err)); }
    };
  }

  /* ---------------- Partie en ligne ---------------- */
  function enterRoom(code) {
    lsSet(LS_ROOM, code); st.prefill = "";
    st.screen = "room"; st.room = code; st.last = ""; st.shown = false; st.data = null;
    if (location.hash !== `#/imposteur/${code}`) history.replaceState(null, "", `#/imposteur/${code}`);
    renderRoom(true);
  }
  function exitRoom() {
    stopPoll(); lsSet(LS_ROOM, ""); st.room = ""; st.data = null;
    if (/^#\/imposteur\/[A-Z]{4}/i.test(location.hash)) history.replaceState(null, "", "#/imposteur");
    showMenu();
  }
  function stopPoll() { clearInterval(st.timer); clearInterval(st.tick); st.timer = 0; st.tick = 0; }
  function startPoll() {
    if (st.timer) return;
    st.timer = setInterval(() => {
      if (!/^#\/imposteur/.test(location.hash) || st.screen !== "room") return stopPoll();
      if (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) && root().contains(document.activeElement)) return softRefresh();
      renderRoom(false);
    }, 2000);
  }
  // pendant qu'on tape : on met à jour les données sans redessiner le formulaire
  async function softRefresh() {
    try { const d = await Store.impState(st.room); if (d.status !== (st.data && st.data.status) || d.round !== (st.data && st.data.round)) renderRoom(true); } catch (e) { /* ignore */ }
  }

  async function renderRoom(force) {
    let d;
    try { d = await Store.impState(st.room); }
    catch (err) { if (err.code === "IMP_NOT_FOUND") { c.toast(errText(err)); return exitRoom(); } if (force) c.toast(errText(err)); startPoll(); return; }
    const sig = JSON.stringify({ ...d, now: 0 });
    if (!force && sig === st.last) return;
    if (st.data && (st.data.status !== d.status || st.data.round !== d.round) && d.status === "clues" && st.data.status !== "clues") st.shown = false;
    st.last = sig; st.data = d;
    st.skew = new Date(d.now).getTime() - Date.now();
    if (!d.me) { c.toast(tx.err.IMP_NOT_FOUND); return exitRoom(); }
    const lobby = d.status === "lobby";
    if (/^#\/imposteur(\/|$)/.test(location.hash) && location.hash !== `#/imposteur/${d.code}`) history.replaceState(null, "", `#/imposteur/${d.code}`); // le QR de la page mène à cette partie
    root().innerHTML = `
      <div class="ww-room imp-room">
        ${lobby ? `<div class="panel ww-codecard"><span>${esc(tx.roomCode)}</span><strong>${esc(d.code)}</strong>${LEONE_INVITE.img(`#/imposteur/${d.code}`, `🕵️ ${tx.title}`, d.code)}<small>${esc(tx.share)}</small>
          <div class="btn-row imp-center"><button class="btn btn-sm" id="impCopy" type="button">${esc(tx.copyLink)}</button></div></div>`
          : `<div class="imp-codebar"><span>${esc(tx.roomCode)} <strong>${esc(d.code)}</strong></span><button class="btn btn-sm" id="impCopy" type="button">${esc(tx.copyLink)}</button></div>`}
        ${lobby ? lobbyHTML(d) : gameHTML(d)}
        ${scoresHTML(d)}
        <div class="btn-row">${lobby || d.status === "over" ? `<button class="btn btn-sm btn-danger" id="impLeave" type="button">${esc(tx.leave)}</button>` : ""}
          ${d.host && !lobby && d.status !== "over" ? `<button class="btn btn-sm" id="impEnd" type="button">${esc(tx.endNow)}</button>` : ""}</div>
      </div>${rulesHTML()}`;
    bindRoom(d);
    startPoll(); startTick();
  }

  function scoresHTML(d) {
    const list = d.players.slice().sort((a, b) => b.score - a.score);
    return `<div class="panel"><h2>👥 ${esc(tx.players)} (${d.players.length}) · ${esc(tx.scores)}</h2>
      <ul class="imp-board">${list.map((p) => `<li class="${p.alive || d.status === "lobby" ? "" : "is-out"}">
        <span>${esc(p.name)}${p.me ? " ⭐" : ""}${p.role && d.status !== "lobby" ? ` <small>${esc(tx.roles[p.role] || "")}</small>` : ""}</span>
        <strong>${esc(fmt(tx.pts, { n: p.score }))}</strong>
        ${d.host && d.status === "lobby" && !p.me ? `<button class="btn btn-sm btn-danger" data-impkick="${esc(p.id)}" type="button">${esc(tx.remove)}</button>` : ""}</li>`).join("")}</ul></div>`;
  }

  /* ----- salon : réglages de l'hôte ----- */
  function settingsHTML(s, n, local) {
    const cats = W().cats;
    const bad = s.imps + (s.mode === "white" ? s.whites : 0);
    const ok = local || (n >= 3 && bad < n - bad);
    return `<form class="panel form imp-settings" id="impSet" novalidate>
      <h2>⚙️ ${esc(tx.settings)}</h2>
      <fieldset class="ww-set"><legend>${esc(tx.mode)}</legend>${Object.entries(tx.modes).map(([k, m]) => opt("mode", k, s.mode, m[0], m[1])).join("")}</fieldset>
      <div class="imp-steps">
        <div class="ww-step"><span>🕵️ ${esc(tx.imps)}</span><button class="btn btn-sm" type="button" data-step="imps" data-d="-1">−</button><output>${s.imps}</output><button class="btn btn-sm" type="button" data-step="imps" data-d="1">+</button></div>
        ${s.mode === "white" ? `<div class="ww-step"><span>👻 ${esc(tx.whites)}</span><button class="btn btn-sm" type="button" data-step="whites" data-d="-1">−</button><output>${s.whites}</output><button class="btn btn-sm" type="button" data-step="whites" data-d="1">+</button></div>` : ""}
      </div>
      ${s.mode !== "questions" ? `<div class="field"><label for="imp_cat">${esc(tx.cat)}</label><select id="imp_cat" name="cat">
        <option value="random">${esc(tx.random)}</option>${cats.map((k) => `<option value="${esc(k.id)}" ${s.cat === k.id ? "selected" : ""}>${esc(catName(k))}</option>`).join("")}</select></div>` : ""}
      ${s.mode === "questions" || s.cat === "random" ? `<label class="check"><input type="checkbox" name="adult" ${s.adult ? "checked" : ""}> ${esc(tx.adult)}</label>` : ""}
      ${s.mode === "classic" ? `<label class="check"><input type="checkbox" name="hint" ${s.hint ? "checked" : ""}> ${esc(tx.hint)}</label>` : ""}
      <label class="check"><input type="checkbox" name="chaos" ${s.chaos ? "checked" : ""}> ${esc(tx.chaos)}</label>
      <label class="check"><input type="checkbox" name="reveal" ${s.reveal ? "checked" : ""}> ${esc(tx.reveal)}</label>
      ${s.mode !== "questions" && !local ? `<fieldset class="ww-set"><legend>${esc(tx.clueMode)}</legend>${opt("clueMode", "written", s.clueMode, tx.clueWritten)}${opt("clueMode", "oral", s.clueMode, tx.clueOral)}</fieldset>` : ""}
      <div class="field"><label for="imp_timer">${esc(tx.timer)}</label><select id="imp_timer" name="timer">
        ${[0, 60, 90, 120, 180, 300].map((v) => `<option value="${v}" ${+s.timer === v ? "selected" : ""}>${v ? `${v / 60 >= 1 && v % 60 === 0 ? v / 60 + " min" : v + " s"}` : esc(tx.noTimer)}</option>`).join("")}</select></div>
      ${ok ? "" : `<p class="ww-bad">${esc(tx.needPlayers)}</p>`}
      <div class="btn-row"><button class="btn btn-primary" type="submit" ${ok ? "" : "disabled"}>▶️ ${esc(tx.start)}</button></div>
    </form>`;
  }
  function lobbyHTML(d) {
    return d.host ? settingsHTML(settings(), d.players.length) : `<div class="panel"><p class="ww-wait">⏳ ${esc(tx.waiting)}</p></div>`;
  }

  /* ----- partie ----- */
  function wordCard(d) {
    const me = d.me, s = d.settings || {};
    if (!me.word && !me.role) return "";
    let inner;
    if (me.role === "imposter") inner = `<span class="ww-big">🕵️</span><strong>${esc(tx.youImp)}</strong><p>${esc(tx.youImpH)}</p><small>${d.category ? esc(fmt(tx.theme, { x: catName(d.category) })) : esc(tx.noTheme)}</small>`;
    else if (me.role === "white") inner = `<span class="ww-big">👻</span><strong>${esc(tx.youWhite)}</strong><p>${esc(tx.youWhiteH)}</p>${d.category ? `<small>${esc(fmt(tx.theme, { x: catName(d.category) }))}</small>` : ""}`;
    else inner = `<small>${esc(s.mode === "questions" ? tx.yourQ : tx.yourWord)}</small><strong class="${s.mode === "questions" ? "imp-q" : "imp-word"}">${esc(me.word)}</strong>${d.category ? `<small>${esc(fmt(tx.theme, { x: catName(d.category) }))}</small>` : ""}`;
    return `<div class="ww-cardwrap"><button type="button" class="ww-card imp-card ${st.shown ? "is-up" : ""}" id="impCard" aria-pressed="${st.shown}">
      <span class="ww-back"><span class="ww-moon">🕵️</span><span>${esc(tx.tapShow)}</span></span>
      <span class="ww-front ${me.role === "imposter" || me.role === "white" ? "ww-team-wolf" : ""}">${inner}</span></button>
      ${st.shown ? `<p class="card-meta">${esc(tx.tapHide)}</p>` : ""}</div>`;
  }
  function timerHTML(d) {
    const s = d.settings || {};
    if (!+s.timer || !["clues", "vote"].includes(d.status)) return "";
    return `<div class="imp-timer" id="impTimer" data-end="${new Date(d.phaseAt).getTime() + s.timer * 1000}"></div>`;
  }
  function startTick() {
    clearInterval(st.tick);
    const upd = () => {
      const el = c.$("#impTimer"); if (!el) return;
      const left = Math.max(0, Math.round((+el.dataset.end - (Date.now() + st.skew)) / 1000));
      el.textContent = `⏱️ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
      el.classList.toggle("is-low", left <= 10);
    };
    upd(); st.tick = setInterval(upd, 500);
  }
  function cluesTable(d) {
    const q = (d.settings || {}).mode === "questions";
    const rows = d.players.filter((p) => p.clues && p.clues.length);
    if (!rows.length) return "";
    return `<div class="imp-clues"><h3>${esc(q ? tx.answersTable : tx.cluesTable)}</h3>
      ${q && d.question ? `<p class="notice">❓ ${esc(fmt(tx.realQ, { x: d.question }))}</p>` : ""}
      <ul>${rows.map((p) => `<li class="${p.alive ? "" : "is-out"}"><strong>${esc(p.name)}</strong><span>${p.clues.map((t) => `<em>${esc(t)}</em>`).join(" · ")}</span></li>`).join("")}</ul></div>`;
  }
  function oralOrder(d) {
    const alive = d.players.filter((p) => p.alive);
    if (!alive.length) return [];
    const k = (d.round - 1) % alive.length; // celui qui commence change à chaque tour
    return alive.slice(k).concat(alive.slice(0, k));
  }
  function phaseHTML(d) {
    const s = d.settings || {}, me = d.me, alive = d.players.filter((p) => p.alive);
    const q = s.mode === "questions";
    if (d.status === "clues") {
      if (s.clueMode === "oral" && !q) {
        return `<div class="panel"><h2>${esc(tx.oralT)}</h2><p>${esc(tx.oralH)}</p>${timerHTML(d)}
          <ol class="imp-order">${oralOrder(d).map((p) => `<li>${esc(p.name)}${p.me ? " ⭐" : ""}</li>`).join("")}</ol>
          ${cluesTable(d)}
          ${d.host ? `<div class="btn-row"><button class="btn btn-primary" id="impToVote" type="button">${esc(tx.toVote)}</button></div>` : ""}</div>`;
      }
      const mine = d.players.find((p) => p.me);
      const done = mine && mine.clued;
      const n = alive.filter((p) => p.clued).length;
      return `<div class="panel"><h2>✍️ ${esc(q ? tx.answerT : tx.clueT)}</h2>${timerHTML(d)}
        ${me.alive ? (done ? `<p class="ww-ok">${esc(tx.sent)}</p>` : `<form class="form imp-inline" id="impClueF" novalidate autocomplete="off"><p class="card-meta">${esc(q ? tx.answerH : tx.clueH)}</p>
          <div class="imp-row"><input type="text" id="imp_clue" maxlength="80" required><button class="btn btn-primary" type="submit">${esc(tx.send)}</button></div></form>`)
          : `<p>${esc(tx.eliminatedMe)}</p>`}
        <p class="card-meta">${esc(fmt(tx.cluedOf, { a: n, b: alive.length }))} · ${alive.map((p) => `${p.clued ? "✅" : "⏳"} ${esc(p.name)}`).join(" · ")}</p>
        ${cluesTable(d)}
        ${d.host ? `<div class="btn-row"><button class="btn btn-sm" id="impToVote" type="button">${esc(tx.toVote)}</button></div>` : ""}</div>`;
    }
    if (d.status === "vote") {
      const n = alive.filter((p) => p.voted).length;
      return `<div class="panel"><h2>${esc(tx.voteT)}</h2>${timerHTML(d)}${cluesTable(d)}
        ${me.alive ? `<p>${esc(tx.voteH)}</p><div class="imp-votes">${alive.filter((p) => !p.me).map((p) => `<button type="button" class="btn ${me.vote === p.id ? "btn-primary" : ""}" data-impvote="${esc(p.id)}">${esc(p.name)}</button>`).join("")}
          ${s.chaos ? `<button type="button" class="btn ${me.vote === "none" ? "btn-primary" : ""}" data-impvote="none">${esc(tx.nobodyImp)}</button>` : ""}</div>
          ${me.vote ? `<p class="ww-ok">${esc(tx.youVoted)}</p>` : ""}` : `<p>${esc(tx.eliminatedMe)}</p>`}
        <p class="card-meta">${esc(fmt(tx.votedOf, { a: n, b: alive.length }))} · ${alive.map((p) => `${p.voted ? "✅" : "⏳"} ${esc(p.name)}`).join(" · ")}</p>
        ${d.host ? `<div class="btn-row"><button class="btn btn-sm" id="impTally" type="button">${esc(tx.tally)}</button></div>` : ""}</div>`;
    }
    if (d.status === "guess") {
      const g = d.last || {};
      return `<div class="panel">${lastHTML(d)}
        ${me.guesser ? `<h2>${esc(tx.guessT)}</h2><form class="form imp-inline" id="impGuessF" novalidate autocomplete="off"><p>${esc(tx.guessH)}</p>
          <div class="imp-row"><input type="text" id="imp_guess" maxlength="40" placeholder="${esc(tx.guessPh)}" required><button class="btn btn-primary" type="submit">${esc(tx.guessBtn)}</button></div></form>`
          : `<p class="ww-wait">${esc(fmt(tx.guessWait, { x: g.name || "" }))}</p>`}
        ${d.host && !me.guesser ? `<div class="btn-row"><button class="btn btn-sm" id="impSkipGuess" type="button">${esc(tx.skipGuess)}</button></div>` : ""}</div>`;
    }
    if (d.status === "result") {
      return `<div class="panel">${lastHTML(d)}${cluesTable(d)}
        ${d.host ? `<div class="btn-row"><button class="btn btn-primary" id="impNextRound" type="button">${esc(tx.nextRound)}</button></div>` : ""}</div>`;
    }
    return "";
  }
  function votesSummary(d) {
    const v = (d.last && d.last.votes) || {};
    const name = (id) => id === "none" ? tx.nobodyImp : ((d.players.find((p) => p.id === id) || {}).name || "?");
    const e = Object.entries(v).sort((a, b) => b[1] - a[1]);
    return e.length ? `<p class="card-meta">🗳️ ${e.map(([id, n]) => `${esc(name(id))} ×${n}`).join(" · ")}</p>` : "";
  }
  function lastHTML(d) {
    const g = d.last; if (!g) return "";
    let h = "";
    if (g.tie) h = `<p class="imp-big">${esc(tx.tie)}</p>`;
    else if (g.none) h = `<p class="imp-big">${esc(tx.noneWon)}</p>`;
    else if (g.name) {
      h = `<p class="imp-big">${esc(fmt(tx.out, { x: g.name }))}</p>`;
      const p = d.players.find((x) => x.id === g.id);
      if (p && p.role) h += `<p>${esc(fmt(tx.wasRole, { x: tx.roles[p.role] }))}</p>`;
      if (g.guess != null) h += `<p>${esc(fmt(tx.guessed, { x: g.name, y: g.guess }))} <strong>${esc(g.guessOk ? tx.guessOk : tx.guessKo)}</strong></p>`;
    }
    return h + votesSummary(d);
  }
  function overHTML(d) {
    const s = d.settings || {}, w = d.winner;
    const title = w === "civils" ? tx.winCivils : w === "imposters" ? tx.winImps : w === "nobody" ? tx.winNobody : tx.winNone;
    return `<div class="panel imp-over"><p class="imp-win">${esc(title)}</p>${lastHTML(d)}
      ${d.secret ? `<p class="notice">${esc(fmt(s.mode === "questions" ? tx.qWas : tx.secretWas, { a: d.secret.a, b: d.secret.b }))}</p>` : ""}
      <ul class="imp-reveal">${d.players.map((p) => `<li><strong>${esc(p.name)}</strong><span>${esc(tx.roles[p.role] || "")}</span><em>${esc(p.word || "—")}</em></li>`).join("")}</ul>
      ${cluesTable(d)}
      ${d.host ? `<div class="btn-row"><button class="btn btn-primary" id="impReplay" type="button">${esc(tx.replay)}</button><button class="btn" id="impLobby" type="button">${esc(tx.toLobby)}</button>
        <button class="btn btn-sm" id="impZero" type="button">${esc(tx.resetScores)}</button></div>` : `<p class="ww-wait">⏳ ${esc(tx.waiting)}</p>`}</div>`;
  }
  function gameHTML(d) {
    if (d.status === "over") return overHTML(d);
    return `<div class="imp-round"><span class="tag">${esc(fmt(tx.round, { n: d.round }))}</span><span class="tag">${esc((tx.modes[(d.settings || {}).mode] || [""])[0])}</span></div>
      ${d.me.alive ? wordCard(d) : `<div class="panel"><p>${esc(tx.eliminatedMe)}</p>${wordCard(d)}</div>`}${phaseHTML(d)}`;
  }

  function bindRoom(d) {
    const r = root();
    const act = async (fn) => { try { await fn(); await renderRoom(true); } catch (err) { c.toast(errText(err)); } };
    const cp = c.$("#impCopy");
    if (cp) cp.onclick = async () => {
      const url = location.href.split("#")[0] + "#/imposteur/" + d.code;
      try { await navigator.clipboard.writeText(url); c.toast(tx.copied); } catch (e) { prompt(tx.copyLink, url); }
    };
    const card = c.$("#impCard");
    if (card) card.onclick = () => { st.shown = !st.shown; vibrate(30); renderRoom(true); };
    const lv = c.$("#impLeave");
    if (lv) lv.onclick = async () => {
      if (d.host && !confirm(tx.closeConfirm)) return;
      try { await Store.impLeave(d.code); } catch (e) { /* déjà partie */ }
      exitRoom();
    };
    const end = c.$("#impEnd"); if (end) end.onclick = () => act(() => Store.impNext(d.code, "end"));
    r.onclick = (e) => {
      const k = e.target.closest("[data-impkick]"); if (k) return act(() => Store.impLeave(d.code, k.dataset.impkick));
      const v = e.target.closest("[data-impvote]"); if (v) { vibrate(20); return act(() => Store.impVote(d.code, v.dataset.impvote)); }
    };
    const sf = c.$("#impSet");
    if (sf) {
      const save = () => {
        const s = settings();
        s.mode = (sf.querySelector("[name=mode]:checked") || {}).value || s.mode;
        const cat = sf.querySelector("[name=cat]"); if (cat) s.cat = cat.value;
        const cm = sf.querySelector("[name=clueMode]:checked"); if (cm) s.clueMode = cm.value;
        ["hint", "chaos", "reveal", "adult"].forEach((k) => { const el = sf.querySelector(`[name=${k}]`); if (el) s[k] = el.checked; });
        const tm = sf.querySelector("[name=timer]"); if (tm) s.timer = +tm.value;
        lsSet(LS_SET, s); return s;
      };
      sf.onchange = (e) => { save(); if (e.target.name === "mode" || e.target.name === "cat") renderRoom(true); };
      sf.querySelectorAll("[data-step]").forEach((b) => b.onclick = () => {
        const s = save(), k = b.dataset.step, max = k === "imps" ? 4 : 2, min = k === "imps" ? 1 : 0;
        s[k] = Math.max(min, Math.min(max, (+s[k] || 0) + +b.dataset.d)); lsSet(LS_SET, s); renderRoom(true);
      });
      sf.onsubmit = (e) => { e.preventDefault(); const s = save(); st.shown = false; act(() => Store.impStart(d.code, s)); };
    }
    const cf = c.$("#impClueF");
    if (cf) cf.onsubmit = (e) => { e.preventDefault(); const v = c.$("#imp_clue").value.trim(); if (!v) return; act(() => Store.impClue(d.code, v)); };
    const gf = c.$("#impGuessF");
    if (gf) gf.onsubmit = (e) => { e.preventDefault(); const v = c.$("#imp_guess").value.trim(); if (!v) return; act(() => Store.impGuess(d.code, v)); };
    const on = (id, fn) => { const b = c.$(id); if (b) b.onclick = fn; };
    on("#impToVote", () => act(() => Store.impNext(d.code, "vote")));
    on("#impTally", () => act(() => Store.impNext(d.code, "tally")));
    on("#impSkipGuess", () => act(() => Store.impNext(d.code, "skipguess")));
    on("#impNextRound", () => act(() => Store.impNext(d.code, "round")));
    on("#impReplay", () => { st.shown = false; act(() => Store.impStart(d.code, settings())); });
    on("#impLobby", () => act(() => Store.impReset(d.code, false)));
    on("#impZero", () => act(() => Store.impReset(d.code, true)));
  }

  /* ---------------- Un seul téléphone ---------------- */
  function startLocal() {
    st.screen = "local";
    st.local = { step: "setup" };
    renderLocal();
  }
  /** Tirage sans répétition : ce qui est déjà sorti est retenu sur ce téléphone jusqu'à épuisement de la liste. */
  function fresh(list) {
    const LS = "leone.imp.vus", id = (x) => `${x[0]}|${x[1]}`; let seen = []; try { seen = JSON.parse(localStorage.getItem(LS) || "[]"); } catch (e) { /* ignore */ } if (!Array.isArray(seen)) seen = [];
    let l = list.filter((x) => !seen.includes(id(x))); if (!l.length) { l = list; const all = list.map(id); seen = seen.filter((x) => !all.includes(x)); }
    const x = pick(l); seen.push(id(x)); try { localStorage.setItem(LS, JSON.stringify(seen)); } catch (e) { /* ignore */ } return x;
  }
  /** Thème au hasard : surtout des mots rigolos ; du -18 seulement si la case est cochée. Mêmes chances que imp_start (supabase.sql). */
  const ADULT_RATE = 0.2, FUN_RATE = 0.65;
  function randomCat(cats, adult) {
    if (adult && Math.random() < ADULT_RATE) return cats.find((k) => k.adult);
    const fun = Math.random() < FUN_RATE;
    return pick(cats.filter((k) => !k.adult && Boolean(k.fun) === fun));
  }
  function localDeal(names, s) {
    const words = W();
    let a, b, cat = null;
    if (s.mode === "questions") { const q = fresh(s.adult && Math.random() < ADULT_RATE ? words.adultQuestions : words.questions); a = L === "en" ? q[2] : q[0]; b = L === "en" ? q[3] : q[1]; }
    else {
      const k = words.cats.find((x) => x.id === s.cat) || randomCat(words.cats, s.adult);
      const p = fresh(k.pairs); const pa = L === "en" ? [p[2], p[3]] : [p[0], p[1]];
      [a, b] = Math.random() < 0.5 ? pa : [pa[1], pa[0]]; cat = k;
    }
    let imps = s.imps; const whites = s.mode === "white" ? s.whites : 0;
    if (s.chaos) imps = Math.floor(Math.random() * (imps + 1));
    const order = shuffle(names.map((_, i) => i));
    const players = names.map((n) => ({ name: n, role: "civil", word: a, alive: true }));
    order.slice(0, imps + whites).forEach((i, k) => {
      const p = players[i];
      if (k < imps) { p.role = s.mode === "classic" || s.mode === "questions" ? "imposter" : "undercover"; p.word = s.mode === "classic" ? null : b; }
      else { p.role = "white"; p.word = null; }
    });
    return { step: "pass", idx: 0, players, a, b, cat, s, bad: imps + whites, round: 1, last: null, winner: null };
  }
  function localCheck(g) {
    const alive = g.players.filter((p) => p.alive);
    const bad = alive.filter((p) => p.role !== "civil").length, civ = alive.length - bad;
    if (g.bad > 0 && bad === 0) return "civils";
    if (bad > 0 && bad >= civ) return "imposters";
    return null;
  }
  function renderLocal() {
    stopPoll();
    const g = st.local, r = root();
    const back = `<button class="btn btn-sm" id="impBack" type="button">${esc(tx.back)}</button>`;
    if (g.step === "setup") {
      const s = settings(), names = lsGet(LS_NAMES, []);
      r.innerHTML = `<div class="ww-room">
        <div class="panel form"><div class="field"><label for="imp_names">${esc(tx.localNames)}</label><textarea id="imp_names" rows="6" placeholder="Léa&#10;Nathan&#10;Inès&#10;Tom">${esc(names.join("\n"))}</textarea></div></div>
        ${settingsHTML(s, 0, true)}
        <div class="btn-row">${back}</div></div>${rulesHTML()}`;
      const sf = c.$("#impSet");
      const save = () => {
        const x = settings();
        x.mode = (sf.querySelector("[name=mode]:checked") || {}).value || x.mode;
        const cat = sf.querySelector("[name=cat]"); if (cat) x.cat = cat.value;
        ["hint", "chaos", "reveal", "adult"].forEach((k) => { const el = sf.querySelector(`[name=${k}]`); if (el) x[k] = el.checked; });
        const tm = sf.querySelector("[name=timer]"); if (tm) x.timer = +tm.value;
        lsSet(LS_SET, x); lsSet(LS_NAMES, c.$("#imp_names").value.split(/[\n,;]+/).map((v) => v.trim()).filter(Boolean).slice(0, 20)); return x;
      };
      sf.onchange = (e) => { save(); if (e.target.name === "mode" || e.target.name === "cat") renderLocal(); };
      sf.querySelectorAll("[data-step]").forEach((b) => b.onclick = () => {
        const x = save(), k = b.dataset.step, max = k === "imps" ? 4 : 2, min = k === "imps" ? 1 : 0;
        x[k] = Math.max(min, Math.min(max, (+x[k] || 0) + +b.dataset.d)); lsSet(LS_SET, x); renderLocal();
      });
      sf.onsubmit = (e) => {
        e.preventDefault();
        const x = save(), list = lsGet(LS_NAMES, []);
        const nb = x.imps + (x.mode === "white" ? x.whites : 0);
        if (list.length < 3 || nb >= list.length - nb) { c.toast(tx.needPlayers); return; }
        st.local = localDeal(list, x); renderLocal();
      };
      c.$("#impBack").onclick = () => { st.local = null; showMenu(); };
      return;
    }
    if (g.step === "pass") {
      const p = g.players[g.idx];
      r.innerHTML = `<div class="panel imp-pass"><p class="card-meta">${esc(tx.passTo)}</p><p class="imp-big">${esc(p.name)}</p><p class="card-meta">${esc(tx.noPeek)}</p>
        <div class="btn-row imp-center"><button class="btn btn-primary" id="impSee" type="button">${esc(tx.seeMine)}</button></div></div>`;
      c.$("#impSee").onclick = () => { vibrate(40); g.step = "see"; renderLocal(); };
      return;
    }
    if (g.step === "see") {
      const p = g.players[g.idx], s = g.s;
      const showCat = g.cat && (s.mode !== "classic" || s.hint || p.role !== "imposter");
      const fake = { settings: s, category: showCat ? g.cat : null, me: { role: p.role === "imposter" && s.mode === "classic" ? "imposter" : p.role === "white" ? "white" : null, word: p.word } };
      st.shown = true;
      r.innerHTML = `<div class="ww-room">${wordCard(fake)}
        <div class="btn-row imp-center"><button class="btn btn-primary" id="impHide" type="button">${esc(tx.hideNext)}</button></div></div>`;
      c.$("#impCard").onclick = null;
      c.$("#impHide").onclick = () => { st.shown = false; g.idx++; g.step = g.idx < g.players.length ? "pass" : "debate"; renderLocal(); };
      return;
    }
    if (g.step === "debate") {
      const alive = g.players.filter((p) => p.alive);
      const first = alive[(g.round - 1) % alive.length];
      const t = +g.s.timer;
      r.innerHTML = `<div class="ww-room"><div class="imp-round"><span class="tag">${esc(fmt(tx.round, { n: g.round }))}</span><span class="tag">${esc(tx.modes[g.s.mode][0])}</span></div>
        <div class="panel">${g.last ? localLastHTML(g) : ""}<h2>${esc(tx.debateT)}</h2><p class="imp-big">${esc(fmt(tx.starts, { x: first.name }))}</p><p>${esc(tx.debateH)}</p>
        ${t ? `<div class="imp-timer" id="impTimer" data-end="0">⏱️ ${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}</div><div class="btn-row imp-center"><button class="btn" id="impChrono" type="button">${esc(tx.chrono)}</button></div>` : ""}
        <h3>${esc(tx.whoOut)}</h3><div class="imp-votes">${alive.map((p) => `<button type="button" class="btn" data-out="${esc(g.players.indexOf(p))}">${esc(p.name)}</button>`).join("")}
          <button type="button" class="btn" data-out="tie">${esc(tx.tieBtn)}</button>${g.s.chaos ? `<button type="button" class="btn" data-out="none">${esc(tx.nobodyImp)}</button>` : ""}</div>
        <div class="btn-row"><button class="btn btn-sm" id="impRevealAll" type="button">${esc(tx.revealAll)}</button></div></div></div>`;
      const ch = c.$("#impChrono");
      if (ch) ch.onclick = () => {
        const el = c.$("#impTimer"); el.dataset.end = Date.now() + t * 1000; st.skew = 0; startTick();
        clearTimeout(st.chrono); st.chrono = setTimeout(() => vibrate([200, 100, 200]), t * 1000);
      };
      r.querySelectorAll("[data-out]").forEach((b) => b.onclick = () => {
        clearInterval(st.tick); clearTimeout(st.chrono);
        const v = b.dataset.out;
        if (v === "tie") { g.last = { tie: true }; g.round++; return renderLocal(); }
        if (v === "none") { g.last = { none: true }; if (g.bad === 0) { g.winner = "civils"; g.step = "over"; } else g.round++; return renderLocal(); }
        const p = g.players[+v]; p.alive = false; g.last = { name: p.name, role: p.role };
        if (g.bad === 0) { g.winner = "nobody"; g.step = "over"; return renderLocal(); }
        if (p.role === "white" || (p.role === "imposter" && g.s.mode === "classic")) { g.step = "guess"; g.guesser = p; return renderLocal(); }
        const w = localCheck(g); if (w) { g.winner = w; g.step = "over"; } else g.round++;
        renderLocal();
      });
      c.$("#impRevealAll").onclick = () => { g.winner = null; g.step = "over"; renderLocal(); };
      return;
    }
    if (g.step === "guess") {
      r.innerHTML = `<div class="panel">${localLastHTML(g)}<h2>${esc(tx.guessT)}</h2><p class="imp-big">${esc(fmt(tx.didGuess, { x: g.guesser.name }))}</p>
        <div class="btn-row imp-center"><button class="btn btn-primary" id="impYes" type="button">${esc(tx.yes)}</button><button class="btn" id="impNo" type="button">${esc(tx.no)}</button></div>
        <p class="card-meta">${esc(L === "en" ? "Ask them to say their guess out loud, then check below." : "Demande-lui de dire sa proposition à voix haute, puis vérifie ci-dessous.")}</p>
        <details><summary>👀 ${esc(L === "en" ? "Show the word (for checking)" : "Voir le mot (pour vérifier)")}</summary><p class="imp-big">${esc(g.a)}</p></details></div>`;
      c.$("#impYes").onclick = () => { g.last.guessOk = true; g.winner = "imposters"; g.step = "over"; renderLocal(); };
      c.$("#impNo").onclick = () => { g.last.guessOk = false; const w = localCheck(g); if (w) { g.winner = w; g.step = "over"; } else { g.round++; g.step = "debate"; } renderLocal(); };
      return;
    }
    if (g.step === "over") {
      const w = g.winner, title = w === "civils" ? tx.winCivils : w === "imposters" ? tx.winImps : w === "nobody" ? tx.winNobody : tx.winNone;
      r.innerHTML = `<div class="panel imp-over"><p class="imp-win">${esc(title)}</p>${g.last ? localLastHTML(g) : ""}
        <p class="notice">${esc(fmt(g.s.mode === "questions" ? tx.qWas : tx.secretWas, { a: g.a, b: g.b }))}</p>
        <ul class="imp-reveal">${g.players.map((p) => `<li class="${p.alive ? "" : "is-out"}"><strong>${esc(p.name)}</strong><span>${esc(tx.roles[p.role])}</span><em>${esc(p.word || "—")}</em></li>`).join("")}</ul>
        <div class="btn-row"><button class="btn btn-primary" id="impAgain" type="button">${esc(tx.newGame)}</button><button class="btn" id="impSetup" type="button">${esc(tx.toLobby)}</button>${back}</div></div>`;
      c.$("#impAgain").onclick = () => { st.local = localDeal(g.players.map((p) => p.name), settings()); renderLocal(); };
      c.$("#impSetup").onclick = () => { st.local = { step: "setup" }; renderLocal(); };
      c.$("#impBack").onclick = () => { st.local = null; showMenu(); };
    }
  }
  function localLastHTML(g) {
    const x = g.last; if (!x) return "";
    if (x.tie) return `<p class="imp-big">${esc(tx.tie)}</p>`;
    if (x.none) return `<p class="imp-big">${esc(tx.noneWon)}</p>`;
    let h = `<p class="imp-big">${esc(fmt(tx.out, { x: x.name }))}</p>`;
    if (g.s.reveal || g.step === "over") h += `<p>${esc(fmt(tx.wasRole, { x: tx.roles[x.role] }))}</p>`;
    if (x.guessOk != null) h += `<p><strong>${esc(x.guessOk ? tx.guessOk : tx.guessKo)}</strong></p>`;
    return h;
  }

  window.addEventListener("hashchange", () => { if (!/^#\/imposteur/.test(location.hash)) { stopPoll(); clearTimeout(st.chrono); } });
  window.LEONE_IMP = { render };
})();
