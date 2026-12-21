/* LEONE — La salle de projection en direct (état envoyé par la régie de la passerelle) :
   • 🔴 bandeau « Salle en cours de visionnage » : appli, titre, affiche TMDB et progression ;
   • 📱 télécommande des résidents (#/telecommande/CODE, code affiché sur l'écran d'accueil du projecteur) ;
   • 📊 la salle au quotidien : heures d'utilisation, applis, jours et heures les plus actifs. */
(function () {
  "use strict";
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const TX = {
    fr: {
      onair: "Salle en cours de visionnage", on: "sur {x}", paused: "en pause", seance: "séance du programme",
      of: "{a} sur {b}", since: "{a} écoulées",
      rT: "📱 Télécommande de la salle", rLead: "Tape le code à 6 chiffres affiché sur l'écran d'accueil du projecteur (ou scanne son QR code).",
      rCode: "Code de la salle", rGo: "Se connecter", rForget: "Changer de code",
      rApps: "Applications", rSound: "Son", rMute: "🔇 Muet", rUnmute: "🔊 Son", rSleep: "🌙 Éteindre le projecteur", rSleepQ: "Mettre le projecteur en veille ?",
      rSeance: "Séance du programme en cours : seuls le son et la pause répondent.", rSent: "Envoyé…", rDone: "✓ {x}", rFail: "⚠️ {x}",
      rNow: "À l'écran : {x}", rVol: "volume {v}/{m}", rMuted: "muet",
      err: { BAD_CODE: "Code incorrect.", LOCKED: "Trop d'essais : réessaie dans 15 minutes.", OFFLINE: "La régie de la salle ne répond pas (projecteur ou passerelle éteint).",
        NO_REMOTE: "Pas de code actif : allume le projecteur, le code s'affiche sur l'écran d'accueil.", RATE: "Doucement ! Trop de commandes d'un coup.", other: "Commande impossible pour l'instant." },
      sT: "📺 La salle au quotidien", sLead: "Le projecteur sur les {d} derniers jours (temps allumé, d'après la régie).",
      sHours: "heures allumé", sDays: "jours utilisés", sApps: "Ce qu'on regarde", sDow: "Les soirs les plus actifs", sHour: "Les heures les plus actives",
      sNone: "Pas encore assez de données : reviens dans quelques jours.", h: "{x} h", dows: ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."], tableT: "Voir les chiffres"
    },
    en: {
      onair: "Screening room in use", on: "on {x}", paused: "paused", seance: "scheduled screening",
      of: "{a} of {b}", since: "{a} in",
      rT: "📱 Screening room remote", rLead: "Type the 6-digit code shown on the projector's welcome screen (or scan its QR code).",
      rCode: "Room code", rGo: "Connect", rForget: "Change code",
      rApps: "Apps", rSound: "Sound", rMute: "🔇 Mute", rUnmute: "🔊 Unmute", rSleep: "🌙 Turn the projector off", rSleepQ: "Put the projector to sleep?",
      rSeance: "Scheduled screening in progress: only sound and pause respond.", rSent: "Sent…", rDone: "✓ {x}", rFail: "⚠️ {x}",
      rNow: "On screen: {x}", rVol: "volume {v}/{m}", rMuted: "muted",
      err: { BAD_CODE: "Wrong code.", LOCKED: "Too many attempts: try again in 15 minutes.", OFFLINE: "The room controller isn't answering (projector or gateway off).",
        NO_REMOTE: "No active code: turn the projector on, the code shows on its welcome screen.", RATE: "Easy! Too many commands at once.", other: "Command not possible right now." },
      sT: "📺 The room day to day", sLead: "The projector over the last {d} days (time switched on, from the controller).",
      sHours: "hours on", sDays: "days used", sApps: "What we watch", sDow: "Busiest evenings", sHour: "Busiest hours",
      sNone: "Not enough data yet: come back in a few days.", h: "{x} h", dows: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], tableT: "See the numbers"
    }
  };
  const T = (c) => (isFr(c) ? TX.fr : TX.en);
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  const hm = (sec) => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60); return h ? `${h} h ${String(m).padStart(2, "0")}` : `${m} min`; };

  /* ---------------- 🔴 bandeau ---------------- */
  const tmdbCache = {};
  async function lookup(title, lang) {
    if (!title || !window.LEONE_TMDB) return null;
    const k = title.toLowerCase();
    if (k in tmdbCache) return tmdbCache[k];
    tmdbCache[k] = null;
    try {
      const r = (await LEONE_TMDB.search(title, lang))[0];
      if (r) {
        let runtime = 0;
        if (r.type === "movie") { try { runtime = (await LEONE_TMDB.details("movie", r.id)).durationMin * 60; } catch (e) { runtime = 0; } }
        tmdbCache[k] = { poster: /^https:\/\/image\.tmdb\.org\//.test(r.poster) ? r.poster : "", title: r.title, runtime };
      }
    } catch (e) { /* pas d'affiche */ }
    return tmdbCache[k];
  }
  function onAirHTML(c, st, info) {
    if (!st || !st.live) return "";
    const L = T(c);
    const sub = [st.app ? fill(L.on, { x: st.app }) : "", st.paused ? L.paused : "", st.seance ? L.seance : ""].filter(Boolean).join(" · ");
    let prog = "";
    if (st.pos != null) {
      const pos = st.pos + (st.paused || !st.at ? 0 : Math.max(0, (Date.now() - new Date(st.at).getTime()) / 1000));
      const dur = st.dur || (info && info.runtime) || 0;
      if (dur > 0 && pos <= dur * 1.2) {
        const pct = Math.min(100, (pos / dur) * 100);
        prog = `<span class="onair-prog"><span class="onair-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><i style="width:${pct.toFixed(1)}%"></i></span><em>${c.esc(fill(L.of, { a: hm(pos), b: hm(dur) }))}</em></span>`;
      } else if (pos > 0) prog = `<span class="onair-prog"><em>${c.esc(fill(L.since, { a: hm(pos) }))}</em></span>`;
    }
    const poster = info && info.poster ? `<img class="onair-poster" src="${c.esc(info.poster)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="onair-dot" aria-hidden="true"></span>`;
    return `<a class="santa-banner cine-onair" href="#/cinema" role="status">
      ${poster}
      <span class="onair-txt"><strong>${c.esc(L.onair)}</strong>${st.title ? `<b class="onair-title">${c.esc(st.title)}</b>` : ""}${sub ? `<small>${c.esc(sub)}</small>` : ""}${prog}</span>
      <span class="onair-tag" aria-hidden="true">ON AIR</span></a>`;
  }
  let onAirTimer = null;
  function mountOnAir(c, el) {
    if (!el || !Store.remote || !Store.cinemaSalleLive) return;
    let last = null, info = null, lastTitle = "";
    const draw = () => { if (el.isConnected) el.innerHTML = onAirHTML(c, last, info); };
    const tick = () => {
      if (!el.isConnected) { clearInterval(onAirTimer); onAirTimer = null; return; }
      Store.cinemaSalleLive().then(async (st) => {
        last = st;
        const title = (st && st.live && st.title) || "";
        if (title !== lastTitle) { lastTitle = title; info = null; draw(); if (title) info = await lookup(title, isFr(c) ? "fr-FR" : "en-US"); }
        draw();
      }).catch(() => {});
    };
    clearInterval(onAirTimer); tick(); onAirTimer = setInterval(tick, 30000);
  }

  /* ---------------- 📱 télécommande des résidents ---------------- */
  const CODE_KEY = "leone.remoteCode";
  let remoteTimer = null;
  function renderRemote(c, box, code) {
    const L = T(c);
    clearInterval(remoteTimer);
    if (code && /^\d{6}$/.test(code)) { try { sessionStorage.setItem(CODE_KEY, code); } catch (e) { /* ignore */ } history.replaceState(null, "", "#/cinema/remote"); }
    try { code = code || sessionStorage.getItem(CODE_KEY) || ""; } catch (e) { code = code || ""; }
    const ask = (msg) => {
      box.innerHTML = `<section class="panel rm-box"><h2>${c.esc(L.rT)}</h2><p>${c.esc(L.rLead)}</p>
        ${msg ? `<p class="notice">${c.esc(msg)}</p>` : ""}
        <form class="rm-code" autocomplete="off"><label>${c.esc(L.rCode)}<input name="code" inputmode="numeric" pattern="[0-9 ]{6,7}" maxlength="7" required placeholder="123 456"></label>
        <button class="btn">${c.esc(L.rGo)}</button></form></section>`;
      box.querySelector("form").onsubmit = (e) => {
        e.preventDefault();
        const v = e.target.code.value.replace(/\D/g, "");
        if (v.length === 6) renderRemote(c, box, v);
      };
    };
    if (!/^\d{6}$/.test(code)) return ask("");
    const btn = (cmd, label, cls, arg) => `<button type="button" class="btn ${cls || ""}" data-rc="${cmd}"${arg ? ` data-arg="${arg}"` : ""}>${label}</button>`;
    box.innerHTML = `<section class="panel rm-box"><h2>${c.esc(L.rT)}</h2>
      <p class="rm-state" aria-live="polite">…</p>
      <div class="rm-pad">
        ${btn("up", "▲", "rm-up")}${btn("left", "◀", "rm-left")}${btn("ok", "OK", "rm-ok")}${btn("right", "▶", "rm-right")}${btn("down", "▼", "rm-down")}
      </div>
      <div class="rm-row">${btn("back", "↩", "", "")}${btn("home", "⌂", "")}${btn("rewind", "⏪", "")}${btn("playpause", "⏯", "btn-primary")}${btn("forward", "⏩", "")}</div>
      <h3>${c.esc(L.rSound)}</h3>
      <div class="rm-row">${btn("voldown", "🔉 −", "")}${btn("mute", c.esc(L.rMute), "")}${btn("unmute", c.esc(L.rUnmute), "")}${btn("volup", "🔊 +", "")}</div>
      <h3>${c.esc(L.rApps)}</h3>
      <div class="rm-row">${btn("app", "Netflix", "", "netflix")}${btn("app", "Disney+", "", "disney")}${btn("app", "Prime Video", "", "prime")}${btn("app", "YouTube", "", "youtube")}</div>
      <div class="rm-row rm-foot">${btn("sleep", c.esc(L.rSleep), "btn-ghost")}<button type="button" class="btn btn-ghost" data-forget>${c.esc(L.rForget)}</button></div>
      <p class="rm-msg" aria-live="polite"></p></section>`;
    const stEl = box.querySelector(".rm-state"), msgEl = box.querySelector(".rm-msg");
    let lastId = null;
    const fail = (e) => {
      if (["BAD_CODE", "LOCKED", "NO_REMOTE"].includes(e)) { try { sessionStorage.removeItem(CODE_KEY); } catch (x) { /* ignore */ } clearInterval(remoteTimer); ask(L.err[e]); return true; }
      msgEl.textContent = L.err[e] || L.err.other; return false;
    };
    const refresh = async () => {
      if (!box.isConnected) { clearInterval(remoteTimer); return; }
      let r;
      try { r = await Store.cinemaRemoteState(code, lastId); } catch (e) { stEl.textContent = L.err.other; return; }
      if (r.error) { fail(r.error); return; }
      const bits = [r.screen === "Awake" ? (r.title ? `${r.app} · ${r.title}` : r.app) : "💤", r.muted ? L.rMuted : r.vol != null && r.max ? fill(L.rVol, { v: r.vol, m: r.max }) : ""].filter(Boolean);
      stEl.textContent = fill(L.rNow, { x: bits.join(" · ") }) + (r.seance ? " — " + L.rSeance : "");
      if (r.cmd && r.cmd.done) { msgEl.textContent = fill(r.cmd.ok ? L.rDone : L.rFail, { x: r.cmd.msg || "" }); lastId = null; }
    };
    box.onclick = async (e) => {
      if (e.target.closest("[data-forget]")) { try { sessionStorage.removeItem(CODE_KEY); } catch (x) { /* ignore */ } clearInterval(remoteTimer); return ask(""); }
      const b = e.target.closest("[data-rc]");
      if (!b) return;
      if (b.dataset.rc === "sleep" && !confirm(L.rSleepQ)) return;
      msgEl.textContent = L.rSent;
      b.disabled = true; setTimeout(() => { b.disabled = false; }, 400);
      try {
        const r = await Store.cinemaRemote(code, b.dataset.rc, b.dataset.arg || "");
        if (r.error) return fail(r.error);
        lastId = r.id;
        setTimeout(refresh, 2500);
      } catch (err) { msgEl.textContent = L.err.other; }
    };
    refresh();
    remoteTimer = setInterval(() => { if (!document.hidden) refresh(); }, 5000);
  }

  /* ---------------- 📊 la salle au quotidien ---------------- */
  function bars(c, rows, label, value, unit) {
    const max = Math.max(...rows.map(value), 0.1);
    return `<ul class="us-bars">${rows.map((r) => {
      const v = value(r), txt = fill(unit, { x: Number(v).toLocaleString(c.locale(), { maximumFractionDigits: 1 }) });
      return `<li title="${c.esc(label(r))} : ${c.esc(txt)}"><span class="us-l">${c.esc(label(r))}</span><span class="us-track"><i style="width:${v > 0 ? Math.max(1.5, (v / max) * 100).toFixed(1) : 0}%"></i></span><span class="us-v">${c.esc(txt)}</span></li>`;
    }).join("")}</ul>`;
  }
  async function statsHTML(c) {
    if (!Store.remote || !Store.cinemaUsageStats) return "";
    let st = null;
    try { st = await Store.cinemaUsageStats(30); } catch (e) { return ""; }
    if (!st) return "";
    const L = T(c);
    if (!st.hours || st.hours < 0.5) return `<section class="panel us-sec"><h2>${c.esc(L.sT)}</h2><p class="muted">${c.esc(L.sNone)}</p></section>`;
    const dow = Array.from({ length: 7 }, (_, i) => ({ d: i + 1, h: ((st.dow || []).find((x) => x.d === i + 1) || {}).h || 0 }));
    const hours = (st.hour || []).filter((x) => x.h > 0);
    const topH = [...hours].sort((a, b) => b.h - a.h).slice(0, 5).sort((a, b) => a.hr - b.hr);
    return `<section class="panel us-sec"><h2>${c.esc(L.sT)}</h2><p class="muted">${c.esc(fill(L.sLead, { d: st.days }))}</p>
      <div class="us-tiles"><div><strong>${c.esc(Number(st.hours).toLocaleString(c.locale(), { maximumFractionDigits: 1 }))}</strong><span>${c.esc(L.sHours)}</span></div><div><strong>${c.esc(st.activeDays)}</strong><span>${c.esc(L.sDays)}</span></div></div>
      ${(st.apps || []).length ? `<h3>${c.esc(L.sApps)}</h3>${bars(c, st.apps.slice(0, 6), (r) => r.app, (r) => r.h, L.h)}` : ""}
      <h3>${c.esc(L.sDow)}</h3>${bars(c, dow, (r) => L.dows[r.d - 1], (r) => r.h, L.h)}
      ${topH.length ? `<h3>${c.esc(L.sHour)}</h3>${bars(c, topH, (r) => `${r.hr} h – ${(r.hr + 1) % 24} h`, (r) => r.h, L.h)}` : ""}
    </section>`;
  }

  window.LEONE_SALLE = { mountOnAir, renderRemote, statsHTML };
})();
