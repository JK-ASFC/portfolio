/* LEONE — Cinéma : 🤖 pilote automatique (vote du film du mois, soirées à thème), 🎞️ cycles / festivals,
   📡 vérification de la plateforme (avec films de secours) et 🎲 film surprise. */
(function () {
  "use strict";
  const C = () => window.LEONE_CINE;
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const TX = {
    fr: {
      autoT: "🤖 Pilote automatique", autoLead: "Le site prépare tout seul les votes : il suffit de cocher. Les votes créés apparaissent dans « Votes de film » ci-dessous et dans 🗳️ Votes & thèmes ; le film gagnant est programmé tout seul.",
      voteOn: "🏆 Vote du film du mois : chaque mois, ouvrir un vote pour le mois suivant avec les films les plus aimés de la liste « à voir »",
      nth: "Quel jour ?", nths: ["1er", "2e", "3e", "4e", "dernier"], days: ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"], at: "à", cands: "Films en compétition", fromDay: "Ouvrir le vote à partir du",
      themesOn: "🎉 Soirées à thème : ouvrir un vote 30 jours avant avec une sélection prête", themes: { halloween: "🎃 Halloween (31 oct.)", noel: "🎄 Noël (20 déc.)", valentin: "💘 Saint-Valentin (14 févr.)", musique: "🎶 Fête de la musique (21 juin)" },
      voOn: "🔊 VF ou VOSTFR automatique : 3 h avant la séance, passer en VOSTFR si au moins 1 spectateur sur 4 utilise le site dans une autre langue que le français (les séances en VO ne changent pas)",
      save: "Enregistrer", saved: "Pilote automatique enregistré ✓", run: "▶ Lancer maintenant", ran: "{n} vote(s) créé(s) ✓", ranNone: "Rien à créer pour l'instant (pas assez de films aimés dans la liste « à voir », ou votes déjà ouverts).",
      cyT: "🎞️ Cycles & festivals", cyLead: "Regroupe des séances (« Mois Pixar », « Marvel dans l'ordre »…) : elles s'affichent ensemble dans le programme, et ceux qui voient tout le cycle gagnent un badge. Choisis le cycle dans la fiche de chaque séance.",
      cyTitle: "Nom du cycle", cyEmoji: "Emoji", cyDesc: "Présentation (facultatif)", cyAdd: "＋ Créer le cycle", cyNone: "Aucun cycle.", cyDel: "Supprimer", cyDelAsk: "Supprimer ce cycle ? Les séances restent, sans cycle.", cySaved: "Cycle enregistré ✓",
      cySel: "🎞️ Cycle / festival", cyNo: "— aucun —", cyCount: "{n} séance(s)", cySeen: "Tu en as vu {a} sur {b}", cyDone: "🏅 Cycle complet !", cyPast: "vu", cyMine: "🏅 Mes cycles complets",
      avT: "📡 Disponibilité des films", avLead: "Vérifie sur TMDB que les films des 7 prochains jours sont toujours sur la plateforme prévue. Sinon, 3 films proches et disponibles sont proposés.",
      avOk: "✓ toujours sur {p}", avKo: "⚠️ n'est plus sur {p} (trouvé sur : {x})", avGone: "⚠️ introuvable sur les plateformes en France", avNone: "Aucune séance à vérifier (il faut une séance remplie depuis TMDB, sur Disney+, Netflix, Prime ou YouTube).",
      avAlt: "Films de secours disponibles :", avWait: "Vérification…", avErr: "Vérification impossible (clé TMDB ?).",
      surT: "🎲 Film surprise", surLead: "Laisse le hasard choisir parmi les films les plus aimés de la liste « à voir ».", surBtn: "🎲 Tirer un film au hasard", surAgain: "🎲 Un autre", surNone: "La liste « à voir » est vide : propose des films dans 📅 Planifier un film.", surPlan: "📅 Le programmer", surVotes: "{n} ❤️"
    },
    en: {
      autoT: "🤖 Autopilot", autoLead: "The site prepares the votes by itself: just tick. Created votes show in “Film votes” below and in 🗳️ Votes & themes; the winning film is scheduled automatically.",
      voteOn: "🏆 Film of the month vote: every month, open a vote for next month with the most liked films from the “to watch” list",
      nth: "Which day?", nths: ["1st", "2nd", "3rd", "4th", "last"], days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], at: "at", cands: "Films competing", fromDay: "Open the vote from day",
      themesOn: "🎉 Themed nights: open a vote 30 days before with a ready-made selection", themes: { halloween: "🎃 Halloween (31 Oct)", noel: "🎄 Christmas (20 Dec)", valentin: "💘 Valentine's Day (14 Feb)", musique: "🎶 Music Day (21 June)" },
      voOn: "🔊 Automatic dubbed or subtitled: 3 h before the screening, switch to VOSTFR (original + French subtitles) if at least 1 viewer in 4 uses the site in another language than French (original-version screenings don't change)",
      save: "Save", saved: "Autopilot saved ✓", run: "▶ Run now", ran: "{n} vote(s) created ✓", ranNone: "Nothing to create for now (not enough liked films in the “to watch” list, or votes already open).",
      cyT: "🎞️ Cycles & festivals", cyLead: "Group screenings (“Pixar month”, “Marvel in order”…): they show together in the programme, and those who see the whole cycle earn a badge. Pick the cycle in each screening's form.",
      cyTitle: "Cycle name", cyEmoji: "Emoji", cyDesc: "Description (optional)", cyAdd: "＋ Create the cycle", cyNone: "No cycle.", cyDel: "Delete", cyDelAsk: "Delete this cycle? Screenings stay, without a cycle.", cySaved: "Cycle saved ✓",
      cySel: "🎞️ Cycle / festival", cyNo: "— none —", cyCount: "{n} screening(s)", cySeen: "You've seen {a} of {b}", cyDone: "🏅 Cycle complete!", cyPast: "seen", cyMine: "🏅 My completed cycles",
      avT: "📡 Film availability", avLead: "Checks on TMDB that the films of the next 7 days are still on the planned platform. If not, 3 similar available films are suggested.",
      avOk: "✓ still on {p}", avKo: "⚠️ no longer on {p} (found on: {x})", avGone: "⚠️ not found on any platform in France", avNone: "No screening to check (it needs a screening filled from TMDB, on Disney+, Netflix, Prime or YouTube).",
      avAlt: "Available back-up films:", avWait: "Checking…", avErr: "Check failed (TMDB key?).",
      surT: "🎲 Surprise film", surLead: "Let chance pick among the most liked films of the “to watch” list.", surBtn: "🎲 Draw a random film", surAgain: "🎲 Another one", surNone: "The “to watch” list is empty: suggest films in 📅 Schedule a film.", surPlan: "📅 Schedule it", surVotes: "{n} ❤️"
    }
  };
  const T = (c) => TX[isFr(c) ? "fr" : "en"];
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  const day = (c, iso) => new Date(iso).toLocaleDateString(c.locale(), { weekday: "short", day: "numeric", month: "short" });
  const opt = (v, label, cur) => `<option value="${v}" ${String(cur) === String(v) ? "selected" : ""}>${label}</option>`;

  /* ================= Organiser → Cinéma ================= */
  async function adminHTML(c) {
    const L = T(c);
    const [cfg, cycles] = await Promise.all([Store.cinemaAuto().catch(() => null), Store.cinemaCycles().catch(() => [])]);
    const v = (cfg && cfg.vote) || {}, th = (cfg && cfg.themes) || {}, vo = (cfg && cfg.vo) || {};
    return `<div id="caAdmin">
      <section class="panel"><h2>${c.esc(L.autoT)}</h2><p class="lead-sm">${c.esc(L.autoLead)}</p>
        <form class="form" id="caForm" novalidate>
          <label class="check"><input type="checkbox" id="ca_vote" ${v.on ? "checked" : ""}><span>${c.esc(L.voteOn)}</span></label>
          <div class="row-3">
            <div class="field"><label for="ca_nth">${c.esc(L.nth)}</label><div class="rg-open"><select id="ca_nth">${L.nths.map((x, i) => opt(i + 1, x, v.nth || 1)).join("")}</select>
              <select id="ca_wd" aria-label="${c.esc(L.nth)}">${L.days.map((x, i) => opt(i + 1, x, v.weekday || 5)).join("")}</select></div></div>
            <div class="field"><label for="ca_time">${c.esc(L.at)}</label><input type="time" id="ca_time" value="${c.esc(v.time || "20:30")}"></div>
            <div class="field"><label for="ca_cands">${c.esc(L.cands)}</label><select id="ca_cands">${[2, 3, 4].map((n) => opt(n, n, v.cands || 4)).join("")}</select></div>
          </div>
          <div class="field"><label for="ca_from">${c.esc(L.fromDay)}</label><input type="number" id="ca_from" min="1" max="25" value="${Number(v.from_day) || 10}"></div>
          <label class="check"><input type="checkbox" id="ca_themes" ${th.on ? "checked" : ""}><span>${c.esc(L.themesOn)}</span></label>
          <div class="ca-themes">${Object.entries(L.themes).map(([k, label]) => `<label class="check"><input type="checkbox" data-cath="${k}" ${th[k] === false ? "" : "checked"}><span>${c.esc(label)}</span></label>`).join("")}</div>
          <label class="check"><input type="checkbox" id="ca_vo" ${vo.on ? "checked" : ""}><span>${c.esc(L.voOn)}</span></label>
          <div class="btn-row"><button class="btn btn-primary" type="submit">${c.esc(L.save)}</button><button class="btn" type="button" id="caRun">${c.esc(L.run)}</button></div>
        </form>
      </section>
      <section class="panel"><h2>${c.esc(L.avT)}</h2><p class="lead-sm">${c.esc(L.avLead)}</p><div id="caAvail"><p class="card-meta">${c.esc(L.avWait)}</p></div></section>
      <section class="panel"><h2>${c.esc(L.cyT)}</h2><p class="lead-sm">${c.esc(L.cyLead)}</p>
        <form class="form" id="cyForm" novalidate><div class="row-3">
          <div class="field"><label for="cy_emoji">${c.esc(L.cyEmoji)}</label><input id="cy_emoji" maxlength="8" value="🎞️"></div>
          <div class="field"><label for="cy_title">${c.esc(L.cyTitle)}</label><input id="cy_title" maxlength="80" placeholder="Mois Pixar"></div>
          <div class="field"><label for="cy_desc">${c.esc(L.cyDesc)}</label><input id="cy_desc" maxlength="400"></div></div>
          <button class="btn btn-sm btn-primary" type="submit">${c.esc(L.cyAdd)}</button></form>
        ${cycles.length ? `<ul class="ca-cycles">${cycles.map((cy) => `<li><span>${c.esc(cy.emoji)} <strong>${c.esc(cy.title)}</strong>${cy.description ? ` <span class="card-meta">· ${c.esc(cy.description)}</span>` : ""}</span><button class="btn btn-sm btn-danger" type="button" data-cydel="${c.esc(cy.id)}">${c.esc(L.cyDel)}</button></li>`).join("")}</ul>` : `<p class="card-meta">${c.esc(L.cyNone)}</p>`}
      </section></div>`;
  }
  function bindAdmin(c, root, again, sessions) {
    const L = T(c), f = c.$("#caForm", root);
    if (!f) return;
    f.onsubmit = async (e) => {
      e.preventDefault();
      const themes = { on: c.$("#ca_themes", root).checked };
      root.querySelectorAll("[data-cath]").forEach((i) => { themes[i.dataset.cath] = i.checked; });
      const data = { vote: { on: c.$("#ca_vote", root).checked, nth: Number(c.$("#ca_nth", root).value), weekday: Number(c.$("#ca_wd", root).value), time: c.$("#ca_time", root).value || "20:30",
        cands: Number(c.$("#ca_cands", root).value), from_day: Math.max(1, Math.min(25, Number(c.$("#ca_from", root).value) || 10)) }, themes, vo: { on: c.$("#ca_vo", root).checked } };
      try { await Store.cinemaAutoSave(data); c.toast(L.saved); } catch (err) { c.toast(c.errMsg(err)); }
    };
    c.$("#caRun", root).onclick = async () => {
      try { f.requestSubmit(); const n = await Store.cinemaAutoRun(); c.toast(n ? fill(L.ran, { n }) : L.ranNone); if (n) again(); } catch (err) { c.toast(c.errMsg(err)); }
    };
    c.$("#cyForm", root).onsubmit = async (e) => {
      e.preventDefault();
      const title = c.$("#cy_title", root).value.trim(); if (!title) { c.$("#cy_title", root).focus(); return; }
      try { await Store.cinemaCycleSave({ title, emoji: c.$("#cy_emoji", root).value.trim() || "🎞️", description: c.$("#cy_desc", root).value.trim() }); c.toast(L.cySaved); again(); } catch (err) { c.toast(c.errMsg(err)); }
    };
    root.querySelectorAll("[data-cydel]").forEach((b) => { b.onclick = async () => { if (!confirm(L.cyDelAsk)) return; try { await Store.cinemaCycleDelete(b.dataset.cydel); again(); } catch (err) { c.toast(c.errMsg(err)); } }; });
    checkAvailability(c, c.$("#caAvail", root), sessions || []);
  }

  // 📡 vérification des plateformes (7 prochains jours) — résultat gardé 6 h sur cet appareil
  async function checkAvailability(c, box, sessions) {
    const L = T(c), P = C().PLATFORMS;
    const now = Date.now();
    const todo = sessions.filter((s) => s.status === "scheduled" && s.tmdbId && ["disney", "netflix", "prime", "youtube"].includes(s.platform)
      && new Date(s.startsAt).getTime() > now && new Date(s.startsAt).getTime() < now + 7 * 864e5).slice(0, 6);
    if (!todo.length) { box.innerHTML = `<p class="card-meta">${c.esc(L.avNone)}</p>`; return; }
    const rows = [];
    for (const s of todo) {
      const ck = `leone.avail.${s.id}`;
      let r = null;
      try { const x = JSON.parse(sessionStorage.getItem(ck) || "null"); if (x && now - x.at < 6 * 3600e3) r = x; } catch (e) { r = null; }
      if (!r) {
        try {
          const on = await LEONE_TMDB.availableOn(s.media, s.tmdbId);
          r = { at: now, on, alt: on.includes(s.platform) ? [] : await LEONE_TMDB.alternatives(s.media, s.tmdbId) };
          try { sessionStorage.setItem(ck, JSON.stringify(r)); } catch (e) { /* ignore */ }
        } catch (err) { box.innerHTML = `<p class="notice">${c.esc(L.avErr)}</p>`; return; }
      }
      const ok = r.on.includes(s.platform);
      rows.push(`<li class="${ok ? "" : "is-warn"}"><strong>${c.esc(s.title)}</strong> <span class="card-meta">${c.esc(day(c, s.startsAt))}</span><br>
        ${ok ? c.esc(fill(L.avOk, { p: P[s.platform].name })) : r.on.length ? c.esc(fill(L.avKo, { p: P[s.platform].name, x: r.on.map((k) => P[k].name).join(", ") })) : c.esc(L.avGone)}
        ${!ok && r.alt.length ? `<div class="ca-alt"><span class="card-meta">${c.esc(L.avAlt)}</span>${r.alt.map((a) => `<span class="ca-altf">${a.poster ? `<img src="${c.esc(a.poster)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : "🎬"} ${c.esc(a.title)}${a.year ? ` (${a.year})` : ""} · ${c.esc(a.platforms.map((k) => P[k].name).join(", "))}</span>`).join("")}</div>` : ""}</li>`);
    }
    box.innerHTML = `<ul class="ca-avail">${rows.join("")}</ul>`;
  }

  /** Liste déroulante « Cycle » dans la fiche d'une séance. */
  function cycleSelectHTML(c, s, cycles) {
    if (!cycles || !cycles.length) return "";
    return `<div class="field"><label for="cf_cycle">${c.esc(T(c).cySel)}</label><select id="cf_cycle">${opt("", c.esc(T(c).cyNo), s.cycleId || "")}${cycles.map((cy) => opt(c.esc(cy.id), `${c.esc(cy.emoji)} ${c.esc(cy.title)}`, s.cycleId || "")).join("")}</select></div>`;
  }

  /* ================= Public ================= */
  /** Bandeaux des cycles en cours dans le programme (avec ma progression). */
  function cyclesHTML(c, cycles) {
    const L = T(c), now = Date.now();
    const live = (cycles || []).filter((cy) => cy.sessions.some((s) => new Date(s.starts_at).getTime() > now - 864e5));
    if (!live.length) return "";
    return `<section class="ca-pcycles">${live.map((cy) => {
      const seen = cy.sessions.filter((s) => s.seen).length;
      return `<details class="ca-pcycle"><summary><span class="ca-pc-emoji" aria-hidden="true">${c.esc(cy.emoji)}</span><span><strong>${c.esc(cy.title)}</strong>
          <small>${c.esc(fill(L.cyCount, { n: cy.sessions.length }))}${seen ? " · " + c.esc(seen === cy.sessions.length ? L.cyDone : fill(L.cySeen, { a: seen, b: cy.sessions.length })) : ""}</small></span></summary>
        ${cy.description ? `<p class="card-meta">${c.esc(cy.description)}</p>` : ""}
        <ol class="ca-pc-list">${cy.sessions.map((s) => `<li class="${s.seen ? "is-seen" : ""}"><span>${c.esc(s.title)}${s.year ? ` (${c.esc(s.year)})` : ""}</span><span class="card-meta">${c.esc(day(c, s.starts_at))}${s.seen ? " · ✓ " + c.esc(L.cyPast) : ""}</span></li>`).join("")}</ol></details>`;
    }).join("")}</section>`;
  }
  /** Badges « cycle complet » (pour Mes films). */
  function badgesHTML(c, cycles) {
    const done = (cycles || []).filter((cy) => cy.sessions.length && cy.sessions.every((s) => s.seen));
    if (!done.length) return "";
    return `<section class="panel mf-sec"><h2>${c.esc(T(c).cyMine)}</h2><div class="ca-badges">${done.map((cy) => `<span class="ca-badge">${c.esc(cy.emoji)} ${c.esc(cy.title)}</span>`).join("")}</div></section>`;
  }

  /** 🎲 Film surprise, tiré parmi les films les plus aimés de la liste « à voir ». */
  async function surpriseHTML(c) {
    const L = T(c);
    return `<section class="panel ca-surprise"><h2>${c.esc(L.surT)}</h2><p class="card-meta">${c.esc(L.surLead)}</p><div id="caSur"></div>
      <button class="btn btn-primary" type="button" id="caSurBtn">${c.esc(L.surBtn)}</button></section>`;
  }
  function bindSurprise(c, root) {
    const L = T(c), b = c.$("#caSurBtn", root); if (!b) return;
    let last = "";
    b.onclick = async () => {
      const box = c.$("#caSur", root);
      let list = [];
      try { list = (await Store.cinemaSuggestions()).filter((s) => s.status === "new" || !s.status); } catch (e) { list = []; }
      if (!list.length) { box.innerHTML = `<p class="card-meta">${c.esc(L.surNone)}</p>`; return; }
      const top = list.slice().sort((a, b2) => (b2.votes || 0) - (a.votes || 0)).slice(0, 10).filter((x, _, a) => a.length < 2 || x.id !== last);
      // petit suspense : défilement des titres avant le tirage
      b.disabled = true;
      for (let i = 0; i < 12; i++) { const x = top[Math.floor(Math.random() * top.length)]; box.innerHTML = `<p class="ca-roll">🎲 ${c.esc(x.title)}</p>`; await new Promise((r) => setTimeout(r, 60 + i * 12)); }
      const pick = top[Math.floor(Math.random() * top.length)]; last = pick.id;
      box.innerHTML = `<div class="ca-pick">${pick.poster ? `<img src="${c.esc(pick.poster)}" alt="" referrerpolicy="no-referrer">` : `<span class="mf-thumb mf-noimg">🎬</span>`}
        <div><strong>${c.esc(pick.title)}</strong>${pick.year ? ` <small>(${c.esc(pick.year)})</small>` : ""}<p class="card-meta">${c.esc(fill(L.surVotes, { n: pick.votes || 0 }))}</p>
        ${pick.overview ? `<p class="cine-syn">${c.esc(String(pick.overview).slice(0, 220))}${pick.overview.length > 220 ? "…" : ""}</p>` : ""}
        <a class="btn btn-sm btn-primary" href="#/cinema/plan">${c.esc(L.surPlan)}</a></div></div>`;
      b.textContent = L.surAgain; b.disabled = false;
    };
  }

  window.LEONE_CINEAUTO = { adminHTML, bindAdmin, cycleSelectHTML, cyclesHTML, badgesHTML, surpriseHTML, bindSurprise, T };
})();
