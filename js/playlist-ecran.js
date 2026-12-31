/* LEONE — 🎶 Playlist sur le projecteur (playlist-ecran.html#clé), lancée depuis playlist.html par un organisateur.
   La base décide de l'ordre (playlist_screen) ; cet écran joue, annonce ce qui est fini, et ne s'arrête jamais sur un morceau
   illisible : autre version de la chanson, puis morceau suivant. Sans réseau, il continue avec les morceaux déjà reçus.
   Fondu (soirée seulement) : le morceau suivant est préparé en silence sous l'image, puis les deux volumes se croisent. */
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const YT = "https://www.youtube-nocookie.com";
  const T = Object.assign({ poll: 3000, start: 12000, stall: 90000, card: 10000, slow: 15000, max: 720000, fade: 4000, lead: 8000 }, window.LEONE_PLAYLIST_TEST || {}); // durées en ms (raccourcies dans les essais)
  const key = (location.hash.match(/^#([0-9a-f]{64})$/) || [])[1] || "";
  const qr = (() => { try { return LEONE_QR.svg(new URL("playlist.html", location.href).href, { dark: "#000", light: "#fff" }); } catch (e) { return ""; } })();

  let mode = "soiree", queue = [], cur = null, paused = false, skip = null, ends = [], online = true, stopped = false;
  let yt = null, au = null, tries = [], phase = "", loadedAt = 0, playedAt = 0, movedAt = 0, pos = -1, dur = 0, unlocked = false, bad = 0, waitUntil = 0;

  let layer = null, old = null, misses = 0, duo = false; // old : le morceau qui s'efface { it, yt, au, layer, pos, dur, at, ms, now, t }

  /* ---------- lecteurs ---------- */
  const ytSend = (m, f = yt) => { if (f && f.contentWindow) f.contentWindow.postMessage(JSON.stringify(Object.assign({ id: 1, channel: "widget" }, m)), YT); };
  const ytCmd = (func, args, f = yt) => ytSend({ event: "command", func, args: args || [] }, f);
  const volume = (d, v) => { if (d.au) d.au.volume = v; else if (d.yt) ytCmd("setVolume", [Math.round(v * 100)], d.yt); };
  const drop = (d) => { if (d.au) { d.au.onerror = null; d.au.pause(); d.au.removeAttribute("src"); d.au.load(); } if (d.layer) d.layer.remove(); };
  function off() { drop({ au, layer }); yt = au = layer = null; phase = ""; pos = -1; dur = 0; playedAt = 0; $("#start").hidden = true; }
  function load() {
    off(); phase = "load"; loadedAt = movedAt = Date.now();
    layer = document.createElement("div"); layer.className = "layer"; $("#stage").prepend(layer); // sous le morceau qui s'efface
    if (cur.kind === "file") {
      layer.innerHTML = `<div class="disc"><i style="background:${tint(cur.title)}">♪</i><div><h1>${esc(cur.title)}</h1><p>${esc(cur.by ? "Proposé par " + cur.by : cur.artist)}</p></div></div>`;
      const a = au = new Audio(Store.playlistFileUrl(cur.path)), mine = (fn) => () => { if (au === a) fn(); };
      if (old) a.volume = 0;
      a.onplaying = mine(playing); a.onended = mine(() => finish(false)); a.onerror = mine(broken);
      a.ontimeupdate = mine(() => moved(a.currentTime, a.duration));
      if (!paused) a.play().catch((e) => { if (au === a && e.name === "NotAllowedError") ask(); });
      return;
    }
    const f = yt = document.createElement("iframe");
    f.title = "YouTube"; f.allow = "autoplay; encrypted-media"; f.referrerPolicy = "strict-origin-when-cross-origin";
    const hello = () => { if (yt !== f) return; ytSend({ event: "listening" }); ytCmd("addEventListener", ["onStateChange"]); ytCmd("addEventListener", ["onError"]); };
    f.onload = () => { hello(); setTimeout(hello, 1500); };
    f.src = `${YT}/embed/${encodeURIComponent(tries[0])}?autoplay=${paused ? 0 : 1}${old ? "&mute=1" : ""}&controls=0&rel=0&playsinline=1&iv_load_policy=3&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
    layer.append(f);
  }
  addEventListener("message", (ev) => {
    const was = !!(old && old.yt && ev.source === old.yt.contentWindow);
    if (ev.origin !== YT || !(was || (yt && ev.source === yt.contentWindow))) return;
    let d; try { d = JSON.parse(ev.data); } catch (e) { return; }
    const i = d.info, v = d.event === "onStateChange" ? i : i && i.playerState;
    if (was) { if (i && typeof i.currentTime === "number") old.pos = i.currentTime; if (v === 0 || d.event === "onError") dropOld(); return; }
    if (d.event === "onError") { if (old && !duo && ![2, 100, 101, 150, 153].includes(Number(i))) return; return broken(); } // deux vidéos à la fois refusées : on réessaie dès que l'ancienne est finie
    if (i && typeof i === "object" && typeof i.currentTime === "number") moved(i.currentTime, i.duration || dur);
    if (v === 1) playing();
    if (v === 0 && phase === "play") finish(false);
  });
  function moved(t, d) { if (t !== pos) { pos = t; movedAt = Date.now(); } if (d > 0 && Number.isFinite(d)) dur = Math.round(d); }
  function playing() {
    unlocked = true; bad = 0; $("#start").hidden = true;
    if (phase === "play" || phase === "ready") return;
    if (old) { misses = 0; duo = true; } // l'appareil sait lire deux morceaux à la fois
    if (old && !old.now && old.dur - old.pos > T.fade / 1000) { // prêt trop tôt : il attend, au début
      phase = "ready"; if (au) { au.pause(); au.currentTime = 0; } else { ytCmd("pauseVideo"); ytCmd("seekTo", [0, true]); } return;
    }
    go();
  }
  /** Le morceau préparé se fait entendre : en fondu s'il en reste un avant lui, sinon d'un coup. */
  function go() {
    const wait = phase === "ready"; phase = "play"; playedAt = movedAt = Date.now();
    volume({ yt, au }, old ? 0 : 1); if (yt) ytCmd("unMute");
    if (wait && !paused) { if (au) au.play().catch(broken); else ytCmd("playVideo"); }
    if (old) { old.t = 0; old.layer.style.transition = `opacity ${old.ms}ms linear`; old.layer.style.opacity = 0; }
    bar();
  }
  function dropOld() {
    if (!old) return;
    const cut = old.t === null; drop(old); old = null;
    if (!cur || stopped) return;
    if (phase === "play") volume({ yt, au }, 1);
    else if (phase === "ready") go();
    else if (cut && phase === "load") { if (++misses >= 2) T.fade = 0; load(); } // l'appareil ne lit pas deux vidéos ensemble : fin des fondus, enchaînement simple
  }
  /** Passe au morceau suivant sans silence. ms : durée du fondu ; now : sans attendre la fin du morceau. */
  function leave(ms, now) {
    const it = queue.find((q) => q.id !== cur.id && !ends.some((e) => e.id === q.id));
    if (!it || !T.fade || !unlocked || paused || !online || phase !== "play" || mode !== "soiree") return finish(false);
    dropOld();
    old = { it: cur, yt, au, layer, pos, dur, at: Date.now(), ms, now: !!now, t: null };
    if (au) { const o = old; au.onplaying = null; au.ontimeupdate = () => { o.pos = o.au.currentTime; }; au.onended = au.onerror = () => { if (old === o) dropOld(); }; }
    ends.push({ id: cur.id, fail: false }); yt = au = layer = null; queue = queue.filter((q) => q.id !== it.id);
    play(it); poll();
  }
  let beat = Date.now();
  setInterval(() => { // les deux volumes se croisent, à puissance constante
    const t = Date.now(), d = t - beat; beat = t;
    if (!old) return;
    if (paused) { old.at += d; return; }
    if (old.t === null) { if (phase === "ready" && (old.now || old.dur - old.pos <= T.fade / 1000)) go(); else if (t - old.at > 60000) dropOld(); return; }
    old.t += d; const x = Math.min(1, old.t / old.ms);
    volume(old, Math.cos(x * Math.PI / 2)); volume({ yt, au }, Math.sin(x * Math.PI / 2));
    if (x >= 1) dropOld();
  }, 100);
  /** Le navigateur exige un premier appui pour le son : un seul bouton, à valider avec OK sur la télécommande. */
  function ask() { phase = "ask"; $("#start").hidden = false; $("#startBtn").focus(); }
  $("#startBtn").onclick = () => { unlocked = true; $("#start").hidden = true; phase = "load"; loadedAt = movedAt = Date.now(); if (au) au.play().catch(broken); else ytCmd("playVideo"); };

  /* ---------- enchaînement ---------- */
  function play(it) {
    cur = it; tries = [it.yt, ...(it.alts || [])].filter(Boolean); bar();
    if (mode !== "karaoke") return load();
    dropOld(); off(); phase = "card"; loadedAt = Date.now();
    $("#card").innerHTML = `<p>🎤 Au micro</p><h1>${esc(it.by || "Qui se lance ?")}</h1><p>${esc(it.title)}</p>`; $("#card").hidden = false;
  }
  function finish(fail) {
    if (!cur) return;
    ends.push({ id: cur.id, fail }); cur = null; off(); $("#card").hidden = true; bar(); poll();
  }
  /** Morceau illisible : autre version de la même chanson, sinon le suivant. Plusieurs pannes de suite = le réseau, pas les morceaux. */
  function broken() {
    if (!cur) return;
    if (!online || !navigator.onLine) { off(); phase = "net"; loadedAt = Date.now(); return; }
    if (cur.kind === "yt" && tries.length > 1) { tries.shift(); return load(); }
    bad++;
    if (bad >= 3) waitUntil = Date.now() + T.slow;
    finish(bad < 3);
  }
  setInterval(() => { // surveillance : rien ne doit rester bloqué
    if (stopped) return;
    const t = Date.now();
    if (!cur) { if (!ends.length) next(); return; }
    if (phase === "card" && !paused && t - loadedAt > T.card) { $("#card").hidden = true; load(); }
    else if (phase === "net" && t - loadedAt > T.slow / 2) load();
    else if (paused || phase === "ask" || phase === "ready" || (phase === "load" && old && !duo)) { loadedAt = movedAt = t; }
    else if (phase === "load" && t - loadedAt > T.start) { if (unlocked) broken(); else ask(); }
    else if (phase === "play" && t - movedAt > T.stall) broken();
    else if (phase === "play" && mode === "soiree" && t - playedAt > (prepared(cur) ? 4 * T.max : T.max)) leave(T.fade, true); // jamais plus de 12 min sur un morceau (48 pour un mix de la playlist préparée)
    else if (phase === "play" && !old && mode === "soiree" && T.fade && dur * 1000 > 3 * T.fade && pos > 0 && (dur - pos) * 1000 < T.fade + T.lead && queue.length) leave(T.fade);
  }, 500);
  function next() {
    if (cur || stopped || Date.now() < waitUntil) return;
    const it = queue.find((q) => !ends.some((e) => e.id === q.id));
    if (it) { queue = queue.filter((q) => q.id !== it.id); play(it); } else bar();
  }

  /* ---------- dialogue avec la base ---------- */
  let timer = 0, going = false, again = false;
  async function poll() {
    if (stopped) return;
    if (going) { again = true; return; }
    going = true; clearTimeout(timer);
    const e = ends[0];
    try {
      const r = await Store.playlistScreen({ key, now: cur && cur.id, end: e && e.id, fail: e && e.fail, dur: phase === "play" ? dur : 0 });
      online = true;
      if (r.error === "KEY") { stopped = true; off(); cur = null; dropOld(); $("#card").hidden = false; $("#card").innerHTML = `<h1>🎶</h1><p>La playlist passe sur un autre écran.</p>`; $("#bar").innerHTML = ""; return; }
      if (e) ends.shift();
      if (r.mode !== mode) mode = r.mode;
      queue = r.queue || [];
      if (r.paused !== paused) { paused = r.paused;
        if (old) { if (old.au) paused ? old.au.pause() : old.au.play().catch(dropOld); else ytCmd(paused ? "pauseVideo" : "playVideo", [], old.yt); }
        if (phase === "ready") { /* il attend déjà son tour */ } else if (au) paused ? au.pause() : au.play().catch(ask); else if (yt) ytCmd(paused ? "pauseVideo" : "playVideo"); }
      const jump = skip !== null && r.skip !== skip; skip = r.skip;
      if (cur && jump && old && old.t === null) old.now = true; // « Suivant » pendant la préparation : le morceau prêt démarre
      else if (cur && (jump || r.gone)) leave(1500, true); else if (!ends.length) next();
      bar();
    } catch (x) { online = false; if (!cur) next(); }
    going = false;
    timer = setTimeout(poll, again || (ends.length && online) ? 100 : T.poll); again = false;
  }
  // Couleurs du « Boom Player » de JK : la teinte vient du titre
  const hash = (t) => { let h = 0; for (const c of String(t || "x")) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const tint = (t) => { const h = hash(t) % 360; return `linear-gradient(135deg,hsl(${h},70%,45%),hsl(${(h + 45) % 360},70%,28%))`; };
  const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  setInterval(() => { // avancement de ce qu'on entend
    const w = old && old.t === null ? old : { pos, dur }, on = w.dur > 0 && w.pos >= 0 && (w === old || phase === "play");
    $("#fill").style.width = on ? Math.min(100, w.pos / w.dur * 100) + "%" : "0"; $("#time").textContent = on ? `${mmss(w.pos)} / ${mmss(w.dur)}` : "";
  }, 500);
  const prepared = (i) => /^Ambiance /.test(i.by || "");
  let lastBar = "";
  function bar() {
    const wait = old && old.t === null, c = wait ? old.it : cur; // tant qu'on entend l'ancien, c'est lui qui est affiché
    const n = wait && cur ? cur : queue.find((q) => (!cur || q.id !== cur.id) && !ends.some((e) => e.id === q.id)), s = (i) => esc([i.artist, prepared(i) ? i.by : i.by && "proposé par " + i.by].filter(Boolean).join(" · "));
    const cover = (i) => `<i class="cover" style="background:${tint(i.title)}">${/^https:\/\/([a-z0-9.-]+\.mzstatic\.com|i\.ytimg\.com)\//.test(i.img || "") ? `<img src="${esc(i.img)}" alt="">` : ""}</i>`;
    const h = `<div class="now">${c ? cover(c) : ""}<div><p class="k">${mode === "karaoke" ? "🎤 Karaoké" : "En cours"}${paused ? " · Pause" : ""}</p><p class="t">${c ? esc(c.title) : "La playlist attend vos musiques"}</p><p class="s">${c ? s(c) : ""}</p></div></div>
      ${n ? `<div class="next">${cover(n)}<div><p class="k">À suivre</p><p class="t">${esc(n.title)}</p><p class="s">${s(n)}</p></div></div>` : ""}<div class="qr"><span>Ajoute<br>ta musique</span>${qr}</div>`;
    const hue = hash(c ? c.title : "LEONE") % 360; document.documentElement.style.setProperty("--h1", hue); document.documentElement.style.setProperty("--h2", (hue + 45) % 360);
    if (h !== lastBar) { lastBar = h; $("#bar").innerHTML = h; }
  }
  try { if (navigator.wakeLock) { const w = () => navigator.wakeLock.request("screen").catch(() => {}); w(); document.addEventListener("visibilitychange", () => { if (!document.hidden) w(); }); } } catch (e) { /* sans effet */ }
  if (!key) { stopped = true; $("#card").hidden = false; $("#card").innerHTML = `<h1>🎶 Playlist</h1><p>Lance cet écran depuis la page Playlist, connecté dans Organiser.</p>`; }
  else { bar(); poll(); }
})();
