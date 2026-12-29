/* LEONE — 🎶 Playlist sur le projecteur (playlist-ecran.html#clé), lancée depuis playlist.html par un organisateur.
   La base décide de l'ordre (playlist_screen) ; cet écran joue, annonce ce qui est fini, et ne s'arrête jamais sur un morceau
   illisible : autre version de la chanson, puis morceau suivant. Sans réseau, il continue avec les morceaux déjà reçus. */
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const YT = "https://www.youtube-nocookie.com";
  const T = Object.assign({ poll: 3000, start: 12000, stall: 90000, card: 10000, slow: 15000, max: 720000 }, window.LEONE_PLAYLIST_TEST || {}); // durées en ms (raccourcies dans les essais)
  const key = (location.hash.match(/^#([0-9a-f]{64})$/) || [])[1] || "";
  const qr = (() => { try { return LEONE_QR.svg(new URL("playlist.html", location.href).href, { dark: "#000", light: "#fff" }); } catch (e) { return ""; } })();

  let mode = "soiree", queue = [], cur = null, paused = false, skip = null, ends = [], online = true, stopped = false;
  let yt = null, au = null, tries = [], phase = "", loadedAt = 0, playedAt = 0, movedAt = 0, pos = -1, dur = 0, unlocked = false, bad = 0, waitUntil = 0;

  /* ---------- lecteurs ---------- */
  const ytSend = (m) => { if (yt && yt.contentWindow) yt.contentWindow.postMessage(JSON.stringify(Object.assign({ id: 1, channel: "widget" }, m)), YT); };
  const ytCmd = (func, args) => ytSend({ event: "command", func, args: args || [] });
  function off() { if (yt) yt.remove(); if (au) { au.pause(); au.removeAttribute("src"); au.load(); } yt = au = null; $("#stage").innerHTML = ""; phase = ""; pos = -1; dur = 0; playedAt = 0; $("#start").hidden = true; }
  function load() {
    off(); phase = "load"; loadedAt = movedAt = Date.now();
    if (cur.kind === "file") {
      $("#stage").innerHTML = `<div class="disc"><i></i><div><h1>${esc(cur.title)}</h1><p>${esc(cur.by ? "Proposé par " + cur.by : cur.artist)}</p></div></div>`;
      const a = au = new Audio(Store.playlistFileUrl(cur.path)), mine = (fn) => () => { if (au === a) fn(); };
      a.onplaying = mine(playing); a.onended = mine(() => finish(false)); a.onerror = mine(broken);
      a.ontimeupdate = mine(() => moved(a.currentTime, a.duration));
      if (!paused) a.play().catch((e) => { if (au === a && e.name === "NotAllowedError") ask(); });
      return;
    }
    const f = yt = document.createElement("iframe");
    f.title = "YouTube"; f.allow = "autoplay; encrypted-media"; f.referrerPolicy = "strict-origin-when-cross-origin";
    const hello = () => { if (yt !== f) return; ytSend({ event: "listening" }); ytCmd("addEventListener", ["onStateChange"]); ytCmd("addEventListener", ["onError"]); };
    f.onload = () => { hello(); setTimeout(hello, 1500); };
    f.src = `${YT}/embed/${encodeURIComponent(tries[0])}?autoplay=${paused ? 0 : 1}&controls=0&rel=0&playsinline=1&iv_load_policy=3&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
    $("#stage").append(f);
  }
  addEventListener("message", (ev) => {
    if (!yt || ev.source !== yt.contentWindow || ev.origin !== YT) return;
    let d; try { d = JSON.parse(ev.data); } catch (e) { return; }
    if (d.event === "onError") return broken();
    const i = d.info, v = d.event === "onStateChange" ? i : i && i.playerState;
    if (i && typeof i === "object" && typeof i.currentTime === "number") moved(i.currentTime, i.duration || dur);
    if (v === 1) playing();
    if (v === 0 && phase === "play") finish(false);
  });
  function moved(t, d) { if (t !== pos) { pos = t; movedAt = Date.now(); } if (d > 0 && Number.isFinite(d)) dur = Math.round(d); }
  function playing() { unlocked = true; bad = 0; $("#start").hidden = true; if (phase !== "play") { phase = "play"; playedAt = movedAt = Date.now(); } }
  /** Le navigateur exige un premier appui pour le son : un seul bouton, à valider avec OK sur la télécommande. */
  function ask() { phase = "ask"; $("#start").hidden = false; $("#startBtn").focus(); }
  $("#startBtn").onclick = () => { unlocked = true; $("#start").hidden = true; phase = "load"; loadedAt = movedAt = Date.now(); if (au) au.play().catch(broken); else ytCmd("playVideo"); };

  /* ---------- enchaînement ---------- */
  function play(it) {
    cur = it; tries = [it.yt, ...(it.alts || [])].filter(Boolean); bar();
    if (mode !== "karaoke") return load();
    off(); phase = "card"; loadedAt = Date.now();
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
    else if (paused || phase === "ask") { loadedAt = movedAt = t; }
    else if (phase === "load" && t - loadedAt > T.start) { if (unlocked) broken(); else ask(); }
    else if (phase === "play" && t - movedAt > T.stall) broken();
    else if (phase === "play" && mode === "soiree" && t - playedAt > T.max) finish(false); // jamais plus de 12 min sur un morceau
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
      if (r.error === "KEY") { stopped = true; off(); cur = null; $("#card").hidden = false; $("#card").innerHTML = `<h1>🎶</h1><p>La playlist passe sur un autre écran.</p>`; $("#bar").innerHTML = ""; return; }
      if (e) ends.shift();
      if (r.mode !== mode) mode = r.mode;
      queue = r.queue || [];
      if (r.paused !== paused) { paused = r.paused; if (au) paused ? au.pause() : au.play().catch(ask); else if (yt) ytCmd(paused ? "pauseVideo" : "playVideo"); }
      const jump = skip !== null && r.skip !== skip; skip = r.skip;
      if (cur && (jump || r.gone)) finish(false); else if (!ends.length) next();
      bar();
    } catch (x) { online = false; if (!cur) next(); }
    going = false;
    timer = setTimeout(poll, again || (ends.length && online) ? 100 : T.poll); again = false;
  }
  let lastBar = "";
  function bar() {
    const n = queue.find((q) => (!cur || q.id !== cur.id) && !ends.some((e) => e.id === q.id)), s = (i) => esc([i.artist, i.by && "proposé par " + i.by].filter(Boolean).join(" · "));
    const h = `<div class="now"><p class="k">${mode === "karaoke" ? "🎤 KARAOKÉ" : "🎶 EN CE MOMENT"}${paused ? " · PAUSE" : ""}</p><p class="t">${cur ? esc(cur.title) : "La playlist attend vos musiques"}</p><p class="s">${cur ? s(cur) : ""}</p></div>
      ${n ? `<div class="next"><p class="k">ENSUITE</p><p class="t">${esc(n.title)}</p><p class="s">${s(n)}</p></div>` : ""}<div class="qr"><span>Ajoute<br>ta musique</span>${qr}</div>`;
    if (h !== lastBar) { lastBar = h; $("#bar").innerHTML = h; }
  }
  try { if (navigator.wakeLock) { const w = () => navigator.wakeLock.request("screen").catch(() => {}); w(); document.addEventListener("visibilitychange", () => { if (!document.hidden) w(); }); } } catch (e) { /* sans effet */ }
  if (!key) { stopped = true; $("#card").hidden = false; $("#card").innerHTML = `<h1>🎶 Playlist</h1><p>Lance cet écran depuis la page Playlist, connecté dans Organiser.</p>`; }
  else { bar(); poll(); }
})();
