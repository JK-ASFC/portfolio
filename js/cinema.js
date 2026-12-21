/* LEONE — Cinéma : onglet public (programme des séances), bandeau d'accueil et Organiser → Cinéma. */
(function () {
  "use strict";
  const C = () => window.LEONE_CINE;
  const fr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const siteBase = () => location.origin + location.pathname.replace(/[^/]*$/, "");
  const syn = (c, s) => (fr(c) ? s.synopsis : s.synopsis_en || s.synopsis);
  const ageLabel = (c, a) => (C().AGES[a] || C().AGES.tp)[fr(c) ? "fr" : "en"];

  function dayLabel(c, d) {
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const d0 = new Date(d); d0.setHours(0, 0, 0, 0);
    const diff = Math.round((d0 - t0) / 864e5);
    if (diff === 0) return c.t("cine.today");
    if (diff === 1) return c.t("cine.tomorrow");
    const s = d.toLocaleDateString(c.locale(), { weekday: "long", day: "numeric", month: "long" });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  const hhmm = (c, d) => d.toLocaleTimeString(c.locale(), { hour: "2-digit", minute: "2-digit" });

  function trailerDialog(c, id, title) {
    let dlg = document.getElementById("cineTrailer");
    if (!dlg) {
      dlg = document.createElement("dialog");
      dlg.id = "cineTrailer"; dlg.className = "cine-dialog";
      document.body.appendChild(dlg);
      dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-close]")) dlg.close(); });
      dlg.addEventListener("close", () => { dlg.innerHTML = ""; });
    }
    dlg.innerHTML = `<div class="cine-dialog-box"><button class="icon-btn cine-dialog-close" data-close aria-label="${c.esc(c.t("cine.close"))}">✕</button>
      <h2>${c.esc(title)}</h2><div class="cine-frame"><iframe src="${c.esc(C().ytEmbed(id, { autoplay: true, controls: true }))}" title="${c.esc(title)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div></div>`;
    dlg.showModal();
  }

  /* ---------------- Onglet public ---------------- */
  let tab = "prog";
  // 🔴 Salle en cours de visionnage : la régie signale que le projecteur est allumé sur une appli
  function onAirHTML(c, st) {
    if (!st || !st.live) return "";
    const f = fr(c);
    const sub = [st.app ? (f ? "sur " : "on ") + st.app : "", st.paused ? (f ? "en pause" : "paused") : "",
      st.seance ? (f ? "séance du programme" : "scheduled screening") : ""].filter(Boolean).join(" · ");
    return `<a class="santa-banner cine-onair" href="#/cinema" role="status">
      <span class="onair-dot" aria-hidden="true"></span>
      <span><strong>${c.esc(f ? "Salle en cours de visionnage" : "Screening room in use")}</strong>${sub ? `<small>${c.esc(sub)}</small>` : ""}</span>
      <span class="onair-tag" aria-hidden="true">ON AIR</span></a>`;
  }
  let onAirTimer = null;
  function mountOnAir(c, el) {
    if (!el || !Store.remote || !Store.cinemaSalleLive) return;
    const tick = () => {
      if (!el.isConnected) { clearInterval(onAirTimer); onAirTimer = null; return; }
      Store.cinemaSalleLive().then((st) => { if (el.isConnected) el.innerHTML = onAirHTML(c, st); }).catch(() => {});
    };
    clearInterval(onAirTimer); tick(); onAirTimer = setInterval(tick, 30000);
  }

  async function render(c, sub) {
    if (sub === "propose" || sub === "room") sub = "plan"; // anciens liens
    tab = ["prog", "mine", "plan", "votes", "hist"].includes(sub) ? sub : "prog";
    const root = c.$("#cinemaRoot");
    const CC = window.LEONE_CINECOM, L = CC.T(c);
    root.innerHTML = `<div data-onair></div><nav class="cine-tabs" role="tablist">${Object.keys(L.tabs).map((k) => `<button type="button" role="tab" class="cine-tab ${tab === k ? "is-on" : ""}" aria-selected="${tab === k}" data-ctab="${k}">${c.esc(L.tabs[k])}</button>`).join("")}</nav><p class="cine-guide"><a href="#/guide">${c.esc(L.guide)}</a></p><div id="cineBody"></div>`;
    mountOnAir(c, root.querySelector("[data-onair]"));
    root.querySelector(".cine-tabs").onclick = (e) => { const b = e.target.closest("[data-ctab]"); if (b && b.dataset.ctab !== tab) { tab = b.dataset.ctab; history.replaceState(null, "", tab === "prog" ? "#/cinema" : "#/cinema/" + tab); render(c, tab); } };
    const body = c.$("#cineBody");
    if (tab === "plan") return CC.renderPropose(c, body);
    if (tab === "votes") {
      body.innerHTML = `<div id="cineSur">${await LEONE_CINEAUTO.surpriseHTML(c)}</div><div id="cineVotesBox"></div>`;
      LEONE_CINEAUTO.bindSurprise(c, c.$("#cineSur"));
      return CC.renderVotes(c, c.$("#cineVotesBox"));
    }
    if (tab === "hist") return LEONE_CINEHIST.render(c, body);
    if (tab === "mine") return LEONE_CINEMINE.render(c, body);
    return renderProg(c, body);
  }
  // Programme : planning façon CGR (jours → films → horaires avec la version) ou affiches
  const viewKey = "leone.cineView";
  let planDay = "", planSel = "";
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* ignore */ } return null; };
  const dayKey = (d) => { const x = new Date(d); return `${x.getFullYear()}-${x.getMonth() + 1}-${x.getDate()}`; };
  async function renderProg(c, root) {
    const CC = window.LEONE_CINECOM, L = CC.T(c);
    let list;
    try { list = await Store.cinemaList(); } catch (err) { root.innerHTML = `<div class="empty">${c.esc(c.errMsg(err))}</div>`; return; }
    const [books, mine, cycles] = await Promise.all([Store.cinemaBookings().catch(() => ({})), Store.cinemaMine().catch(() => []), Store.cinemaCyclesPublic().catch(() => [])]);
    const now = Date.now();
    list = list.filter((s) => C().endOf(s).getTime() > now);
    const kids = store("leone.cineKids") === "1";
    const all = [...list].filter((s) => !kids || s.private || (s.age || "tp") === "tp").sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    const view = store(viewKey) === "posters" ? "posters" : "plan";
    const bar = `<div class="cine-progbar"><div class="cine-viewsw" role="tablist">${["plan", "posters"].map((v) => `<button type="button" role="tab" class="cine-tab ${view === v ? "is-on" : ""}" aria-selected="${view === v}" data-cview="${v}">${c.esc(L[v])}</button>`).join("")}</div>
      <label class="cine-kidsw"><input type="checkbox" data-ckids ${kids ? "checked" : ""}> ${c.esc(L.kidsOnly)}</label>
      ${window.LEONE_CINESTATS && list.length ? `<button type="button" class="btn btn-sm" data-cposter>${c.esc(LEONE_CINESTATS.T(c).posterBtn)}</button>` : ""}
      ${Store.remote ? `<a class="btn btn-primary btn-sm" href="#/cinema/plan">${c.esc(L.addBtn)}</a>` : ""}</div>`;
    const ctx = { CC, L, books, mine: new Set(mine), now };
    root.innerHTML = bar + LEONE_CINEAUTO.cyclesHTML(c, cycles) + (view === "plan" ? planHTML(c, ctx, all) : !all.length ? `<div class="empty">🎬 ${c.esc(c.t("cine.none"))}</div>` : postersHTML(c, ctx, all));
    C().bindPosters(root);
    root.onclick = async (e) => {
      const b = e.target.closest("[data-trailer]"); if (b) return trailerDialog(c, b.dataset.trailer, b.dataset.title);
      const sh = e.target.closest("[data-cshare]"); if (sh) { const s = all.find((x) => x.id === sh.dataset.cshare); if (s) window.LEONE_CINESHARE.open(c, s); return; }
      if (e.target.closest("[data-cposter]")) { LEONE_CINESTATS.openMonthPoster(c, list); return; }
      const v = e.target.closest("[data-cview]"); if (v) { store(viewKey, v.dataset.cview); return renderProg(c, root); }
      const k = e.target.closest("[data-ckids]"); if (k) { store("leone.cineKids", k.checked ? "1" : "0"); return renderProg(c, root); }
      const ic = e.target.closest("[data-cics]"); if (ic) { const s = all.find((x) => x.id === ic.dataset.cics); if (s) LEONE_CINEMINE.downloadIcs(c, s); return; }
      const d = e.target.closest("[data-pday]"); if (d) { planDay = d.dataset.pday; planSel = ""; return renderProg(c, root); }
      const t = e.target.closest("[data-psel]"); if (t) { planSel = planSel === t.dataset.psel ? "" : t.dataset.psel; return renderProg(c, root); }
      const u = e.target.closest("[data-unprog]");
      if (u) { if (!confirm(L.unprogConfirm)) return; try { await Store.cinemaUnprogram(u.dataset.unprog); c.toast(L.unprogDone); renderProg(c, root); } catch (err) { c.toast(CC.errTxt(c, err)); } }
    };
    CC.bindBooking(c, root, () => renderProg(c, root));
    if (window.LEONE_CINELIVE) LEONE_CINELIVE.bind(c, root);
  }
  const shareBtn = (c, s) => `<button type="button" class="btn btn-sm" data-cshare="${c.esc(s.id)}" aria-label="${c.esc(window.LEONE_CINESHARE.T[fr(c) ? "fr" : "en"].btn)}">${c.esc(window.LEONE_CINESHARE.T[fr(c) ? "fr" : "en"].btn)}</button>`;
  const verBadge = (c, s) => s.kind === "match" ? "" : `<span class="cgr-v is-${c.esc(s.audio || "vf")}">${c.esc((s.audio || "vf").toUpperCase())}</span>`;
  const hostLine = (c, ctx, s) => (ctx.mine.has(s.id) ? `<p class="card-meta cine-host">${c.esc(ctx.L.byYou)} · <button type="button" class="linkish" data-unprog="${c.esc(s.id)}">${c.esc(ctx.L.unprog)}</button></p>`
    : s.hostName ? `<p class="card-meta cine-host">${c.esc(fillTx(ctx.L.by, { x: s.hostName }))}</p>` : "");
  const fillTx = (str, v) => String(str).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  function planHTML(c, ctx, all) {
    const { L } = ctx;
    // 14 jours à partir d'aujourd'hui, plus les jours plus lointains qui ont une séance
    const days = [];
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    for (let i = 0; i < 14; i++) { const d = new Date(t0); d.setDate(d.getDate() + i); days.push(d); }
    all.forEach((s) => { const d = new Date(s.startsAt); d.setHours(0, 0, 0, 0); if (!days.some((x) => +x === +d)) days.push(d); });
    days.sort((a, b) => a - b);
    const has = new Set(all.map((s) => dayKey(s.startsAt)));
    if (!planDay || !days.some((d) => dayKey(d) === planDay)) planDay = dayKey((all[0] && new Date(all[0].startsAt)) || t0);
    const items = all.filter((s) => dayKey(s.startsAt) === planDay);
    const diff = (d) => Math.round((d - t0) / 864e5);
    const strip = `<div class="cgr-days" role="tablist">${days.map((d) => {
      const k = dayKey(d), n = diff(d);
      const top = n === 0 ? L.today : n === 1 ? L.tomorrow : d.toLocaleDateString(c.locale(), { weekday: "short" });
      return `<button type="button" role="tab" class="cgr-day ${k === planDay ? "is-on" : ""} ${has.has(k) ? "has" : ""}" aria-selected="${k === planDay}" data-pday="${k}"><span>${c.esc(top)}</span><strong>${d.getDate()}</strong><small>${c.esc(d.toLocaleDateString(c.locale(), { month: "short" }))}</small></button>`;
    }).join("")}</div>`;
    // films du jour, chacun avec ses horaires
    const films = [];
    items.forEach((s) => {
      const key = s.private ? "private" : `${s.title}|${s.year || ""}|${s.kind}|${s.episode}`;
      let f = films.find((x) => x.key === key);
      if (!f) { f = { key, s, list: [] }; films.push(f); }
      f.list.push(s);
    });
    const body = films.length ? films.map((f) => {
      if (f.key === "private") return `<article class="cgr-film is-private"><div class="cgr-info"><h3>${c.esc(L.private)}</h3><div class="cgr-times">${f.list.map((s) => `<span class="cgr-time is-off"><strong>${c.esc(hhmm(c, new Date(s.startsAt)))}</strong><small>– ${c.esc(hhmm(c, new Date(s.end)))}</small></span>`).join("")}</div></div></article>`;
      const s = f.s, sel = f.list.find((x) => x.id === planSel);
      return `<article class="cgr-film">
        ${C().posterHTML(s, "cgr-poster")}
        <div class="cgr-info">
          <h3>${s.kind !== "film" ? `<span class="cine-kind cine-kind-${c.esc(s.kind)}">${C().KINDS[s.kind].emoji}</span> ` : ""}${c.esc(s.title)}${s.year ? ` <span class="cine-year">(${c.esc(s.year)})</span>` : ""}${s.episode ? ` <span class="cine-year">· ${c.esc(s.episode)}</span>` : ""}</h3>
          <div class="cine-chips"><span class="cine-chip">⏱ ${c.esc(C().fmtDuration(s.durationMin))}</span>${s.genre ? `<span class="cine-chip">${c.esc(s.genre)}</span>` : ""}${s.kind === "match" ? (s.teams && s.teams.channel ? `<span class="cine-chip">📺 ${c.esc(s.teams.channel)}</span>` : "") : `<span class="cine-chip cine-age-${c.esc(s.age)}">${c.esc(ageLabel(c, s.age))}</span>`}</div>
          <div class="cgr-times">${f.list.map((x) => {
            const d = new Date(x.startsAt), live = d.getTime() <= ctx.now, b = ctx.books[x.id], taken = (b && b.taken) || 0;
            return `<button type="button" class="cgr-time ${x.id === planSel ? "is-on" : ""} ${live ? "is-live" : ""}" data-psel="${c.esc(x.id)}" aria-expanded="${x.id === planSel}">
              <strong>${c.esc(hhmm(c, d))}</strong>${verBadge(c, x)}<small>${live ? "● " + c.esc(c.t("cine.now")) : taken ? c.esc(`👥 ${taken}`) : ""}${b && b.mine ? " ✓" : ""}</small></button>`;
          }).join("")}</div>
        </div>
        ${sel ? `<div class="cgr-detail">${detailHTML(c, ctx, sel)}</div>` : ""}
      </article>`;
    }).join("") : `<div class="empty cgr-empty">🎬 ${c.esc(L.noDay)}${Store.remote ? `<p><a class="btn btn-primary btn-sm" href="#/cinema/plan">${c.esc(L.addBtn)}</a></p>` : ""}</div>`;
    return strip + `<section class="cgr-list">${body}</section>`;
  }
  function detailHTML(c, ctx, s) {
    const { L, CC } = ctx, d = new Date(s.startsAt), live = d.getTime() <= ctx.now;
    return `<p class="cgr-when"><strong>${c.esc(hhmm(c, d))}</strong> ${verBadge(c, s)} <span class="card-meta">${L[s.audio || "vf"] !== (s.audio || "vf").toUpperCase() ? c.esc(L[s.audio || "vf"]) + " · " : ""}${c.esc(L.ends.replace("{x}", hhmm(c, C().endOf(s))))}</span>${s.edition ? ` <span class="cine-chip cine-chip-info">${c.esc(s.edition)}</span>` : ""}</p>
      ${hostLine(c, ctx, s)}
      ${s.message ? `<p class="cine-msg">✨ ${c.esc(s.message)}</p>` : ""}
      ${syn(c, s) ? `<p class="cine-syn">${c.esc(syn(c, s))}</p>` : ""}
      ${s.kind !== "film" && s.parts && s.parts.length > 1 ? `<ol class="cine-parts">${C().planOf(s).map((p) => `<li><strong>${c.esc(hhmm(c, p.start))}</strong> ${c.esc(p.title)}</li>`).join("")}</ol>` : ""}
      <div class="btn-row">${s.trailer ? `<button type="button" class="btn btn-sm btn-primary" data-trailer="${c.esc(s.trailer)}" data-title="${c.esc(s.title)}" aria-label="▶ ${c.esc(c.t("cine.trailer"))}">▶ ${c.esc(c.t("cine.trailer"))}</button>` : ""}${shareBtn(c, s)}${live ? "" : LEONE_CINEMINE.calHTML(c, s)}</div>
      ${Store.remote && !live ? CC.bookHTML(c, s, ctx.books[s.id]) : ""}${window.LEONE_CINELIVE ? LEONE_CINELIVE.html(c, s) : ""}`;
  }
  function postersHTML(c, ctx, all) {
    const { CC, L, books, now } = ctx;
    const groups = [];
    all.forEach((s) => {
      const d = new Date(s.startsAt), key = d.toDateString();
      let g = groups.find((x) => x.key === key);
      if (!g) { g = { key, d, items: [] }; groups.push(g); }
      g.items.push(s);
    });
    return groups.map((g) => `
      <section class="cine-day"><h2 class="cine-day-title">${c.esc(dayLabel(c, g.d))}</h2>
        ${g.items.map((s) => {
          const d = new Date(s.startsAt);
          if (s.private) return `<article class="cine-card cine-private"><div class="cine-card-body"><div class="cine-card-head"><h3>${c.esc(L.private)}</h3><span class="cine-time">${c.esc(hhmm(c, d))} – ${c.esc(hhmm(c, new Date(s.end)))}</span></div></div></article>`;
          const live = d.getTime() <= now && C().endOf(s).getTime() > now;
          return `<article class="cine-card ${live ? "is-live" : ""}">
            ${C().posterHTML(s, "cine-card-poster")}
            <div class="cine-card-body">
              <div class="cine-card-head">
                <h3>${s.kind !== "film" ? `<span class="cine-kind cine-kind-${c.esc(s.kind)}">${C().KINDS[s.kind].emoji} ${c.esc(s.kind === "match" ? C().KINDS.match[fr(c) ? "fr" : "en"] : c.t(s.kind === "serie" ? "cine.serie" : "cine.marathon"))}</span> ` : ""}${c.esc(s.title)}${s.year ? ` <span class="cine-year">(${c.esc(s.year)})</span>` : ""}${s.episode ? ` <span class="cine-year">· ${c.esc(s.episode)}</span>` : ""}</h3>
                <span class="cine-time">${live ? `<span class="cine-live">● ${c.esc(c.t("cine.now"))}</span>` : ""}${c.esc(hhmm(c, d))} ${verBadge(c, s)}</span>
              </div>
              <div class="cine-chips">
                <span class="cine-chip">⏱ ${c.esc(C().fmtDuration(s.durationMin))}</span>
                ${s.genre ? `<span class="cine-chip">${c.esc(s.genre)}</span>` : ""}
                ${s.kind === "match" ? `${s.teams && s.teams.channel ? `<span class="cine-chip cine-chip-info">📺 ${c.esc(s.teams.channel)}</span>` : ""}` : `<span class="cine-chip cine-age-${c.esc(s.age)}">${c.esc(ageLabel(c, s.age))}</span>${LEONE_CINEMINE.isKids(s) ? `<span class="cine-chip cine-chip-kids">${c.esc(LEONE_CINEMINE.T(c).kids)}</span>` : ""}
                ${C().platformBadge(s.platform)}
                <span class="cine-chip cine-chip-info">🔊 ${c.esc(L[s.audio || "vf"])}</span>`}${s.edition ? `<span class="cine-chip cine-chip-info">${c.esc(s.edition)}</span>` : ""}
              </div>
              ${hostLine(c, ctx, s)}
              ${s.message ? `<p class="cine-msg">✨ ${c.esc(s.message)}</p>` : ""}
              ${syn(c, s) ? `<p class="cine-syn">${c.esc(syn(c, s))}</p>` : ""}
              ${s.kind !== "film" && s.parts && s.parts.length > 1 ? `<ol class="cine-parts">${C().planOf(s).map((p, i, a) => `<li><strong>${c.esc(hhmm(c, p.start))}</strong> ${c.esc(p.title)} <span class="card-meta">· ${c.esc(C().fmtDuration(p.duration))}</span></li>${i < a.length - 1 && s.breakMin ? `<li class="cine-break">☕ ${c.esc(c.t("cine.break", { n: s.breakMin }))}</li>` : ""}`).join("")}</ol>` : ""}
              <p class="card-meta">🎬 ${c.esc(c.t("cine.room"))} · ${c.esc(c.t("cine.ends", { x: hhmm(c, C().endOf(s)) }))}</p>
              <div class="btn-row">${s.trailer ? `<button type="button" class="btn btn-sm btn-primary" data-trailer="${c.esc(s.trailer)}" data-title="${c.esc(s.title)}" aria-label="▶ ${c.esc(c.t("cine.trailer"))}">▶ ${c.esc(c.t("cine.trailer"))}</button>` : ""}${shareBtn(c, s)}${live ? "" : LEONE_CINEMINE.calHTML(c, s)}</div>
              ${Store.remote && !live ? CC.bookHTML(c, s, books[s.id]) : ""}
            </div>${window.LEONE_CINELIVE ? LEONE_CINELIVE.html(c, s) : ""}
          </article>`;
        }).join("")}
      </section>`).join("");
  }

  /* ---------------- Bandeau d'accueil ---------------- */
  async function renderHome(c, sel) {
    const box = c.$(sel);
    if (!box) return;
    let oa = box.previousElementSibling;
    if (!oa || !oa.hasAttribute("data-onair")) { oa = document.createElement("div"); oa.setAttribute("data-onair", ""); box.before(oa); }
    mountOnAir(c, oa);
    let list = [];
    try { list = await Store.cinemaList(); } catch (e) { box.innerHTML = ""; return; }
    const now = Date.now();
    const s = list.find((x) => C().endOf(x).getTime() > now);
    if (!s) { box.innerHTML = ""; return; }
    const d = new Date(s.startsAt), live = d.getTime() <= now;
    box.innerHTML = `<a class="santa-banner cine-banner" href="#/cinema">
      <span class="santa-banner-ico" aria-hidden="true">🎬</span>
      <span><strong>${c.esc(live ? c.t("cine.now") : c.t("cine.next"))} : ${c.esc(s.title)}</strong>
      <small>${c.esc(dayLabel(c, d))} · ${c.esc(hhmm(c, d))} · ${c.esc(C().PLATFORMS[s.platform].name)}</small></span>
      <span aria-hidden="true">→</span></a>`;
    // ✍️ critique de la semaine sous le bandeau
    if (window.LEONE_CINESTATS) Store.cinemaReviewWeek().then((r) => { const h = LEONE_CINESTATS.reviewHTML(c, r); if (h && box.isConnected) box.insertAdjacentHTML("beforeend", h); }).catch(() => {});
  }

  /* ---------------- Organiser → Cinéma ---------------- */
  const A = {
    fr: {
      tmdbFind: "Remplir automatiquement depuis TMDB (titre du film ou de la série)", tmdbAdd: "Ajouter un film au marathon depuis TMDB", tmdbPh: "ex. Le Seigneur des anneaux", tmdbGo: "Chercher",
      tmdbCredit: "Fiches : TMDB (affiche, résumé, durée, âge, genres, bande-annonce, plateforme en France). Le lien vers le film reste à coller.",
      tmdbNone: "Aucun résultat.", tmdbErr: "TMDB ne répond pas. Réessaie.", tmdbKeyErr: "Clé TMDB absente ou refusée : vérifie-la plus bas (🔑 Clé TMDB).",
      tmdbFilled: "Fiche remplie ✓ Colle le lien du film puis enregistre.", tmdbFilledOn: "Fiche remplie ✓ Disponible sur {x} : colle le lien du film puis enregistre.", tmdbFilledProv: "Fiche remplie ✓ (disponible sur {x})",
      tmdbAdded: "« {x} » ajouté au marathon ✓", season: "Saison", epFrom: "de l'épisode", epTo: "à l'épisode", epAdd: "Ajouter ces épisodes", epAdded: "{n} épisode(s) ajouté(s) ✓ Colle les liens si tu les as.",
      audio: "Langue", edition: "Version", editionPh: "ex. version longue", edLong: "Version longue", edCine: "Version cinéma", capacity: "Places (0 = illimité)", capHelp: "Les résidents réservent avec « Je viens ».", message: "Message spécial (facultatif)", messagePh: "ex. Joyeux anniversaire Léa ! 🎂",
      tmdbKeyT: "Clé TMDB", tmdbKeyHelp: "Clé gratuite de themoviedb.org (compte → Paramètres → API). Elle sert à remplir les fiches automatiquement et permet aux résidents de proposer des films. Laisse vide pour garder la clé actuelle.", tmdbKeyPh: "Clé API ou jeton de lecture",
      kind: "Type de séance", kinds: { film: ["Film", "Un film"], serie: ["Série", "Un ou plusieurs épisodes à la suite"], marathon: ["Marathon", "Plusieurs films enchaînés, avec entracte"], match: ["Match", "Un match de foot (deux équipes et leurs logos)"] },
      mHome: "Équipe à domicile", mAway: "Équipe à l'extérieur", mBadge: "Logo (trouvé automatiquement dans 📅 Planifier → ⚽ Match)", mComp: "Compétition", mChannel: "Chaîne",
      episode: "Saison / épisodes", episodePh: "ex. Saison 1 · épisodes 1 à 3", breakMin: "Entracte entre deux parties (minutes)",
      partsSerie: "Épisodes, dans l'ordre", partsMarathon: "Films du marathon, dans l'ordre",
      partsSerieHelp: "Un lien par épisode : la régie lance chacun à son heure. (Avec un seul lien, la plateforme enchaîne elle-même les épisodes.)",
      partsMarathonHelp: "Un lien par film : la régie lance chaque film à son heure, avec un entracte (pubs + bandes-annonces + « Bonne séance ») entre deux.",
      epTitlePh: "Titre de l'épisode (ex. S1E1 · Le début)", partTitlePh: "Titre du film", partTitle: "Titre", addEp: "Ajouter un épisode", addPart: "Ajouter un film",
      lotr: "Modèle : Le Seigneur des anneaux", lotrDone: "Modèle rempli : colle le lien de chaque film (durées = versions cinéma, à ajuster pour les versions longues).",
      total: "{n} partie(s) · durée totale {d} · fin vers {e}", needParts: "Indique au moins un titre et une durée pour chaque partie.",
      sessions: "Séances", add: "＋ Nouvelle séance", edit: "Modifier", del: "Supprimer", delConfirm: "Supprimer la séance « {x} » ?", cancelled: "annulée", past: "passée",
      formNew: "Nouvelle séance", formEdit: "Modifier la séance", title: "Titre du film *", year: "Année", start: "Date et heure de la séance *", duration: "Durée (minutes)",
      genre: "Genre", age: "Âge conseillé", platform: "Plateforme", watch: "Lien du film sur la plateforme",
      watchHelp: { disney: "Sur disneyplus.com, ouvre la fiche du film et copie l'adresse (ex. https://www.disneyplus.com/browse/entity-…).", netflix: "Lien de lecture : https://www.netflix.com/watch/NUMÉRO (le numéro est dans l'adresse de la fiche du film).", prime: "Sur primevideo.com, ouvre la fiche du film et copie l'adresse.", youtube: "Lien de la vidéo YouTube (le film démarre tout seul).", other: "Lien https vers le film." },
      poster: "Affiche (lien https d'une image, facultatif)", posterHelp: "Sans affiche, une affiche est générée automatiquement.", trailer: "Bande-annonce (lien YouTube)",
      syn: "Résumé", synEn: "Résumé en anglais (facultatif)", preshow: "Avant-séance (minutes avant le film)", save: "Enregistrer", cancel: "Annuler", saved: "Séance enregistrée ✓", repeat: "🔁 Répéter", repNo: "Une seule fois", repW: "Chaque semaine", rep2W: "Toutes les 2 semaines", repN: "Combien de séances au total ?", repHelp: "Crée d'un coup les séances suivantes, même jour et même heure (le film reste modifiable séance par séance).", savedN: "{n} séances enregistrées ✓", conflict: "Attention, ça tombe en même temps que :\n{x}\n\nEnregistrer quand même ?", status: "Statut", scheduled: "Programmée", cancelledOpt: "Annulée",
      need: "Indique au moins le titre et la date.",
      showT: "Programme d'avant-séance (par défaut)", showHelp: "Ajoute des lignes dans l'ordre où elles passeront à l'écran : bandes-annonces, annonces, photos, vidéos. Pas de durée à régler : une annonce reste 10 s, une photo 8 s, une vidéo et une bande-annonce passent en entier. Une séance peut avoir son propre programme (dans sa fiche).",
      reactions: "👏 Réactions en direct : les spectateurs envoient des émojis depuis leur téléphone, ils s'envolent sur l'écran de la salle (avant le film et à l'entracte)",
      jingle: "Jingle LEONE au début (logo animé + son)", loop: "S'il reste du temps, recommencer la liste (sinon : compte à rebours)",
      progT: "Avant-séance de cette séance", progDef: "Programme par défaut ({n} lignes)", progOwn: "Programme spécial pour cette séance",
      saveShow: "Enregistrer le programme", savedShow: "Programme enregistré ✓",
      regieT: "Régie du projecteur & télécommande", regieOn: "Régie connectée", regieOff: "Régie non connectée", regieNever: "La régie ne s'est jamais connectée.", lastSeen: "dernier signal il y a {x}",
      regieHelp: "Installation en 4 étapes : ① crée un dossier « Regie LEONE » sur ton PC ; ② télécharge dedans les 2 fichiers ci-dessous ; ③ clique « Générer une clé de régie » et télécharge aussi regie.config.json dans ce dossier ; ④ double-clique sur lancer-regie.bat et choisis dans le menu. La régie est un petit programme qui tourne sur un PC (ou un mini-PC) branché au même réseau que le projecteur. Aux bonnes heures, il ouvre l'avant-séance sur le projecteur puis lance le film sur la plateforme. Il exécute aussi les boutons ci-dessous.",
      newKey: "Générer une clé de régie", newKeyConfirm: "Générer une nouvelle clé ? L'ancienne régie devra être reconfigurée.", keyT: "Clé créée ! Télécharge le fichier de configuration et range-le dans le dossier de la régie, avec les 2 autres fichiers.", keyOnce: "Ce bouton disparaît si tu quittes la page : télécharge le fichier maintenant.",
      download: "Mode d'emploi de la régie", remoteT: "Télécommande", rPreshow: "🎞️ Lancer l'avant-séance", rTest: "⚡ Test rapide (90 s) puis film", rFilm: "🎬 Lancer le film", rPlay: "⏯ Lecture / pause", rHome: "⏹ Accueil",
      rVolUp: "🔊 Volume +", rVolDown: "🔉 Volume −", rMute: "🔇 Muet", rWake: "💡 Allumer", rSleep: "🌙 Veille", rLobby: "🖥️ Écran « Prochaine séance »", sent: "Commande envoyée à la régie ✓", which: "Séance :",
      screens: "Écrans", lobby: "Ouvrir l'écran « Prochaine séance »", preview: "Voir l'avant-séance ici (test 90 s)", demo: "La régie et la télécommande demandent la base partagée du site."
    },
    en: {
      tmdbFind: "Auto-fill from TMDB (film or series title)", tmdbAdd: "Add a film to the marathon from TMDB", tmdbPh: "e.g. The Lord of the Rings", tmdbGo: "Search",
      tmdbCredit: "Data: TMDB (poster, synopsis, length, rating, genres, trailer, platform in France). Paste the film link yourself.",
      tmdbNone: "No results.", tmdbErr: "TMDB isn't responding. Try again.", tmdbKeyErr: "TMDB key missing or refused: check it below (🔑 TMDB key).",
      tmdbFilled: "Filled in ✓ Paste the film link and save.", tmdbFilledOn: "Filled in ✓ Available on {x}: paste the film link and save.", tmdbFilledProv: "Filled in ✓ (available on {x})",
      tmdbAdded: "“{x}” added to the marathon ✓", season: "Season", epFrom: "from episode", epTo: "to episode", epAdd: "Add these episodes", epAdded: "{n} episode(s) added ✓ Paste the links if you have them.",
      audio: "Language", edition: "Edition", editionPh: "e.g. extended edition", edLong: "Extended edition", edCine: "Theatrical cut", capacity: "Seats (0 = unlimited)", capHelp: "Residents book with “I'm coming”.", message: "Special message (optional)", messagePh: "e.g. Happy birthday Lea! 🎂",
      tmdbKeyT: "TMDB key", tmdbKeyHelp: "Free key from themoviedb.org (account → Settings → API). Used to fill in films automatically and lets residents suggest films. Leave empty to keep the current key.", tmdbKeyPh: "API key or read access token",
      kind: "Screening type", kinds: { film: ["Film", "One film"], serie: ["Series", "One or more episodes in a row"], marathon: ["Marathon", "Several films back to back, with an intermission"], match: ["Match", "A football match (two teams and their badges)"] },
      mHome: "Home team", mAway: "Away team", mBadge: "Badge (found automatically in 📅 Schedule → ⚽ Match)", mComp: "Competition", mChannel: "Channel",
      episode: "Season / episodes", episodePh: "e.g. Season 1 · episodes 1 to 3", breakMin: "Intermission between parts (minutes)",
      partsSerie: "Episodes, in order", partsMarathon: "Marathon films, in order",
      partsSerieHelp: "One link per episode: the controller starts each one on time. (With a single link, the platform plays the next episodes itself.)",
      partsMarathonHelp: "One link per film: the controller starts each film on time, with an intermission (ads + trailers + “Enjoy the film”) in between.",
      epTitlePh: "Episode title (e.g. S1E1 · Pilot)", partTitlePh: "Film title", partTitle: "Title", addEp: "Add an episode", addPart: "Add a film",
      lotr: "Template: The Lord of the Rings", lotrDone: "Template filled: paste each film's link (theatrical lengths, adjust for extended editions).",
      total: "{n} part(s) · total {d} · ends around {e}", needParts: "Enter at least a title and a length for each part.",
      sessions: "Screenings", add: "＋ New screening", edit: "Edit", del: "Delete", delConfirm: "Delete the screening “{x}”?", cancelled: "cancelled", past: "past",
      formNew: "New screening", formEdit: "Edit screening", title: "Film title *", year: "Year", start: "Screening date and time *", duration: "Length (minutes)",
      genre: "Genre", age: "Age rating", platform: "Platform", watch: "Film link on the platform",
      watchHelp: { disney: "On disneyplus.com, open the film's page and copy the address (e.g. https://www.disneyplus.com/browse/entity-…).", netflix: "Playback link: https://www.netflix.com/watch/NUMBER (the number is in the film page's address).", prime: "On primevideo.com, open the film's page and copy the address.", youtube: "YouTube video link (the film starts by itself).", other: "https link to the film." },
      poster: "Poster (https image link, optional)", posterHelp: "Without a poster, one is generated automatically.", trailer: "Trailer (YouTube link)",
      syn: "Synopsis", synEn: "English synopsis (optional)", preshow: "Pre-show (minutes before the film)", save: "Save", cancel: "Cancel", saved: "Screening saved ✓", repeat: "🔁 Repeat", repNo: "Just once", repW: "Every week", rep2W: "Every 2 weeks", repN: "How many screenings in total?", repHelp: "Creates the next screenings in one go, same day and time (the film can still be changed screening by screening).", savedN: "{n} screenings saved ✓", conflict: "Careful, this clashes with:\n{x}\n\nSave anyway?", status: "Status", scheduled: "Scheduled", cancelledOpt: "Cancelled",
      need: "Enter at least the title and the date.",
      showT: "Pre-show programme (default)", showHelp: "Add rows in the order they will play on screen: trailers, announcements, photos, videos. No durations to set: an announcement stays 10 s, a photo 8 s, videos and trailers play in full. A screening can have its own programme (in its form).",
      reactions: "👏 Live reactions: viewers send emojis from their phone, they fly across the room screen (before the film and during intermissions)",
      jingle: "LEONE jingle at the start (animated logo + sound)", loop: "If time is left, play the list again (otherwise: countdown)",
      progT: "Pre-show for this screening", progDef: "Default programme ({n} rows)", progOwn: "Special programme for this screening",
      saveShow: "Save the programme", savedShow: "Programme saved ✓",
      regieT: "Projector control & remote", regieOn: "Controller connected", regieOff: "Controller not connected", regieNever: "The controller has never connected.", lastSeen: "last signal {x} ago",
      regieHelp: "Set-up in 4 steps: ① create a “LEONE controller” folder on your PC; ② download the 2 files below into it; ③ click “Generate a controller key” and download regie.config.json into the same folder; ④ double-click lancer-regie.bat and pick from the menu. The controller is a small program running on a PC (or mini-PC) on the same network as the projector. At the right times it opens the pre-show on the projector, then starts the film on the platform. It also runs the buttons below.",
      newKey: "Generate a controller key", newKeyConfirm: "Generate a new key? The current controller will need to be reconfigured.", keyT: "Key created! Download the configuration file and put it in the controller folder, with the 2 other files.", keyOnce: "This button disappears if you leave the page: download the file now.",
      download: "Controller set-up guide", remoteT: "Remote control", rPreshow: "🎞️ Start the pre-show", rTest: "⚡ Quick test (90 s) then film", rFilm: "🎬 Start the film", rPlay: "⏯ Play / pause", rHome: "⏹ Home",
      rVolUp: "🔊 Volume +", rVolDown: "🔉 Volume −", rMute: "🔇 Mute", rWake: "💡 Wake", rSleep: "🌙 Sleep", rLobby: "🖥️ “Next screening” screen", sent: "Command sent to the controller ✓", which: "Screening:",
      screens: "Screens", lobby: "Open the “Next screening” screen", preview: "Preview the pre-show here (90 s test)", demo: "The controller and remote need the site's shared database."
    }
  };
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  let cyclesCache = [];
  let editing = null, newKey = "", progCtx = { def: [], set: {}, nComing: 0, sessions: [] };
  /** Supprime du stockage les photos / vidéos retirées qui ne servent plus dans aucun programme. */
  function pruneMedia(oldUrls, newProg, sessionId) {
    const used = new Set(LEONE_PROG.mediaUrls(newProg));
    if (sessionId !== null) LEONE_PROG.mediaUrls(progCtx.def).forEach((u) => used.add(u));
    progCtx.sessions.filter((x) => x.id !== sessionId && x.preshow).forEach((x) => LEONE_PROG.mediaUrls(x.preshow).forEach((u) => used.add(u)));
    oldUrls.filter((u) => !used.has(u)).forEach((u) => Store.cinemaRemoveMedia(u));
  }

  const toLocalInput = (iso) => { const d = new Date(iso); const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
  const ago = (ms) => { const s = Math.round(ms / 1000); return s < 90 ? `${s} s` : s < 5400 ? `${Math.round(s / 60)} min` : `${Math.round(s / 3600)} h`; };

  async function renderAdmin(c, tabs) {
    const T = A[fr(c) ? "fr" : "en"];
    const root = c.$("#adminRoot");
    const [list, set, reg, tmdbKey, bookings, comHTML] = await Promise.all([Store.cinemaList({ all: true }), Store.cinemaSettings(), Store.regieStatus().catch(() => null), Store.tmdbKey().catch(() => ""),
      Store.cinemaAdminBookings().catch(() => []), window.LEONE_CINECOM.adminHTML(c).catch(() => "")]);
    const [autoHTML, cycles] = Store.remote ? await Promise.all([LEONE_CINEAUTO.adminHTML(c).catch(() => ""), Store.cinemaCycles().catch(() => [])]) : ["", []];
    cyclesCache = cycles;
    const bySession = {};
    (bookings || []).forEach((b) => { (bySession[b.session_id] = bySession[b.session_id] || []).push(b); });
    const now = Date.now();
    const upcoming = list.filter((s) => s.status === "scheduled" && C().endOf(s).getTime() > now).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    const next = upcoming[0];
    const remote = Store.remote;
    const lastMs = reg && reg.lastSeen ? new Date(reg.now).getTime() - new Date(reg.lastSeen).getTime() : null;
    const online = lastMs != null && lastMs < 90e3;
    const info = Store.supabaseInfo();
    const cfgJson = newKey && info ? JSON.stringify({ projectorIp: "192.168.1.52", siteUrl: siteBase(), supabaseUrl: info.url, anonKey: info.anonKey, regieKey: newKey }, null, 2) : "";
    const e = editing;
    progCtx = { def: C().programOf(set), set, nComing: upcoming.filter((x) => x.trailer).length, sessions: list };
    root.innerHTML = `${tabs}
      <div class="cine-admin">
        <section class="panel">
          <div class="list-head"><h2>🎬 ${c.esc(T.sessions)}</h2><button class="btn btn-primary btn-sm" id="cnAdd">${c.esc(T.add)}</button></div>
          ${e ? formHTML(c, T, e) : ""}
          <div class="admin-list">${list.length ? list.map((s) => {
            const d = new Date(s.startsAt), past = C().endOf(s).getTime() < now;
            return `<div class="admin-row ${past || s.status === "cancelled" ? "is-dim" : ""}">${C().posterHTML(s, "cine-mini")}
              <div><h3>${s.kind !== "film" ? C().KINDS[s.kind].emoji + " " : ""}${c.esc(s.title)}${s.parts && s.parts.length > 1 ? ` <small>(${s.parts.length})</small>` : ""} ${C().platformBadge(s.platform)}</h3>
                <div class="meta">${c.esc(d.toLocaleString(c.locale(), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))} · ${c.esc(C().fmtDuration(s.durationMin))}${s.status === "cancelled" ? ` · ${c.esc(T.cancelled)}` : past ? ` · ${c.esc(T.past)}` : ""}</div>
                ${remote && !past ? bookList(c, s, bySession[s.id] || []) : ""}</div>
              <div class="admin-actions">${!past && s.status !== "cancelled" ? `<button class="btn btn-sm btn-primary" data-cnshare="${c.esc(s.id)}">${c.esc(window.LEONE_CINESHARE.T[fr(c) ? "fr" : "en"].btn)}</button>` : ""}<button class="btn btn-sm" data-cnedit="${c.esc(s.id)}">${c.esc(T.edit)}</button><button class="btn btn-sm btn-danger" data-cndel="${c.esc(s.id)}" data-title="${c.esc(s.title)}">${c.esc(T.del)}</button></div></div>`;
          }).join("") : `<div class="empty">${c.esc(c.t("cine.none"))}</div>`}</div>
        </section>

        ${autoHTML}
        ${comHTML}

        <section class="panel">
          <h2>🔑 ${c.esc(T.tmdbKeyT)}</h2>
          <p class="card-meta">${c.esc(T.tmdbKeyHelp)}</p>
          <form class="rg-open" id="cnTmdb" novalidate><input id="cn_tmdb" type="text" spellcheck="false" autocomplete="off" placeholder="${c.esc(tmdbKey ? "••••" + tmdbKey.slice(-4) : T.tmdbKeyPh)}"><button class="btn" type="submit">${c.esc(T.save)}</button></form>
        </section>

        <section class="panel">
          <h2>🎞️ ${c.esc(T.showT)}</h2>
          <p class="card-meta">${c.esc(T.showHelp)}</p>
          <form class="form" id="cnShow" novalidate>
            ${LEONE_PROG.html(c, progCtx.def, { id: "pgDef" })}
            <label class="check"><input type="checkbox" id="cn_jingle" ${set.jingle !== false ? "checked" : ""}><span>${c.esc(T.jingle)}</span></label>
            <label class="check"><input type="checkbox" id="cn_loop" ${set.loop !== false ? "checked" : ""}><span>${c.esc(T.loop)}</span></label>
            <label class="check"><input type="checkbox" id="cn_react" ${set.reactions !== false ? "checked" : ""}><span>${c.esc(T.reactions)}</span></label>
            <div class="btn-row"><button class="btn btn-primary" type="submit">${c.esc(T.saveShow)}</button>
              ${next ? `<a class="btn" href="cinema.html#preshow/${c.esc(next.id)}/test" target="_blank" rel="noopener" aria-label="${c.esc(T.preview)}">👁️ ${c.esc(T.preview)}</a>` : ""}</div>
          </form>
        </section>

        <section class="panel">
          <h2>🛰️ ${c.esc(T.regieT)}</h2>
          ${remote ? `<p class="cine-regie ${online ? "is-on" : "is-off"}">${online ? "🟢 " + c.esc(T.regieOn) : "🔴 " + c.esc(T.regieOff)}${lastMs != null ? ` · ${c.esc(fill(T.lastSeen, { x: ago(lastMs) }))}` : ` · ${c.esc(T.regieNever)}`}${reg && reg.status ? `<small>${c.esc(reg.status)}</small>` : ""}</p>` : `<p class="notice">${c.esc(T.demo)}</p>`}
          <div class="btn-row"><a class="btn btn-primary" href="#/admin/regie" aria-label="${c.esc(fr(c) ? "Ouvrir la régie (télécommande, son, applis, installation)" : "Open the control room (remote, sound, apps, set-up)")}">🛰️ ${c.esc(fr(c) ? "Ouvrir la régie (télécommande, son, applis, installation)" : "Open the control room (remote, sound, apps, set-up)")}</a></div>
          <h3>${c.esc(T.screens)}</h3>
          <div class="btn-row"><a class="btn btn-sm" href="cinema.html" target="_blank" rel="noopener" aria-label="${c.esc(T.lobby)}">🖥️ ${c.esc(T.lobby)}</a>
            ${next ? `<a class="btn btn-sm" href="cinema.html#preshow/${c.esc(next.id)}/test" target="_blank" rel="noopener" aria-label="${c.esc(T.preview)}">🎞️ ${c.esc(T.preview)}</a>` : ""}</div>
        </section>
      </div>`;
    C().bindPosters(root);
    bindAdmin(c, T, tabs, upcoming);
  }


  function bookList(c, s, bs) {
    const L = window.LEONE_CINECOM.T(c);
    const n = bs.reduce((a, b) => a + (b.seats || 1), 0);
    return `<details class="cine-booklist"><summary>👥 ${c.esc(L.aBook)} : ${n}</summary>
      ${bs.length ? `<ul>${bs.map((b) => `<li>${c.esc(b.name)} × ${b.seats}${b.snack ? ` · 🍿 ${c.esc(b.snack)}` : ""}</li>`).join("")}</ul>` : `<p class="card-meta">${c.esc(L.aBookNone)}</p>`}</details>`;
  }

  function formHTML(c, T, s) {
    const opt = (v, l, cur) => `<option value="${c.esc(v)}" ${v === cur ? "selected" : ""}>${c.esc(l)}</option>`;
    return `<form class="form panel cine-form" id="cnForm" novalidate autocomplete="off">
      <h3>${c.esc(s.id ? T.formEdit : T.formNew)}</h3>
      <div class="cf-tmdb">
        <label for="cf_q">🔎 ${c.esc(s.kind === "marathon" ? T.tmdbAdd : T.tmdbFind)}</label>
        <div class="rg-open"><input id="cf_q" type="search" placeholder="${c.esc(T.tmdbPh)}" autocomplete="off"><button type="button" class="btn" id="cfQ">${c.esc(T.tmdbGo)}</button></div>
        <div id="cf_results" class="cf-results"></div>
        <div id="cf_season"></div>
        <small class="card-meta">${c.esc(T.tmdbCredit)}</small>
      </div>
      <div class="cf-kinds" role="radiogroup" aria-label="${c.esc(T.kind)}">${["film", "serie", "marathon", "match"].map((k) => `<label class="ww-opt ${(s.kind || "film") === k ? "is-on" : ""}"><input type="radio" name="cf_kind" value="${k}" ${(s.kind || "film") === k ? "checked" : ""}><span><strong>${C().KINDS[k].emoji} ${c.esc(T.kinds[k][0])}</strong><small>${c.esc(T.kinds[k][1])}</small></span></label>`).join("")}</div>
      <div class="row"><div class="field"><label for="cf_title">${c.esc(T.title)}</label><input id="cf_title" maxlength="120" value="${c.esc(s.title || "")}"></div>
        <div class="field"><label for="cf_start">${c.esc(T.start)}</label><input type="datetime-local" id="cf_start" value="${s.startsAt ? toLocalInput(s.startsAt) : ""}"></div></div>
      ${(s.kind || "film") === "serie" ? `<div class="field"><label for="cf_ep">${c.esc(T.episode)}</label><input id="cf_ep" maxlength="80" value="${c.esc(s.episode || "")}" placeholder="${c.esc(T.episodePh)}"></div>` : ""}
      <div class="row-3">${["film", "match"].includes(s.kind || "film") ? `<div class="field"><label for="cf_dur">${c.esc(T.duration)}</label><input type="number" id="cf_dur" min="1" max="400" value="${s.durationMin || 120}"></div>` : `<div class="field"><label for="cf_break">${c.esc(T.breakMin)}</label><input type="number" id="cf_break" min="0" max="60" value="${s.breakMin != null ? s.breakMin : (s.kind === "serie" ? 0 : 15)}"></div>`}
        <div class="field"><label for="cf_year">${c.esc(T.year)}</label><input type="number" id="cf_year" min="1890" max="2100" value="${s.year || ""}"></div>
        <div class="field"><label for="cf_age">${c.esc(T.age)}</label><select id="cf_age">${Object.keys(C().AGES).map((k) => opt(k, C().AGES[k][fr(c) ? "fr" : "en"], s.age || "tp")).join("")}</select></div></div>
      <div class="row"><div class="field"><label for="cf_genre">${c.esc(T.genre)}</label><input id="cf_genre" maxlength="60" value="${c.esc(s.genre || "")}"></div>
        <div class="field"><label for="cf_pre">${c.esc(T.preshow)}</label><input type="number" id="cf_pre" min="0" max="30" value="${s.preshowMin != null ? s.preshowMin : 15}"></div></div>
      <div class="row"><div class="field"><label for="cf_plat">${c.esc(T.platform)}</label><select id="cf_plat">${Object.keys(C().PLATFORMS).map((k) => opt(k, C().PLATFORMS[k].name, s.platform || "disney")).join("")}</select></div>
        <div class="field"><label for="cf_status">${c.esc(T.status)}</label><select id="cf_status">${opt("scheduled", T.scheduled, s.status || "scheduled")}${opt("cancelled", T.cancelledOpt, s.status)}</select></div></div>
      ${s.kind === "match" ? `<fieldset class="cf-match"><legend>⚽ ${c.esc(T.kinds.match[0])}</legend>${["home", "away"].map((side) => { const t = (s.teams && s.teams[side]) || {}; return `
        <div class="row"><div class="field"><label for="cf_${side}">${c.esc(side === "home" ? T.mHome : T.mAway)}</label><input id="cf_${side}" maxlength="60" value="${c.esc(t.name || "")}"></div>
          <div class="field"><label for="cf_${side}b">${c.esc(T.mBadge)}</label><input id="cf_${side}b" type="url" maxlength="500" value="${c.esc(t.badge || "")}" placeholder="https://www.thesportsdb.com/…"></div></div>`; }).join("")}
        <div class="row"><div class="field"><label for="cf_comp">${c.esc(T.mComp)}</label><input id="cf_comp" maxlength="60" value="${c.esc((s.teams && s.teams.comp) || "")}"></div>
          <div class="field"><label for="cf_chan">${c.esc(T.mChannel)}</label><input id="cf_chan" maxlength="40" value="${c.esc((s.teams && s.teams.channel) || "")}"></div></div></fieldset>` : ""}
      ${["film", "match"].includes(s.kind || "film") ? `<div class="field"><label for="cf_watch">${c.esc(T.watch)}</label><input id="cf_watch" type="url" maxlength="500" value="${c.esc(s.watchUrl || "")}" placeholder="https://"><small id="cf_watchHelp">${c.esc(T.watchHelp[s.platform || "disney"])}</small></div>` : `
      <fieldset class="cf-parts"><legend>${c.esc(s.kind === "serie" ? T.partsSerie : T.partsMarathon)}</legend>
        <p class="card-meta">${c.esc(s.kind === "serie" ? T.partsSerieHelp : T.partsMarathonHelp)} <span id="cf_watchHelp">${c.esc(T.watchHelp[s.platform || "disney"])}</span></p>
        ${(s.parts && s.parts.length ? s.parts : [{ title: "", url: "", duration: s.kind === "serie" ? 45 : 120 }]).map((p, i) => `
          <div class="cf-part"><span class="cf-part-n">${i + 1}</span>
            <input class="cfp-title" maxlength="120" placeholder="${c.esc(s.kind === "serie" ? T.epTitlePh : T.partTitlePh)}" value="${c.esc(p.title || "")}" aria-label="${c.esc(T.partTitle)}">
            <input class="cfp-url" type="url" maxlength="500" placeholder="https://… (${c.esc(T.watch)})" value="${c.esc(p.url || "")}" aria-label="${c.esc(T.watch)}">
            <input class="cfp-dur" type="number" min="1" max="400" value="${p.duration || 120}" aria-label="${c.esc(T.duration)}"><span class="card-meta">min</span>
            <button type="button" class="btn btn-sm btn-danger" data-cfdel="${i}" aria-label="${c.esc(T.del)}">✕</button></div>`).join("")}
        <div class="btn-row"><button type="button" class="btn btn-sm" id="cfAddPart">＋ ${c.esc(s.kind === "serie" ? T.addEp : T.addPart)}</button>
          ${s.kind === "marathon" ? `<button type="button" class="btn btn-sm" id="cfLotr">💍 ${c.esc(T.lotr)}</button>` : ""}</div>
        <p class="card-meta" id="cf_total"></p>
      </fieldset>`}
      <div class="row-3"><div class="field"><label for="cf_audio">${c.esc(T.audio)}</label><select id="cf_audio">${opt("vf", "VF", s.audio || "vf")}${opt("vostfr", "VOSTFR", s.audio)}${opt("vo", "VO", s.audio)}</select></div>
        <div class="field"><label for="cf_edition">${c.esc(T.edition)}</label><input id="cf_edition" maxlength="40" list="cf_editions" value="${c.esc(s.edition || "")}" placeholder="${c.esc(T.editionPh)}"><datalist id="cf_editions"><option value="${c.esc(T.edLong)}"><option value="${c.esc(T.edCine)}"><option value="4K HDR"></datalist></div>
</div>
      ${LEONE_CINEAUTO.cycleSelectHTML(c, s, cyclesCache)}
      <div class="field"><label for="cf_msg">${c.esc(T.message)}</label><input id="cf_msg" maxlength="140" value="${c.esc(s.message || "")}" placeholder="${c.esc(T.messagePh)}"></div>
      <fieldset class="cf-prog"><legend>🎞️ ${c.esc(T.progT)}</legend>
        <label class="check"><input type="radio" name="cf_pmode" value="def" ${s.preshow ? "" : "checked"}><span>${c.esc(fill(T.progDef, { n: progCtx.def.length }))}</span></label>
        <label class="check"><input type="radio" name="cf_pmode" value="own" ${s.preshow ? "checked" : ""}><span>${c.esc(T.progOwn)}</span></label>
        <div id="cfProgBox" ${s.preshow ? "" : "hidden"}>${LEONE_PROG.html(c, s.preshow || progCtx.def, { id: "pgOwn" })}</div>
      </fieldset>
      <div class="field"><label for="cf_trailer">${c.esc(T.trailer)}</label><input id="cf_trailer" maxlength="200" value="${s.trailer ? `https://www.youtube.com/watch?v=${c.esc(s.trailer)}` : ""}" placeholder="https://www.youtube.com/watch?v=…"></div>
      <div class="field"><label for="cf_poster">${c.esc(T.poster)}</label><input id="cf_poster" type="url" maxlength="500" value="${c.esc(s.posterUrl || "")}" placeholder="https://"><small>${c.esc(T.posterHelp)}</small></div>
      <div class="field"><label for="cf_syn">${c.esc(T.syn)}</label><textarea id="cf_syn" maxlength="1200" rows="3">${c.esc(s.synopsis || "")}</textarea></div>
      <div class="field"><label for="cf_synen">${c.esc(T.synEn)}</label><textarea id="cf_synen" maxlength="1200" rows="2">${c.esc(s.synopsis_en || "")}</textarea></div>
      ${s.id ? "" : `<fieldset class="cf-repeat"><legend>${c.esc(T.repeat)}</legend><div class="row">
        <div class="field"><select id="cf_rep" aria-label="${c.esc(T.repeat)}"><option value="0">${c.esc(T.repNo)}</option><option value="7">${c.esc(T.repW)}</option><option value="14">${c.esc(T.rep2W)}</option></select></div>
        <div class="field"><label for="cf_repn">${c.esc(T.repN)}</label><input type="number" id="cf_repn" min="2" max="12" value="4"></div></div>
        <small class="hint">${c.esc(T.repHelp)}</small></fieldset>`}
      <div class="btn-row"><button class="btn btn-primary" type="submit">${c.esc(T.save)}</button><button class="btn" type="button" id="cfCancel">${c.esc(T.cancel)}</button></div>
    </form>`;
  }

  function bindAdmin(c, T, tabs, upcoming) {
    const again = () => renderAdmin(c, tabs);
    c.$("#cnAdd").onclick = () => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(20, 30, 0, 0); editing = { startsAt: d.toISOString(), platform: "disney", preshowMin: 15, durationMin: 120, age: "tp" }; again(); };
    const root = c.$("#adminRoot");
    root.onclick = async (ev) => {
      const shr = ev.target.closest("[data-cnshare]");
      if (shr) { const s = upcoming.find((x) => x.id === shr.dataset.cnshare); if (s) window.LEONE_CINESHARE.open(c, s); return; }
      const ed = ev.target.closest("[data-cnedit]"), del = ev.target.closest("[data-cndel]"), cmd = ev.target.closest("[data-cncmd]");
      try {
        if (ed) { editing = await Store.cinemaGet(ed.dataset.cnedit) || (await Store.cinemaList({ all: true })).find((s) => s.id === ed.dataset.cnedit); again(); window.scrollTo(0, 0); }
        else if (del) { if (!confirm(fill(T.delConfirm, { x: del.dataset.title }))) return; await Store.cinemaDelete(del.dataset.cndel); if (editing && editing.id === del.dataset.cndel) editing = null; again(); }
        else if (cmd) { const k = cmd.dataset.cncmd; await Store.cinemaCommand(k, cmd.hasAttribute("data-needs") ? c.$("#cn_which").value : ""); c.toast(T.sent); setTimeout(again, 4000); }
      } catch (err) { c.toast(c.errMsg(err)); }
    };
    const form = c.$("#cnForm");
    const readParts = () => [...document.querySelectorAll(".cf-part")].map((r) => ({ title: r.querySelector(".cfp-title").value.trim(), url: r.querySelector(".cfp-url").value.trim(), duration: Number(r.querySelector(".cfp-dur").value) || 0 }));
    const val = (id) => { const el = c.$("#" + id); return el ? el.value : undefined; };
    const readForm = () => {
      const k = (form.querySelector("input[name=cf_kind]:checked") || {}).value || "film";
      const start = val("cf_start");
      const o = { id: editing.id, kind: k, title: val("cf_title").trim(), startsAt: start ? new Date(start).toISOString() : editing.startsAt, year: val("cf_year") || null,
        age: val("cf_age"), genre: val("cf_genre").trim(), preshowMin: val("cf_pre"), platform: val("cf_plat"), status: val("cf_status"),
        trailer: C().ytId(val("cf_trailer")), posterUrl: val("cf_poster").trim(), synopsis: val("cf_syn").trim(), synopsis_en: val("cf_synen").trim(),
        audio: val("cf_audio"), edition: val("cf_edition").trim(), capacity: 0, message: val("cf_msg").trim(),
        preshow: (form.querySelector("input[name=cf_pmode]:checked") || {}).value === "own" ? LEONE_PROG.read(c.$("#pgOwn")) : null };
      if (val("cf_cycle") !== undefined) o.cycleId = val("cf_cycle") || null;
      if (val("cf_dur") !== undefined) o.durationMin = val("cf_dur");
      if (val("cf_watch") !== undefined) o.watchUrl = val("cf_watch").trim();
      if (val("cf_break") !== undefined) o.breakMin = val("cf_break");
      if (val("cf_ep") !== undefined) o.episode = val("cf_ep").trim();
      if (document.querySelector(".cf-part")) o.parts = readParts();
      if (val("cf_home") !== undefined) {
        o.teams = { home: { name: val("cf_home").trim(), badge: val("cf_homeb").trim() }, away: { name: val("cf_away").trim(), badge: val("cf_awayb").trim() }, comp: val("cf_comp").trim(), channel: val("cf_chan").trim() };
        if (!o.title && o.teams.home.name && o.teams.away.name) o.title = `${o.teams.home.name} – ${o.teams.away.name}`;
      }
      return { ...editing, ...o };
    };
    const showTotal = () => {
      const t = c.$("#cf_total"); if (!t) return;
      const ps = readParts().filter((p) => p.duration > 0), br = Number(val("cf_break")) || 0;
      const total = ps.reduce((n, p) => n + p.duration, 0) + br * Math.max(0, ps.length - 1);
      const st = val("cf_start") ? new Date(val("cf_start")) : null;
      t.textContent = fill(T.total, { n: ps.length, d: C().fmtDuration(total), e: st ? new Date(st.getTime() + total * 60e3).toLocaleTimeString(c.locale(), { weekday: "short", hour: "2-digit", minute: "2-digit" }) : "—" });
    };
    if (form) {
      const pgOwn = c.$("#pgOwn");
      LEONE_PROG.bind(c, pgOwn, { minutes: () => Number(val("cf_pre")) || 0, nComing: progCtx.nComing, loop: () => progCtx.set.loop !== false, message: () => !!val("cf_msg").trim() });
      form.querySelectorAll("input[name=cf_pmode]").forEach((r) => { r.onchange = () => { c.$("#cfProgBox").hidden = r.value !== "own" || !r.checked; pgOwn.refresh(); }; });
      ["cf_pre", "cf_msg"].forEach((id) => { const el = c.$("#" + id); if (el) el.addEventListener("input", () => pgOwn.refresh()); });
      form.querySelectorAll("input[name=cf_kind]").forEach((r) => { r.onchange = () => { editing = readForm(); if (editing.kind === "match" && !editing.teams) editing.teams = { home: { name: "", badge: "" }, away: { name: "", badge: "" }, comp: "", channel: "" }; if (!["film", "match"].includes(editing.kind) && (!editing.parts || !editing.parts.length)) editing.parts = [{ title: editing.title || "", url: editing.watchUrl || "", duration: Number(editing.durationMin) || (editing.kind === "serie" ? 45 : 120) }]; if (editing.kind === "serie" && editing.breakMin == null) editing.breakMin = 0; again(); }; });
      form.addEventListener("input", showTotal); showTotal();
      const addP = c.$("#cfAddPart");
      if (addP) addP.onclick = () => { editing = readForm(); const last = editing.parts[editing.parts.length - 1] || {}; editing.parts.push({ title: "", url: "", duration: last.duration || 120 }); again(); };
      form.querySelectorAll("[data-cfdel]").forEach((b) => { b.onclick = () => { editing = readForm(); editing.parts.splice(Number(b.dataset.cfdel), 1); if (!editing.parts.length) editing.parts.push({ title: "", url: "", duration: 120 }); again(); }; });
      // ---- recherche TMDB
      const results = c.$("#cf_results"), seasonBox = c.$("#cf_season");
      const doSearch = async () => {
        const q = c.$("#cf_q").value.trim(); if (q.length < 2) return;
        results.innerHTML = `<p class="card-meta">⏳</p>`;
        try {
          const list = await LEONE_TMDB.search(q, fr(c) ? "fr-FR" : "en-US");
          results.innerHTML = list.length ? list.map((r) => `<button type="button" class="cf-res" data-tm="${r.type}:${r.id}">
              ${r.poster ? `<img src="${c.esc(r.poster)}" alt="" loading="lazy">` : `<span class="cf-res-noimg">🎬</span>`}
              <span><strong>${c.esc(r.title)}</strong> ${r.year ? `<small>(${r.year})</small>` : ""}<small>${r.type === "tv" ? "📺 " + c.esc(T.kinds.serie[0]) : "🎬 " + c.esc(T.kinds.film[0])}</small></span></button>`).join("")
            : `<p class="card-meta">${c.esc(T.tmdbNone)}</p>`;
        } catch (err) { results.innerHTML = `<p class="notice">${c.esc(err.code === "TMDB_KEY" ? T.tmdbKeyErr : T.tmdbErr)}</p>`; }
      };
      c.$("#cfQ").onclick = doSearch;
      c.$("#cf_q").onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); doSearch(); } };
      results.onclick = async (e) => {
        const b = e.target.closest("[data-tm]"); if (!b) return;
        const [type, id] = b.dataset.tm.split(":");
        results.innerHTML = `<p class="card-meta">⏳</p>`;
        try {
          const d = await LEONE_TMDB.details(type, id);
          const cur = readForm();
          if (cur.kind === "marathon") {
            // marathon : le film choisi s'ajoute comme partie suivante
            cur.parts = (cur.parts || []).filter((p) => p.title || p.url);
            cur.parts.push({ title: d.title, url: "", duration: d.durationMin });
            if (!cur.posterUrl) cur.posterUrl = d.posterUrl;
            if (!cur.genre) cur.genre = d.genre;
            if (d.platform && !cur.parts.some((p) => p.url)) cur.platform = d.platform;
            editing = cur; again(); c.toast(fill(T.tmdbAdded, { x: d.title }));
            return;
          }
          editing = { ...cur, title: d.title, year: d.year, genre: d.genre, age: d.age, synopsis: d.synopsis, synopsis_en: d.synopsis_en,
            posterUrl: d.posterUrl || cur.posterUrl, trailer: d.trailer || cur.trailer, platform: d.platform || cur.platform, tmdb: d };
          if (d.kind === "serie") { editing.kind = "serie"; if (!editing.parts || !editing.parts.length || !editing.parts[0].title) editing.parts = [{ title: "", url: "", duration: d.durationMin }]; if (editing.breakMin == null) editing.breakMin = 0; }
          else { editing.kind = "film"; editing.durationMin = d.durationMin; }
          again();
          c.toast(d.platform ? fill(T.tmdbFilledOn, { x: C().PLATFORMS[d.platform].name }) : d.providers.length ? fill(T.tmdbFilledProv, { x: d.providers.slice(0, 3).join(", ") }) : T.tmdbFilled);
        } catch (err) { results.innerHTML = `<p class="notice">${c.esc(err.code === "TMDB_KEY" ? T.tmdbKeyErr : T.tmdbErr)}</p>`; }
      };
      // série : choisir la saison et les épisodes
      if (editing.tmdb && editing.tmdb.kind === "serie" && editing.tmdb.seasons.length) {
        const d = editing.tmdb;
        seasonBox.innerHTML = `<div class="cf-season"><label>${c.esc(T.season)} <select id="cf_sn">${d.seasons.map((x) => `<option value="${x.n}">${c.esc(x.name)} (${x.count})</option>`).join("")}</select></label>
          <label>${c.esc(T.epFrom)} <input type="number" id="cf_e1" min="1" value="1"></label><label>${c.esc(T.epTo)} <input type="number" id="cf_e2" min="1" value="3"></label>
          <button type="button" class="btn btn-sm btn-primary" id="cfEps">${c.esc(T.epAdd)}</button></div>`;
        c.$("#cfEps").onclick = async () => {
          const n = Number(c.$("#cf_sn").value), a = Number(c.$("#cf_e1").value) || 1, z = Math.max(a, Number(c.$("#cf_e2").value) || a);
          try {
            const eps = (await LEONE_TMDB.season(d.tmdbId, n)).filter((e) => e.n >= a && e.n <= z);
            if (!eps.length) { c.toast(T.tmdbNone); return; }
            const cur = readForm();
            cur.parts = eps.map((e) => ({ title: `S${n}E${e.n} · ${e.title}`.slice(0, 120), url: "", duration: e.duration || d.durationMin || 45 }));
            cur.episode = fr(c) ? `Saison ${n} · épisode${eps.length > 1 ? "s" : ""} ${a}${eps.length > 1 ? " à " + z : ""}` : `Season ${n} · episode${eps.length > 1 ? "s" : ""} ${a}${eps.length > 1 ? "–" + z : ""}`;
            editing = cur; again(); c.toast(fill(T.epAdded, { n: eps.length }));
          } catch (err) { c.toast(err.code === "TMDB_KEY" ? T.tmdbKeyErr : T.tmdbErr); }
        };
      }
      const lotr = c.$("#cfLotr");
      if (lotr) lotr.onclick = () => {
        editing = readForm();
        editing.title = editing.title || (fr(c) ? "Marathon Le Seigneur des anneaux" : "The Lord of the Rings marathon");
        editing.genre = editing.genre || "Fantasy · Aventure"; editing.age = editing.age === "tp" ? "12" : editing.age; editing.breakMin = 15;
        editing.parts = fr(c)
          ? [{ title: "La Communauté de l'anneau", url: "", duration: 178 }, { title: "Les Deux Tours", url: "", duration: 179 }, { title: "Le Retour du roi", url: "", duration: 201 }]
          : [{ title: "The Fellowship of the Ring", url: "", duration: 178 }, { title: "The Two Towers", url: "", duration: 179 }, { title: "The Return of the King", url: "", duration: 201 }];
        again(); c.toast(T.lotrDone);
      };
      c.$("#cf_plat").onchange = (e) => { const h = c.$("#cf_watchHelp"); if (h) h.textContent = T.watchHelp[e.target.value] || ""; };
      c.$("#cfCancel").onclick = () => { editing = null; again(); };
      form.onsubmit = async (ev) => {
        ev.preventDefault();
        const s = readForm();
        if (!s.title || !val("cf_start") || (s.kind === "match" && !(s.teams && s.teams.home.name && s.teams.away.name))) { c.toast(T.need); return; }
        if (s.kind !== "film" && s.kind !== "match") {
          s.parts = (s.parts || []).filter((p) => p.title || p.url);
          if (!s.parts.length || s.parts.some((p) => !p.title || !(p.duration > 0))) { c.toast(T.needParts); return; }
        }
        const before = (progCtx.sessions.find((x) => x.id === s.id) || {}).preshow;
        // 🔁 séances récurrentes (nouvelle séance seulement)
        const step = Number(val("cf_rep") || 0), count = step ? Math.max(2, Math.min(12, Number(val("cf_repn")) || 2)) : 1;
        const dates = Array.from({ length: count }, (_, i) => new Date(new Date(s.startsAt).getTime() + i * step * 864e5));
        // ⚠️ conflits avec un événement de la résidence ou une autre séance
        const dur = Number(s.durationMin) || (s.parts || []).reduce((n, p) => n + (Number(p.duration) || 0), 0) || 120;
        const evs = await Store.listEvents().catch(() => []);
        const clash = [];
        dates.forEach((d0) => {
          const a = d0.getTime() - 15 * 60e3, b = d0.getTime() + dur * 60e3;
          evs.forEach((e) => { const es = new Date(e.start).getTime(), ee = e.end ? new Date(e.end).getTime() : es + 3 * 3600e3; if (es < b && ee > a) clash.push(`• ${e.emoji || "📅"} ${c.loc(e, "title")} (${new Date(es).toLocaleString(c.locale(), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })})`); });
          progCtx.sessions.forEach((x) => { if (x.id === s.id || x.status === "cancelled") return; const xs = new Date(x.startsAt).getTime(), xe = C().endOf(x).getTime(); if (xs < b && xe > a) clash.push(`• 🎬 ${x.title} (${new Date(xs).toLocaleString(c.locale(), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })})`); });
        });
        if (clash.length && !confirm(fill(T.conflict, { x: [...new Set(clash)].slice(0, 8).join("\n") }))) return;
        if (count > 1) {
          try { for (const d0 of dates) await Store.cinemaSave({ ...s, id: undefined, startsAt: d0.toISOString() }); editing = null; c.toast(fill(T.savedN, { n: count })); again(); } catch (err) { c.toast(c.errMsg(err)); }
          return;
        }
        try { await Store.cinemaSave(s); if (s.id) pruneMedia(LEONE_PROG.mediaUrls(before), s.preshow, s.id); if (s.fromSuggestion) await Store.cinemaSetSuggestion(s.fromSuggestion, "scheduled").catch(() => {}); editing = null; c.toast(T.saved); again(); } catch (err) { c.toast(c.errMsg(err)); }
      };
    }
    c.$("#cnTmdb").onsubmit = async (ev) => {
      ev.preventDefault();
      const k = c.$("#cn_tmdb").value.trim(); if (!k) return;
      try { await Store.saveTmdbKey(k); LEONE_TMDB.setKey(k); c.toast(T.saved); c.$("#cn_tmdb").value = ""; } catch (err) { c.toast(c.errMsg(err)); }
    };
    const pgDef = c.$("#pgDef");
    LEONE_PROG.bind(c, pgDef, { minutes: () => 15, nComing: progCtx.nComing, loop: () => c.$("#cn_loop").checked, message: () => false });
    c.$("#cn_loop").onchange = () => pgDef.refresh();
    c.$("#cnShow").onsubmit = async (ev) => {
      ev.preventDefault();
      const program = LEONE_PROG.read(pgDef);
      try {
        const cur = await Store.cinemaSettings();
        await Store.cinemaSaveSettings({ ...cur, program, jingle: c.$("#cn_jingle").checked, loop: c.$("#cn_loop").checked, reactions: c.$("#cn_react").checked, trailers: [], ads: [], media: [] });
        pruneMedia(LEONE_PROG.mediaUrls(progCtx.def), program, null);
        progCtx.def = program; c.toast(T.savedShow);
      } catch (err) { c.toast(c.errMsg(err)); }
    };
    const cfgBtn = c.$("#cnCfg");
    if (cfgBtn) cfgBtn.onclick = () => {
      const info = Store.supabaseInfo();
      const json = JSON.stringify({ projectorIp: "192.168.1.52", siteUrl: siteBase(), supabaseUrl: info.url, anonKey: info.anonKey, regieKey: newKey }, null, 2);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
      a.download = "regie.config.json"; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    };
    const ca = c.$("#caAdmin"); if (ca) LEONE_CINEAUTO.bindAdmin(c, ca, again, list);
    const com = c.$("#ccAdmin");
    if (com) window.LEONE_CINECOM.bindAdmin(c, com, again, async (sg) => {
      // « Programmer » une proposition : fiche TMDB complète + date souhaitée à 20 h 30
      const d = new Date(sg.date ? sg.date + "T20:30:00" : Date.now() + 864e5); if (!sg.date) d.setHours(20, 30, 0, 0);
      let x = null; try { x = await LEONE_TMDB.details(sg.media, sg.tmdb); } catch (err) { x = null; }
      editing = { startsAt: d.toISOString(), kind: "film", platform: (x && x.platform) || "other", preshowMin: 15, durationMin: (x && x.durationMin) || sg.runtime || 120, age: (x && x.age) || "tp",
        title: (x && x.title) || sg.title, year: (x && x.year) || sg.year, genre: (x && x.genre) || "", trailer: (x && x.trailer) || "", posterUrl: (x && x.posterUrl) || sg.poster || "",
        synopsis: (x && x.synopsis) || sg.overview || "", synopsis_en: (x && x.synopsis_en) || "", fromSuggestion: sg.id, tmdbId: sg.tmdb, media: sg.media };
      again(); window.scrollTo(0, 0);
    });
    const key = c.$("#cnKey");
    if (key) key.onclick = async () => { if (!confirm(T.newKeyConfirm)) return; try { newKey = await Store.regieNewKey(); again(); } catch (err) { c.toast(c.errMsg(err)); } };
  }

  // changement de page : on ferme la bande-annonce (sinon le son continue)
  window.addEventListener("hashchange", () => { const d = document.getElementById("cineTrailer"); if (d && d.open) d.close(); });
  window.LEONE_CINEMA = { render, renderHome, renderAdmin };
})();
