/* 🔍 Recherche globale : événements, cinéma, pronos, infos, annonces, sondages, mode d'emploi, inventaire. */
(function () {
  "use strict";
  const TX = {
    fr: { ph: "Chercher un événement, un film, un prono, une annonce…", hint: "Tape au moins 2 lettres.", mic: "Parler", micHint: "🎤 Dis par exemple « ouvre la laverie ». Le son est traité par le service vocal de ton navigateur (Google, Apple…).", micErr: "Je n'ai rien entendu, ou le micro est bloqué.", none: "Rien trouvé pour « {q} ».", loading: "Recherche…",
      g: { pages: "🧭 Pages du site", events: "📅 Événements", cinema: "🎬 Cinéma", bets: "🎯 Pronos", infos: "📢 Infos", ads: "🤝 Annonces", polls: "📊 Sondages", guide: "📖 Mode d'emploi", inv: "📦 Inventaire", rules: "📖 Règles de jeux" } },
    en: { ph: "Search an event, a film, a prediction, an ad…", hint: "Type at least 2 letters.", mic: "Speak", micHint: "🎤 Say for example “open the laundry”. The sound is handled by your browser's voice service (Google, Apple…).", micErr: "I didn't hear anything, or the microphone is blocked.", none: "Nothing found for “{q}”.", loading: "Searching…",
      g: { pages: "🧭 Site pages", events: "📅 Events", cinema: "🎬 Cinema", bets: "🎯 Predictions", infos: "📢 News", ads: "🤝 Classifieds", polls: "📊 Polls", guide: "📖 How-to guide", inv: "📦 Inventory", rules: "📖 Game rules" } }
  };
  const T = (c) => (c.lang() === "fr" || String(c.lang()).startsWith("gcf") ? TX.fr : TX.en);
  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const hay = (o) => norm(Object.values(o || {}).map((v) => (typeof v === "string" ? v : Array.isArray(v) ? v.filter((x) => typeof x === "string").join(" ") : "")).join(" "));
  const safe = (p) => Promise.resolve(p).catch(() => null);
  let cache = null, cacheAt = 0, lastQ = "";

  async function load(c) {
    if (cache && Date.now() - cacheAt < 120e3) return cache;
    const day = (iso) => (iso ? new Date(iso).toLocaleDateString(c.locale(), { weekday: "short", day: "numeric", month: "short" }) : "");
    const [events, cine, infos, ads, polls, guide, inv, lg, leone] = await Promise.all([
      safe(Store.listEvents()), safe(Store.cinemaList({ sinceHours: 24 * 60 })), safe(Store.listAnnouncements()), safe(Store.listClassifieds()),
      safe(Store.listPolls()), safe(Store.listGuide()), safe(Store.getInventory()),
      Store.remote ? safe(Store.betsPublic("lg")) : null, Store.remote ? safe(Store.betsPublic("leone")) : null
    ]);
    const items = [];
    ((window.LEONE_REGLES && await safe(LEONE_REGLES.index())) || []).forEach((r) => items.push({ g: "rules", title: r.title, sub: String(r.sub || "").slice(0, 90), href: r.href, h: norm(r.words) }));
    (events || []).forEach((e) => items.push({ g: "events", title: `${e.emoji || "📅"} ${c.loc(e, "title")}`, sub: [day(e.start), c.loc(e, "location")].filter(Boolean).join(" · "), href: `#/event/${encodeURIComponent(e.id)}`, h: hay(e), at: e.start }));
    (cine || []).forEach((s) => items.push({ g: "cinema", title: `🎬 ${s.title}${s.year ? ` (${s.year})` : ""}`, sub: day(s.startsAt), href: "#/cinema", h: hay(s), at: s.startsAt }));
    [[lg, "🐺"], [leone, "🎯"]].forEach(([r, em]) => ((r && r.bets) || []).forEach((b) => items.push({ g: "bets", title: `${em} ${b.title}`, sub: b.round || "", href: `#/paris/${b.league || (em === "🐺" ? "lg" : "leone")}`, h: hay(b) })));
    (infos || []).forEach((a) => items.push({ g: "infos", title: `📢 ${c.loc(a, "title")}`, sub: String(c.loc(a, "body") || "").slice(0, 90), href: "#/infos", h: hay(a) }));
    (ads || []).forEach((a) => items.push({ g: "ads", title: a.title, sub: String(a.body || "").slice(0, 90), href: "#/ads", h: hay(a) }));
    (polls || []).forEach((p) => items.push({ g: "polls", title: `📊 ${c.loc(p, "question")}`, sub: "", href: "#/polls", h: hay({ ...p, o: (p.options || []).join(" "), e: (p.options_en || []).join(" ") }) }));
    (guide || []).forEach((a) => items.push({ g: "guide", title: `${a.emoji || "📖"} ${c.loc(a, "title")}`, sub: "", href: "#/guide", h: hay(a), anchor: `guide-${a.id}` }));
    if (inv && inv.items) {
      const gname = (id) => { const g = inv.groups.find((x) => x.id === id); return g ? `${g.emoji || ""} ${c.loc(g, "name")}` : ""; };
      inv.items.forEach((i) => items.push({ g: "inv", title: `${c.loc(i, "name")} ×${i.qty}`, sub: gname(i.groupId), href: "#/inventory", h: hay(i) }));
    }
    cache = items; cacheAt = Date.now();
    return items;
  }

  function results(c, items, q) {
    const L = T(c), words = norm(q).split(/\s+/).filter(Boolean);
    if (norm(q).trim().length < 2) return `<p class="card-meta">${c.esc(L.hint)}</p>`;
    const nav = window.LEONE_HUBS ? LEONE_HUBS.pages(c).map((p) => ({ g: "pages", title: p.title, sub: p.sub, href: p.href, h: norm(p.words) })) : [];
    // les mini-jeux de la Boîte à Jeux se trouvent aussi par leur nom (sauf ceux qui ont déjà leur tuile)
    if (window.LEONE_TOYBOX) { const f = L === TX.fr; LEONE_TOYBOX.PHONE.forEach((g) => { const href = LEONE_TOYBOX.phoneHref(g[6]); if (!nav.some((n) => n.href === href)) nav.push({ g: "pages", title: `${g[0]} ${g[f ? 1 : 2]}`, sub: g[f ? 3 : 4], href, h: norm(g.slice(1, 5).join(" ")) }); }); }
    const hit = [...nav, ...items].filter((it) => words.every((w) => it.h.includes(w) || norm(it.title).includes(w)));
    if (!hit.length) return `<div class="empty">${c.esc(L.none.replace("{q}", q))}</div>`;
    const order = Object.keys(L.g);
    return order.filter((g) => hit.some((x) => x.g === g)).map((g) => {
      const rows = hit.filter((x) => x.g === g).sort((a, b) => String(b.at || "").localeCompare(String(a.at || ""))).slice(0, 12);
      return `<section class="sr-group"><h2>${c.esc(L.g[g])} <span class="card-meta">(${hit.filter((x) => x.g === g).length})</span></h2>
        ${rows.map((r) => `<a class="sr-item" href="${c.esc(r.href)}" ${r.anchor ? `data-anchor="${c.esc(r.anchor)}"` : ""}><strong>${c.esc(r.title)}</strong>${r.sub ? `<span class="card-meta">${c.esc(r.sub)}</span>` : ""}</a>`).join("")}</section>`;
    }).join("");
  }

  /** « ouvre la laverie » → { href, title } ; sinon { q } à chercher */
  function voice(c, txt) {
    const m = norm(txt).match(/^(?:ouvre|ouvrir|va|aller|montre|affiche|lance|open|go|show|start)(?:[- ]moi)?\s+(.+)$/), q = (m ? m[1] : norm(txt)).replace(/^(?:sur|a|au|aux|dans|to)\s+/, "").replace(/^(?:l'|l’|la |le |les |the |my |mon |ma |mes )/, "").trim();
    if (m && q) { const P = LEONE_HUBS.pages(c).filter((p) => p.href.startsWith("#/")), name = (p) => norm(p.title).replace(/^[^a-z0-9]+/, ""), hit = P.find((p) => name(p) === q) || P.find((p) => name(p).includes(q)) || P.find((p) => q.split(" ").every((w) => norm(p.words).includes(w))); if (hit) return hit; }
    return { q: m ? q : txt };
  }
  async function render(c) {
    const root = c.$("#searchRoot"), L = T(c);
    root.innerHTML = `<div class="sr-box"><span aria-hidden="true">🔍</span><input type="search" id="srQ" placeholder="${c.esc(L.ph)}" aria-label="${c.esc(L.ph)}" autocomplete="off" value="${c.esc(lastQ)}">${window.LEONE_VOICE && LEONE_VOICE.ok ? `<button type="button" class="btn btn-sm mic" id="srMic" aria-pressed="false" aria-label="${c.esc(L.mic)}">🎤</button>` : ""}</div>${window.LEONE_VOICE && LEONE_VOICE.ok ? `<p class="card-meta">${c.esc(L.micHint)}</p>` : ""}
      <div id="srOut" aria-live="polite"><p class="card-meta">${c.esc(lastQ ? L.loading : L.hint)}</p></div>`;
    const inp = c.$("#srQ"), out = c.$("#srOut");
    inp.focus();
    let items = null, timer;
    const run = async () => { lastQ = inp.value; if (!items) items = await load(c); out.innerHTML = results(c, items, inp.value); };
    inp.oninput = () => { clearTimeout(timer); timer = setTimeout(run, 180); };
    out.onclick = (e) => { const a = e.target.closest("[data-anchor]"); if (a) { const id = a.dataset.anchor; setTimeout(() => { const el = document.getElementById(id); if (el) { el.open = true; el.scrollIntoView({ block: "start" }); } }, 700); } };
    const mic = c.$("#srMic"); if (mic) mic.onclick = () => LEONE_VOICE.listen(mic, c.locale(), (txt) => { const v = voice(c, txt); if (v.href) { c.toast(v.title); location.hash = v.href; } else { inp.value = v.q; run(); } }, () => c.toast(L.micErr));
    if (lastQ) run(); else load(c).then((x) => (items = x));
  }
  window.LEONE_SEARCH = { render, _norm: norm, _voice: voice };
})();
