/* LEONE — Paris & pronos : ligue « Loup Garou » (qui est le loup ?) et ligue « Paris LEONE ».
   L'organisateur programme les paris (ouverture / clôture) et donne la bonne réponse ;
   chaque bonne réponse rapporte les points du pari, les paris ⭐ bonus (facultatifs) en rapportent plus. */
(function () {
  "use strict";
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  const TX = {
    fr: {
      leagues: { lg: "🐺 Loup Garou", leone: "🎯 Paris LEONE" },
      leads: { lg: "Devine qui sont les loups-garous de l'émission, qui sera éliminé… et grimpe au classement !", leone: "Des paris pour s'amuser entre voisins : matchs, défis, soirées… L'organisateur les lance au fil du planning." },
      online: "Les paris demandent la base partagée du site.",
      joinT: "Choisis ton pseudo pour jouer", pseudo: "Pseudo", pseudoPh: "ex. LoupSolitaire", join: "Je joue 🎯", pseudoHint: "Ton pseudo apparaît dans le classement : évite ton nom de famille et ton numéro d'appartement.",
      me: "{p} · {pts} pts", rank: "{r}ᵉ sur {n}", rank1: "1ᵉʳ sur {n}", noRank: "Pas encore classé", good: "{g} bonne(s) réponse(s) sur {n}",
      rename: "Changer de pseudo", leave: "Quitter le jeu", leaveConfirm: "Quitter le jeu ? Ton pseudo et tous tes paris seront effacés.", left: "Tu as quitté le jeu.", joined: "C'est parti, {p} ! 🎯", renamed: "Pseudo changé ✓",
      rulesT: "Comment ça marche ?",
      rules: ["L'organisateur ouvre les paris selon le planning (souvent avant chaque épisode).", "Choisis ta réponse avant la fermeture : tu peux changer d'avis jusqu'à la fin.", "Bonne réponse = les points du pari. Les paris ⭐ bonus sont facultatifs et plus difficiles : ils rapportent plus.", "Le classement se met à jour dès que l'organisateur donne le résultat."],
      open: "🔥 À parier", upcoming: "⏳ Bientôt", results: "📜 Résultats", board: "🏆 Classement",
      noOpen: "Aucun pari ouvert pour l'instant. Reviens bientôt !", noBoard: "Le classement apparaîtra après le premier résultat.",
      pts: "+{n} pts", pt1: "+1 pt", bonus: "⭐ Bonus · facultatif", until: "Paris ouverts jusqu'au {x}", left2: "encore {x}", opensOn: "Ouverture le {x}",
      players: "{n} joueur(s) ont parié", picked: "Pari enregistré ✓", needJoin: "Choisis d'abord ton pseudo 👇",
      waiting: "⏳ Paris fermés · en attente du résultat", won: "✅ Gagné · +{n} pts", lost: "❌ Raté", missed: "Pas de pari", cancelled: "🚫 Pari annulé : aucun point", out: "éliminé·e",
      col: { rank: "#", pseudo: "Joueur", pts: "Points", good: "Bons paris" }, you: "toi",
      err: { BET_PSEUDO: "Ce pseudo est déjà pris : choisis-en un autre.", BET_JOIN: "Choisis d'abord ton pseudo.", CLOSED: "Les paris sont fermés pour cette question.", NOT_STARTED: "Ce pari n'est pas encore ouvert." },
      // organisateur
      aLeague: "Ligue", aCastT: "🐺 Joueurs de l'émission", aCastHelp: "Ils servent de réponses aux paris Loup Garou. Coche « éliminé » au fil des épisodes : ils restent visibles mais barrés.", aSeason: "Saison", aSeasonPh: "ex. Saison 1", aAddPlayer: "＋ Joueur", aOut: "Éliminé", aSaveCast: "Enregistrer les joueurs", aCastSaved: "Joueurs enregistrés ✓",
      aNewT: "➕ Nouveau pari", aEditT: "✏️ Modifier le pari", aTpl: "Modèles", aRound: "Épisode / étape", aRoundPh: "ex. Épisode 3", aTitle: "Question", aDetail: "Précision (facultatif)", aOptions: "Réponses possibles (une par ligne)", aFillCast: "👥 Mettre les joueurs encore en jeu",
      aPoints: "Points", aBonus: "⭐ Pari bonus (facultatif, plus difficile)", aOpens: "Ouverture des paris", aCloses: "Fermeture des paris", aSave: "Enregistrer le pari", aCancelEdit: "Annuler", aSaved: "Pari enregistré ✓", aNeed: "Il faut une question, au moins 2 réponses et une fermeture après l'ouverture.",
      aEpT: "📅 Préparer un épisode", aEpHelp: "Crée d'un coup les paris de l'épisode : ils s'ouvrent maintenant et se ferment au début de la diffusion.", aEpName: "Épisode", aEpAt: "Début de la diffusion", aEpGo: "Créer les paris de l'épisode", aEpDone: "{n} paris créés ✓", aEpNeed: "Indique l'épisode, la date et au moins 2 joueurs.",
      aPlanT: "🗓️ Planning des paris", aToJudge: "⚖️ À trancher", aOpenL: "🔥 Ouverts", aSched: "⏳ Programmés", aDone: "✅ Terminés", aNone: "Aucun pari.",
      aJudgeHelp: "Coche la ou les bonnes réponses (plusieurs possibles, ex. tous les loups), puis valide.", aValidate: "Valider le résultat", aResolved: "Résultat enregistré ✓ Classement mis à jour.", aPickOne: "Coche au moins une bonne réponse.",
      aEdit: "Modifier", aDup: "Dupliquer", aCancelBet: "Annuler le pari", aRestore: "Rétablir", aDel: "Supprimer", aDelConfirm: "Supprimer ce pari et tous les paris des joueurs ?", aReopen: "Corriger le résultat",
      aBets: "{n} pari(s)", aAnswer: "Réponse : {x}",
      tpl: {
        lg: [
          { k: "wolf", label: "🐺 Qui est un loup ?", title: "Qui est un loup-garou ?", points: 3, cast: true },
          { k: "out", label: "🚪 Qui sera éliminé·e ?", title: "Qui sera éliminé·e à la fin de l'épisode ?", points: 2, cast: true },
          { k: "seer", label: "🔮 Qui est la voyante ?", title: "Qui est la voyante ?", points: 4, cast: true, bonus: true },
          { k: "win", label: "⭐ Qui va gagner ?", title: "Qui va gagner la saison ?", points: 10, cast: true, bonus: true },
          { k: "count", label: "⭐ Combien de loups à la fin ?", title: "Combien de loups-garous restera-t-il à la fin de l'épisode ?", points: 5, options: ["0", "1", "2", "3", "4 ou plus"], bonus: true }
        ],
        leone: [
          { k: "yesno", label: "✅ Oui / Non", title: "", points: 1, options: ["Oui", "Non"] },
          { k: "match", label: "⚽ Match", title: "Qui va gagner le match ?", points: 2, options: ["Équipe 1", "Match nul", "Équipe 2"] },
          { k: "free", label: "✍️ Pari libre", title: "", points: 1, options: [] }
        ]
      }
    },
    en: {
      leagues: { lg: "🐺 Werewolf", leone: "🎯 LEONE bets" },
      leads: { lg: "Guess who the werewolves of the show are, who will be eliminated… and climb the leaderboard!", leone: "Fun bets between neighbours: matches, challenges, parties… The organiser opens them along the schedule." },
      online: "Bets need the site's shared database.",
      joinT: "Pick a nickname to play", pseudo: "Nickname", pseudoPh: "e.g. LoneWolf", join: "I'm in 🎯", pseudoHint: "Your nickname shows on the leaderboard: avoid your surname and your apartment number.",
      me: "{p} · {pts} pts", rank: "#{r} of {n}", rank1: "#1 of {n}", noRank: "Not ranked yet", good: "{g} correct out of {n}",
      rename: "Change nickname", leave: "Leave the game", leaveConfirm: "Leave the game? Your nickname and all your bets will be erased.", left: "You left the game.", joined: "Let's go, {p}! 🎯", renamed: "Nickname changed ✓",
      rulesT: "How does it work?",
      rules: ["The organiser opens bets along the schedule (often before each episode).", "Pick your answer before it closes: you can change your mind until then.", "Right answer = the bet's points. ⭐ Bonus bets are optional and harder: they're worth more.", "The leaderboard updates as soon as the organiser gives the result."],
      open: "🔥 Open bets", upcoming: "⏳ Coming soon", results: "📜 Results", board: "🏆 Leaderboard",
      noOpen: "No open bets right now. Come back soon!", noBoard: "The leaderboard appears after the first result.",
      pts: "+{n} pts", pt1: "+1 pt", bonus: "⭐ Bonus · optional", until: "Open until {x}", left2: "{x} left", opensOn: "Opens {x}",
      players: "{n} player(s) bet", picked: "Bet saved ✓", needJoin: "Pick your nickname first 👇",
      waiting: "⏳ Closed · waiting for the result", won: "✅ Won · +{n} pts", lost: "❌ Missed", missed: "No bet", cancelled: "🚫 Bet cancelled: no points", out: "eliminated",
      col: { rank: "#", pseudo: "Player", pts: "Points", good: "Correct" }, you: "you",
      err: { BET_PSEUDO: "This nickname is taken: pick another one.", BET_JOIN: "Pick your nickname first.", CLOSED: "Bets are closed for this question.", NOT_STARTED: "This bet isn't open yet." },
      aLeague: "League", aCastT: "🐺 Players of the show", aCastHelp: "They're the answers of Werewolf bets. Tick “eliminated” as episodes go: they stay visible but crossed out.", aSeason: "Season", aSeasonPh: "e.g. Season 1", aAddPlayer: "＋ Player", aOut: "Eliminated", aSaveCast: "Save players", aCastSaved: "Players saved ✓",
      aNewT: "➕ New bet", aEditT: "✏️ Edit bet", aTpl: "Templates", aRound: "Episode / stage", aRoundPh: "e.g. Episode 3", aTitle: "Question", aDetail: "Details (optional)", aOptions: "Possible answers (one per line)", aFillCast: "👥 Use players still in the game",
      aPoints: "Points", aBonus: "⭐ Bonus bet (optional, harder)", aOpens: "Bets open", aCloses: "Bets close", aSave: "Save bet", aCancelEdit: "Cancel", aSaved: "Bet saved ✓", aNeed: "A question, at least 2 answers and a closing time after opening are needed.",
      aEpT: "📅 Prepare an episode", aEpHelp: "Creates the episode's bets at once: they open now and close when the broadcast starts.", aEpName: "Episode", aEpAt: "Broadcast starts", aEpGo: "Create the episode's bets", aEpDone: "{n} bets created ✓", aEpNeed: "Enter the episode, the date and at least 2 players.",
      aPlanT: "🗓️ Bet schedule", aToJudge: "⚖️ To settle", aOpenL: "🔥 Open", aSched: "⏳ Scheduled", aDone: "✅ Finished", aNone: "No bets.",
      aJudgeHelp: "Tick the right answer(s) (several allowed, e.g. all the wolves), then confirm.", aValidate: "Confirm result", aResolved: "Result saved ✓ Leaderboard updated.", aPickOne: "Tick at least one right answer.",
      aEdit: "Edit", aDup: "Duplicate", aCancelBet: "Cancel bet", aRestore: "Restore", aDel: "Delete", aDelConfirm: "Delete this bet and all players' picks?", aReopen: "Fix the result",
      aBets: "{n} pick(s)", aAnswer: "Answer: {x}",
      tpl: {
        lg: [
          { k: "wolf", label: "🐺 Who is a wolf?", title: "Who is a werewolf?", points: 3, cast: true },
          { k: "out", label: "🚪 Who gets eliminated?", title: "Who will be eliminated at the end of the episode?", points: 2, cast: true },
          { k: "seer", label: "🔮 Who is the seer?", title: "Who is the seer?", points: 4, cast: true, bonus: true },
          { k: "win", label: "⭐ Who will win?", title: "Who will win the season?", points: 10, cast: true, bonus: true },
          { k: "count", label: "⭐ How many wolves at the end?", title: "How many werewolves will be left at the end of the episode?", points: 5, options: ["0", "1", "2", "3", "4 or more"], bonus: true }
        ],
        leone: [
          { k: "yesno", label: "✅ Yes / No", title: "", points: 1, options: ["Yes", "No"] },
          { k: "match", label: "⚽ Match", title: "Who will win the match?", points: 2, options: ["Team 1", "Draw", "Team 2"] },
          { k: "free", label: "✍️ Free bet", title: "", points: 1, options: [] }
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
  let league = (() => { try { return localStorage.getItem("leone.betsLeague") === "leone" ? "leone" : "lg"; } catch (e) { return "lg"; } })();
  const setLeague = (l) => { league = l === "leone" ? "leone" : "lg"; try { localStorage.setItem("leone.betsLeague", league); } catch (e) { /* ignore */ } };

  /* ================= Page résidents ================= */
  async function render(c, sub) {
    if (sub === "lg" || sub === "leone") setLeague(sub);
    const L = T(c), root = c.$("#betsRoot");
    const tabs = `<nav class="cine-tabs" role="tablist">${["lg", "leone"].map((k) => `<button type="button" role="tab" class="cine-tab ${league === k ? "is-on" : ""}" aria-selected="${league === k}" data-league="${k}">${c.esc(L.leagues[k])}</button>`).join("")}</nav>`;
    if (!Store.remote) { root.innerHTML = tabs + `<p class="notice">${c.esc(L.online)}</p>`; bindTabs(c, root); return; }
    let d, set;
    try { [d, set] = await Promise.all([Store.betsPublic(league), Store.betsSettings().catch(() => ({ lgPlayers: [] }))]); }
    catch (err) { root.innerHTML = tabs + `<div class="empty">${c.esc(errTxt(c, err))}</div>`; bindTabs(c, root); return; }
    const outSet = new Set((set.lgPlayers || []).filter((p) => p.out).map((p) => p.name.toLowerCase()));
    const bets = d.bets || [], me = d.me, board = d.board || [];
    const open = bets.filter((b) => b.status === "open").sort((a, b) => a.closes_at.localeCompare(b.closes_at));
    const soon = bets.filter((b) => b.status === "upcoming").sort((a, b) => a.opens_at.localeCompare(b.opens_at));
    const past = bets.filter((b) => ["closed", "resolved", "cancelled"].includes(b.status)).sort((a, b) => b.closes_at.localeCompare(a.closes_at));
    const nPlayers = board.length;
    const rankTxt = me && me.rank ? fill(me.rank === 1 ? L.rank1 : L.rank, { r: me.rank, n: nPlayers }) : L.noRank;
    root.innerHTML = `${tabs}
      <p class="lead-sm">${c.esc(L.leads[league])}${league === "lg" && set.season ? ` <strong>${c.esc(set.season)}</strong>` : ""}</p>
      ${me ? `<section class="bt-me">
          <div class="bt-me-main"><span class="bt-avatar" aria-hidden="true">${c.esc(me.pseudo.slice(0, 1).toUpperCase())}</span>
            <div><strong>${c.esc(me.pseudo)}</strong><span>${c.esc(rankTxt)}${me.played ? ` · ${c.esc(fill(L.good, { g: me.good, n: me.played }))}` : ""}</span></div>
            <span class="bt-score">${me.points}<small>pts</small></span></div>
          <details class="bt-me-more"><summary>⚙️</summary>
            <form class="rg-open" id="btRename" novalidate><input name="pseudo" maxlength="20" value="${c.esc(me.pseudo)}" aria-label="${c.esc(L.pseudo)}"><button class="btn btn-sm" type="submit">${c.esc(L.rename)}</button></form>
            <button class="btn btn-sm btn-danger" type="button" id="btLeave">${c.esc(L.leave)}</button></details>
        </section>`
      : `<form class="panel bt-join" id="btJoin" novalidate><h2>${c.esc(L.joinT)}</h2>
          <div class="rg-open"><input name="pseudo" maxlength="20" placeholder="${c.esc(L.pseudoPh)}" aria-label="${c.esc(L.pseudo)}" autocomplete="nickname"><button class="btn btn-primary" type="submit">${c.esc(L.join)}</button></div>
          <p class="card-meta">${c.esc(L.pseudoHint)}</p></form>`}
      <details class="bt-rules"><summary>❓ ${c.esc(L.rulesT)}</summary><ol>${L.rules.map((r) => `<li>${c.esc(r)}</li>`).join("")}</ol></details>
      <h2 class="bt-h">${c.esc(L.open)} ${open.length ? `<span class="bt-count">${open.length}</span>` : ""}</h2>
      ${open.length ? `<div class="bt-list">${open.map((b) => card(c, L, b, outSet)).join("")}</div>` : `<p class="card-meta">${c.esc(L.noOpen)}</p>`}
      ${soon.length ? `<h2 class="bt-h">${c.esc(L.upcoming)}</h2><ul class="bt-soon">${soon.map((b) => `<li>${b.bonus ? "⭐ " : ""}<strong>${c.esc(b.title)}</strong>${b.round ? ` · ${c.esc(b.round)}` : ""}<span class="card-meta">${c.esc(fill(L.opensOn, { x: fmtDT(c, b.opens_at) }))} · ${c.esc(ptsTxt(L, b.points))}</span></li>`).join("")}</ul>` : ""}
      <h2 class="bt-h">${c.esc(L.board)}</h2>
      ${board.length ? `<table class="bt-board"><thead><tr><th>${c.esc(L.col.rank)}</th><th>${c.esc(L.col.pseudo)}</th><th>${c.esc(L.col.pts)}</th><th>${c.esc(L.col.good)}</th></tr></thead>
        <tbody>${board.map((r) => `<tr class="${r.me ? "is-me" : ""}"><td>${r.rank <= 3 ? ["🥇", "🥈", "🥉"][r.rank - 1] : r.rank}</td><td>${c.esc(r.pseudo)}${r.me ? ` <small>(${c.esc(L.you)})</small>` : ""}</td><td><strong>${r.points}</strong></td><td>${r.good}/${r.played}</td></tr>`).join("")}</tbody></table>`
        : `<p class="card-meta">${c.esc(L.noBoard)}</p>`}
      ${past.length ? `<h2 class="bt-h">${c.esc(L.results)}</h2><div class="bt-list">${past.map((b) => card(c, L, b, outSet)).join("")}</div>` : ""}`;
    bindTabs(c, root);
    const again = () => render(c);
    const join = c.$("#btJoin");
    if (join) join.onsubmit = async (e) => {
      e.preventDefault(); const p = join.pseudo.value.trim(); if (p.length < 2) { join.pseudo.focus(); return; }
      if (c.sensitiveOk && !c.sensitiveOk(p)) return;
      try { await Store.betsJoin(p); c.toast(fill(L.joined, { p })); again(); } catch (err) { c.toast(errTxt(c, err)); }
    };
    const ren = c.$("#btRename");
    if (ren) ren.onsubmit = async (e) => {
      e.preventDefault(); const p = ren.pseudo.value.trim(); if (p.length < 2) return;
      try { await Store.betsJoin(p); c.toast(L.renamed); again(); } catch (err) { c.toast(errTxt(c, err)); }
    };
    const lv = c.$("#btLeave");
    if (lv) lv.onclick = async () => { if (!confirm(L.leaveConfirm)) return; try { await Store.betsLeave(); c.toast(L.left); again(); } catch (err) { c.toast(errTxt(c, err)); } };
    root.querySelectorAll("[data-pick]").forEach((btn) => {
      btn.onclick = async () => {
        if (!me) { c.toast(L.needJoin); const f = c.$("#btJoin"); if (f) { f.scrollIntoView({ behavior: "smooth", block: "center" }); f.pseudo.focus(); } return; }
        try { await Store.betsPick(btn.dataset.pick, btn.dataset.choice); c.toast(L.picked); again(); } catch (err) { c.toast(errTxt(c, err)); }
      };
    });
  }
  function bindTabs(c, root) {
    const nav = root.querySelector(".cine-tabs");
    if (nav) nav.onclick = (e) => { const b = e.target.closest("[data-league]"); if (b && b.dataset.league !== league) { setLeague(b.dataset.league); history.replaceState(null, "", "#/paris/" + league); render(c); } };
  }
  function card(c, L, b, outSet) {
    const opts = b.options || [], ans = b.answers || [], counts = b.counts || null;
    const total = counts ? Object.values(counts).reduce((n, x) => n + x, 0) : 0;
    const isOpen = b.status === "open";
    let foot;
    if (b.status === "open") foot = `⏳ ${c.esc(fill(L.until, { x: fmtDT(c, b.closes_at) }))} · ${c.esc(fill(L.left2, { x: leftTxt(new Date(b.closes_at) - Date.now()) }))}${b.total ? ` · ${c.esc(fill(L.players, { n: b.total }))}` : ""}`;
    else if (b.status === "closed") foot = c.esc(L.waiting);
    else if (b.status === "cancelled") foot = c.esc(L.cancelled);
    else foot = b.mine == null ? c.esc(L.missed) : ans.includes(b.mine) ? `<strong class="bt-won">${c.esc(fill(L.won, { n: b.points }))}</strong>` : `<strong class="bt-lost">${c.esc(L.lost)}</strong>`;
    return `<article class="bt-card ${b.bonus ? "is-bonus" : ""} is-${c.esc(b.status)}">
      <div class="bt-head">${b.round ? `<span class="bt-round">${c.esc(b.round)}</span>` : ""}<span class="bt-pts">${c.esc(ptsTxt(L, b.points))}</span>${b.bonus ? `<span class="bt-bonus">${c.esc(L.bonus)}</span>` : ""}</div>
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

  /* ================= Organiser ================= */
  let editing = null;
  async function renderAdmin(c, tabs) {
    const L = T(c), root = c.$("#adminRoot");
    if (!Store.remote) { root.innerHTML = `${tabs}<p class="notice">${c.esc(L.online)}</p>`; return; }
    const [list, counts, set, pub] = await Promise.all([Store.betsAdminList(league), Store.betsAdminCounts().catch(() => ({})), Store.betsSettings(), Store.betsPublic(league).catch(() => ({ board: [] }))]);
    const now = Date.now();
    const st = (b) => (b.cancelled ? "cancelled" : b.answers ? "resolved" : now < new Date(b.opens_at) ? "upcoming" : now >= new Date(b.closes_at) ? "closed" : "open");
    const groups = { closed: [], open: [], upcoming: [], done: [] };
    list.forEach((b) => { const s = st(b); (s === "resolved" || s === "cancelled" ? groups.done : groups[s]).push(b); });
    groups.open.sort((a, b) => a.closes_at.localeCompare(b.closes_at)); groups.upcoming.sort((a, b) => a.opens_at.localeCompare(b.opens_at));
    const cast = set.lgPlayers || [];
    const e = editing && editing.league === league ? editing : null;
    const tpls = L.tpl[league];
    const d1 = new Date(); d1.setDate(d1.getDate() + 1); d1.setHours(21, 0, 0, 0);
    root.innerHTML = `${tabs}
      <div class="bt-admin">
        <nav class="cine-tabs">${["lg", "leone"].map((k) => `<button type="button" class="cine-tab ${league === k ? "is-on" : ""}" data-aleague="${k}">${c.esc(L.leagues[k])}</button>`).join("")}
          <a class="btn btn-sm" href="#/paris/${league}" target="_blank" rel="noopener">👁️ ${isFr(c) ? "Voir la page" : "View page"}</a></nav>

        ${league === "lg" ? `<section class="panel"><h2>${c.esc(L.aCastT)}</h2><p class="card-meta">${c.esc(L.aCastHelp)}</p>
          <div class="field"><label for="bt_season">${c.esc(L.aSeason)}</label><input type="text" id="bt_season" maxlength="60" value="${c.esc(set.season || "")}" placeholder="${c.esc(L.aSeasonPh)}"></div>
          <div class="bt-cast" id="btCast">${cast.map((p) => castRow(c, L, p)).join("")}</div>
          <div class="btn-row"><button class="btn btn-sm" type="button" id="btAddP">${c.esc(L.aAddPlayer)}</button><button class="btn btn-sm btn-primary" type="button" id="btSaveCast">${c.esc(L.aSaveCast)}</button></div>
        </section>

        <section class="panel"><h2>${c.esc(L.aEpT)}</h2><p class="card-meta">${c.esc(L.aEpHelp)}</p>
          <form class="form" id="btEp" novalidate>
            <div class="row"><div class="field"><label for="ep_name">${c.esc(L.aEpName)}</label><input type="text" id="ep_name" maxlength="60" placeholder="${c.esc(L.aRoundPh)}"></div>
              <div class="field"><label for="ep_at">${c.esc(L.aEpAt)}</label><input type="datetime-local" id="ep_at" value="${toLocalInput(d1)}"></div></div>
            <div class="bt-tplpick">${tpls.map((t) => `<label class="check"><input type="checkbox" data-eptpl="${t.k}" ${t.k === "wolf" || t.k === "out" ? "checked" : ""}><span>${c.esc(t.label)} · ${c.esc(ptsTxt(L, t.points))}</span></label>`).join("")}</div>
            <div class="btn-row"><button class="btn btn-primary" type="submit">${c.esc(L.aEpGo)}</button></div>
          </form></section>` : ""}

        <section class="panel" id="btFormBox"><h2>${c.esc(e && e.id ? L.aEditT : L.aNewT)}</h2>
          <p class="bt-tpls"><span class="card-meta">${c.esc(L.aTpl)} :</span> ${tpls.map((t) => `<button type="button" class="chip" data-tpl="${t.k}">${c.esc(t.label)}</button>`).join("")}</p>
          <form class="form" id="btForm" novalidate>
            <div class="row"><div class="field"><label for="bf_round">${c.esc(L.aRound)}</label><input type="text" id="bf_round" maxlength="60" value="${c.esc(e ? e.round : "")}" placeholder="${c.esc(L.aRoundPh)}"></div>
              <div class="field"><label for="bf_points">${c.esc(L.aPoints)}</label><input type="number" id="bf_points" min="1" max="50" value="${e ? e.points : 1}"></div></div>
            <div class="field"><label for="bf_title">${c.esc(L.aTitle)}</label><input type="text" id="bf_title" maxlength="140" value="${c.esc(e ? e.title : "")}"></div>
            <div class="field"><label for="bf_detail">${c.esc(L.aDetail)}</label><input type="text" id="bf_detail" maxlength="400" value="${c.esc(e ? e.detail : "")}"></div>
            <div class="field"><label for="bf_opts">${c.esc(L.aOptions)}</label><textarea id="bf_opts" rows="5">${c.esc(e ? (e.options || []).join("\n") : "")}</textarea>
              ${league === "lg" ? `<button type="button" class="btn btn-sm" id="bfCast">${c.esc(L.aFillCast)}</button>` : ""}</div>
            <label class="check"><input type="checkbox" id="bf_bonus" ${e && e.bonus ? "checked" : ""}><span>${c.esc(L.aBonus)}</span></label>
            <div class="row"><div class="field"><label for="bf_opens">${c.esc(L.aOpens)}</label><input type="datetime-local" id="bf_opens" value="${toLocalInput(e && e.opens_at ? e.opens_at : new Date())}"></div>
              <div class="field"><label for="bf_closes">${c.esc(L.aCloses)}</label><input type="datetime-local" id="bf_closes" value="${toLocalInput(e && e.closes_at ? e.closes_at : d1)}"></div></div>
            <div class="btn-row"><button class="btn btn-primary" type="submit">${c.esc(L.aSave)}</button>${e ? `<button class="btn" type="button" id="bfCancel">${c.esc(L.aCancelEdit)}</button>` : ""}</div>
          </form></section>

        <section class="panel"><h2>${c.esc(L.aPlanT)}</h2>
          ${groups.closed.length ? `<h3>${c.esc(L.aToJudge)} <span class="bt-count">${groups.closed.length}</span></h3><p class="card-meta">${c.esc(L.aJudgeHelp)}</p>${groups.closed.map((b) => adminRow(c, L, b, counts[b.id], true)).join("")}` : ""}
          <h3>${c.esc(L.aOpenL)}</h3>${groups.open.length ? groups.open.map((b) => adminRow(c, L, b, counts[b.id])).join("") : `<p class="card-meta">${c.esc(L.aNone)}</p>`}
          <h3>${c.esc(L.aSched)}</h3>${groups.upcoming.length ? groups.upcoming.map((b) => adminRow(c, L, b, counts[b.id])).join("") : `<p class="card-meta">${c.esc(L.aNone)}</p>`}
          <details><summary><h3 class="bt-inline">${c.esc(L.aDone)} (${groups.done.length})</h3></summary>${groups.done.map((b) => adminRow(c, L, b, counts[b.id], false, true)).join("")}</details>
        </section>

        <section class="panel"><h2>${c.esc(L.board)}</h2>
          ${(pub.board || []).length ? `<table class="bt-board"><tbody>${pub.board.map((r) => `<tr><td>${r.rank}</td><td>${c.esc(r.pseudo)}</td><td><strong>${r.points}</strong></td><td>${r.good}/${r.played}</td></tr>`).join("")}</tbody></table>` : `<p class="card-meta">${c.esc(L.noBoard)}</p>`}
        </section>
      </div>`;
    bindAdmin(c, L, tabs, list, cast, tpls);
  }
  function castRow(c, L, p) {
    return `<div class="bt-castrow"><input type="text" class="bt-cname" maxlength="40" value="${c.esc(p.name || "")}" aria-label="Nom"><label class="check"><input type="checkbox" class="bt-cout" ${p.out ? "checked" : ""}><span>${c.esc(L.aOut)}</span></label><button type="button" class="btn btn-sm btn-danger" data-cdel>✕</button></div>`;
  }
  function adminRow(c, L, b, cnt, judge, done) {
    const by = (cnt && cnt.by) || {}, total = (cnt && cnt.total) || 0;
    const ans = b.answers || [];
    return `<div class="bt-arow ${b.cancelled ? "is-dim" : ""}" data-bid="${c.esc(b.id)}">
      <div class="bt-arow-h"><div><strong>${b.bonus ? "⭐ " : ""}${c.esc(b.title)}</strong>${b.round ? ` <span class="bt-round">${c.esc(b.round)}</span>` : ""} <span class="bt-pts">${c.esc(ptsTxt(L, b.points))}</span>
        <div class="card-meta">${c.esc(fmtDT(c, b.opens_at))} → ${c.esc(fmtDT(c, b.closes_at))} · ${c.esc(fill(L.aBets, { n: total }))}${ans.length ? ` · ${c.esc(fill(L.aAnswer, { x: ans.map((i) => b.options[i]).join(", ") }))}` : ""}${b.cancelled ? ` · ${c.esc(L.cancelled)}` : ""}</div></div>
        <div class="admin-actions"><button class="btn btn-sm" data-bedit>${c.esc(L.aEdit)}</button><button class="btn btn-sm" data-bdup>${c.esc(L.aDup)}</button>
          ${done && ans.length ? `<button class="btn btn-sm" data-breopen>${c.esc(L.aReopen)}</button>` : ""}
          <button class="btn btn-sm" data-bcancel="${b.cancelled ? "0" : "1"}">${c.esc(b.cancelled ? L.aRestore : L.aCancelBet)}</button><button class="btn btn-sm btn-danger" data-bdel>${c.esc(L.aDel)}</button></div></div>
      ${judge ? `<div class="bt-judge">${b.options.map((o, i) => `<label class="check"><input type="checkbox" data-ans="${i}"><span>${c.esc(o)} <small>(${by[i] || 0})</small></span></label>`).join("")}
        <button class="btn btn-sm btn-primary" data-bjudge>${c.esc(L.aValidate)}</button></div>` : `<div class="bt-mini">${b.options.map((o, i) => `<span class="${ans.includes(i) ? "is-right" : ""}">${c.esc(o)} · ${by[i] || 0}</span>`).join("")}</div>`}
    </div>`;
  }
  function bindAdmin(c, L, tabs, list, cast, tpls) {
    const root = c.$("#adminRoot");
    const again = () => renderAdmin(c, tabs);
    const find = (el) => list.find((b) => b.id === el.closest("[data-bid]").dataset.bid);
    const inCast = () => [...document.querySelectorAll(".bt-castrow")].map((r) => ({ name: r.querySelector(".bt-cname").value.trim(), out: r.querySelector(".bt-cout").checked })).filter((p) => p.name);
    const alive = () => (document.querySelector(".bt-castrow") ? inCast() : cast).filter((p) => !p.out).map((p) => p.name);
    root.onclick = async (ev) => {
      const t = ev.target;
      const lg = t.closest("[data-aleague]");
      if (lg) { setLeague(lg.dataset.aleague); editing = null; return again(); }
      const tp = t.closest("[data-tpl]");
      if (tp) {
        const x = tpls.find((k) => k.k === tp.dataset.tpl);
        c.$("#bf_title").value = x.title; c.$("#bf_points").value = x.points; c.$("#bf_bonus").checked = !!x.bonus;
        c.$("#bf_opts").value = (x.cast ? alive() : x.options || []).join("\n");
        c.$("#bf_title").focus(); return;
      }
      if (t.closest("#bfCast")) { c.$("#bf_opts").value = alive().join("\n"); return; }
      if (t.closest("#bfCancel")) { editing = null; return again(); }
      if (t.closest("#btAddP")) { c.$("#btCast").insertAdjacentHTML("beforeend", castRow(c, L, { name: "", out: false })); c.$("#btCast .bt-castrow:last-child .bt-cname").focus(); return; }
      if (t.closest("[data-cdel]")) { t.closest(".bt-castrow").remove(); return; }
      try {
        if (t.closest("#btSaveCast")) { await Store.betsSaveSettings({ season: c.$("#bt_season").value, lgPlayers: inCast() }); c.toast(L.aCastSaved); return again(); }
        if (t.closest("[data-bedit]")) { editing = { ...find(t) }; again(); setTimeout(() => c.$("#btFormBox").scrollIntoView({ behavior: "smooth" }), 50); return; }
        if (t.closest("[data-bdup]")) { const b = find(t); editing = { ...b, id: null, answers: null }; again(); setTimeout(() => c.$("#btFormBox").scrollIntoView({ behavior: "smooth" }), 50); return; }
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
      const b = { id: editing && editing.id, league, round: c.$("#bf_round").value.trim(), title: c.$("#bf_title").value.trim(), detail: c.$("#bf_detail").value.trim(), options: opts,
        points: c.$("#bf_points").value, bonus: c.$("#bf_bonus").checked, opensAt: o ? new Date(o).toISOString() : new Date().toISOString(), closesAt: z ? new Date(z).toISOString() : "" };
      if (b.title.length < 3 || opts.length < 2 || !b.closesAt || new Date(b.closesAt) <= new Date(b.opensAt)) { c.toast(L.aNeed); return; }
      try { await Store.betsSave(b); editing = null; c.toast(L.aSaved); again(); } catch (err) { c.toast(errTxt(c, err)); }
    };
    const ep = c.$("#btEp");
    if (ep) ep.onsubmit = async (ev) => {
      ev.preventDefault();
      const name = c.$("#ep_name").value.trim(), at = c.$("#ep_at").value, players = alive();
      const chosen = [...ep.querySelectorAll("[data-eptpl]:checked")].map((x) => tpls.find((k) => k.k === x.dataset.eptpl));
      if (!name || !at || !chosen.length || (chosen.some((x) => x.cast) && players.length < 2) || new Date(at) <= new Date()) { c.toast(L.aEpNeed); return; }
      try {
        for (const x of chosen) await Store.betsSave({ league: "lg", round: name, title: x.title, points: x.points, bonus: !!x.bonus, options: x.cast ? players : x.options, opensAt: new Date().toISOString(), closesAt: new Date(at).toISOString() });
        c.toast(fill(L.aEpDone, { n: chosen.length })); again();
      } catch (err) { c.toast(errTxt(c, err)); }
    };
  }

  window.LEONE_BETS = { render, renderAdmin };
})();
