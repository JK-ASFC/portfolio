/* LEONE — écrans du cinéma (cinema.html).
   • Écran d'entrée « Prochaine séance » : affiche, horaire, compte à rebours, infos du film, séances suivantes.
   • Avant-séance (#preshow/<id>) : le programme en lignes (celui de la séance ou celui par défaut) jusqu'à l'heure du film, puis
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
    let rot = 0, shown = null, books = {};
    const load = async () => {
      try { lobbyList = await Store.cinemaList({ sinceHours: 8 }); } catch (e) { /* garde l'ancienne liste */ }
      try { books = (await Store.cinemaBookings()) || {}; } catch (e) { /* pas de réservations */ }
      draw();
    };
    setInterval(() => { rot++; const n = lobbyList.filter((s) => C.endOf(s).getTime() > Date.now()).length; if (n > 1) draw(); }, 20e3);
    function draw() {
      const now = Date.now();
      const list = lobbyList.filter((s) => C.endOf(s).getTime() > now);
      // rotation : quand rien n'est en cours, on fait défiler les 3 prochaines séances
      const first = list[0], firstLive = first && new Date(first.startsAt).getTime() <= now;
      const pool = firstLive ? [first] : list.slice(0, 3);
      const cur = pool.length ? pool[rot % pool.length] : null;
      shown = cur;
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
      const later = list.filter((x) => x !== cur).slice(0, 3);
      const bk = books[cur.id] || {}, taken = bk.taken || 0;
      const seats = cur.capacity ? `${taken} / ${cur.capacity} places` : taken ? `${taken} inscrit${taken > 1 ? "s" : ""}` : "";
      const info = [cur.audio === "vostfr" ? "VOSTFR" : cur.audio === "vo" ? "VO" : "VF", cur.edition].filter(Boolean);
      const keep = stage.querySelector(".cs-bgtrailer");
      stage.innerHTML = `
        <div class="cs-lobby">
          ${cur.trailer && !live ? `<div class="cs-bgtrailer" aria-hidden="true" data-yt="${esc(cur.trailer)}"><iframe src="${esc(C.ytEmbed(cur.trailer, { autoplay: true, mute: true }))}&loop=1&playlist=${encodeURIComponent(cur.trailer)}" title="" tabindex="-1" allow="autoplay; encrypted-media"></iframe></div>` : ""}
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
                ${info.map((x) => `<span>🔊 ${esc(x)}</span>`).join("")}
              </div>
              ${cur.message ? `<p class="cs-msg">✨ ${esc(cur.message)}</p>` : ""}
              ${multi ? `<ol class="cs-parts">${plan.map((p) => `<li class="${curPart && curPart.i === p.i ? "is-now" : p.end.getTime() <= now ? "is-done" : ""}"><strong>${esc(hhmm(p.start))}</strong><span>${esc(p.title)}</span><em>${esc(C.fmtDuration(p.duration))}</em></li>`).join("")}</ol>`
                : cur.synopsis ? `<p class="cs-syn">${esc(cur.synopsis)}</p>` : ""}
              <div class="cs-count" id="csCount">${live ? `Fin vers ${esc(hhmm(C.endOf(cur)))} · Ends around ${esc(hhmm(C.endOf(cur)))}` : `Début dans <strong>${esc(countdown(new Date(cur.startsAt) - now))}</strong> · Starts in`}</div>
            </div>
          </main>
          <footer class="cs-foot">
            ${later.length ? `<div class="cs-later"><span class="cs-later-t">ENSUITE · LATER</span>${later.map((s) => `<span class="cs-later-i"><strong>${esc(hhmm(s.startsAt))}</strong> ${esc(dayFr(s.startsAt)[0])} · ${esc(s.title)}</span>`).join("")}</div>` : "<div></div>"}
            <div class="cs-qr is-small cs-come">${qr(SITE + "#/cinema")}<span><strong>🙋 Je viens !</strong>Réserve ta place${seats ? `<em>${esc(seats)}</em>` : ""}</span></div>
          </footer>
        </div>`;
      const fresh = stage.querySelector(".cs-bgtrailer");
      if (keep && fresh && keep.dataset.yt === fresh.dataset.yt) fresh.replaceWith(keep); // la bande-annonce continue
      C.bindPosters(stage);
    }
    await load();
    setInterval(load, 60e3);
    clearInterval(lobbyTick);
    lobbyTick = setInterval(() => {
      const el = document.getElementById("csClock"); if (el) el.textContent = hhmm(Date.now());
      const cur = shown;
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

  /** Jingle LEONE (composition originale) : nappe qui s'ouvre, arpège montant et accord final. */
  function jingle() {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const t0 = audio.currentTime + 0.05, out = audio.createGain();
      out.gain.value = 0.8; out.connect(audio.destination);
      const lp = audio.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.setValueAtTime(300, t0); lp.frequency.exponentialRampToValueAtTime(6000, t0 + 3.2); lp.connect(out);
      [130.81, 196, 261.63, 329.63].forEach((f) => { // nappe (do majeur) qui s'ouvre
        const o = audio.createOscillator(), g = audio.createGain(); o.type = "sawtooth"; o.frequency.value = f; o.detune.value = (Math.random() - 0.5) * 14;
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.05, t0 + 1.2); g.gain.setValueAtTime(0.05, t0 + 3.6); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 5.6);
        o.connect(g).connect(lp); o.start(t0); o.stop(t0 + 5.8);
      });
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => { // arpège « L-E-O-N-E »
        const o = audio.createOscillator(), g = audio.createGain(), at = t0 + 1.4 + i * 0.32; o.type = "triangle"; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.12, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + 1.1);
        o.connect(g).connect(out); o.start(at); o.stop(at + 1.2);
      });
      const b = audio.createOscillator(), bg = audio.createGain(), bt = t0 + 3.1; // coup de basse final
      b.type = "sine"; b.frequency.setValueAtTime(110, bt); b.frequency.exponentialRampToValueAtTime(55, bt + 1.5);
      bg.gain.setValueAtTime(0.0001, bt); bg.gain.exponentialRampToValueAtTime(0.35, bt + 0.03); bg.gain.exponentialRampToValueAtTime(0.0001, bt + 2.4);
      b.connect(bg).connect(out); b.start(bt); b.stop(bt + 2.5);
    } catch (e) { /* pas de son */ }
  }

  async function preshow(id, test, partIndex, atMs) {
    keepAwake();
    let s;
    try { s = await Store.cinemaGet(id); } catch (e) { s = null; }
    if (!s) { stage.innerHTML = `<div class="cs-lobby cs-empty">${logo(true)}<h1>Séance introuvable</h1><p>Screening not found</p></div>`; return; }
    const [set, all, events] = await Promise.all([
      Store.cinemaSettings().catch(() => ({})),
      Store.cinemaList().catch(() => []),
      (Store.listEvents ? Store.listEvents() : Promise.resolve([])).catch(() => [])
    ]);
    const plan = C.planOf(s), inter = partIndex != null && partIndex > 0 && plan[partIndex];
    const part = inter ? plan[partIndex] : plan[0], multi = plan.length > 1 && s.kind !== "film";
    const start = test ? Date.now() + 90e3 : atMs && atMs > Date.now() ? atMs : part.start.getTime();
    const partLabel = multi ? `Partie ${part.i + 1}/${plan.length} : ${part.title}` : "";
    const ytMax = (test ? 25 : 300) * 1000; // filet de sécurité si la fin de la vidéo n'est pas signalée
    const others = all.filter((x) => x.id !== s.id && new Date(x.startsAt).getTime() > start);
    const nextEvent = events.filter((e) => new Date(e.start).getTime() > Date.now()).sort((a, b) => new Date(a.start) - new Date(b.start))[0];
    // programme : celui de la séance, sinon le programme par défaut ; les lignes automatiques sont développées ici
    const program = Array.isArray(s.preshow) ? C.cleanProgram(s.preshow) : C.programOf(set);
    const queue = [];
    program.forEach((x) => {
      if (x.k === "yt") queue.push({ yt: x.yt, title: x.title, kicker: "Bande-annonce · Trailer" });
      else if (x.k === "text") queue.push({ ad: { emoji: x.emoji || "📣", title: x.title, text: x.text } });
      else if (x.k === "media") queue.push({ media: x });
      else if (x.k === "coming") others.filter((o) => o.trailer).forEach((o) => queue.push({ yt: o.trailer, title: o.title, kicker: `Prochainement · Coming soon — ${dayFr(o.startsAt)[0]} ${hhmm(o.startsAt)}` }));
      else if (x.k === "event" && nextEvent) queue.push({ ad: { emoji: nextEvent.emoji || "🎉", title: `À ne pas manquer : ${nextEvent.title}`, text: `${new Date(nextEvent.start).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} · ${hhmm(nextEvent.start)} — réponds sur le site LEONE`, en: "Don't miss our next residence event!", qr: SITE + "#/event/" + encodeURIComponent(nextEvent.id) } });
      else if (x.k === "sessions" && others.length) queue.push({ ad: { emoji: "🎬", title: "Prochaines séances", text: others.slice(0, 3).map((o) => `${dayFr(o.startsAt)[0]} ${hhmm(o.startsAt)} · ${o.title}`).join("\n"), en: "Upcoming screenings", qr: SITE + "#/cinema" } });
    });
    const loop = set.loop !== false;

    const PHONES = 25e3, BONNE = 12e3;
    const extras = [];
    if (!inter && set.jingle !== false) extras.push("jingle");
    if (s.message) extras.push("message");
    let qi = 0, lastKind = "", timer = 0;
    const versionTxt = [s.audio === "vostfr" ? "VOSTFR · version originale sous-titrée" : s.audio === "vo" ? "VO · version originale" : "VF · version française", s.edition].filter(Boolean).join(" · ");
    const corner = () => `<div class="cs-corner"><span>${esc(multi ? part.title : s.title)}</span><strong id="csLeft">${countdown(start - Date.now())}</strong></div>`;
    function show(html, ms) { ytOff(); stage.innerHTML = html; clearTimeout(timer); timer = setTimeout(next, Math.max(500, ms)); }
    function mediaSlide(m, avail) {
      ytOff();
      if (m.type === "video") {
        stage.innerHTML = `<div class="cs-pre cs-mediaad"><video class="cs-media" src="${esc(m.url)}" autoplay playsinline></video>${m.title ? `<div class="cs-trailer-tag"><strong>${esc(m.title)}</strong></div>` : ""}${corner()}</div>`;
        const v = stage.querySelector("video");
        clearTimeout(timer); timer = setTimeout(next, avail);
        v.onended = () => { clearTimeout(timer); next(); };
        v.onerror = () => { clearTimeout(timer); next(); };
        const p = v.play(); if (p && p.catch) p.catch(() => { v.muted = true; v.play().catch(() => {}); }); // son bloqué : on passe en muet
        return;
      }
      return show(`<div class="cs-pre cs-mediaad"><img class="cs-media" src="${esc(m.url)}" alt="">${m.title ? `<div class="cs-trailer-tag"><strong>${esc(m.title)}</strong></div>` : ""}${corner()}</div>`, Math.min(8e3, avail));
    }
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
      if (extras[0] === "jingle" && !lastKind) {
        extras.shift(); lastKind = "jingle"; jingle();
        return show(`<div class="cs-pre cs-jingle"><div class="cs-jingle-rays" aria-hidden="true"></div><div class="cs-jingle-in">${logo(true)}<p class="cs-jingle-sub">CINÉMA · SALLE LEONE</p></div></div>`, Math.min(6500, avail));
      }
      if (!lastKind || lastKind === "jingle") { lastKind = "intro"; return show(`<div class="cs-pre cs-intro">${logo(true)}<p class="cs-kicker">${inter ? "☕ ENTRACTE · INTERMISSION" : "AVANT-SÉANCE · PRE-SHOW"}</p><h1>${esc(s.title)}</h1>${partLabel ? `<p class="cs-part">${esc(partLabel)}</p>` : ""}<p>Début ${multi ? "de la partie" : "du film"} à <strong>${esc(hhmm(start))}</strong> · Starts at ${esc(hhmm(start))}</p>${inter ? "" : `<p class="cs-version">🔊 ${esc(versionTxt)}</p>`}</div>`, Math.min(8e3, avail)); }
      if (extras[0] === "message" && avail >= 7e3) {
        extras.shift(); lastKind = "message";
        return show(`<div class="cs-pre cs-special"><div class="cs-confetti" aria-hidden="true">${"<i></i>".repeat(24)}</div><div class="cs-ad-in"><span class="cs-ad-emoji">✨</span><h1>${esc(s.message)}</h1><p class="cs-en">${esc(s.title)}</p></div></div>`, Math.min(10e3, avail));
      }
      // ligne suivante du programme ; une bande-annonce qui ne tient plus (< 20 s) est sautée
      let item = null;
      for (let tries = 0; tries < queue.length * 2 && !item; tries++) {
        if (qi >= queue.length) { if (!loop) break; qi = 0; }
        const x = queue[qi++];
        if (x.yt && avail < 20e3) continue;
        if (x.media && x.media.type === "video" && avail < 5e3) continue;
        item = x;
      }
      if (!item || avail < 5e3) { lastKind = "wait"; return show(`<div class="cs-pre cs-intro">${logo(true)}<p class="cs-kicker">LE FILM COMMENCE DANS · STARTS IN</p><h1 class="cs-big" id="csLeft">${countdown(left)}</h1></div>`, avail); }
      if (item.yt) {
        lastKind = "trailer";
        show(`<div class="cs-pre cs-trailer"><iframe src="${esc(C.ytEmbed(item.yt, { autoplay: true, api: true }))}" title="${esc(item.title)}" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin"></iframe>
          <div class="cs-trailer-tag"><span>${esc(item.kicker)}</span>${item.title ? `<strong>${esc(item.title)}</strong>` : ""}</div>${corner()}</div>`, Math.min(ytMax, avail));
        watchYt(stage.querySelector("iframe"));
        return;
      }
      lastKind = "ad";
      if (item.media) return mediaSlide(item.media, avail);
      return show(adSlide(item.ad), Math.min(10e3, avail));
    }
    /** Fin de la bande-annonce : le lecteur YouTube l'annonce (API iframe) → ligne suivante tout de suite. */
    function watchYt(frame) {
      if (!frame) return;
      const hello = () => { try { frame.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*"); } catch (e) { /* ignore */ } };
      frame.addEventListener("load", () => { hello(); setTimeout(hello, 1500); });
      const onMsg = (ev) => {
        if (ev.source !== frame.contentWindow || !/youtube/.test(ev.origin)) return;
        let d = null; try { d = typeof ev.data === "string" ? JSON.parse(ev.data) : ev.data; } catch (e) { return; }
        const st = d && (d.event === "onStateChange" ? d.info : d.info && d.info.playerState);
        if (st === 0) { window.removeEventListener("message", onMsg); clearTimeout(timer); next(); }
      };
      window.addEventListener("message", onMsg);
      ytOff = () => window.removeEventListener("message", onMsg);
    }
    let ytOff = () => {};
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
