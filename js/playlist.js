/* LEONE — 🎶 Playlist (playlist.html) : chacun dépose ses musiques, sans compte.
   Un titre (propositions de l'annuaire public iTunes), un lien YouTube ou Spotify, ou un fichier audio.
   La base vérifie et range (fonctions playlist_*, voir supabase.sql) ; un titre sans lien est retrouvé sur YouTube
   par la passerelle (tools/cinema-regie/playlist_hub.py). Un organisateur connecté voit en plus les commandes de l'écran. */
(function () {
  "use strict";
  const TX = {
    fr: {
      h1: "🎶 Playlist", lead: "Ajoute les musiques que tu veux entendre. Pas besoin de compte.", other: "EN",
      soiree: "🎉 Musique pour la soirée", karaoke: "🎤 Playlist karaoké", n: (x) => `${x} morceau${x > 1 ? "x" : ""}`,
      what: "Titre, lien YouTube ou lien Spotify", whatK: "Quelle chanson veux-tu chanter ?", ph: "ex. One More Time", name: "Ton prénom (facultatif)",
      add: "＋ Ajouter", file: "📁 Importer un fichier audio", fileHint: "MP3, M4A, OGG, WAV ou FLAC, 15 Mo au plus.",
      asis: (x) => `Ajouter « ${x} » tel quel`, asisSub: "On cherche la vidéo sur YouTube pour toi", pick: "Touche le bon morceau :",
      added: (x) => `Ajouté : ${x} 🎶`, sending: "Envoi…", list: "Déjà dans la liste", empty: "Rien pour l'instant. À toi de lancer la liste !",
      by: (x) => `ajouté par ${x}`, mine: "ajouté par toi", todo: "🔎 recherche sur YouTube…", ko: "Introuvable sur YouTube : ajoute-le avec un lien.", now: "▶ En ce moment", played: "déjà passé", fileTag: "📁 fichier",
      rm: "Retirer", rmQ: (x) => `Retirer « ${x} » ?`, closed: "Les ajouts sont fermés pour le moment.", share: "Partager la playlist",
      shareTxt: "🎶 Playlist du Nouvel An : ajoute tes musiques ! Un titre, un lien YouTube ou Spotify, ou ton fichier, et c'est dans la liste. Il y a aussi une playlist karaoké 🎤", wait: "La playlist ouvre très bientôt : reviens dans un moment.",
      err: { YT_BLOCKED: "Cette vidéo est introuvable ou ne peut pas être lue ici : écris plutôt le titre.", YT_LINK: "Il faut le lien d'une vidéo, pas d'une playlist ou d'une chaîne.", SPOTIFY_TRACK: "Il faut le lien d'un titre Spotify (Partager → Copier le lien du titre), pas d'un album ou d'une playlist.",
        SPOTIFY: "Spotify ne répond pas : écris le titre et l'artiste.", LINK: "Lien non reconnu : YouTube ou Spotify seulement, ou écris le titre.", DUPLICATE: "Ce morceau est déjà dans la liste 👍", RATE_LIMIT: "Doucement ! Réessaie dans quelques minutes.",
        MINE_FULL: "Tu as déjà ajouté 30 morceaux à cette liste : laisse la place aux autres 😉", FULL: "La liste est pleine.", CLOSED: "Les ajouts sont fermés pour le moment.", RETRY: "YouTube ne répond pas : réessaie dans un instant.",
        AUDIO_TYPE: "Fichier refusé : MP3, M4A, AAC, OGG, OPUS, WAV ou FLAC seulement.", AUDIO_BIG: "Fichier trop gros : 15 Mo au plus.", NETWORK: "Pas de connexion internet.", INVALID: "Écris un titre ou colle un lien.", other: "Impossible pour l'instant, réessaie." }
    },
    en: {
      h1: "🎶 Playlist", lead: "Add the music you want to hear. No account needed.", other: "FR",
      soiree: "🎉 Party music", karaoke: "🎤 Karaoke playlist", n: (x) => `${x} song${x === 1 ? "" : "s"}`,
      what: "Title, YouTube link or Spotify link", whatK: "Which song do you want to sing?", ph: "e.g. One More Time", name: "Your first name (optional)",
      add: "＋ Add", file: "📁 Upload an audio file", fileHint: "MP3, M4A, OGG, WAV or FLAC, 15 MB max.",
      asis: (x) => `Add “${x}” as is`, asisSub: "We'll find the video on YouTube for you", pick: "Tap the right song:",
      added: (x) => `Added: ${x} 🎶`, sending: "Sending…", list: "Already in the list", empty: "Nothing yet. Be the first!",
      by: (x) => `added by ${x}`, mine: "added by you", todo: "🔎 searching YouTube…", ko: "Not found on YouTube: add it with a link.", now: "▶ Playing now", played: "already played", fileTag: "📁 file",
      rm: "Remove", rmQ: (x) => `Remove “${x}”?`, closed: "Adding songs is closed for now.", share: "Share the playlist",
      shareTxt: "🎶 New Year's Eve playlist: add your music! A title, a YouTube or Spotify link, or your own file. There's a karaoke playlist too 🎤", wait: "The playlist opens very soon: come back in a moment.",
      err: { YT_BLOCKED: "This video can't be found or can't be played here: type the title instead.", YT_LINK: "It must be a video link, not a playlist or a channel.", SPOTIFY_TRACK: "It must be a Spotify song link (Share → Copy song link), not an album or a playlist.",
        SPOTIFY: "Spotify isn't answering: type the title and artist.", LINK: "Unknown link: YouTube or Spotify only, or type the title.", DUPLICATE: "This song is already in the list 👍", RATE_LIMIT: "Easy! Try again in a few minutes.",
        MINE_FULL: "You've already added 30 songs to this list: leave some room for others 😉", FULL: "The list is full.", CLOSED: "Adding songs is closed for now.", RETRY: "YouTube isn't answering: try again in a moment.",
        AUDIO_TYPE: "File refused: MP3, M4A, AAC, OGG, OPUS, WAV or FLAC only.", AUDIO_BIG: "File too big: 15 MB max.", NETWORK: "No internet connection.", INVALID: "Type a title or paste a link.", other: "Not possible right now, try again." }
    }
  };
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k) || ""; localStorage.setItem(k, v); } catch (e) { /* stockage bloqué */ } return ""; };
  const LS_NAME = "leone.soiree.name"; // le même prénom que dans l'onglet Soirée
  const LINK = /^(https?:\/\/|www\.|youtu\.be\/|(m\.|music\.)?youtube\.com\/|open\.spotify\.com\/|spotify:)/i;
  const URL_PAGE = new URL("playlist.html", location.href).href;
  let lang = /^(fr|en)$/.test(ls("leone.pl.lang")) ? ls("leone.pl.lang") : ls("leone.lang") ? (/^(fr|gcf)/.test(ls("leone.lang")) ? "fr" : "en") : /^fr/i.test(navigator.language || "fr") ? "fr" : "en";
  let L = TX[lang], list = location.hash === "#karaoke" ? "karaoke" : "soiree", st = null, last = "", busy = false, down = "", timer = 0;

  const code = (e) => (e && e.code) || "other";
  const errText = (e) => L.err[code(e)] || L.err.other;
  let tt = 0;
  function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("is-on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("is-on"), 4200); }
  const mmss = (s) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "");

  /* ---------- page ---------- */
  function frame() {
    document.documentElement.lang = lang;
    $("#plLang").textContent = L.other;
    $("#main").innerHTML = `<h1>${L.h1}</h1><p class="pl-lead">${L.lead}</p>
      <section class="panel pl-adm" id="plAdm" hidden></section>
      <div class="pl-tabs" role="tablist">${["soiree", "karaoke"].map((k) => `<button type="button" class="pl-tab" role="tab" data-tab="${k}">${L[k]}<small></small></button>`).join("")}</div>
      <p class="panel" id="plNote" hidden></p>
      <form class="panel pl-form" id="plForm" autocomplete="off">
        <label><span id="plWhat"></span><input type="text" name="q" maxlength="500" placeholder="${esc(L.ph)}" enterkeyhint="search" autocapitalize="off"></label>
        <ul class="pl-sug" id="plSug" aria-live="polite"></ul>
        <label>${L.name}<input type="text" name="n" maxlength="24" autocomplete="given-name" value="${esc(ls(LS_NAME))}"></label>
        <div class="pl-go"><button class="btn btn-primary" id="plAdd">${L.add}</button><button type="button" class="btn" id="plPick">${L.file}</button></div>
        <input type="file" class="pl-hid" id="plFile" tabindex="-1" aria-hidden="true" multiple accept="audio/*,.mp3,.m4a,.aac,.ogg,.opus,.wav,.flac">
        <p class="card-meta">${L.fileHint}</p><div class="pl-file" id="plUp"></div>
      </form>
      <div class="pl-h"><h2>${L.list}</h2><span class="card-meta" id="plCount"></span></div><ul class="pl-list" id="plList"></ul>
      <p class="pl-share"><button type="button" class="btn btn-wa" id="plShare">📤 ${L.share}</button></p>`;
    const f = $("#plForm");
    f.onsubmit = (e) => { e.preventDefault(); add(f.q.value); };
    f.q.oninput = () => suggest(f.q.value);
    f.n.onchange = () => ls(LS_NAME, f.n.value.trim());
    $("#plPick").onclick = () => $("#plFile").click();
    $("#plFile").onchange = (e) => { const fs = [...e.target.files]; e.target.value = ""; files(fs); };
    $("#plShare").onclick = share;
    last = ""; paint();
  }
  /** En cours, puis les titres encore cherchés, puis l'ordre de passage donné par la base ; karaoké déjà chanté à la fin. */
  const rank = (i) => (st.now === i.id ? -1 : i.state !== "ok" ? 0 : i.pos || 1e6);
  const MOODS = [["tranquille", "🌙 Tranquille"], ["enjaillée", "🎉 Enjaillée"], ["danse", "🔥 Danse à fond"]]; // playlist préparée (op « mood » de playlist_admin)
  function paint() {
    const items = (st && st.items) || [], cur = items.filter((i) => i.list === list).sort((a, b) => rank(a) - rank(b)); // dans l'ordre de passage
    document.querySelectorAll("[data-tab]").forEach((b) => { b.setAttribute("aria-selected", String(b.dataset.tab === list)); $("small", b).textContent = st ? L.n(items.filter((i) => i.list === b.dataset.tab).length) : ""; });
    $("#plWhat").textContent = list === "karaoke" ? L.whatK : L.what;
    const shut = Boolean(down || (st && !st.open && !st.admin)), note = down || (st && !st.open ? L.closed : "");
    $("#plNote").hidden = !note; $("#plNote").textContent = note; $("#plForm").hidden = shut;
    $("#plCount").textContent = st ? L.n(cur.length) : "";
    const key = JSON.stringify([lang, list, st]);
    if (key === last) return; // rien de neuf : on ne redessine pas sous le doigt
    last = key;
    $("#plList").innerHTML = !st ? "" : cur.length ? cur.map((i) => row(i)).join("") : `<li class="card-meta">${L.empty}</li>`;
    paintAdmin(items);
  }
  function row(i) {
    const img = i.img || (i.yt ? `https://i.ytimg.com/vi/${i.yt}/default.jpg` : ""), now = st.now === i.id;
    const sub = [i.artist, i.kind === "file" ? L.fileTag : "", i.mine ? L.mine : /^Ambiance /.test(i.by) ? i.by : i.by ? L.by(i.by) : "", now ? L.now : i.played ? L.played : ""].filter(Boolean).map(esc).join(" · ");
    const b = (a, t, lbl) => `<button type="button" data-act="${a}" data-id="${esc(i.id)}" aria-label="${esc(lbl)} : ${esc(i.title)}" title="${esc(lbl)}">${t}</button>`;
    return `<li class="${now ? "is-now" : ""}">${img ? `<img class="pl-cov" src="${esc(img)}" alt="" loading="lazy">` : `<span class="pl-cov" aria-hidden="true">🎵</span>`}
      <span class="pl-tx"><strong>${esc(i.title)}</strong><small>${sub}</small>${i.state === "todo" ? `<small>${sub ? "<br>" : ""}${L.todo}</small>` : i.state === "ko" ? `<small class="pl-warn"><br>${L.ko}</small>` : ""}</span>
      <span class="pl-acts">${st.admin && i.state === "ok" && !now ? b("top", "⏭", "Passer ensuite") : ""}${st.admin && i.kind === "yt" ? b("fix", "🔗", "Changer la vidéo") : ""}${i.mine || st.admin ? b("rm", "✕", L.rm) : ""}</span></li>`;
  }

  /* ---------- propositions pendant la saisie ---------- */
  const memo = new Map();
  let sT = 0, sN = 0, sug = [];
  function suggest(v) {
    clearTimeout(sT); const q = v.trim(), n = ++sN, box = $("#plSug");
    if (q.length < 3 || LINK.test(q)) { sug = []; box.innerHTML = ""; return; }
    sT = setTimeout(async () => {
      let r = memo.get(q.toLowerCase());
      if (!r) {
        try {
          const j = await (await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&country=FR&media=music&entity=song&limit=12`, { credentials: "omit" })).json(), seen = new Set();
          r = (j.results || []).filter((x) => x.trackName).map((x) => ({ title: String(x.trackName).slice(0, 140), artist: String(x.artistName || "").slice(0, 80), dur: Math.round((x.trackTimeMillis || 0) / 1000), img: String(x.artworkUrl100 || "") }))
            .filter((x) => { const k = (x.title + "|" + x.artist).toLowerCase(); return !seen.has(k) && seen.add(k); }).slice(0, 5);
          memo.set(q.toLowerCase(), r);
        } catch (e) { r = []; } // annuaire muet : on peut toujours ajouter le texte tel quel
      }
      if (n !== sN) return;
      sug = r;
      box.innerHTML = (r.length ? `<li class="card-meta">${L.pick}</li>` : "") + r.map((x, i) => `<li><button type="button" data-sug="${i}">${/^https:\/\/[a-z0-9.-]+\.mzstatic\.com\//.test(x.img) ? `<img class="pl-cov" src="${esc(x.img)}" alt="">` : `<span class="pl-cov">🎵</span>`}<span class="pl-tx"><strong>${esc(x.title)}</strong><small>${esc([x.artist, mmss(x.dur)].filter(Boolean).join(" · "))}</small></span><span class="pl-plus" aria-hidden="true">＋</span></button></li>`).join("")
        + `<li><button type="button" data-sug="-1"><span class="pl-cov" aria-hidden="true">🔎</span><span class="pl-tx"><strong>${esc(L.asis(q))}</strong><small>${L.asisSub}</small></span><span class="pl-plus" aria-hidden="true">＋</span></button></li>`;
    }, 450);
  }
  function lock(on) { busy = on; document.querySelectorAll("#plAdd, #plPick, #plSug button").forEach((b) => { b.disabled = on; }); }
  async function add(text, song) {
    const f = $("#plForm"), q = String(text || "").trim();
    if (busy) return;
    if (!song && q.length < 2) { toast(L.err.INVALID); return f.q.focus(); }
    lock(true); ls(LS_NAME, f.n.value.trim());
    try {
      // un texte copié depuis une appli contient souvent le titre puis le lien : on garde le lien
      const link = (q.match(/https?:\/\/\S+/) || [])[0];
      const r = await Store.playlistAdd(list, f.n.value.trim(), song ? "" : link || q, song);
      f.q.value = ""; suggest(""); toast(L.added(r.title));
      await load();
    } catch (e) { toast(errText(e)); }
    lock(false);
  }

  /* ---------- fichiers audio ---------- */
  const audioDur = (file) => new Promise((ok) => {
    const a = new Audio(), u = URL.createObjectURL(file), end = (v) => { URL.revokeObjectURL(u); ok(v); };
    a.preload = "metadata"; a.onloadedmetadata = () => end(Number.isFinite(a.duration) ? Math.round(a.duration) : 0); a.onerror = () => end(0); setTimeout(() => end(0), 4000); a.src = u;
  });
  async function files(fs) {
    if (busy || !fs.length) return;
    lock(true); ls(LS_NAME, $("#plForm").n.value.trim());
    const up = $("#plUp"), target = list;
    for (const file of fs.slice(0, 10)) {
      const title = file.name.replace(/\.[^.]+$/, "").replace(/[_]+/g, " ").trim() || "Audio";
      up.innerHTML = `<p>${L.sending} ${esc(title)}</p><progress max="100" value="0"></progress>`;
      try { const d = await audioDur(file); await Store.playlistFile(target, $("#plForm").n.value.trim(), file, title, d, (p) => { const b = $("progress", up); if (b) b.value = p; }); toast(L.added(title)); }
      catch (e) { toast(`${title} : ${errText(e)}`); if (code(e) === "NETWORK") break; }
    }
    up.innerHTML = ""; lock(false); load();
  }

  function share() {
    const text = `${L.shareTxt}\n${URL_PAGE}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  }

  /* ---------- 🔐 organisateur connecté : durée, ouverture, grand écran ---------- */
  const hm = (s) => { const m = Math.round(s / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`; };
  function paintAdmin(items) {
    const box = $("#plAdm"); box.hidden = !(st && st.admin); if (box.hidden) return;
    const total = (k) => hm(items.filter((i) => i.list === k && i.state === "ok").reduce((n, i) => n + (i.dur || 210), 0));
    const b = (op, t, cls) => `<button type="button" class="btn ${cls || ""}" data-adm="${op}">${t}</button>`;
    const wait = items.filter((i) => i.state === "todo").length, now = items.find((i) => i.id === st.now);
    box.innerHTML = `<h2>🔐 Organisateur</h2>
      <p class="card-meta">Durée environ : soirée ${total("soiree")}, karaoké ${total("karaoke")}.</p>
      ${wait && !st.hub ? `<p class="pl-warn">${wait} titre${wait > 1 ? "s" : ""} en attente : la passerelle ne cherche pas en ce moment.</p>` : ""}
      <p>${st.screen ? `📽️ À l'écran : ${st.paused ? "en pause" : now ? esc(now.title) : "en attente"} (${st.mode === "karaoke" ? "karaoké" : "soirée"})` : "📽️ Aucun écran en marche."}</p>
      <div class="btn-row">${b("cast", "▶ Lancer sur le projecteur", "btn-primary")}${b("here", "🖥️ Ouvrir sur cet appareil")}</div>
      <div class="btn-row">${st.paused ? b("resume", "▶ Reprendre") : b("pause", "⏸ Pause")}${b("next", "⏭ Suivant")}${b("voldown", "🔉")}${b("volup", "🔊")}
        ${st.mode === "karaoke" ? b("soiree", "🎉 Passer à la soirée") : b("karaoke", "🎤 Passer au karaoké")}</div>
      ${items.some((i) => /^Ambiance /.test(i.by)) ? `<div class="btn-row">${MOODS.map(([v, t]) => `<button type="button" class="btn" data-adm="mood" data-val="${v}">${t}</button>`).join("")}</div>` : ""}
      <div class="btn-row">${st.open ? b("close", "🔒 Fermer les ajouts") : b("open", "🔓 Rouvrir les ajouts")}${b("restart", "↺ Tout remettre à jouer")}</div>`;
  }
  async function admin(op, val) {
    if (op === "restart" && !confirm("Remettre tous les morceaux des deux listes à jouer ?")) return;
    if (op === "cast" && !confirm("Ouvrir la playlist sur le projecteur ? Elle remplace ce qui est affiché.")) return;
    const win = op === "here" ? window.open("about:blank", "_blank") : null; // ouvert tout de suite, sinon le navigateur le bloque
    try {
      if (op === "volup" || op === "voldown") await Store.cinemaCommand(op);
      else if (op === "cast" || op === "here") {
        const r = await Store.playlistAdmin("screen"), url = new URL("playlist-ecran.html", location.href).href + "#" + r.key;
        if (op === "cast") { await Store.cinemaCommand("openurl", url); toast("Envoyé au projecteur 📽️"); }
        else if (win) win.location = url; else location.href = url;
      } else await Store.playlistAdmin(op, null, val);
      setTimeout(load, 600);
    } catch (e) { if (win) win.close(); toast(code(e) === "AUTH" ? "Reconnecte-toi dans Organiser." : errText(e)); }
  }
  async function act(a, id) {
    const i = st.items.find((x) => x.id === id); if (!i) return;
    try {
      if (a === "rm") { if (!confirm(L.rmQ(i.title))) return; await Store.playlistRemove(id); }
      if (a === "top") { await Store.playlistAdmin("top", id); toast("Passera juste après 👍"); }
      if (a === "fix") {
        const v = prompt("Lien YouTube de la bonne vidéo :", ""); if (!v) return;
        const m = v.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/); if (!m) return toast(L.err.YT_LINK);
        await Store.playlistAdmin("fix", id, m[1]);
      }
      load();
    } catch (e) { toast(errText(e)); }
  }

  /* ---------- mise à jour ---------- */
  let cleaned = false;
  async function load() {
    clearTimeout(timer);
    try {
      st = await Store.playlist(); down = "";
      if (st.admin && !cleaned) { cleaned = true; Store.playlistClean().catch(() => {}); }
    } catch (e) { if (code(e) === "DB_OUTDATED") down = L.wait; else if (!st) down = errText(e); }
    paint();
    const todo = st && st.items.some((i) => i.state === "todo");
    timer = setTimeout(() => (document.hidden ? (timer = setTimeout(load, 30000)) : load()), down ? 30000 : todo || (st && st.admin && st.screen) ? 7000 : 20000);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) load(); });
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-tab], [data-sug], [data-act], [data-adm]"); if (!t) return;
    if (t.dataset.tab) { list = t.dataset.tab; history.replaceState(null, "", list === "karaoke" ? "#karaoke" : location.pathname); paint(); }
    else if (t.dataset.sug) { const s = sug[Number(t.dataset.sug)]; add($("#plForm").q.value, s || null); }
    else if (t.dataset.act) act(t.dataset.act, t.dataset.id);
    else admin(t.dataset.adm, t.dataset.val);
  });
  document.addEventListener("error", (e) => { if (e.target.matches && e.target.matches("img.pl-cov")) e.target.style.visibility = "hidden"; }, true);
  $("#plLang").onclick = () => { lang = lang === "fr" ? "en" : "fr"; ls("leone.pl.lang", lang); L = TX[lang]; frame(); };
  frame(); load();
})();
