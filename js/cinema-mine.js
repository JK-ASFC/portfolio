/* LEONE — Cinéma : « 🍿 Mes films » (séances où je viens, films vus et notés, mes envies)
   + outils partagés : ajout d'une séance à l'agenda (Google / .ics), repère « séance enfants ». */
(function () {
  "use strict";
  const C = () => window.LEONE_CINE;
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const TX = {
    fr: {
      lead: "Tout ton cinéma au même endroit : les séances où tu viens, les films que tu as vus et tes notes, et les films que tu aimerais voir. Rien n'est lié à ton nom : c'est mémorisé sur cet appareil.",
      upT: "🙋 Je viens", upNone: "Tu n'as cliqué « Je viens » sur aucune séance à venir.", seeProg: "Voir le programme",
      seenT: "🎞️ Mes films vus", seenNone: "Aucun film pour l'instant : clique « Je viens » sur une séance, ou note un film déjà vu dans ⭐ Historique.",
      rate: "Noter", rated: "Ta note", count: "{n} film(s) vu(s) · moyenne de tes notes : {a}", countNoAvg: "{n} film(s) vu(s)",
      wishT: "❤️ Mes envies", wishNone: "Aucune envie : propose ou aime un film dans 📅 Planifier un film.", votes: "{n} ❤️", programmed: "programmé ✓",
      online: "Disponible quand le site est connecté à sa base partagée.",
      cal: "📅 Agenda", calG: "Google Agenda", calI: "Fichier .ics (iPhone, Outlook)", room: "Salle LEONE", kids: "👶 Enfants"
    },
    en: {
      lead: "All your cinema in one place: screenings you're coming to, films you've seen and your ratings, and films you'd like to see. Nothing is tied to your name: it's remembered on this device.",
      upT: "🙋 I'm coming", upNone: "You haven't said “I'm coming” to any upcoming screening.", seeProg: "See the programme",
      seenT: "🎞️ Films I've seen", seenNone: "No film yet: say “I'm coming” to a screening, or rate a film you saw in ⭐ History.",
      rate: "Rate", rated: "Your rating", count: "{n} film(s) seen · your average rating: {a}", countNoAvg: "{n} film(s) seen",
      wishT: "❤️ My wishes", wishNone: "No wish yet: suggest or like a film in 📅 Schedule a film.", votes: "{n} ❤️", programmed: "scheduled ✓",
      online: "Available when the site is connected to its shared database.",
      cal: "📅 Calendar", calG: "Google Calendar", calI: ".ics file (iPhone, Outlook)", room: "LEONE room", kids: "👶 Kids"
    }
  };
  const T = (c) => TX[isFr(c) ? "fr" : "en"];
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  const day = (c, iso) => new Date(iso).toLocaleDateString(c.locale(), { weekday: "short", day: "numeric", month: "short" });
  const hhmm = (c, iso) => new Date(iso).toLocaleTimeString(c.locale(), { hour: "2-digit", minute: "2-digit" });
  const stars = (n) => "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n);
  const thumb = (c, p) => (p ? `<img class="mf-thumb" src="${c.esc(p.replace(/\/w\d+\//, "/w185/"))}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : `<span class="mf-thumb mf-noimg" aria-hidden="true">🎬</span>`);

  /** Une séance pour les enfants : tout public et animation / famille. */
  const isKids = (s) => (s.age || "tp") === "tp" && /anim|famil|enfant|kid|child/i.test(`${s.genre || ""} ${s.title || ""}`);

  /* ---------- agenda ---------- */
  const paris = (d) => new Date(d).toLocaleString("sv-SE", { timeZone: "Europe/Paris" }).replace(" ", "T").slice(0, 16);
  function asEvent(c, s) {
    const fr = isFr(c);
    return {
      id: "cine-" + s.id, emoji: "🎬", title: s.title + (s.episode ? " · " + s.episode : ""), start: paris(s.startsAt), end: paris(C().endOf(s)),
      location: T(c).room, description: (fr ? s.synopsis : s.synopsis_en || s.synopsis) || "",
      url: location.href.split("#")[0] + "#/cinema"
    };
  }
  const calHTML = (c, s) => `<details class="cine-cal"><summary class="btn btn-sm">${c.esc(T(c).cal)}</summary>
      <div class="cine-cal-menu"><a class="btn btn-sm" href="${c.esc(LEONE_COMM.googleUrl(c, asEvent(c, s)))}" target="_blank" rel="noopener noreferrer">${c.esc(T(c).calG)} ↗</a>
      <button type="button" class="btn btn-sm" data-cics="${c.esc(s.id)}">${c.esc(T(c).calI)}</button></div></details>`;
  function downloadIcs(c, s) {
    const url = URL.createObjectURL(new Blob([LEONE_COMM.buildIcs(c, asEvent(c, s))], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = `leone-cinema-${String(s.startsAt).slice(0, 10)}.ics`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  /* ---------- Mes films ---------- */
  async function render(c, box) {
    const L = T(c);
    if (!Store.remote) { box.innerHTML = `<p class="notice">${c.esc(L.online)}</p>`; return; }
    let d;
    let cycles = [];
    try { [d, cycles] = await Promise.all([Store.cinemaMyFilms(), Store.cinemaCyclesPublic().catch(() => [])]); } catch (err) { box.innerHTML = `<div class="empty">${c.esc(c.errMsg(err))}</div>`; return; }
    const up = d.upcoming || [], seen = d.seen || [], wish = d.wish || [];
    const rated = seen.filter((x) => x.stars);
    const avg = rated.length ? (rated.reduce((n, x) => n + x.stars, 0) / rated.length).toFixed(1) : null;
    box.innerHTML = `<p class="lead-sm">${c.esc(L.lead)}</p>
      <section class="panel mf-sec"><h2>${c.esc(L.upT)}</h2>
        ${up.length ? `<ul class="mf-list">${up.map((x) => `<li>${thumb(c, x.poster)}<div><strong>${c.esc(x.title)}</strong><span class="card-meta">${c.esc(day(c, x.starts_at))} · ${c.esc(hhmm(c, x.starts_at))}${x.seats > 1 ? ` · 👥 ${x.seats}` : ""}</span></div></li>`).join("")}</ul>`
          : `<p class="card-meta">${c.esc(L.upNone)} <a href="#/cinema">${c.esc(L.seeProg)} →</a></p>`}
      </section>
      <section class="panel mf-sec"><h2>${c.esc(L.seenT)}</h2>
        ${seen.length ? `<p class="card-meta">${c.esc(avg ? fill(L.count, { n: seen.length, a: avg }) : fill(L.countNoAvg, { n: seen.length }))}</p>
          <ul class="mf-list">${seen.map((x) => `<li>${thumb(c, x.poster)}<div><strong>${c.esc(x.title)}</strong>${x.year ? ` <small>(${c.esc(x.year)})</small>` : ""}
            <span class="card-meta">${c.esc(day(c, x.starts_at))}${x.genre ? " · " + c.esc(x.genre) : ""}</span>
            ${x.stars ? `<span class="mf-stars" aria-label="${c.esc(L.rated)} : ${x.stars}/5">${stars(x.stars)}</span>${x.comment ? `<span class="mf-com">« ${c.esc(x.comment)} »</span>` : ""}` : `<a class="link" href="#/cinema/hist">⭐ ${c.esc(L.rate)}</a>`}</div></li>`).join("")}</ul>`
          : `<p class="card-meta">${c.esc(L.seenNone)}</p>`}
      </section>
      ${window.LEONE_CINEAUTO ? LEONE_CINEAUTO.badgesHTML(c, cycles) : ""}
      <section class="panel mf-sec"><h2>${c.esc(L.wishT)}</h2>
        ${wish.length ? `<ul class="mf-list">${wish.map((x) => `<li>${thumb(c, x.poster)}<div><strong>${c.esc(x.title)}</strong>${x.year ? ` <small>(${c.esc(x.year)})</small>` : ""}
            <span class="card-meta">${c.esc(fill(L.votes, { n: x.votes }))}${x.status === "scheduled" ? " · " + c.esc(L.programmed) : ""}</span></div></li>`).join("")}</ul>`
          : `<p class="card-meta">${c.esc(L.wishNone)}</p>`}
      </section>
      ${window.LEONE_CINESTATS ? `<div id="mfExtra"></div>` : ""}`;
    if (window.LEONE_CINESTATS) LEONE_CINESTATS.renderMine(c, c.$("#mfExtra"), d);
  }

  window.LEONE_CINEMINE = { render, calHTML, downloadIcs, isKids, T };
})();
