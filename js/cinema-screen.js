/* LEONE — écrans du cinéma (cinema.html).
   • Écran d'entrée « Prochaine séance » : affiche, horaire, compte à rebours, infos du film, séances suivantes.
   • Avant-séance (#preshow/<id>) : pubs maison et bandes-annonces jusqu'à l'heure du film, puis
     « Merci d'éteindre vos téléphones » et « Bonne séance » avec le logo LEONE. À l'heure pile,
     la régie (programme sur un PC du réseau) lance le film sur la plateforme.
   Textes en français et en anglais (public international). */
(function () {
  "use strict";
  const W = 1920, H = 1080;
  const C = window.LEONE_CINE, esc = C.esc;
  const stage = document.getElementById("stage");
  const SITE = location.origin + location.pathname.replace(/[^/]*$/, "");

  function fit() {
    const de = document.documentElement;
    const s = Math.min((de.clientWidth || window.innerWidth) / W, (de.clientHeight || window.innerHeight) / H);
    stage.style.transform = `translate(-50%, -50%) scale(${s})`;
  }
  window.addEventListener("resize", fit); fit();

  const hhmm = (d) => new Date(d).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  function dayFr(d) {
    const t0 = new Date(); t0.setHours(0, 0, 0, 0); const d0 = new Date(d); d0.setHours(0, 0, 0, 0);
    const diff = Math.round((d0 - t0) / 864e5);
    if (diff === 0) return ["Ce soir", "Tonight"];
    if (diff === 1) return ["Demain", "Tomorrow"];
    return [new Date(d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }), new Date(d).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })];
  }
  function countdown(ms) {
    if (ms <= 0) return "0:00";
    const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    if (h >= 24) return `${Math.floor(h / 24)} j ${h % 24} h`;
    return h ? `${h} h ${String(m).padStart(2, "0")}` : `${m}:${String(x).padStart(2, "0")}`;
  }
  const logo = (big) => `<div class="cs-logo ${big ? "is-big" : ""}"><span class="cs-logo-sun"></span><span class="cs-logo-word">LEONE</span></div>`;
  const qr = (url) => { try { return LEONE_QR.svg(url, { dark: "#000", light: "#fff" }); } catch (e) { return ""; } };
  let wake = null;
  async function keepAwake() { try { if (navigator.wakeLock && !wake) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => { wake = null; }); } } catch (e) { /* ignore */ } }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) keepAwake(); });

  /* ================= Écran d'entrée « Prochaine séance » ================= */
  let lobbyList = [], lobbyTick = 0;
  async function lobby() {
    keepAwake();
    const load = async () => { try { lobbyList = await Store.cinemaList({ sinceHours: 8 }); } catch (e) { /* garde l'ancienne liste */ } draw(); };
    function draw() {
      const now = Date.now();
      const list = lobbyList.filter((s) => C.endOf(s).getTime() > now);
      const cur = list[0];
      if (!cur) {
        stage.innerHTML = `<div class="cs-lobby cs-empty">${logo(true)}<h1>Prochaines séances bientôt</h1><p>Upcoming screenings soon</p>
          <div class="cs-qr">${qr(SITE + "#/cinema")}<span>Le programme sur le site · Programme on the website</span></div></div>`;
        return;
      }
      const live = new Date(cur.startsAt).getTime() <= now;
      const plan = C.planOf(cur), multi = cur.kind !== "film" && plan.length > 1;
      const curPart = plan.find((p) => p.start.getTime() <= now && p.end.getTime() > now);
      const kindTag = cur.kind !== "film" ? `${C.KINDS[cur.kind].emoji} ${C.KINDS[cur.kind].fr.toUpperCase()} · ` : "";
      const [dF, dE] = dayFr(cur.startsAt);
      const later = list.slice(1, 4);
      stage.innerHTML = `
        <div class="cs-lobby">
          <div class="cs-lights" aria-hidden="true"></div>
          <header class="cs-top">${logo(false)}<span class="cs-room">SALLE LEONE · 4K</span><strong class="cs-clock" id="csClock">${hhmm(now)}</strong></header>
          <main class="cs-feature">
            ${C.posterHTML(cur, "cs-poster")}
            <div class="cs-info">
              <p class="cs-kicker">${kindTag}${live ? "● SÉANCE EN COURS · NOW SHOWING" : "PROCHAINE SÉANCE · NEXT SCREENING"}</p>
              <h1 class="cs-title ${multi ? "is-multi" : ""}">${esc(cur.title)}${cur.episode ? `<small>${esc(cur.episode)}</small>` : ""}</h1>
              <div class="cs-when"><span class="cs-day">${esc(dF)}</span><span class="cs-time">${esc(hhmm(cur.startsAt))}</span><span class="cs-day-en">${esc(dE)}</span></div>
              <div class="cs-chips">
                <span>⏱ ${esc(C.fmtDuration(cur.durationMin))}</span>${cur.genre ? `<span>${esc(cur.genre)}</span>` : ""}
                <span>${esc(C.AGES[cur.age].fr)}</span>${cur.year ? `<span>${esc(cur.year)}</span>` : ""}${C.platformBadge(cur.platform)}
              </div>
              ${multi ? `<ol class="cs-parts">${plan.map((p) => `<li class="${curPart && curPart.i === p.i ? "is-now" : p.end.getTime() <= now ? "is-done" : ""}"><strong>${esc(hhmm(p.start))}</strong><span>${esc(p.title)}</span><em>${esc(C.fmtDuration(p.duration))}</em></li>`).join("")}</ol>`
                : cur.synopsis ? `<p class="cs-syn">${esc(cur.synopsis)}</p>` : ""}
              <div class="cs-count" id="csCount">${live ? `Fin vers ${esc(hhmm(C.endOf(cur)))} · Ends around ${esc(hhmm(C.endOf(cur)))}` : `Début dans <strong>${esc(countdown(new Date(cur.startsAt) - now))}</strong> · Starts in`}</div>
            </div>
          </main>
          <footer class="cs-foot">
            ${later.length ? `<div class="cs-later"><span class="cs-later-t">ENSUITE · LATER</span>${later.map((s) => `<span class="cs-later-i"><strong>${esc(hhmm(s.startsAt))}</strong> ${esc(dayFr(s.startsAt)[0])} · ${esc(s.title)}</span>`).join("")}</div>` : "<div></div>"}
            <div class="cs-qr is-small">${qr(SITE + "#/cinema")}<span>Programme</span></div>
          </footer>
        </div>`;
      C.bindPosters(stage);
    }
    await load();
    setInterval(load, 60e3);
    clearInterval(lobbyTick);
    lobbyTick = setInterval(() => {
      const el = document.getElementById("csClock"); if (el) el.textContent = hhmm(Date.now());
      const cur = lobbyList.find((s) => C.endOf(s).getTime() > Date.now());
      const cd = document.getElementById("csCount");
      if (cur && cd) {
        const ms = new Date(cur.startsAt) - Date.now();
        if (ms > 0) { const st = cd.querySelector("strong"); if (st) st.textContent = countdown(ms); }
        else if (!cd.dataset.live) { cd.dataset.live = "1"; draw(); }
      }
    }, 1000);
  }

  /* ================= Avant-séance ================= */
  let audio = null;
  function fanfare() {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const t = audio.currentTime + 0.05;
      [[392, 0], [523.25, 0.18], [659.25, 0.36], [783.99, 0.54], [1046.5, 0.8]].forEach(([f, d], i) => {
        const o = audio.createOscillator(), g = audio.createGain();
        o.type = i === 4 ? "triangle" : "sawtooth"; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.09, t + d + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d + (i === 4 ? 1.8 : 0.5));
        o.connect(g).connect(audio.destination); o.start(t + d); o.stop(t + d + 2);
      });
    } catch (e) { /* pas de son */ }
  }

  async function preshow(id, test, partIndex, atMs) {
    keepAwake();
    let s;
    try { s = await Store.cinemaGet(id); } catch (e) { s = null; }
    if (!s) { stage.innerHTML = `<div class="cs-lobby cs-empty">${logo(true)}<h1>Séance introuvable</h1><p>Screening not found</p></div>`; return; }
    const [set, all, events] = await Promise.all([
      Store.cinemaSettings().catch(() => ({ trailers: [], ads: [], trailerMax: 150 })),
      Store.cinemaList().catch(() => []),
      (Store.listEvents ? Store.listEvents() : Promise.resolve([])).catch(() => [])
    ]);
    const plan = C.planOf(s), inter = partIndex != null && partIndex > 0 && plan[partIndex];
    const part = inter ? plan[partIndex] : plan[0], multi = plan.length > 1 && s.kind !== "film";
    const start = test ? Date.now() + 90e3 : atMs && atMs > Date.now() ? atMs : part.start.getTime();
    const partLabel = multi ? `Partie ${part.i + 1}/${plan.length} : ${part.title}` : "";
    const trailerMax = (test ? 25 : Number(set.trailerMax) || 150) * 1000;
    const others = all.filter((x) => x.id !== s.id && new Date(x.startsAt).getTime() > start);
    const trailers = [
      ...others.filter((x) => x.trailer).map((x) => ({ yt: x.trailer, title: x.title, kicker: `Prochainement · Coming soon — ${dayFr(x.startsAt)[0]} ${hhmm(x.startsAt)}` })),
      ...(set.trailers || []).map((t) => ({ yt: t.yt, title: t.title || "", kicker: "Bande-annonce · Trailer" }))
    ];
    const nextEvent = events.filter((e) => new Date(e.start).getTime() > Date.now()).sort((a, b) => new Date(a.start) - new Date(b.start))[0];
    const ads = [
      { emoji: "🍿", title: "Bienvenue dans la salle LEONE", text: "Installez-vous confortablement, le film va bientôt commencer.", en: "Welcome to the LEONE cinema — make yourself comfortable." },
      ...(nextEvent ? [{ emoji: nextEvent.emoji || "🎉", title: `À ne pas manquer : ${nextEvent.title}`, text: `${new Date(nextEvent.start).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} · ${hhmm(nextEvent.start)} — réponds sur le site LEONE`, en: "Don't miss our next residence event!", qr: SITE + "#/event/" + encodeURIComponent(nextEvent.id) }] : []),
      ...(others.length ? [{ emoji: "🎬", title: "Prochaines séances", text: others.slice(0, 3).map((x) => `${dayFr(x.startsAt)[0]} ${hhmm(x.startsAt)} · ${x.title}`).join("\n"), en: "Upcoming screenings", qr: SITE + "#/cinema" }] : []),
      ...(set.ads || []).map((a) => ({ emoji: a.emoji || "📣", title: a.title, text: a.text })),
      { emoji: "♻️", title: "Une salle propre, c'est mieux !", text: "Merci de remporter vos déchets et de remettre la salle en ordre après la séance.", en: "Please take your rubbish with you after the film." }
    ];

    const PHONES = 25e3, BONNE = 12e3;
    let ai = 0, ti = 0, lastKind = "", timer = 0;
    const corner = () => `<div class="cs-corner"><span>${esc(multi ? part.title : s.title)}</span><strong id="csLeft">${countdown(start - Date.now())}</strong></div>`;
    function show(html, ms) { stage.innerHTML = html; clearTimeout(timer); timer = setTimeout(next, Math.max(500, ms)); }
    function adSlide(a) {
      return `<div class="cs-pre cs-ad">${logo(false)}${corner()}
        <div class="cs-ad-in"><span class="cs-ad-emoji">${esc(a.emoji)}</span><h1>${esc(a.title)}</h1>${a.text ? `<p>${esc(a.text).replace(/\n/g, "<br>")}</p>` : ""}${a.en ? `<p class="cs-en">${esc(a.en)}</p>` : ""}
        ${a.qr ? `<div class="cs-qr is-small">${qr(a.qr)}</div>` : ""}</div></div>`;
    }
    function next() {
      const left = start - Date.now();
      if (left <= BONNE) {
        stage.innerHTML = `<div class="cs-pre cs-bonne"><div class="cs-curtain l"></div><div class="cs-curtain r"></div>
          <div class="cs-bonne-in">${logo(true)}<h1>Bonne séance</h1><p class="cs-en">Enjoy the film</p><p class="cs-film">${esc(multi ? part.title : s.title)}</p>${multi ? `<p class="cs-en">${esc(s.title)} · ${part.i + 1}/${plan.length}</p>` : ""}</div></div>`;
        fanfare();
        return; // la régie lance le film à l'heure pile
      }
      if (left <= PHONES) {
        return show(`<div class="cs-pre cs-phones">${corner()}<div class="cs-ad-in"><span class="cs-ad-emoji">📵</span><h1>Merci d'éteindre vos téléphones</h1><p class="cs-en">Please switch off your phones</p><p>Le film commence dans un instant.</p></div></div>`, left - BONNE);
      }
      const avail = left - PHONES;
      if (!lastKind) { lastKind = "intro"; return show(`<div class="cs-pre cs-intro">${logo(true)}<p class="cs-kicker">${inter ? "☕ ENTRACTE · INTERMISSION" : "AVANT-SÉANCE · PRE-SHOW"}</p><h1>${esc(s.title)}</h1>${partLabel ? `<p class="cs-part">${esc(partLabel)}</p>` : ""}<p>Début ${multi ? "de la partie" : "du film"} à <strong>${esc(hhmm(start))}</strong> · Starts at ${esc(hhmm(start))}</p></div>`, Math.min(8e3, avail)); }
      const wantTrailer = lastKind !== "trailer" && trailers.length && avail >= 20e3;
      if (wantTrailer) {
        const t = trailers[ti++ % trailers.length]; lastKind = "trailer";
        const dur = Math.min(trailerMax, avail);
        return show(`<div class="cs-pre cs-trailer"><iframe src="${esc(C.ytEmbed(t.yt, { autoplay: true }))}" title="${esc(t.title)}" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin"></iframe>
          <div class="cs-trailer-tag"><span>${esc(t.kicker)}</span>${t.title ? `<strong>${esc(t.title)}</strong>` : ""}</div>${corner()}</div>`, dur);
      }
      if (avail < 7e3) { lastKind = "wait"; return show(`<div class="cs-pre cs-intro">${logo(true)}<p class="cs-kicker">LE FILM COMMENCE DANS · STARTS IN</p><h1 class="cs-big" id="csLeft">${countdown(left)}</h1></div>`, avail); }
      const a = ads[ai++ % ads.length]; lastKind = "ad";
      return show(adSlide(a), Math.min(10e3, avail));
    }
    setInterval(() => { const el = document.getElementById("csLeft"); if (el) el.textContent = countdown(start - Date.now()); }, 1000);
    next();
  }

  /* ================= Fin de séance ================= */
  async function endScreen(id) {
    let s = null, list = [];
    try { [s, list] = await Promise.all([Store.cinemaGet(id), Store.cinemaList()]); } catch (e) { /* ignore */ }
    const nxt = list.filter((x) => x.id !== id && new Date(x.startsAt).getTime() > Date.now())[0];
    stage.innerHTML = `<div class="cs-pre cs-end">
        <div class="cs-end-in">${logo(true)}
          <h1>Merci d'être venus !</h1><p class="cs-en">Thanks for coming!</p>
          ${s ? `<p class="cs-film">${esc(s.title)}</p>` : ""}
          <p>♻️ Merci de laisser la salle propre · Please leave the room tidy</p>
        </div>
        ${nxt ? `<div class="cs-end-next">${C.posterHTML(nxt, "cs-end-poster")}<div><span class="cs-kicker">PROCHAINE SÉANCE · NEXT</span><strong>${esc(nxt.title)}</strong><span>${esc(dayFr(nxt.startsAt)[0])} · ${esc(hhmm(nxt.startsAt))}</span></div><div class="cs-qr is-small">${qr(SITE + "#/cinema")}</div></div>` : ""}
      </div>`;
    C.bindPosters(stage);
  }

  /* ================= Aiguillage ================= */
  function route() {
    const parts = location.hash.replace(/^#\/?/, "").split("/");
    document.body.dataset.mode = ["preshow", "intermission", "end"].includes(parts[0]) ? "preshow" : "lobby";
    if (parts[0] === "preshow" && parts[1]) preshow(decodeURIComponent(parts[1]), parts[2] === "test");
    else if (parts[0] === "intermission" && parts[1]) preshow(decodeURIComponent(parts[1]), parts[3] === "test", Number(parts[2]) || 1, parts[3] === "at" ? Number(parts[4]) : null);
    else if (parts[0] === "end" && parts[1]) endScreen(decodeURIComponent(parts[1]));
    else lobby();
  }
  window.addEventListener("hashchange", () => location.reload());
  route();
})();
