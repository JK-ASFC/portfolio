/* 🎮 Jeux : classement de l'année, quiz en direct, tournois, profil de joueur + badges. */
(function () {
  "use strict";
  const TX = {
    fr: {
      tabs: { annee: "🏆 Classement", defi: "📆 Défi de la semaine", quiz: "🧠 Quiz", tournois: "🥊 Tournois", podium: "🥇 Podium", profil: "👤 Mon profil" },
      pYear: "📅 Année", pMonth: "🗓️ Mois", monthLead: "Le classement du mois repart de zéro chaque 1ᵉʳ du mois : de quoi relancer la course !",
      dT: "📆 Défi de la semaine", dLead: "Une question chaque semaine, du lundi au dimanche. Bonne réponse = points au classement. Tu peux changer d'avis jusqu'à dimanche soir.",
      dNone: "Pas de défi cette semaine. Rendez-vous lundi !", dCloses: "Réponses jusqu'au {x}", dCount: "{n} participant(s)", dPts: "+{p} pts si c'est juste",
      dSaved: "Réponse enregistrée ✓ (modifiable jusqu'à dimanche)", dLast: "Résultat du défi précédent", dRight: "Bravo, c'était juste ! +{p} pts", dWrong: "Raté… c'était « {a} ».", dNoAns: "Tu n'avais pas répondu.",
      podT: "🥇 Podium", podLead: "Le podium à projeter sur la TV ou le vidéoprojecteur en fin de saison.", podFull: "📺 Plein écran", podEmpty: "Pas encore de podium.", podOf: "Podium {x}",
      teamPick: "👥 Choisis ton équipe pour ce quiz :", teamMine: "Ton équipe : {t}", teamBoard: "Classement des équipes (moyenne par joueur)", teamNeed: "Choisis d'abord ton équipe.",
      blind: "🎵 Blind-test : écoute l'extrait sur l'écran TV !",
      online: "Les jeux demandent la base partagée du site.",
      // profil
      joinT: "Crée ton profil de joueur", joinLead: "Un seul pseudo pour tous les jeux : paris, quiz et tournois.", pseudo: "Pseudo", pseudoPh: "ex. LoupSolitaire",
      pseudoHint: "Ton pseudo est public dans les classements : évite ton nom de famille et ton numéro d'appartement.", avatar: "Avatar", save: "Enregistrer", saved: "Profil enregistré ✓", go: "C'est parti 🎮",
      since: "Joueur depuis {x}", yearRank: "{r}ᵉ au classement {y}", yearRank1: "1ᵉʳ au classement {y} 👑", noRank: "Pas encore classé en {y}",
      st: { bets: "Pronos joués", good: "Bonnes réponses", pts: "Points de paris", quiz: "Quiz joués", qwin: "Quiz gagnés", tourn: "Tournois", twin: "Tournois gagnés", year: "Points {y}" },
      badgesT: "🏅 Badges", locked: "à débloquer",
      // classement
      yearLead: "Tous les jeux comptent : points des paris (toutes les ligues), quiz (1ᵉʳ 30, 2ᵉ 20, 3ᵉ 10, participation 3) et tournois (vainqueur 30, finaliste 15, demi 8, participation 3).",
      cols: { bets: "Paris", quiz: "Quiz", tourn: "Tournois", defi: "Défis", total: "Total" }, noBoard: "Personne n'a encore marqué de points cette année.",
      // quiz
      qNone: "Aucun quiz en cours. Rendez-vous au prochain quiz du vendredi !", qLobby: "Le quiz va commencer…", qOf: "Question {i} / {n}",
      qSent: "Réponse envoyée ✓ Attends la fin du chrono…", qTooLate: "Trop tard ⏱️", qRight: "Bonne réponse ! +{p}", qWrong: "Raté… La bonne réponse était « {a} ».", qNoAns: "Pas de réponse cette fois.",
      qWait: "Prochaine question dans un instant…", qDone: "Quiz terminé ! 🎉", qBoard: "Classement", qPlayers: "{n} joueur(s)", qAnswered: "{n} réponse(s)",
      qNeedProfile: "Crée ton profil (onglet 👤) pour jouer.",
      // tournois
      tNone: "Aucun tournoi pour le moment.", tSignup: "Inscriptions ouvertes", tLive: "En cours", tDone: "Terminé", tJoin: "Je m'inscris", tLeave: "Me désinscrire",
      tJoined: "Inscrit ✓", tLeft: "Désinscrit", tPlayers: "{n} / {m} inscrits", tWinner: "🏆 Vainqueur : {p}", tRound: "Tour {i}", tFinal: "Finale", tSemi: "Demi-finales", tQuarter: "Quarts",
      tBye: "qualifié d'office", tReport: "Saisir le score", tSend: "Valider", tScoreNeed: "Entre deux scores différents.", tReported: "Score enregistré ✓", tYou: "toi",
      tNeedProfile: "Crée ton profil (onglet 👤) pour t'inscrire."
    },
    en: {
      tabs: { annee: "🏆 Ranking", defi: "📆 Weekly challenge", quiz: "🧠 Quiz", tournois: "🥊 Tournaments", podium: "🥇 Podium", profil: "👤 My profile" },
      pYear: "📅 Year", pMonth: "🗓️ Month", monthLead: "The monthly ranking restarts on the 1st of every month: everyone has a chance!",
      dT: "📆 Weekly challenge", dLead: "One question every week, Monday to Sunday. Right answer = ranking points. You can change your mind until Sunday night.",
      dNone: "No challenge this week. See you Monday!", dCloses: "Answers until {x}", dCount: "{n} player(s)", dPts: "+{p} pts if right",
      dSaved: "Answer saved ✓ (can be changed until Sunday)", dLast: "Last challenge's result", dRight: "Well done, right! +{p} pts", dWrong: "Missed… it was “{a}”.", dNoAns: "You didn't answer.",
      podT: "🥇 Podium", podLead: "The podium to show on the TV or projector at the end of the season.", podFull: "📺 Full screen", podEmpty: "No podium yet.", podOf: "Podium {x}",
      teamPick: "👥 Pick your team for this quiz:", teamMine: "Your team: {t}", teamBoard: "Team ranking (average per player)", teamNeed: "Pick your team first.",
      blind: "🎵 Blind test: listen to the clip on the TV screen!",
      online: "Games need the site's shared database.",
      joinT: "Create your player profile", joinLead: "One nickname for every game: bets, quiz and tournaments.", pseudo: "Nickname", pseudoPh: "e.g. LoneWolf",
      pseudoHint: "Your nickname is public in the rankings: avoid your surname and flat number.", avatar: "Avatar", save: "Save", saved: "Profile saved ✓", go: "Let's play 🎮",
      since: "Player since {x}", yearRank: "#{r} in the {y} ranking", yearRank1: "#1 in the {y} ranking 👑", noRank: "Not ranked yet in {y}",
      st: { bets: "Predictions", good: "Right answers", pts: "Bet points", quiz: "Quizzes played", qwin: "Quizzes won", tourn: "Tournaments", twin: "Tournaments won", year: "{y} points" },
      badgesT: "🏅 Badges", locked: "locked",
      yearLead: "Every game counts: bet points (all leagues), quizzes (1st 30, 2nd 20, 3rd 10, taking part 3) and tournaments (winner 30, finalist 15, semi 8, taking part 3).",
      cols: { bets: "Bets", quiz: "Quiz", tourn: "Tourn.", defi: "Chall.", total: "Total" }, noBoard: "Nobody has scored yet this year.",
      qNone: "No quiz running. See you at the next Friday quiz!", qLobby: "The quiz is about to start…", qOf: "Question {i} / {n}",
      qSent: "Answer sent ✓ Wait for the timer…", qTooLate: "Too late ⏱️", qRight: "Right! +{p}", qWrong: "Missed… The answer was “{a}”.", qNoAns: "No answer this time.",
      qWait: "Next question in a moment…", qDone: "Quiz over! 🎉", qBoard: "Leaderboard", qPlayers: "{n} player(s)", qAnswered: "{n} answer(s)",
      qNeedProfile: "Create your profile (👤 tab) to play.",
      tNone: "No tournament yet.", tSignup: "Sign-up open", tLive: "In progress", tDone: "Finished", tJoin: "Sign me up", tLeave: "Withdraw",
      tJoined: "Signed up ✓", tLeft: "Withdrawn", tPlayers: "{n} / {m} players", tWinner: "🏆 Winner: {p}", tRound: "Round {i}", tFinal: "Final", tSemi: "Semi-finals", tQuarter: "Quarter-finals",
      tBye: "bye", tReport: "Enter the score", tSend: "Confirm", tScoreNeed: "Enter two different scores.", tReported: "Score saved ✓", tYou: "you",
      tNeedProfile: "Create your profile (👤 tab) to sign up."
    }
  };
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const T = (c) => (isFr(c) ? TX.fr : TX.en);
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  const AVATARS = ["🦊", "🐼", "🐯", "🦁", "🐸", "🐙", "🦄", "🐺", "🐧", "🦉", "🐝", "🐢", "🐳", "🦖", "👽", "🤖", "👻", "🎃", "🌵", "🍕", "⚽", "🎸", "🚀", "💎"];
  const av = (c, p) => `<span class="gm-av" aria-hidden="true">${c.esc(p.avatar || (p.pseudo || "?").slice(0, 1).toUpperCase())}</span>`;
  const errTxt = (c, err) => {
    const fr = isFr(c), code = err && err.code;
    const m = { BET_PSEUDO: fr ? "Ce pseudo est déjà pris." : "This nickname is taken.", BET_JOIN: fr ? "Crée d'abord ton profil (onglet 👤)." : "Create your profile first (👤 tab).",
      CLOSED: fr ? "C'est fermé." : "It's closed.", FULL: fr ? "C'est complet." : "It's full.", ALREADY_ANSWERED: fr ? "Tu as déjà répondu." : "You already answered.",
      AUTH: fr ? "Seuls les deux joueurs du match peuvent saisir le score." : "Only the two players of the match can enter the score.",
      TEAM: fr ? "Choisis d'abord ton équipe." : "Pick your team first." };
    return m[code] || c.errMsg(err);
  };

  // badges : [clé, emoji, nom FR, nom EN, condition FR, condition EN, test]
  const BADGES = [
    ["first", "🎯", "Premier prono", "First prediction", "jouer un pronostic", "make a prediction", (s) => s.bets_played >= 1],
    ["seer", "🔮", "Voyant", "Seer", "10 bonnes réponses", "10 right answers", (s) => s.bets_good >= 10],
    ["oracle", "🧿", "Oracle", "Oracle", "50 bonnes réponses", "50 right answers", (s) => s.bets_good >= 50],
    ["bold", "🦅", "Audacieux", "Daring", "trouver une réponse que peu ont trouvée", "find an answer few found", (s) => s.bets_rare >= 1],
    ["streak", "🔥", "En série", "On a roll", "3 bonnes réponses d'affilée", "3 right answers in a row", (s) => s.bets_streak >= 1],
    ["wolf", "🐺", "Flair de loup", "Wolf instinct", "trouver 3 rôles au Loup Garou", "guess 3 Werewolf roles", (s) => s.roles_good >= 3],
    ["multi", "📺", "Téléphage", "TV addict", "jouer dans 3 ligues", "play in 3 leagues", (s) => s.leagues >= 3],
    ["quiz", "🎤", "Quizzeur", "Quizzer", "jouer 3 quiz", "play 3 quizzes", (s) => s.quiz_played >= 3],
    ["brain", "🧠", "Cerveau", "Brainiac", "gagner un quiz", "win a quiz", (s) => s.quiz_wins >= 1],
    ["podium", "🥉", "Habitué du podium", "Podium regular", "3 podiums au quiz", "3 quiz podiums", (s) => s.quiz_podiums >= 3],
    ["fighter", "⚔️", "Compétiteur", "Competitor", "jouer un tournoi", "play a tournament", (s) => s.tourn_played >= 1],
    ["champ", "🥇", "Champion", "Champion", "gagner un tournoi", "win a tournament", (s) => s.tourn_wins >= 1],
    ["top3", "🏅", "Top 3 de l'année", "Yearly top 3", "être dans le top 3 de l'année", "be in the yearly top 3", (s) => s.year_rank && s.year_rank <= 3],
    ["king", "👑", "Roi de la résidence", "Residence king", "1ᵉʳ du classement de l'année", "#1 of the yearly ranking", (s) => s.year_rank === 1]
  ];

  let tab = "annee", quizTimer = 0, quizState = null, quizSent = {}, year = null, period = "year", month = new Date().getMonth() + 1, myTeam = "";
  const views = ["annee", "defi", "quiz", "tournois", "podium", "profil"];

  async function render(c, sub) {
    tab = views.includes(sub) ? sub : tab;
    const L = T(c), root = c.$("#gamesRoot");
    clearInterval(quizTimer);
    root.innerHTML = `<nav class="cine-tabs" role="tablist">${views.map((k) => `<button type="button" role="tab" class="cine-tab ${tab === k ? "is-on" : ""}" aria-selected="${tab === k}" data-gtab="${k}">${c.esc(L.tabs[k])}</button>`).join("")}</nav>
      <p class="card-meta gm-more">🎯 <a href="#/paris">${isFr(c) ? "Paris & pronos (Loup Garou, LEONE, émissions…)" : "Bets & predictions (Werewolf, LEONE, shows…)"}</a></p><div id="gamesBody"></div>`;
    root.querySelector(".cine-tabs").onclick = (e) => { const b = e.target.closest("[data-gtab]"); if (b && b.dataset.gtab !== tab) { tab = b.dataset.gtab; history.replaceState(null, "", "#/jeux/" + tab); render(c, tab); } };
    const body = c.$("#gamesBody");
    if (!Store.remote) { body.innerHTML = `<p class="notice">${c.esc(L.online)}</p>`; return; }
    if (tab === "profil") return renderProfile(c, body);
    if (tab === "quiz") return renderQuiz(c, body);
    if (tab === "tournois") return renderTourn(c, body);
    if (tab === "defi") return renderDefi(c, body);
    if (tab === "podium") return renderPodium(c, body);
    return renderYear(c, body);
  }

  /* ---------- Profil + badges ---------- */
  function profileForm(c, L, me) {
    const cur = (me && me.avatar) || "";
    return `<form class="panel form gm-prof" id="gmProf" novalidate>
      ${me ? "" : `<h2>${c.esc(L.joinT)}</h2><p class="card-meta">${c.esc(L.joinLead)}</p>`}
      <div class="field"><label for="gm_ps">${c.esc(L.pseudo)}</label><input id="gm_ps" name="pseudo" maxlength="20" autocomplete="nickname" placeholder="${c.esc(L.pseudoPh)}" value="${c.esc(me ? me.pseudo : "")}"><small>${c.esc(L.pseudoHint)}</small></div>
      <fieldset class="gm-avs"><legend>${c.esc(L.avatar)}</legend>${["", ...AVATARS].map((a) => `<label class="gm-avpick"><input type="radio" name="avatar" value="${a}" ${a === cur ? "checked" : ""}><span>${a || "Aa"}</span></label>`).join("")}</fieldset>
      <button class="btn btn-primary" type="submit">${c.esc(me ? L.save : L.go)}</button></form>`;
  }
  function bindProfileForm(c, L, after) {
    const f = c.$("#gmProf"); if (!f) return;
    f.onsubmit = async (e) => {
      e.preventDefault();
      const ps = f.pseudo.value.trim(); if (ps.length < 2) { f.pseudo.focus(); return; }
      if (c.sensitiveOk && !c.sensitiveOk(ps)) return;
      try { await Store.playerSet(ps, (f.querySelector("[name=avatar]:checked") || {}).value || ""); c.toast(L.saved); after(); } catch (err) { c.toast(errTxt(c, err)); }
    };
  }
  async function renderProfile(c, body) {
    const L = T(c), fr = isFr(c);
    let d; try { d = await Store.playerProfile(); } catch (err) { body.innerHTML = `<div class="empty">${c.esc(c.errMsg(err))}</div>`; return; }
    if (!d.me) { body.innerHTML = profileForm(c, L, null); bindProfileForm(c, L, () => renderProfile(c, body)); return; }
    const s = d.stats || {}, y = s.year;
    const stat = (n, l) => `<div class="bt-stat"><strong>${c.esc(String(n))}</strong><span>${c.esc(l)}</span></div>`;
    const rankTxt = s.year_rank ? fill(s.year_rank === 1 ? L.yearRank1 : L.yearRank, { r: s.year_rank, y }) : fill(L.noRank, { y });
    body.innerHTML = `<section class="bt-me gm-me"><div class="bt-me-main">${av(c, d.me)}<div><strong>${c.esc(d.me.pseudo)}</strong><span>${c.esc(rankTxt)}</span>
        <small class="card-meta">${c.esc(fill(L.since, { x: new Date(s.since).toLocaleDateString(c.locale(), { month: "long", year: "numeric" }) }))}</small></div>
        <span class="bt-score">${s.year_points || 0}<small>pts ${y}</small></span></div></section>
      <div class="bt-stats">${stat(s.bets_played || 0, L.st.bets)}${stat(s.bets_good || 0, L.st.good)}${stat(s.bets_points || 0, L.st.pts)}${stat(s.quiz_played || 0, L.st.quiz)}${stat(s.quiz_wins || 0, L.st.qwin)}${stat(s.tourn_played || 0, L.st.tourn)}${stat(s.tourn_wins || 0, L.st.twin)}</div>
      <h2>${c.esc(L.badgesT)}</h2>
      <ul class="gm-badges">${BADGES.map((b) => { const on = b[6](s); return `<li class="gm-badge ${on ? "is-on" : ""}" title="${c.esc(fr ? b[4] : b[5])}"><span class="gm-bico" aria-hidden="true">${on ? b[1] : "🔒"}</span><strong>${c.esc(fr ? b[2] : b[3])}</strong><small>${c.esc(on ? (fr ? b[4] : b[5]) : L.locked + " · " + (fr ? b[4] : b[5]))}</small></li>`; }).join("")}</ul>
      <details class="panel"><summary>✏️ ${c.esc(L.pseudo)} / ${c.esc(L.avatar)}</summary>${profileForm(c, L, d.me)}</details>`;
    bindProfileForm(c, L, () => renderProfile(c, body));
  }

  /* ---------- Classement de l'année ---------- */
  async function renderYear(c, body) {
    const L = T(c), now = new Date().getFullYear();
    year = year || now;
    let d; try { d = await Store.gamesBoard(year, period === "month" ? month : null); } catch (err) { body.innerHTML = `<div class="empty">${c.esc(c.errMsg(err))}</div>`; return; }
    const b = d.board || [];
    const medal = (r) => (r === 1 ? "🥇" : r === 2 ? "🥈" : r === 3 ? "🥉" : r);
    body.innerHTML = `<div class="gm-yearbar"><div class="cine-viewsw">${[["year", L.pYear], ["month", L.pMonth]].map(([k, l]) => `<button type="button" class="cine-tab ${period === k ? "is-on" : ""}" data-gper="${k}">${c.esc(l)}</button>`).join("")}</div>
        <div class="cine-viewsw">${[now - 1, now].map((y) => `<button type="button" class="cine-tab ${year === y ? "is-on" : ""}" data-gyear="${y}">${y}</button>`).join("")}</div>
        ${period === "month" ? `<select id="gmMonth" aria-label="${c.esc(L.pMonth)}">${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${month === i + 1 ? "selected" : ""}>${c.esc(new Date(2000, i, 1).toLocaleDateString(c.locale(), { month: "long" }))}</option>`).join("")}</select>` : ""}</div>
      <p class="card-meta">${c.esc(period === "month" ? L.monthLead : L.yearLead)}</p>
      ${b.length ? `<div class="gm-podium">${b.slice(0, 3).map((p) => `<div class="gm-pod is-${p.rank}">${av(c, p)}<strong>${c.esc(p.pseudo)}</strong><span>${medal(p.rank)} ${p.total} pts</span></div>`).join("")}</div>
      <table class="gm-table"><thead><tr><th>#</th><th></th><th>${c.esc(L.cols.bets)}</th><th>${c.esc(L.cols.quiz)}</th><th>${c.esc(L.cols.tourn)}</th><th>${c.esc(L.cols.defi)}</th><th>${c.esc(L.cols.total)}</th></tr></thead>
        <tbody>${b.map((p) => `<tr class="${p.me ? "is-me" : ""}"><td>${medal(p.rank)}</td><td class="gm-who">${av(c, p)} ${c.esc(p.pseudo)}</td><td>${p.bets}</td><td>${p.quiz}</td><td>${p.tourn}</td><td>${p.defi || 0}</td><td><strong>${p.total}</strong></td></tr>`).join("")}</tbody></table>`
      : `<div class="empty">🏆 ${c.esc(L.noBoard)}</div>`}`;
    body.onclick = (e) => {
      const y = e.target.closest("[data-gyear]"), p = e.target.closest("[data-gper]");
      if (y) { year = Number(y.dataset.gyear); renderYear(c, body); }
      if (p) { period = p.dataset.gper; renderYear(c, body); }
    };
    const ms = c.$("#gmMonth"); if (ms) ms.onchange = () => { month = Number(ms.value); renderYear(c, body); };
  }

  /* ---------- Défi de la semaine ---------- */
  async function renderDefi(c, body) {
    const L = T(c), fr = isFr(c);
    let d; try { d = await Store.challengeCurrent(); } catch (err) { body.innerHTML = `<div class="empty">${c.esc(c.errMsg(err))}</div>`; return; }
    const cur = d.current, last = d.last;
    const qOf = (x) => (fr || !x.q_en ? x.q : x.q_en);
    const curHTML = cur ? `<section class="panel gm-defi"><h2>${c.esc(qOf(cur))}</h2>
        <p class="card-meta">${c.esc(fill(L.dCloses, { x: new Date(cur.closes).toLocaleString(c.locale(), { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) }))} · ${c.esc(fill(L.dCount, { n: cur.count }))} · ${c.esc(fill(L.dPts, { p: cur.points }))}</p>
        <div class="gm-qopts">${cur.opts.map((o, i) => `<button type="button" class="gm-qopt q${i} ${cur.mine === i ? "is-picked" : ""}" data-dopt="${i}" aria-pressed="${cur.mine === i}"><b>${LETTERS[i]}</b><span>${c.esc(o)}</span></button>`).join("")}</div></section>`
      : `<div class="empty">📆 ${c.esc(L.dNone)}</div>`;
    const lastHTML = last ? `<section class="panel"><h3>${c.esc(L.dLast)}</h3><p><strong>${c.esc(qOf(last))}</strong></p>
        <ul class="gm-dres">${last.opts.map((o, i) => `<li class="${i === last.answer ? "is-right" : ""}">${LETTERS[i]}. ${c.esc(o)} <em>${(last.counts || {})[i] || 0}</em></li>`).join("")}</ul>
        <p class="gm-qmsg ${last.mine === last.answer ? "is-ok" : ""}">${c.esc(last.mine == null ? L.dNoAns : last.mine === last.answer ? fill(L.dRight, { p: last.points }) : fill(L.dWrong, { a: last.opts[last.answer] }))}</p></section>` : "";
    body.innerHTML = `<p class="card-meta">${c.esc(L.dLead)}</p>${curHTML}${lastHTML}`;
    body.onclick = async (e) => {
      const b = e.target.closest("[data-dopt]"); if (!b || !cur) return;
      try { await Store.challengeAnswer(cur.id, Number(b.dataset.dopt)); c.toast(L.dSaved); renderDefi(c, body); }
      catch (err) {
        if (err && err.code === "BET_JOIN") { body.insertAdjacentHTML("afterbegin", `<p class="notice">${c.esc(L.qNeedProfile)}</p>${profileForm(c, L, null)}`); bindProfileForm(c, L, () => renderDefi(c, body)); return; }
        c.toast(errTxt(c, err));
      }
    };
  }

  /* ---------- Podium (à projeter) ---------- */
  async function renderPodium(c, body) {
    const L = T(c), now = new Date().getFullYear();
    year = year || now;
    let d; try { d = await Store.gamesBoard(year, period === "month" ? month : null); } catch (err) { body.innerHTML = `<div class="empty">${c.esc(c.errMsg(err))}</div>`; return; }
    const top = (d.board || []).slice(0, 3);
    const label = period === "month" ? new Date(year, month - 1, 1).toLocaleDateString(c.locale(), { month: "long", year: "numeric" }) : String(year);
    const order = [top[1], top[0], top[2]].filter(Boolean);
    body.innerHTML = `<div class="gm-yearbar"><div class="cine-viewsw">${[["year", L.pYear], ["month", L.pMonth]].map(([k, l]) => `<button type="button" class="cine-tab ${period === k ? "is-on" : ""}" data-gper="${k}">${c.esc(l)}</button>`).join("")}</div>
        <button type="button" class="btn btn-sm" id="podFull">${c.esc(L.podFull)}</button></div>
      <p class="card-meta">${c.esc(L.podLead)}</p>
      <div class="gm-stage" id="podStage"><h2>🏆 ${c.esc(fill(L.podOf, { x: label }))}</h2>
        ${top.length ? `<div class="gm-steps">${order.map((p) => `<div class="gm-step is-${p.rank}"><div class="gm-step-who">${av(c, p)}<strong>${c.esc(p.pseudo)}</strong><span>${p.total} pts</span></div><div class="gm-step-block">${p.rank === 1 ? "🥇" : p.rank === 2 ? "🥈" : "🥉"}<b>${p.rank}</b></div></div>`).join("")}</div>`
        : `<div class="empty">${c.esc(L.podEmpty)}</div>`}</div>`;
    body.onclick = (e) => {
      const p = e.target.closest("[data-gper]"); if (p) { period = p.dataset.gper; return renderPodium(c, body); }
      if (e.target.closest("#podFull")) { const st = c.$("#podStage"); if (st.requestFullscreen) st.requestFullscreen().catch(() => {}); }
    };
  }

  /* ---------- Quiz en direct ---------- */
  const LETTERS = ["A", "B", "C", "D"];
  async function renderQuiz(c, body) {
    const L = T(c);
    const draw = async () => {
      if (!document.body.contains(body) || body.closest(".view").hidden) { clearInterval(quizTimer); return; }
      let d; try { d = await Store.quizLive(); } catch (err) { body.innerHTML = `<div class="empty">${c.esc(c.errMsg(err))}</div>`; return; }
      quizState = { d, at: Date.now() };
      paint(c, L, body);
    };
    clearInterval(quizTimer);
    await draw();
    quizTimer = setInterval(draw, 1500);
  }
  function paint(c, L, body) {
    const { d } = quizState, z = d.quiz;
    const board = (d.board || []).slice(0, 10);
    const boardHTML = board.length ? `<h3>${c.esc(L.qBoard)}</h3><ol class="gm-qboard">${board.map((p) => `<li class="${p.me ? "is-me" : ""}"><span>${p.rank}</span>${av(c, p)}<strong>${c.esc(p.pseudo)}</strong><em>${p.points}</em></li>`).join("")}</ol>` : "";
    if (!z) { body.innerHTML = `<div class="empty">🧠 ${c.esc(L.qNone)}</div>`; return; }
    if (!d.me) {
      if (body.querySelector("#gmProf") && body.contains(document.activeElement)) return; // ne pas effacer la saisie
      body.innerHTML = `<h2>🧠 ${c.esc(z.title)}</h2><p class="notice">${c.esc(L.qNeedProfile)}</p>${profileForm(c, L, null)}${boardHTML}`;
      bindProfileForm(c, L, () => renderQuiz(c, body)); return;
    }
    let main = "";
    const teams = z.teams || [], team = z.my_team || myTeam;
    const teamHTML = teams.length ? (z.my_team ? `<p class="gm-team">👥 ${c.esc(fill(L.teamMine, { t: z.my_team }))}</p>`
      : `<div class="gm-teampick"><p>${c.esc(L.teamPick)}</p><div class="filters">${teams.map((t) => `<button type="button" class="chip ${myTeam === t ? "is-active" : ""}" data-qteam="${c.esc(t)}">${c.esc(t)}</button>`).join("")}</div></div>`) : "";
    const tb = (z.team_board || []).length ? `<h3>${c.esc(L.teamBoard)}</h3><ol class="gm-qboard">${z.team_board.map((t, i) => `<li class="${t.team === team ? "is-me" : ""}"><span>${i + 1}</span><strong>${c.esc(t.team)}</strong><em>${t.avg}</em></li>`).join("")}</ol>` : "";
    if (z.phase === "lobby") main = `<div class="gm-qwait">⏳ ${c.esc(L.qLobby)}</div>`;
    else if (z.phase === "done") main = `<div class="gm-qwait">${c.esc(L.qDone)}</div>`;
    else {
      const q = z.question, key = `${z.id}:${z.current}`, mine = z.mine || null, sent = mine || quizSent[key];
      const remain = Math.max(0, z.remaining_ms - (Date.now() - quizState.at));
      const pct = Math.round((remain / (z.per_q * 1000)) * 100);
      const opts = (q.opts || []).map((o, i) => {
        const cls = z.phase === "reveal" ? (i === z.answer ? "is-right" : (sent && sent.choice === i ? "is-wrong" : "is-dim")) : (sent && sent.choice === i ? "is-picked" : "");
        const n = z.phase === "reveal" && z.counts ? z.counts[i] || 0 : null;
        return `<button type="button" class="gm-qopt q${i} ${cls}" data-qopt="${i}" ${sent || z.phase !== "question" ? "disabled" : ""}><b>${LETTERS[i]}</b><span>${c.esc(o)}</span>${n != null ? `<em>${n}</em>` : ""}</button>`;
      }).join("");
      let msg = "";
      if (z.phase === "question") msg = sent ? L.qSent : "";
      else msg = !mine ? L.qNoAns : mine.ok ? fill(L.qRight, { p: mine.points }) : fill(L.qWrong, { a: q.opts[z.answer] });
      main = `<p class="gm-qof">${c.esc(fill(L.qOf, { i: z.current + 1, n: z.n }))} · ${c.esc(fill(L.qAnswered, { n: z.answered || 0 }))}</p>
        ${z.phase === "question" ? `<div class="gm-qbar"><i style="width:${pct}%"></i></div><p class="gm-qsec">${Math.ceil(remain / 1000)} s</p>` : ""}
        ${q.yt ? `<p class="gm-blind">${c.esc(L.blind)}</p>` : ""}
        <h2 class="gm-qq">${c.esc(isFr(c) || !q.q_en ? q.q : q.q_en)}</h2>
        <div class="gm-qopts">${opts}</div>
        ${msg ? `<p class="gm-qmsg ${z.phase === "reveal" && mine && mine.ok ? "is-ok" : ""}">${c.esc(msg)}</p>` : ""}
        ${z.phase === "reveal" ? `<p class="card-meta">${c.esc(L.qWait)}</p>` : ""}`;
    }
    body.innerHTML = `<div class="gm-quiz"><h2>🧠 ${c.esc(z.title)}</h2>${teamHTML}${main}${tb}${boardHTML}</div>`;
    body.onclick = async (e) => {
      const tm = e.target.closest("[data-qteam]"); if (tm) { myTeam = tm.dataset.qteam; return paint(c, L, body); }
      const b = e.target.closest("[data-qopt]"); if (!b || b.disabled) return;
      if (teams.length && !team) { c.toast(L.teamNeed); return; }
      const key = `${z.id}:${z.current}`, choice = Number(b.dataset.qopt);
      quizSent[key] = { choice };
      paint(c, L, body);
      try { await Store.quizAnswer(z.id, z.current, choice, team || null); }
      catch (err) { delete quizSent[key]; c.toast(err && err.code === "CLOSED" ? L.qTooLate : errTxt(c, err)); paint(c, L, body); }
    };
  }

  /* ---------- Tournois ---------- */
  const roundName = (L, i, n) => (i === n - 1 ? L.tFinal : i === n - 2 ? L.tSemi : i === n - 3 ? L.tQuarter : fill(L.tRound, { i: i + 1 }));
  function bracketHTML(c, L, t, editable) {
    const name = {}; (t.players || []).forEach((p) => { name[p.id] = p; });
    const n = t.bracket.length;
    return `<div class="gm-bracket">${t.bracket.map((round, ri) => `<div class="gm-round"><h4>${c.esc(roundName(L, ri, n))}</h4>${round.map((m, mi) => {
      const pa = name[m.a], pb = name[m.b], next = t.bracket[ri + 1] && t.bracket[ri + 1][Math.floor(mi / 2)];
      const canFix = !next || next.sa == null;
      const mineIn = (pa && pa.me) || (pb && pb.me);
      const can = t.status === "live" && m.a && m.b && canFix && (editable || mineIn);
      const row = (p, sc, id) => `<div class="gm-slot ${m.w && m.w === id ? "is-win" : ""} ${p && p.me ? "is-me" : ""}"><span>${p ? c.esc(p.pseudo) + (p.me ? ` <small>(${c.esc(L.tYou)})</small>` : "") : ri === 0 && !id ? `<em>${c.esc(L.tBye)}</em>` : "…"}</span><b>${sc != null ? sc : ""}</b></div>`;
      return `<div class="gm-match">${row(pa, m.sa, m.a)}${row(pb, m.sb, m.b)}
        ${can ? `<form class="gm-score" data-tr="${t.id}" data-r="${ri}" data-m="${mi}"><input type="number" min="0" max="999" name="sa" aria-label="${c.esc(pa.pseudo)}" value="${m.sa != null ? m.sa : ""}"><span>–</span><input type="number" min="0" max="999" name="sb" aria-label="${c.esc(pb.pseudo)}" value="${m.sb != null ? m.sb : ""}"><button class="btn btn-sm" type="submit">${c.esc(m.w ? "✏️" : L.tSend)}</button></form>` : ""}</div>`;
    }).join("")}</div>`).join("")}</div>`;
  }
  function bindScores(c, L, root, again, asAdmin) {
    root.addEventListener("submit", async (e) => {
      const f = e.target.closest(".gm-score"); if (!f) return;
      e.preventDefault();
      const sa = f.sa.value, sb = f.sb.value;
      if (sa === "" || sb === "" || Number(sa) === Number(sb)) { c.toast(L.tScoreNeed); return; }
      try { await Store.tournamentReport(f.dataset.tr, Number(f.dataset.r), Number(f.dataset.m), sa, sb, asAdmin); c.toast(L.tReported); again(); } catch (err) { c.toast(errTxt(c, err)); }
    });
  }
  async function renderTourn(c, body) {
    const L = T(c);
    let list; try { list = await Store.tournamentsPublic(); } catch (err) { body.innerHTML = `<div class="empty">${c.esc(c.errMsg(err))}</div>`; return; }
    if (!list.length) { body.innerHTML = `<div class="empty">🥊 ${c.esc(L.tNone)}</div>`; return; }
    body.innerHTML = list.map((t) => {
      const me = (t.players || []).find((p) => p.me);
      const final = t.bracket.length ? t.bracket[t.bracket.length - 1][0] : null;
      const winner = final && final.w ? (t.players.find((p) => p.id === final.w) || {}).pseudo : "";
      return `<section class="panel gm-tourn"><h2>${c.esc(t.emoji)} ${c.esc(t.title)}</h2>
        <p class="card-meta">${t.game ? c.esc(t.game) + " · " : ""}<span class="tag">${c.esc(t.status === "signup" ? L.tSignup : t.status === "live" ? L.tLive : L.tDone)}</span> · ${c.esc(fill(L.tPlayers, { n: t.players.length, m: t.max }))}</p>
        ${winner ? `<p class="gm-winner">${c.esc(fill(L.tWinner, { p: winner }))}</p>` : ""}
        ${t.status === "signup" ? `<p class="gm-plist">${t.players.map((p) => `<span class="chip ${p.me ? "is-active" : ""}">${c.esc(p.pseudo)}</span>`).join("")}</p>
          <button class="btn ${me ? "" : "btn-primary"}" data-tjoin="${t.id}" data-on="${me ? 0 : 1}">${c.esc(me ? L.tLeave : L.tJoin)}</button>` : bracketHTML(c, L, t, false)}
      </section>`;
    }).join("");
    body.onclick = async (e) => {
      const b = e.target.closest("[data-tjoin]"); if (!b) return;
      try { await Store.tournamentJoin(b.dataset.tjoin, b.dataset.on === "1"); c.toast(b.dataset.on === "1" ? L.tJoined : L.tLeft); renderTourn(c, body); }
      catch (err) { c.toast(err && err.code === "BET_JOIN" ? L.tNeedProfile : errTxt(c, err)); }
    };
    if (!body._scoreBound) { body._scoreBound = true; bindScores(c, L, body, () => renderTourn(c, body), false); }
  }

  window.LEONE_GAMES = { render, T, bracketHTML, bindScores, errTxt, LETTERS };
})();
