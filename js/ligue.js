/* LEONE — 🏓 Ligue & défis : classements Elo (ping-pong, baby-foot, Mario Kart…), 👟 défi de pas de la résidence
   et 📚 ludothèque (jeux de société, liste modifiable par les organisateurs). Lien : #/ligue, #/ligue/pas, #/ligue/ludo. */
(function () {
  "use strict";
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const GAMES = [["pingpong", "🏓", "Ping-pong", "Ping-pong"], ["babyfoot", "⚽", "Baby-foot", "Table football"], ["billard", "🎱", "Billard", "Pool"],
    ["mariokart", "🏎️", "Mario Kart", "Mario Kart"], ["fifa", "🎮", "FIFA / EA FC", "FIFA / EA FC"], ["smash", "👊", "Smash Bros", "Smash Bros"],
    ["echecs", "♟️", "Échecs", "Chess"], ["flechettes", "🎯", "Fléchettes", "Darts"]];
  const TX = {
    fr: {
      title: "Ligue & défis", lead: "Classements de la résidence, défi de pas et jeux de société.",
      tabs: { elo: "🏓 Classements", pas: "👟 Défi de pas", ludo: "📚 Ludothèque" },
      rank: "Classement", pts: "pts", wl: "{w} V · {l} D", none: "Pas encore de match : enregistre le premier !",
      addT: "➕ Enregistrer un match", pa: "Joueur·se A (pseudo)", pb: "Joueur·se B (pseudo)", score: "Score (facultatif, ex. 11-7)",
      aWin: "A gagne", bWin: "B gagne", draw: "Match nul", saved: "Match enregistré ✓", undo: "Annuler", last: "Derniers matchs",
      same: "Il faut deux pseudos différents.", eloHint: "Classement Elo : battre quelqu'un de mieux classé rapporte plus de points. Tout le monde part de 1000.",
      stT: "👟 Défi de pas de la semaine", stLead: "Ajoute tes pas du jour (lus sur ton téléphone ou ta montre) : on additionne ceux de toute la résidence !",
      stGoal: "Objectif de la semaine", stTotal: "{x} pas cette semaine · {n} participant(s)", stToday: "Mes pas aujourd'hui", stName: "Pseudo (facultatif, pour le top 10)",
      stSave: "Enregistrer", stSaved: "Pas enregistrés ✓", stMine: "Ma semaine : {x} pas", stTop: "🏅 Top 10 de la semaine", stLast: "Semaine dernière : {x} pas",
      stKm: "≈ {x} km parcourus ensemble",
      luT: "📚 Ludothèque", luLead: "Les jeux de société de la résidence. Demande à la personne indiquée pour en emprunter un.", luPlayers: "Joueurs", luAll: "Tous",
      luRule: "Règle", luNone: "La liste est vide pour l'instant.", luAdm: "⚙️ Organisateurs : modifier la liste",
      luHint: "Le plus simple : ouvre un jeu dans Règles de jeux et touche « On l'a à la résidence ». Ou à la main, une ligne par jeu : emoji | nom | joueurs (ex. 2-6) | durée (ex. 30 min) | où / chez qui (pseudo, jamais d'appartement)", save: "Enregistrer", ok: "Enregistré ✓"
    },
    en: {
      title: "League & challenges", lead: "Residence rankings, step challenge and board games.",
      tabs: { elo: "🏓 Rankings", pas: "👟 Step challenge", ludo: "📚 Game library" },
      rank: "Ranking", pts: "pts", wl: "{w} W · {l} L", none: "No matches yet: record the first one!",
      addT: "➕ Record a match", pa: "Player A (nickname)", pb: "Player B (nickname)", score: "Score (optional, e.g. 11-7)",
      aWin: "A wins", bWin: "B wins", draw: "Draw", saved: "Match recorded ✓", undo: "Undo", last: "Latest matches",
      same: "You need two different nicknames.", eloHint: "Elo ranking: beating someone ranked higher earns more points. Everyone starts at 1000.",
      stT: "👟 This week's step challenge", stLead: "Add your steps for today (from your phone or watch): we add up the whole residence!",
      stGoal: "This week's goal", stTotal: "{x} steps this week · {n} participant(s)", stToday: "My steps today", stName: "Nickname (optional, for the top 10)",
      stSave: "Save", stSaved: "Steps saved ✓", stMine: "My week: {x} steps", stTop: "🏅 This week's top 10", stLast: "Last week: {x} steps",
      stKm: "≈ {x} km walked together",
      luT: "📚 Game library", luLead: "The residence's board games. Ask the person listed to borrow one.", luPlayers: "Players", luAll: "All",
      luRule: "Rules", luNone: "The list is empty for now.", luAdm: "⚙️ Organisers: edit the list",
      luHint: "Easiest: open a game in Game rules and tap “We have it at the residence”. Or by hand, one line per game: emoji | name | players (e.g. 2-6) | length (e.g. 30 min) | where / who has it (nickname, never a flat number)", save: "Save", ok: "Saved ✓"
    }
  };
  const T = (c) => TX[isFr(c) ? "fr" : "en"];
  const LS_NAME = "leone.ligue.name";
  let game = "pingpong", luN = 0;
  const lsGet = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } };

  /* Elo : départ 1000, K = 32 (24 après 30 matchs) ; les pseudos sont comparés sans majuscules ni accents */
  const key = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  function elo(matches) {
    const P = new Map();
    const get = (n) => { const k = key(n); if (!P.has(k)) P.set(k, { name: n, r: 1000, w: 0, l: 0, d: 0, n: 0 }); return P.get(k); };
    matches.forEach((m) => {
      const a = get(m.a), b = get(m.b);
      const ea = 1 / (1 + Math.pow(10, (b.r - a.r) / 400)), sa = m.result === "a" ? 1 : m.result === "b" ? 0 : 0.5;
      const ka = a.n >= 30 ? 24 : 32, kb = b.n >= 30 ? 24 : 32;
      a.r += ka * (sa - ea); b.r += kb * ((1 - sa) - (1 - ea));
      a.n++; b.n++;
      if (sa === 1) { a.w++; b.l++; } else if (sa === 0) { b.w++; a.l++; } else { a.d++; b.d++; }
    });
    return [...P.values()].sort((x, y) => y.r - x.r);
  }

  async function viewElo(c) {
    const t = T(c), e = c.esc, fr = isFr(c);
    const list = await Store.listLeague(game);
    const ranking = elo(list), names = ranking.map((p) => p.name);
    const g = GAMES.find((x) => x[0] === game);
    return `<div class="filters">${GAMES.map(([k, em, f, en]) => `<button class="chip ${k === game ? "is-active" : ""}" data-lg="${k}">${em} ${e(fr ? f : en)}</button>`).join("")}</div>
      <div class="panel"><h2>${g[1]} ${e(t.rank)} · ${e(fr ? g[2] : g[3])}</h2><p class="card-meta">${e(t.eloHint)}</p>
      ${ranking.length ? `<ol class="lg-rank">${ranking.map((p, i) => `<li><span class="lg-pos">${["🥇", "🥈", "🥉"][i] || i + 1}</span><strong>${e(p.name)}</strong>
        <span class="card-meta">${e(t.wl.replace("{w}", p.w).replace("{l}", p.l))}</span><b>${Math.round(p.r)} ${e(t.pts)}</b></li>`).join("")}</ol>` : `<div class="empty">${e(t.none)}</div>`}</div>
      <form class="panel form" id="lgForm" autocomplete="off"><h2>${e(t.addT)}</h2>
        <datalist id="lgNames">${names.map((n) => `<option value="${e(n)}">`).join("")}</datalist>
        <div class="row"><div class="field"><label for="lg_a">${e(t.pa)}</label><input id="lg_a" name="a" maxlength="30" list="lgNames" required value="${e(lsGet(LS_NAME, ""))}"></div>
        <div class="field"><label for="lg_b">${e(t.pb)}</label><input id="lg_b" name="b" maxlength="30" list="lgNames" required></div></div>
        <div class="field"><label for="lg_s">${e(t.score)}</label><input id="lg_s" name="score" maxlength="20"></div>
        <div class="btn-row"><button type="button" class="btn btn-primary" data-res="a">🏆 ${e(t.aWin)}</button><button type="button" class="btn btn-primary" data-res="b">🏆 ${e(t.bWin)}</button>
        ${["echecs", "fifa"].includes(game) ? `<button type="button" class="btn" data-res="draw">🤝 ${e(t.draw)}</button>` : ""}</div></form>
      ${list.length ? `<div class="panel"><h2>${e(t.last)}</h2><ul class="vv-list">${list.slice(-15).reverse().map((m) => `<li><span aria-hidden="true">${g[1]}</span><div>
        <strong>${e(m.result === "a" ? `🏆 ${m.a}` : m.a)}</strong> – <strong>${e(m.result === "b" ? `🏆 ${m.b}` : m.b)}</strong>${m.score ? ` · ${e(m.score)}` : ""}
        <p>${e(new Date(m.createdAt).toLocaleString(c.locale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}</p></div>
        ${m.canUndo ? `<button type="button" class="btn btn-sm btn-danger" data-undo="${e(m.id)}">${e(t.undo)}</button>` : ""}</li>`).join("")}</ul></div>` : ""}`;
  }

  async function viewSteps(c) {
    const t = T(c), e = c.esc, s = await Store.steps(), nf = (n) => Number(n || 0).toLocaleString(c.locale());
    const pct = Math.min(100, Math.round((s.total / (s.goal || 1)) * 100));
    return `<div class="panel"><h2>${e(t.stT)}</h2><p>${e(t.stLead)}</p>
      <p class="card-meta">${e(t.stGoal)} : <b>${nf(s.goal)}</b></p>
      <div class="vv-prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div>
      <p class="vv-big">${pct} %</p><p>${e(t.stTotal.replace("{x}", nf(s.total)).replace("{n}", s.people))}</p>
      <p class="card-meta">${e(t.stKm.replace("{x}", nf(Math.round(s.total * 0.75 / 1000))))} · ${e(t.stLast.replace("{x}", nf(s.lastWeek)))}</p></div>
      <form class="panel form" id="stForm" autocomplete="off">
        <div class="row"><div class="field"><label for="st_n">${e(t.stToday)}</label><input type="number" id="st_n" min="0" max="60000" step="1" inputmode="numeric" value="${s.mineToday || ""}" required></div>
        <div class="field"><label for="st_name">${e(t.stName)}</label><input id="st_name" maxlength="30" value="${e(lsGet(LS_NAME, ""))}"></div></div>
        <button class="btn btn-primary" type="submit">${e(t.stSave)}</button><p class="card-meta">${e(t.stMine.replace("{x}", nf(s.mineWeek)))}</p></form>
      ${(s.top || []).length ? `<div class="panel"><h2>${e(t.stTop)}</h2><ol class="lg-rank">${s.top.map((p, i) => `<li><span class="lg-pos">${["🥇", "🥈", "🥉"][i] || i + 1}</span><strong>${e(p.name)}</strong><span></span><b>${nf(p.steps)}</b></li>`).join("")}</ol></div>` : ""}`;
  }

  async function viewLudo(c, admin) {
    const t = T(c), e = c.esc, rows = (await Store.getSetting("ludo", [])) || [];
    const fits = (r) => { if (!luN) return true; const m = String(r[2] || "").match(/(\d+)\s*[-–à]\s*(\d+)/); const one = String(r[2] || "").match(/(\d+)/); return m ? luN >= +m[1] && luN <= +m[2] : one ? luN >= +one[1] : true; };
    const shown = rows.filter(fits), rule = window.LEONE_REGLES ? await LEONE_REGLES.links(shown.map((r) => r[1])).catch(() => []) : [];
    return `<div class="panel"><h2>${e(t.luT)}</h2><p>${e(t.luLead)}</p>
      <div class="filters"><span class="card-meta">👥 ${e(t.luPlayers)} :</span>${[0, 2, 3, 4, 5, 6, 8].map((n) => `<button class="chip ${luN === n ? "is-active" : ""}" data-lun="${n}">${n ? n : e(t.luAll)}</button>`).join("")}</div>
      ${shown.length ? `<ul class="vv-list">${shown.map((r, i) => `<li><span aria-hidden="true">${e(r[0] || "🎲")}</span><div><strong>${e(r[1])}</strong>
        <p>${r[2] ? `👥 ${e(r[2])}` : ""}${r[3] ? ` · ⏱️ ${e(r[3])}` : ""}${r[4] ? ` · 📍 ${e(r[4])}` : ""}</p></div>${rule[i] ? `<a class="btn btn-sm" href="${e(rule[i])}">📖 ${e(t.luRule)}</a>` : ""}</li>`).join("")}</ul>` : `<div class="empty">${e(t.luNone)}</div>`}</div>
      ${admin ? `<details class="panel vv-adm"><summary>${e(t.luAdm)}</summary><p class="card-meta">${e(t.luHint)}</p>
        <textarea id="luTxt" rows="10">${e(rows.map((r) => r.join(" | ")).join("\n"))}</textarea><button type="button" class="btn btn-primary" data-lusave>${e(t.save)}</button></details>` : ""}`;
  }

  async function render(c, sub) {
    const t = T(c), e = c.esc, root = c.$("#lgRoot");
    sub = ["pas", "ludo"].includes(sub) ? sub : "elo";
    c.$("#lgTitle").textContent = t.title; c.$("#lgLead").textContent = t.lead;
    const admin = sub === "ludo" ? await Store.isAdmin().catch(() => false) : false;
    const body = sub === "pas" ? await viewSteps(c) : sub === "ludo" ? await viewLudo(c, admin) : await viewElo(c);
    root.innerHTML = `<div class="filters" role="tablist">${Object.entries(t.tabs).map(([k, l]) => `<a class="chip ${k === sub ? "is-active" : ""}" href="#/ligue${k === "elo" ? "" : "/" + k}">${e(l)}</a>`).join("")}</div>${body}`;
    root.onclick = async (ev) => {
      const lg = ev.target.closest("[data-lg]"), res = ev.target.closest("[data-res]"), un = ev.target.closest("[data-undo]"), ln = ev.target.closest("[data-lun]"), ls = ev.target.closest("[data-lusave]");
      if (lg) { game = lg.dataset.lg; return render(c, sub); }
      if (ln) { luN = Number(ln.dataset.lun); return render(c, sub); }
      try {
        if (res) {
          const f = c.$("#lgForm"), a = f.a.value.trim(), b = f.b.value.trim();
          if (!a || !b) { (a ? f.b : f.a).focus(); return; }
          if (key(a) === key(b)) { c.toast(t.same); return; }
          if (!c.sensitiveOk(a, b, f.score.value)) return;
          lsSet(LS_NAME, a);
          await Store.postLeague(game, a, b, res.dataset.res, f.score.value.trim()); c.toast(t.saved); return render(c, sub);
        }
        if (un) { await Store.undoLeague(game, un.dataset.undo); return render(c, sub); }
        if (ls) {
          const rows = c.$("#luTxt").value.split("\n").map((l) => l.split("|").map((x) => x.trim())).filter((r) => r[1]).slice(0, 200)
            .map((r) => [r[0] || "🎲", r[1].slice(0, 60), (r[2] || "").slice(0, 20), (r[3] || "").slice(0, 20), (r[4] || "").slice(0, 60)]);
          if (!c.sensitiveOk(rows.map((r) => r.join(" ")).join("\n"))) return;
          await Store.saveSetting("ludo", rows); c.toast(t.ok); return render(c, sub);
        }
      } catch (err) { c.toast(c.errMsg(err)); }
    };
    const sf = c.$("#stForm");
    if (sf) sf.onsubmit = async (ev) => {
      ev.preventDefault();
      const n = Math.round(Number(c.$("#st_n").value));
      if (!(n >= 0 && n <= 60000)) { c.$("#st_n").focus(); return; }
      const name = c.$("#st_name").value.trim();
      if (!c.sensitiveOk(name)) return;
      lsSet(LS_NAME, name);
      try { await Store.postSteps(name, n); c.toast(t.stSaved); render(c, sub); } catch (err) { c.toast(c.errMsg(err)); }
    };
  }
  window.LEONE_LIGUE = { render, elo };
})();
