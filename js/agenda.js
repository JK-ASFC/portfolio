/* Calendrier commun : événements, séances ciné, sondages, anniversaires (vue mois ou liste) + export agenda (.ics). */
(function () {
  "use strict";
  const TX = {
    fr: {
      month: "🗓️ Mois", list: "📋 À venir", today: "Aujourd'hui", prev: "Mois précédent", next: "Mois suivant",
      nothing: "Rien de prévu ce jour-là.", none: "Rien de prévu pour le moment.",
      ics: "📥 Tout ajouter à mon agenda (.ics)", icsHint: "Ouvre le fichier sur ton téléphone : les événements, séances et anniversaires s'ajoutent à ton agenda (Google, Apple, Outlook).",
      ev: "Événement", cine: "Cinéma", poll: "Fin du sondage", bday: "Anniversaire de {x}",
      bdT: "🎂 Ton anniversaire dans le calendrier", bdLead: "Facultatif : seulement ton prénom ou pseudo et le jour (pas l'année). Tu peux le retirer quand tu veux.",
      bdName: "Prénom ou pseudo", day: "Jour", mon: "Mois", bdSave: "Ajouter mon anniversaire", bdUpdate: "Mettre à jour", bdDel: "Retirer",
      bdTv: "Afficher « Joyeux anniversaire » sur l'écran TV de la salle commune le jour J", bdSaved: "Anniversaire ajouté 🎂", bdRemoved: "Anniversaire retiré", bdNeed: "Indique un prénom (2 lettres min.), un jour et un mois.",
      online: "Disponible quand le site est connecté à sa base partagée.", all: "Tout", filter: "Afficher"
    },
    en: {
      month: "🗓️ Month", list: "📋 Upcoming", today: "Today", prev: "Previous month", next: "Next month",
      nothing: "Nothing planned that day.", none: "Nothing planned yet.",
      ics: "📥 Add everything to my calendar (.ics)", icsHint: "Open the file on your phone: events, screenings and birthdays are added to your calendar (Google, Apple, Outlook).",
      ev: "Event", cine: "Cinema", poll: "Poll closes", bday: "{x}'s birthday",
      bdT: "🎂 Your birthday in the calendar", bdLead: "Optional: just your first name or nickname and the day (no year). You can remove it anytime.",
      bdName: "First name or nickname", day: "Day", mon: "Month", bdSave: "Add my birthday", bdUpdate: "Update", bdDel: "Remove",
      bdTv: "Show “Happy birthday” on the common-room TV on the day", bdSaved: "Birthday added 🎂", bdRemoved: "Birthday removed", bdNeed: "Enter a name (2 letters min.), a day and a month.",
      online: "Available when the site is connected to its shared database.", all: "All", filter: "Show"
    }
  };
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const T = (c) => (isFr(c) ? TX.fr : TX.en);
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* ignore */ } return null; };
  const dayKey = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  const safe = (p, d) => Promise.resolve(p).catch(() => d);
  const TYPES = { ev: "📅", cine: "🎬", poll: "🗳️", bday: "🎂" };

  let view = "", cursor = null, selDay = "", typeOn = { ev: true, cine: true, poll: true, bday: true };

  async function collect(c) {
    const L = T(c);
    const [events, cine, polls, bdays] = await Promise.all([
      safe(Store.listEvents(), []), safe(Store.cinemaList(), []), safe(Store.listPolls(), []), safe(Store.birthdays(), [])
    ]);
    const items = [];
    events.forEach((e) => {
      if (!e.start) return;
      items.push({ type: "ev", start: new Date(e.start), end: e.end ? new Date(e.end) : null, title: `${e.emoji || "📅"} ${c.loc(e, "title")}`, place: c.loc(e, "location") || "", href: `#/event/${encodeURIComponent(e.id)}`, uid: "ev-" + e.id });
    });
    cine.filter((s) => s.status !== "cancelled").forEach((s) => {
      const st = new Date(s.startsAt);
      items.push({ type: "cine", start: st, end: window.LEONE_CINE ? LEONE_CINE.endOf(s) : new Date(st.getTime() + (s.durationMin || 120) * 60e3), title: `🎬 ${s.title}${s.audio ? ` (${String(s.audio).toUpperCase()})` : ""}`, place: isFr(c) ? "Salle ciné LEONE" : "LEONE cinema room", href: "#/cinema", uid: "cine-" + s.id });
    });
    polls.filter((p) => p.endsAt).forEach((p) => {
      items.push({ type: "poll", start: new Date(p.endsAt), end: null, title: `🗳️ ${L.poll} : ${c.loc(p, "question")}`, place: "", href: "#/polls", uid: "poll-" + p.id, point: true });
    });
    // anniversaires : cette année et la suivante (pour la vue liste en fin d'année)
    const y = new Date().getFullYear();
    bdays.forEach((b) => [y, y + 1].forEach((yy) => {
      const d = new Date(yy, b.month - 1, b.day);
      if (d.getMonth() !== b.month - 1) return; // 29 février
      items.push({ type: "bday", start: d, end: null, allDay: true, title: `🎂 ${fill(L.bday, { x: b.name })}`, place: "", href: "", uid: `bday-${b.month}-${b.day}-${b.name}`, bday: b });
    }));
    return { items: items.sort((a, b) => a.start - b.start), bdays };
  }

  const hhmm = (c, d) => d.toLocaleTimeString(c.locale(), { hour: "2-digit", minute: "2-digit" });
  function itemHTML(c, it) {
    const time = it.allDay ? "" : `<span class="ag-time">${c.esc(hhmm(c, it.start))}${it.end && !it.point ? `–${c.esc(hhmm(c, it.end))}` : ""}</span>`;
    const inner = `${time}<span class="ag-title">${c.esc(it.title)}</span>${it.place ? `<small class="card-meta">📍 ${c.esc(it.place)}</small>` : ""}`;
    return it.href ? `<a class="ag-item is-${it.type}" href="${c.esc(it.href)}">${inner}</a>` : `<div class="ag-item is-${it.type}">${inner}</div>`;
  }

  function monthHTML(c, L, items) {
    const y = cursor.getFullYear(), m = cursor.getMonth();
    const first = new Date(y, m, 1), startDow = (first.getDay() + 6) % 7; // lundi en premier
    const days = new Date(y, m + 1, 0).getDate();
    const byDay = {};
    items.forEach((it) => { const k = dayKey(it.start); (byDay[k] = byDay[k] || []).push(it); });
    const todayK = dayKey(new Date());
    const names = [...Array(7)].map((_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(c.locale(), { weekday: "short" }));
    let cells = "";
    for (let i = 0; i < startDow; i++) cells += `<span class="ag-cell is-empty"></span>`;
    for (let d = 1; d <= days; d++) {
      const k = `${y}-${m + 1}-${d}`, list = byDay[k] || [];
      const dots = [...new Set(list.map((x) => x.type))].map((t) => `<i class="ag-dot is-${t}" aria-hidden="true">${TYPES[t]}</i>`).join("");
      cells += `<button type="button" class="ag-cell ${k === todayK ? "is-today" : ""} ${k === selDay ? "is-sel" : ""} ${list.length ? "has" : ""}" data-agday="${k}" aria-label="${c.esc(new Date(y, m, d).toLocaleDateString(c.locale(), { weekday: "long", day: "numeric", month: "long" }))}${list.length ? ` · ${list.length}` : ""}"><strong>${d}</strong><span class="ag-dots">${dots}</span></button>`;
    }
    const sel = selDay && byDay[selDay] ? byDay[selDay] : [];
    const selDate = selDay ? (() => { const [yy, mm, dd] = selDay.split("-").map(Number); return new Date(yy, mm - 1, dd); })() : null;
    return `<div class="ag-month">
      <div class="ag-mhead"><button type="button" class="btn btn-sm" data-agnav="-1" aria-label="${c.esc(L.prev)}">◀</button>
        <h2>${c.esc(first.toLocaleDateString(c.locale(), { month: "long", year: "numeric" }))}</h2>
        <button type="button" class="btn btn-sm" data-agnav="1" aria-label="${c.esc(L.next)}">▶</button>
        <button type="button" class="btn btn-sm" data-agnav="0">${c.esc(L.today)}</button></div>
      <div class="ag-grid">${names.map((n) => `<span class="ag-dow">${c.esc(n)}</span>`).join("")}${cells}</div>
      ${selDate ? `<div class="ag-daylist"><h3>${c.esc(selDate.toLocaleDateString(c.locale(), { weekday: "long", day: "numeric", month: "long" }))}</h3>${sel.length ? sel.map((it) => itemHTML(c, it)).join("") : `<p class="card-meta">${c.esc(L.nothing)}</p>`}</div>` : ""}
    </div>`;
  }

  function listHTML(c, L, items) {
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const limit = new Date(now.getTime() + 60 * 864e5);
    const up = items.filter((it) => (it.end || it.start) >= now && it.start <= limit);
    if (!up.length) return `<div class="empty">📆 ${c.esc(L.none)}</div>`;
    const groups = [];
    up.forEach((it) => { const k = dayKey(it.start); let g = groups.find((x) => x.k === k); if (!g) groups.push(g = { k, d: it.start, list: [] }); g.list.push(it); });
    return groups.map((g) => `<section class="ag-group"><h3>${c.esc(g.d.toLocaleDateString(c.locale(), { weekday: "long", day: "numeric", month: "long" }))}</h3>${g.list.map((it) => itemHTML(c, it)).join("")}</section>`).join("");
  }

  function bdayHTML(c, L, bdays) {
    const mine = bdays.find((b) => b.mine);
    const months = [...Array(12)].map((_, i) => new Date(2024, i, 1).toLocaleDateString(c.locale(), { month: "long" }));
    return `<details class="panel ag-bday" ${mine ? "" : ""}><summary><strong>${c.esc(L.bdT)}</strong>${mine ? ` · ${c.esc(mine.name)} · ${mine.day} ${c.esc(months[mine.month - 1])}` : ""}</summary>
      <p class="card-meta">🔒 ${c.esc(L.bdLead)}</p>
      <form class="form" id="agBday" novalidate>
        <div class="row"><div class="field"><label for="ag_bn">${c.esc(L.bdName)}</label><input id="ag_bn" name="name" maxlength="30" autocomplete="nickname" value="${c.esc(mine ? mine.name : "")}"></div>
          <div class="field"><label for="ag_bd">${c.esc(L.day)}</label><input id="ag_bd" name="day" type="number" min="1" max="31" inputmode="numeric" value="${mine ? mine.day : ""}"></div>
          <div class="field"><label for="ag_bm">${c.esc(L.mon)}</label><select id="ag_bm" name="month"><option value=""></option>${months.map((n, i) => `<option value="${i + 1}" ${mine && mine.month === i + 1 ? "selected" : ""}>${c.esc(n)}</option>`).join("")}</select></div></div>
        <label class="check"><input type="checkbox" name="tv" ${mine && mine.tv ? "checked" : ""}><span>📺 ${c.esc(L.bdTv)}</span></label>
        <div class="btn-row"><button class="btn btn-primary" type="submit">${c.esc(mine ? L.bdUpdate : L.bdSave)}</button>${mine ? `<button class="btn btn-danger" type="button" id="agBdDel">${c.esc(L.bdDel)}</button>` : ""}</div>
      </form></details>`;
  }

  /* ---------- export .ics ---------- */
  const icsEsc = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
  const icsUtc = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const icsDate = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  function buildIcs(items) {
    const now = new Date(), stamp = icsUtc(now);
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//LEONE//Agenda//FR", "CALSCALE:GREGORIAN", "X-WR-CALNAME:LEONE"];
    const seenB = new Set();
    items.forEach((it) => {
      if (it.type === "bday") {
        if (seenB.has(it.uid)) return; seenB.add(it.uid);
        const d = new Date(now.getFullYear(), it.bday.month - 1, it.bday.day), e = new Date(d.getTime() + 864e5);
        lines.push("BEGIN:VEVENT", `UID:${it.uid.replace(/[^\w-]/g, "")}@leone`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${icsDate(d)}`, `DTEND;VALUE=DATE:${icsDate(e)}`, "RRULE:FREQ=YEARLY", `SUMMARY:${icsEsc(it.title)}`, "TRANSP:TRANSPARENT", "END:VEVENT");
        return;
      }
      if ((it.end || it.start) < now) return;
      const end = it.end && it.end > it.start ? it.end : new Date(it.start.getTime() + (it.point ? 15 : 120) * 60e3);
      lines.push("BEGIN:VEVENT", `UID:${it.uid}@leone`, `DTSTAMP:${stamp}`, `DTSTART:${icsUtc(it.start)}`, `DTEND:${icsUtc(end)}`, `SUMMARY:${icsEsc(it.title)}`);
      if (it.place) lines.push(`LOCATION:${icsEsc(it.place)}`);
      if (it.href) lines.push(`URL:${location.origin}${location.pathname}${it.href}`);
      lines.push("END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    // lignes de 75 octets max (RFC 5545)
    return lines.map((l) => { const out = []; while (l.length > 74) { out.push(l.slice(0, 74)); l = " " + l.slice(74); } out.push(l); return out.join("\r\n"); }).join("\r\n") + "\r\n";
  }

  async function render(c) {
    const root = c.$("#agendaRoot"), L = T(c);
    if (!view) view = store("leone.agView") === "list" ? "list" : "month";
    if (!cursor) { cursor = new Date(); cursor.setDate(1); }
    try { const t = JSON.parse(store("leone.agTypes") || "null"); if (t) typeOn = { ...typeOn, ...t }; } catch (e) { /* ignore */ }
    const { items, bdays } = await collect(c);
    const shown = items.filter((it) => typeOn[it.type]);
    const tLabel = { ev: L.ev, cine: L.cine, poll: L.poll, bday: isFr(c) ? "Anniversaires" : "Birthdays" };
    root.innerHTML = `
      <div class="ag-bar">
        <div class="cine-viewsw" role="tablist">${["month", "list"].map((v) => `<button type="button" role="tab" class="cine-tab ${view === v ? "is-on" : ""}" aria-selected="${view === v}" data-agview="${v}">${c.esc(L[v])}</button>`).join("")}</div>
        <div class="ag-types" role="group" aria-label="${c.esc(L.filter)}">${Object.keys(TYPES).map((t) => `<button type="button" class="chip ${typeOn[t] ? "is-active" : ""}" aria-pressed="${typeOn[t]}" data-agtype="${t}">${TYPES[t]} ${c.esc(tLabel[t])}</button>`).join("")}</div>
      </div>
      ${view === "month" ? monthHTML(c, L, shown) : `<div class="ag-list">${listHTML(c, L, shown)}</div>`}
      <div class="ag-export"><button type="button" class="btn" id="agIcs">${c.esc(L.ics)}</button><small class="card-meta">${c.esc(L.icsHint)}</small></div>
      ${Store.remote ? bdayHTML(c, L, bdays) : ""}`;
    root.onclick = (e) => {
      const v = e.target.closest("[data-agview]"); if (v) { view = v.dataset.agview; store("leone.agView", view); return render(c); }
      const n = e.target.closest("[data-agnav]");
      if (n) { const k = Number(n.dataset.agnav); if (!k) { cursor = new Date(); cursor.setDate(1); selDay = dayKey(new Date()); } else cursor = new Date(cursor.getFullYear(), cursor.getMonth() + k, 1); return render(c); }
      const d = e.target.closest("[data-agday]"); if (d) { selDay = selDay === d.dataset.agday ? "" : d.dataset.agday; return render(c); }
      const t = e.target.closest("[data-agtype]"); if (t) { typeOn[t.dataset.agtype] = !typeOn[t.dataset.agtype]; store("leone.agTypes", JSON.stringify(typeOn)); return render(c); }
    };
    c.$("#agIcs").onclick = () => {
      const url = URL.createObjectURL(new Blob([buildIcs(shown)], { type: "text/calendar;charset=utf-8" }));
      const a = document.createElement("a"); a.href = url; a.download = "leone-agenda.ics";
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    };
    const f = c.$("#agBday");
    if (f) {
      f.onsubmit = async (e) => {
        e.preventDefault();
        const name = f.name.value.trim(), day = Number(f.day.value), month = Number(f.month.value);
        if (name.length < 2 || !day || !month) { c.toast(L.bdNeed); return; }
        if (c.sensitiveOk && !c.sensitiveOk(name)) return;
        try { await Store.birthdaySet(name, day, month, f.tv.checked); c.toast(L.bdSaved); render(c); } catch (err) { c.toast(c.errMsg(err)); }
      };
      const del = c.$("#agBdDel");
      if (del) del.onclick = async () => { try { await Store.birthdayRemove(); c.toast(L.bdRemoved); render(c); } catch (err) { c.toast(c.errMsg(err)); } };
    }
  }

  window.LEONE_AGENDA = { render, buildIcs };
})();
