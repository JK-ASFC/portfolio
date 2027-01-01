/* LEONE — 🗓️ Organiser → Planning (#/admin/planning) : un calendrier où poser une date crée le vrai événement du site.
   On part d'un jour, d'une proposition des résidents ou d'un modèle ; on déplace un événement en le glissant (ordinateur) ou avec « Déplacer ».
   #/admin/planning/<id de proposition> arrive avec cette proposition déjà en main. Aucune table à part : mêmes événements que le reste du site. */
(function () {
  "use strict";
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const safe = (p, d) => Promise.resolve(p).then((x) => (x == null ? d : x), () => d);
  const pad = (n) => String(n).padStart(2, "0");
  const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const dateOf = (k) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (k, n) => { const d = dateOf(k); d.setDate(d.getDate() + n); return keyOf(d); };
  const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const endOf = (ev) => (ev.end ? new Date(ev.end) : new Date(new Date(ev.start).getTime() + 3 * 3600e3));
  const copy = (x) => JSON.parse(JSON.stringify(x));
  const PLACES = [["Salle commune", "Common room"], ["Salle ciné", "Cinema room"], ["Terrasse", "Terrace"], ["Devant la résidence", "In front of the residence"]];
  const HOURS = [["12:00", "15:00", "☀️", "Midi", "Lunch"], ["16:00", "19:00", "🍪", "Goûter", "Tea time"], ["19:00", "23:00", "🌙", "Soirée", "Evening"], ["20:30", "23:30", "🌃", "Tard", "Late"]];
  // une proposition reconnue reprend le modèle qui a le même emoji (liste, questions, traduction) ; sans modèle, seulement l'emoji
  const GUESS = [[/internation|tour du monde|world food/, "🌍"], [/tourno|tournament/, "🏆"], [/loups?[ -]?garou|werewol/, "🐺"], [/crepe|pancake/, "🥞"], [/karaoke/, "🎤"], [/blind ?test|music quiz/, "🎧"], [/brunch/, "🥐"], [/pique-?nique|picnic/, "🧺"],
    [/halloween/, "🎃"], [/raclette/, "🧀"], [/galette/, "👑"], [/casino|poker/, "🎰"], [/pyjama|pajama/, "🛌"], [/annees 80|80s/, "🕺"], [/jeux? de societe|board ?game/, "🎲"], [/\bfilm|movie|\bcine/, "🎬"],
    [/bowling/, "🎳"], [/laser/, "🔫"], [/arcade/, "🕹️"], [/pizza/, "🍕"], [/barbecue|bbq/, "🍖"], [/foot|match/, "⚽"]];
  const EMOJI = /\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*/gu;

  let month = null, sel = "", carry = null, last = null; // carry = { kind: "idea" | "tpl" | "event", ... } : ce qu'on est en train de poser

  async function load(c) {
    const [events, stats, props, cine, saved, auto] = await Promise.all([
      Store.listEvents(), safe(Store.stats(), {}), safe(Store.listProposals(), []), safe(Store.cinemaList({ sinceHours: 24 * 60 }), []), safe(Store.eventTemplates(), []), safe(Store.pushAutoGet(), null)
    ]);
    const linked = new Set(events.map((e) => e.proposalId).filter(Boolean)), titles = new Set(events.flatMap((e) => [norm(e.title), norm(e.title_en)]));
    // à poser : les idées pas encore refusées et sans événement, les plus aimées d'abord
    const ideas = props.filter((p) => p.status !== "rejected" && !linked.has(p.id) && !(p.status === "accepted" && titles.has(norm(p.title))))
      .sort((a, b) => ((b.likes || 0) - (b.dislikes || 0)) - ((a.likes || 0) - (a.dislikes || 0)));
    const tpls = [...saved.map((x) => ({ ...x, mine: true })), ...c.templates()];
    const kinds = (auto && auto.kinds) || {};
    return { events: events.filter((e) => e.start), stats, ideas, cine: cine.filter((s) => s.status !== "cancelled"), tpls, push: Boolean(auto && auto.on && kinds.events_new !== false) };
  }

  /* ---------- préparer un événement à partir d'une idée ou d'un modèle ---------- */
  const blank = () => ({ emoji: "🎉", title: "", title_en: "", description: "", description_en: "", category: "", category_en: "", location: PLACES[0][0], location_en: PLACES[0][1], theme: "sunset", allowGuests: true, capacity: 0, items: [], questions: [] });
  const up = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function fromIdea(D, p) {
    const found = p.title.match(EMOJI) || [], clean = up(p.title.replace(EMOJI, "").replace(/\s+/g, " ").trim()) || p.title;
    const two = clean.split(/\s+\|\s+/), n = norm(p.title), g = GUESS.find(([re]) => re.test(n));
    const tpl = g && D.tpls.find((x) => !x.mine && x.data.emoji === g[1]), base = { ...blank(), ...(tpl ? copy(tpl.data) : {}) };
    const en = p.lang === "en", desc = String(p.description || "").trim(), cap = desc && up(desc);
    return { ...base, proposalId: p.id, emoji: g ? g[1] : found[0] || "🎉", title: two[0], title_en: two.length === 2 ? up(two[1]) : en ? clean : "",
      description: en ? (tpl && base.description) || cap : cap || base.description, description_en: en ? cap || base.description_en : cap ? "" : base.description_en };
  }
  const fromTpl = (x) => ({ ...blank(), ...copy(x.data) });

  /* ---------- calendrier ---------- */
  const time = (c, d) => d.toLocaleTimeString(c.locale(), { hour: "2-digit", minute: "2-digit" });
  const longDay = (c, k) => up(dateOf(k).toLocaleDateString(c.locale(), { weekday: "long", day: "numeric", month: "long" }));
  /** Tout ce qui occupe un jour. Un événement de plusieurs jours est rappelé chaque jour ; une soirée qui finit tard reste sur son jour. */
  function itemsOn(c, D, k) {
    const a = dateOf(k), b = dateOf(addDays(k, 1)), out = [];
    D.events.forEach((e) => {
      const s = new Date(e.start); if (s >= b) return;
      const on = s >= a, more = !on && endOf(e) - s > 864e5 && endOf(e) > a;
      if (on || more) out.push({ ev: e, at: on ? s : a, more, emoji: e.emoji || "📅", title: c.loc(e, "title") });
    });
    D.cine.forEach((x) => { const s = new Date(x.startsAt); if (s >= a && s < b) out.push({ cine: x, at: s, emoji: "🎬", title: x.title }); });
    return out.sort((x, y) => x.at - y.at);
  }
  function gridHTML(c, D, t) {
    const e = c.esc, y = month.getFullYear(), m = month.getMonth(), lead = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate(), today = keyOf(new Date());
    let cells = `<span class="pla-pad"></span>`.repeat(lead);
    for (let d = 1; d <= n; d++) {
      const k = `${y}-${pad(m + 1)}-${pad(d)}`, L = itemsOn(c, D, k), past = k < today;
      cells += `<div class="pla-day ${past ? "is-past" : ""} ${k === today ? "is-today" : ""} ${k === sel ? "is-sel" : ""} ${L.length ? "has" : ""}" data-day="${k}">
        <button type="button" class="pla-hit" aria-label="${e(longDay(c, k))}${L.length ? ` · ${L.length}` : ""}" ${k === today ? 'aria-current="date"' : ""}><strong>${d}</strong></button>
        ${L.slice(0, 3).map((x) => `<button type="button" tabindex="-1" class="pla-ev ${x.cine ? "is-cine" : `th-${e(x.ev.theme || "sunset")}`} ${x.more ? "is-more" : ""}" ${x.ev && !x.more ? `draggable="true" data-ev="${e(x.ev.id)}"` : ""} title="${e(x.title)}"><i aria-hidden="true">${e(x.emoji)}</i><span>${x.more ? "" : `<b>${e(time(c, x.at))}</b> `}${e(x.title)}</span></button>`).join("")}
        ${L.length > 3 ? `<small class="pla-plus">+${L.length - 3}</small>` : ""}</div>`;
    }
    const dow = [...Array(7)].map((_, i) => `<span class="pla-dow">${e(new Date(2024, 0, 1 + i).toLocaleDateString(c.locale(), { weekday: "short" }))}</span>`).join("");
    return `<div class="pla-head"><button type="button" class="btn btn-sm" data-nav="-1" aria-label="${e(t("Mois précédent", "Previous month"))}">◀</button>
        <h2>${e(up(month.toLocaleDateString(c.locale(), { month: "long", year: "numeric" })))}</h2>
        <button type="button" class="btn btn-sm" data-nav="1" aria-label="${e(t("Mois suivant", "Next month"))}">▶</button><button type="button" class="btn btn-sm" data-nav="0">${e(t("Aujourd'hui", "Today"))}</button></div>
      <div class="pla-grid">${dow}${cells}</div>`;
  }
  function rowHTML(c, D, x, t, withDay) {
    const e = c.esc, when = `${withDay ? `${longDay(c, keyOf(x.at))} · ` : ""}${time(c, x.at)}`;
    if (x.cine) return `<li class="pla-row"><span class="pla-em" aria-hidden="true">🎬</span><div><strong>${e(x.title)}</strong><small>${e(when)} · ${e(t("séance de cinéma", "film screening"))}</small></div><div class="btn-row"><a class="btn btn-sm" href="#/admin/cinema">${e(t("Voir les séances", "See screenings"))}</a></div></li>`;
    const ev = x.ev, s = D.stats[ev.id] || {}, over = endOf(ev) < new Date(), id = encodeURIComponent(ev.id);
    return `<li class="pla-row"><span class="pla-em" aria-hidden="true">${e(x.emoji)}</span><div><strong>${e(x.title)}</strong><small>${e(when)}${c.loc(ev, "location") ? ` · 📍 ${e(c.loc(ev, "location"))}` : ""}${ev.infoOnly ? "" : ` · ${e(c.tp("participants", s.headcount || 0))}`}</small></div>
      <div class="btn-row">${over ? `<a class="btn btn-sm" href="#/event/${id}">${e(c.t("adm.view"))}</a>` : `<a class="btn btn-sm" href="#/admin/edit/${id}">✏️ ${e(c.t("adm.edit"))}</a><button type="button" class="btn btn-sm" data-move="${e(ev.id)}">↔️ ${e(t("Déplacer", "Move"))}</button>`}
        ${ev.infoOnly ? "" : `<a class="btn btn-sm" href="#/admin/responses/${id}">${e(c.t("adm.responses"))}</a>`}${over ? "" : `<button type="button" class="btn btn-sm btn-danger" data-del="${e(ev.id)}">${e(c.t("adm.del"))}</button>`}</div></li>`;
  }
  /** Sous le calendrier : le jour choisi, sinon ce qui reste à venir dans le mois affiché. */
  function listHTML(c, D, t) {
    const e = c.esc, today = keyOf(new Date());
    if (sel) {
      const L = itemsOn(c, D, sel);
      return `<div class="admin-bar"><h2>${e(longDay(c, sel))}</h2><div class="btn-row">${sel >= today ? `<button type="button" class="btn btn-sm btn-primary" data-add="${sel}">＋ ${e(t("Ajouter ce jour-là", "Add on this day"))}</button>` : ""}<button type="button" class="btn btn-sm" data-unsel>${e(t("Tout le mois", "Whole month"))}</button></div></div>
        ${L.length ? `<ul class="pla-list">${L.map((x) => rowHTML(c, D, x, t)).join("")}</ul>` : `<p class="card-meta">${e(t("Rien ce jour-là.", "Nothing that day."))}</p>`}`;
    }
    const n = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate(), seen = new Set(), L = [];
    for (let d = 1; d <= n; d++) itemsOn(c, D, `${month.getFullYear()}-${pad(month.getMonth() + 1)}-${pad(d)}`).forEach((x) => {
      const id = x.ev ? x.ev.id : "cine-" + x.cine.id; if (seen.has(id) || (x.ev ? endOf(x.ev) : x.at) < new Date()) return;
      seen.add(id); L.push(x);
    });
    return `<h2>${e(t("À venir ce mois-ci", "Coming up this month"))}</h2>${L.length ? `<ul class="pla-list">${L.map((x) => rowHTML(c, D, x, t, true)).join("")}</ul>` : `<p class="card-meta">${e(t("Rien de prévu. Touche un jour pour commencer.", "Nothing planned. Tap a day to start."))}</p>`}`;
  }
  const ideaHTML = (c, p) => `<button type="button" class="pla-idea" draggable="true" data-idea="${c.esc(p.id)}" aria-pressed="${Boolean(carry && carry.kind === "idea" && carry.p.id === p.id)}"><strong>${c.esc(p.title)}</strong><small>👍 ${p.likes || 0}${p.whenText ? ` · ${c.esc(p.whenText)}` : ""}</small></button>`;
  function trayHTML(c, D, t) {
    const e = c.esc;
    return `<section class="panel pla-tray"><h2>💡 ${e(t("Proposé par les voisins", "Suggested by neighbours"))}</h2>
        <p class="card-meta">${e(t("Choisis une idée, puis le jour.", "Pick an idea, then a day."))}</p>
        ${D.ideas.length ? `<div class="pla-ideas">${D.ideas.map((p) => ideaHTML(c, p)).join("")}</div>` : `<p class="card-meta">${e(t("Toutes les propositions ont leur date 👍", "Every suggestion has its date 👍"))}</p>`}
        <h2>⭐ ${e(t("Soirées toutes prêtes", "Ready-made events"))}</h2>
        <div class="pla-tpls">${D.tpls.map((x, i) => `<button type="button" class="chip" draggable="true" data-tpl="${i}" aria-pressed="${Boolean(carry && carry.kind === "tpl" && carry.i === i)}">${x.mine ? "💾 " : ""}${e(x.name)}</button>`).join("")}</div></section>`;
  }
  const carryName = (c) => (carry.kind === "idea" ? carry.p.title : carry.kind === "tpl" ? carry.x.name : `${carry.ev.emoji || ""} ${c.loc(carry.ev, "title")}`).trim();

  async function render(c, tabs, ideaId) {
    const root = c.$("#adminRoot"), fr = isFr(c), t = (a, b) => (fr ? a : b), e = c.esc;
    if (!month) { month = new Date(); month.setDate(1); }
    carry = null; sel = ""; last = null;
    let D = await load(c);
    if (ideaId) { const p = D.ideas.find((x) => x.id === ideaId); if (p) carry = { kind: "idea", p }; }
    root.innerHTML = `${tabs}<div class="pla" id="plaRoot"><div id="plaTray"></div><div class="pla-main"><div id="plaMsg" aria-live="polite"></div><section class="panel" id="plaCal"></section><section class="panel" id="plaList"></section></div></div>`;
    const box = c.$("#plaRoot");
    const draw = () => {
      if (!box.isConnected) return;
      const tray = c.$("#plaTray"), keep = [...tray.querySelectorAll(".pla-ideas, .pla-tpls")].map((x) => x.scrollLeft);
      box.classList.toggle("is-carry", Boolean(carry));
      tray.innerHTML = trayHTML(c, D, t);
      tray.querySelectorAll(".pla-ideas, .pla-tpls").forEach((x, i) => { x.scrollLeft = keep[i] || 0; });
      c.$("#plaCal").innerHTML = gridHTML(c, D, t);
      c.$("#plaList").innerHTML = listHTML(c, D, t);
      c.$("#plaMsg").innerHTML = carry ? `<div class="pla-bar"><span>👉 ${e(t("Touche le jour pour", "Tap the day for"))} <strong>${e(carryName(c))}</strong></span><button type="button" class="btn btn-sm" data-drop>${e(t("Annuler", "Cancel"))}</button></div>`
        : last ? `<div class="pla-bar is-ok"><span>✅ <strong>${e(`${last.ev.emoji} ${c.loc(last.ev, "title")}`)}</strong> ${e(last.ids.length > 1 ? t(`est en ligne (${last.ids.length} dates)`, `is live (${last.ids.length} dates)`) : t(`est en ligne, ${longDay(c, last.ev.start.slice(0, 10)).toLowerCase()}`, `is live, ${longDay(c, last.ev.start.slice(0, 10))}`))}</span><a class="btn btn-sm" href="#/event/${encodeURIComponent(last.ev.id)}">${e(c.t("adm.view"))}</a><button type="button" class="btn btn-sm" data-undo>↩️ ${e(t("Annuler", "Undo"))}</button></div>` : "";
    };
    const reload = async () => { D = await load(c); draw(); };
    const pick = (x) => { carry = x; last = null; draw(); if (x && c.$("#plaCal").getBoundingClientRect().top > innerHeight * 0.5) box.querySelector(".pla-main").scrollIntoView({ block: "start", behavior: "smooth" }); };
    /** Supprime des événements ; l'idée d'origine redevient une proposition à poser. */
    const remove = async (ids) => {
      const gone = D.events.filter((x) => ids.includes(x.id));
      for (const id of ids) await Store.deleteEvent(id);
      for (const pid of new Set(gone.map((x) => x.proposalId).filter(Boolean))) if (!D.events.some((x) => x.proposalId === pid && !ids.includes(x.id))) await safe(Store.setProposalStatus(pid, "new"), null);
    };
    const tryDo = async (fn) => { try { await fn(); } catch (err) { if (!err.code) console.error(err); c.toast(c.errMsg(err)); } };
    async function move(ev, k) {
      const from = ev.start.slice(0, 10), n = Math.round((dateOf(k) - dateOf(from)) / 864e5), s = D.stats[ev.id] || {};
      carry = null; if (!n) return draw();
      if (s.replies && !confirm(t(`${s.replies} réponse(s) déjà reçue(s). Les inscrits ne sont pas prévenus du changement de date : pense à leur dire. Déplacer au ${longDay(c, k).toLowerCase()} ?`, `${s.replies} reply(ies) already in. They won't be told about the new date: remember to tell them. Move to ${longDay(c, k)}?`))) return draw();
      const { id, ...data } = ev, sh = (v) => (v ? addDays(v.slice(0, 10), n) + v.slice(10) : v);
      await Store.saveEvent({ id, ...data, start: sh(ev.start), end: sh(ev.end) });
      c.toast(`${t("Déplacé au", "Moved to")} ${longDay(c, k).toLowerCase()} ✓`); sel = k; await reload();
    }
    const place = (k) => tryDo(async () => {
      if (k < keyOf(new Date())) { c.toast(t("Ce jour est déjà passé.", "That day is already over.")); return; }
      const x = carry; if (x.kind === "event") return move(x.ev, k);
      compose(c, D, t, k, x.kind === "idea" ? fromIdea(D, x.p) : fromTpl(x.x), x.kind === "idea" ? x.p : null, done);
    });
    const done = async (ev, ids) => { carry = null; sel = ""; last = { ev, ids }; month = dateOf(ev.start.slice(0, 10)); month.setDate(1); await reload(); c.$("#plaMsg").scrollIntoView({ block: "center" }); };
    draw();

    box.onclick = (ev) => {
      const q = (s) => ev.target.closest(s); let b;
      if ((b = q("[data-nav]"))) { const n = Number(b.dataset.nav); month = n ? new Date(month.getFullYear(), month.getMonth() + n, 1) : new Date(new Date().setDate(1)); sel = ""; return draw(); }
      if ((b = q("[data-idea]"))) { const p = D.ideas.find((x) => x.id === b.dataset.idea); return pick(carry && carry.p === p ? null : { kind: "idea", p }); }
      if ((b = q("[data-tpl]"))) { const i = Number(b.dataset.tpl); return pick(carry && carry.i === i ? null : { kind: "tpl", i, x: D.tpls[i] }); }
      if (q("[data-drop]")) return pick(null);
      if (q("[data-unsel]")) { sel = ""; return draw(); }
      if ((b = q("[data-add]"))) return compose(c, D, t, b.dataset.add, null, null, done);
      if ((b = q("[data-move]"))) return pick({ kind: "event", ev: D.events.find((x) => x.id === b.dataset.move) });
      if (q("[data-undo]")) { const ids = last.ids; last = null; return tryDo(async () => { await remove(ids); c.toast(t("C'est annulé.", "Undone.")); await reload(); }); }
      if ((b = q("[data-del]"))) { const x = D.events.find((y) => y.id === b.dataset.del); if (confirm(c.t("adm.delConfirm", { t: c.loc(x, "title") }))) tryDo(async () => { last = null; await remove([x.id]); c.toast(c.t("adm.deleted")); await reload(); }); return; }
      if ((b = q("[data-day]"))) {
        const k = b.dataset.day; if (carry) return place(k);
        last = null;
        if (!itemsOn(c, D, k).length && k >= keyOf(new Date())) { sel = ""; draw(); return compose(c, D, t, k, null, null, done); }
        sel = sel === k ? "" : k; draw();
        if (sel && c.$("#plaList").getBoundingClientRect().top > innerHeight - 160) c.$("#plaList").scrollIntoView({ block: "center", behavior: "smooth" });
      }
    };
    /* glisser-déposer (souris) : même chemin que le toucher, sans redessiner pendant le geste */
    const over = (k) => box.querySelectorAll(".pla-day.is-over").forEach((x) => { if (x.dataset.day !== k) x.classList.remove("is-over"); });
    box.ondragstart = (ev) => {
      const el = ev.target.closest("[draggable=true]"); if (!el) return; const s = el.dataset;
      carry = s.idea ? { kind: "idea", p: D.ideas.find((x) => x.id === s.idea) } : s.tpl ? { kind: "tpl", i: Number(s.tpl), x: D.tpls[Number(s.tpl)] } : { kind: "event", ev: D.events.find((x) => x.id === s.ev) };
      ev.dataTransfer.effectAllowed = "move"; ev.dataTransfer.setData("text/plain", carryName(c));
    };
    box.ondragover = (ev) => { const d = ev.target.closest("[data-day]"); over(d && d.dataset.day); if (!carry || !d || d.classList.contains("is-past")) return; ev.preventDefault(); d.classList.add("is-over"); };
    box.ondrop = (ev) => { const d = ev.target.closest("[data-day]"); if (!carry || !d) return; ev.preventDefault(); const k = d.dataset.day; place(k); };
    box.ondragend = () => { over(""); if (!carry) return; if (!document.querySelector("#plaDlg[open]")) carry = null; draw(); };
  }

  /* ---------- la fiche : tout sur un écran, le reste dans l'éditeur complet ---------- */
  function compose(c, D, t, day, draft, idea, done) {
    const e = c.esc; let d = draft || blank();
    let dlg = document.getElementById("plaDlg");
    if (!dlg) { dlg = document.createElement("dialog"); dlg.id = "plaDlg"; dlg.className = "pla-dlg"; document.body.appendChild(dlg); addEventListener("hashchange", () => dlg.open && dlg.close()); }
    dlg.setAttribute("aria-label", t("Nouvel événement", "New event"));
    const packs = [["apero", "🥨", t("Apéro", "Snacks")], ["repas", "🍲", t("Repas", "Meal")], ["matos", "🔊", t("Matériel", "Gear")]];
    let when = { day, from: "19:00", to: "23:00", rep: "", n: 4 };
    const bits = (p) => [p.name && t(`Proposé par ${p.name}`, `Suggested by ${p.name}`), p.whenText && `🗓️ ${p.whenText}`, p.needs && `🧺 ${p.needs}`].filter(Boolean).join(" · ");
    const itemsHTML = () => d.items.length ? d.items.map((x, i) => `<button type="button" class="chip" data-rmi="${i}" aria-label="${e(t("Retirer", "Remove"))} ${e(x.label)}">${e(x.emoji)} ${e(c.loc(x, "label"))} ×${x.needed} ✕</button>`).join("") : `<span class="card-meta">${e(t("Rien pour l'instant.", "Nothing yet."))}</span>`;
    function paint() {
      const start = draft ? "" : `<div class="field"><label for="pl_from">${e(t("Partir d'une idée", "Start from an idea"))}</label><select id="pl_from"><option value="">${e(t("Non, je pars de zéro", "No, start from scratch"))}</option>
        ${D.ideas.length ? `<optgroup label="${e(t("Proposé par les voisins", "Suggested by neighbours"))}">${D.ideas.map((p, i) => `<option value="i${i}">${e(p.title)} (👍 ${p.likes || 0})</option>`).join("")}</optgroup>` : ""}<optgroup label="${e(t("Soirées toutes prêtes", "Ready-made events"))}">${D.tpls.map((x, i) => `<option value="t${i}">${e(x.name)}</option>`).join("")}</optgroup></select></div>`;
      dlg.innerHTML = `<form class="form" id="plaForm" novalidate>
        <div class="pla-dh"><div><small>${e(t("Nouvel événement", "New event"))}</small><h2 id="pl_day">${e(longDay(c, when.day))}</h2></div><button type="button" class="icon-btn" data-x aria-label="${e(t("Fermer", "Close"))}">✕</button></div>
        ${start}${idea && bits(idea) ? `<p class="notice">💡 ${e(bits(idea))}</p>` : ""}
        <div class="pla-ttl"><div class="field"><label for="pl_emoji">Emoji</label><input type="text" id="pl_emoji" name="emoji" maxlength="8" value="${e(d.emoji)}"></div>
          <div class="field"><label for="pl_title">${e(t("Nom", "Name"))}</label><input type="text" id="pl_title" name="title" maxlength="80" required value="${e(d.title)}" placeholder="${e(t("Ex. : Soirée jeux", "E.g. Game night"))}"></div></div>
        <div class="field"><span class="label">${e(t("Quand", "When"))}</span><div class="pla-chips">${HOURS.map(([a, b, i, f, g]) => `<button type="button" class="chip ${a === when.from && b === when.to ? "is-active" : ""}" data-h="${a}|${b}">${i} ${e(t(f, g))}</button>`).join("")}</div>
          <div class="pla-when"><label>${e(t("Jour", "Day"))}<input type="date" name="day" value="${when.day}" required></label><label>${e(t("Début", "Start"))}<input type="time" name="from" value="${when.from}" required></label><label>${e(t("Fin", "End"))}<input type="time" name="to" value="${when.to}"></label></div></div>
        <div id="plaWarn" role="status"></div>
        <div class="field"><label for="pl_loc">${e(t("Où", "Where"))}</label><div class="pla-chips">${PLACES.map((p, i) => `<button type="button" class="chip ${p[0] === d.location ? "is-active" : ""}" data-pl="${i}">${e(t(p[0], p[1]))}</button>`).join("")}</div><input type="text" id="pl_loc" name="location" maxlength="80" value="${e(d.location)}"></div>
        <div class="field"><label for="pl_desc">${e(t("Description", "Description (French)"))}</label><textarea id="pl_desc" name="description" rows="3" maxlength="2000">${e(d.description)}</textarea></div>
        <div class="field"><span class="label">${e(t("Ce que les gens peuvent apporter", "What people can bring"))}</span><div class="pla-chips" id="plaItems">${itemsHTML()}</div><div class="pla-chips">${packs.map(([k, i, l]) => `<button type="button" class="btn btn-sm" data-pack="${k}">＋ ${i} ${e(l)}</button>`).join("")}</div></div>
        <details class="oa-row"><summary>${e(t("Version anglaise et répétition", "English version and repeat"))}</summary><div class="form">
          <div class="field"><label for="pl_ten">${e(t("Nom en anglais", "Name in English"))}</label><input type="text" id="pl_ten" name="title_en" maxlength="80" value="${e(d.title_en || "")}"></div>
          <div class="field"><label for="pl_den">${e(t("Description en anglais", "Description in English"))}</label><textarea id="pl_den" name="description_en" rows="3" maxlength="2000">${e(d.description_en || "")}</textarea></div>
          <div class="pla-when"><label>${e(t("Répéter", "Repeat"))}<select name="repeat">${[["", t("Une seule fois", "Just once")], ["w", t("Chaque semaine", "Every week")], ["2w", t("Toutes les 2 semaines", "Every 2 weeks")], ["m", t("Chaque mois", "Every month")]].map(([v, l]) => `<option value="${v}" ${v === when.rep ? "selected" : ""}>${e(l)}</option>`).join("")}</select></label><label>${e(t("Nombre de dates", "Number of dates"))}<input type="number" name="repeatN" min="2" max="12" value="${when.n}"></label></div></div></details>
        <div class="pla-foot"><button type="submit" class="btn btn-primary">✅ ${e(t("Créer l'événement", "Create the event"))}</button><button type="button" class="btn btn-sm" data-full>${e(t("Plus de réglages", "More settings"))}</button>
          <small class="card-meta">${e(D.push ? t("Visible tout de suite sur le site, et les abonnés reçoivent une notification.", "Live on the site straight away, and subscribers get a notification.") : t("Visible tout de suite sur le site.", "Live on the site straight away."))}</small></div></form>`;
      bind();
    }
    function bind() {
      const f = dlg.querySelector("#plaForm"), from = dlg.querySelector("#pl_from");
      const read = () => {
        const loc = f.location.value.trim(), known = PLACES.find((p) => norm(p[0]) === norm(loc) || norm(p[1]) === norm(loc));
        d = { ...d, emoji: f.emoji.value.trim() || "✨", title: f.title.value.trim(), title_en: f.title_en.value.trim(), description: f.description.value.trim(), description_en: f.description_en.value.trim(), location: known ? known[0] : loc, location_en: known ? known[1] : loc === d.location ? d.location_en || "" : "" };
        when = { day: f.day.value, from: f.from.value, to: f.to.value, rep: f.repeat.value, n: f.repeatN.value };
      };
      const span = () => ({ start: `${when.day}T${when.from}`, end: when.to ? `${when.to > when.from ? when.day : addDays(when.day, 1)}T${when.to}` : "" }); // fin avant le début = le lendemain
      const check = () => {
        read(); const w = dlg.querySelector("#plaWarn"); w.innerHTML = ""; if (!when.day || !when.from) return;
        dlg.querySelector("#pl_day").textContent = longDay(c, when.day);
        dlg.querySelectorAll("[data-h]").forEach((b) => b.classList.toggle("is-active", b.dataset.h === `${when.from}|${when.to}`));
        dlg.querySelectorAll("[data-pl]").forEach((b) => b.classList.toggle("is-active", PLACES[b.dataset.pl][0] === d.location));
        const s = span(), a = new Date(s.start), b = endOf(s), hit = [
          ...D.events.filter((x) => endOf(x) - new Date(x.start) < 864e5 && new Date(x.start) < b && endOf(x) > a).map((x) => `${x.emoji || "📅"} ${c.loc(x, "title")} (${time(c, new Date(x.start))})`),
          ...D.cine.filter((x) => { const q = new Date(x.startsAt); return q < b && (window.LEONE_CINE ? LEONE_CINE.endOf(x) : new Date(q.getTime() + (x.durationMin || 120) * 6e4)) > a; }).map((x) => `🎬 ${x.title} (${time(c, new Date(x.startsAt))})`)];
        const msg = [a < new Date() && t("Cette heure est déjà passée.", "That time is already past."), hit.length && `${t("Au même moment :", "At the same time:")} ${hit.join(", ")}`].filter(Boolean);
        if (msg.length) w.innerHTML = `<p class="notice">⚠️ ${e(msg.join(" "))}</p>`;
      };
      const slug = () => Store.uid().replace(/-/g, "").slice(0, 8), withIds = (L) => (L || []).map((x) => ({ ...x, id: x.id || slug() }));
      const build = () => { read(); const { playlist, ...x } = d, data = { ...x, ...span(), items: withIds(d.items), questions: withIds(d.questions) }; return window.LEONE_EVPLUS ? LEONE_EVPLUS.collect(c, { playlist: { checked: Boolean(playlist) } }, data) : data; };
      f.oninput = check;
      if (from) from.onchange = () => { const v = from.value, i = Number(v.slice(1)); read(); idea = v[0] === "i" ? D.ideas[i] : null; d = v[0] === "i" ? fromIdea(D, D.ideas[i]) : v[0] === "t" ? fromTpl(D.tpls[i]) : blank(); paint(); dlg.querySelector("#pl_from").value = v; };
      dlg.onclick = (ev) => {
        const q = (s) => ev.target.closest(s); let b;
        if (ev.target === dlg || q("[data-x]")) return dlg.close();
        if ((b = q("[data-h]"))) { [f.from.value, f.to.value] = b.dataset.h.split("|"); return check(); }
        if ((b = q("[data-pl]"))) { const p = PLACES[b.dataset.pl]; f.location.value = t(p[0], p[1]); return check(); }
        if ((b = q("[data-rmi]"))) d.items.splice(Number(b.dataset.rmi), 1);
        else if ((b = q("[data-pack]"))) c.t(`presets.${b.dataset.pack}`).forEach(([emoji, label, label_en, needed]) => { if (!d.items.some((x) => x.label === label)) d.items.push({ emoji, label, label_en, needed }); });
        else { if (q("[data-full]")) { const x = build(); dlg.close(); c.openEditor(x); } return; }
        dlg.querySelector("#plaItems").innerHTML = itemsHTML();
      };
      f.onsubmit = async (ev) => {
        ev.preventDefault(); read();
        if (!d.title) { c.toast(t("Donne un nom à l'événement.", "Give the event a name.")); f.title.focus(); return; }
        if (!when.day || !when.from) { c.toast(t("Choisis un jour et une heure.", "Pick a day and a time.")); return; }
        const btn = f.querySelector("[type=submit]"); btn.disabled = true;
        try {
          const saved = await Store.saveEvent(build()), ids = [saved.id]; let late = null;
          // l'événement existe : une erreur ici ne doit pas faire croire qu'il manque (sinon on le crée deux fois)
          try { if (window.LEONE_EVPLUS) ids.push(...(await LEONE_EVPLUS.afterSave(c, f, saved))); if (saved.proposalId) await Store.setProposalStatus(saved.proposalId, "accepted"); } catch (err) { late = err; }
          dlg.close(); await done(saved, ids); if (late) c.toast(c.errMsg(late));
        } catch (err) { if (!err.code) console.error(err); btn.disabled = false; c.toast(c.errMsg(err)); }
      };
      check();
    }
    paint();
    dlg.onclose = () => { dlg.innerHTML = ""; };
    dlg.showModal(); dlg.scrollTop = 0;
    if (!d.title && matchMedia("(pointer: fine)").matches) dlg.querySelector("#pl_title").focus();
  }

  window.LEONE_PLANNING = { render };
})();
