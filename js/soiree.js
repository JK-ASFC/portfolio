/* LEONE — 🎉 Soirée : les jeux du grand écran (blind test, quiz, karaoké) et l'envoi de médias, depuis le site.
   Le jeu tourne sur la passerelle de la résidence (projecteur) ; le site ne peut pas la joindre directement
   (HTTPS ↔ réseau local) : l'état et les actions passent par la base (fonctions soiree_*, voir supabase.sql).
   Les fichiers envoyés partent par morceaux de 2 Mo et n'apparaissent qu'après validation par un admin. */
(function () {
  "use strict";
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const TX = {
    fr: {
      off: "La passerelle de la résidence est éteinte ou hors ligne : pas de soirée en ce moment.",
      offHint: "Les jeux s'ouvrent dès que l'animateur lance la soirée sur le projecteur.",
      joinT: "Rejoindre la partie", name: "Ton prénom", join: "C'est parti !", joining: "Connexion à la partie…",
      you: "Tu joues en tant que {x}", score: "{x} pts", change: "Changer de prénom",
      wait: "En attente de l'animateur…", waitHint: "Le jeu s'affiche ici dès qu'il commence : garde la page ouverte.",
      board: "Classement",
      bt: "Blind test", btTrack: "Morceau {i} / {n}", buzz: "BUZZ !", buzzLocked: "Tu as déjà tenté ta chance sur ce morceau.",
      btMine: "🔔 C'est toi ! Donne ta réponse à voix haute.", btOther: "🔔 {x} a buzzé…", btPause: "⏸ Pause", btWait: "Écoute bien…",
      btAnswer: "C'était : {x}", btEnd: "Fin du blind test !",
      quiz: "Quiz", qNum: "Question {i} / {n}", qSent: "Réponse envoyée ✓", qLeft: "{x} s", qRight: "Bonne réponse !", qWrong: "Raté…",
      qGain: "+{x} pts", qNone: "Pas de réponse", qEnd: "Fin du quiz !",
      kara: "Karaoké", kNow: "🎤 En ce moment : {t} — chanté par {b}", kQueue: "File d'attente", kEmpty: "Personne dans la file : choisis une chanson !",
      kSearch: "Chercher une chanson ou un artiste", kAdd: "Ajouter", kRemove: "Retirer", kNoSongs: "Aucune chanson dans le dossier Karaoké pour l'instant.",
      kMore: "{x} chansons : affine ta recherche.", kAdded: "Ajoutée à la file 🎤",
      kYt: "Ou depuis YouTube : un titre ou un lien", kYtPh: "Titre et artiste, ou https://youtu.be/…", kYtSent: "Recherche sur YouTube : la chanson arrive dans la file.",
      dT: "📤 Envoyer des vidéos, photos ou musiques", dLead: "Pour le projecteur et la médiathèque de la résidence. Un admin vérifie chaque fichier avant qu'il soit visible.",
      dFiles: "Fichiers (1 Go maximum chacun)", dFrom: "Ton prénom", dNote: "Un mot pour l'admin (facultatif)", dNotePh: "ex. soirée du 31, à mettre dans Photos",
      dFolder: "Pour le dossier", dAuto: "Choisir pour moi", dSend: "Envoyer", dKeep: "Garde cette page ouverte jusqu'à la fin de l'envoi.",
      dSending: "{p} %", dWaitHub: "La passerelle récupère le fichier… {p} %", dDone: "✓ Reçu : en attente de validation", dErr: "⚠️ {x}", dCancel: "Annuler",
      dCanceled: "Annulé", dBusy: "Un envoi est déjà en cours.", dType: "Type de fichier refusé (vidéos, photos et musiques seulement).",
      folders: { Videos: "🎬 Vidéos", Photos: "📸 Photos", Musique: "🎵 Musique", "Blind-test": "🎧 Blind test", Karaoke: "🎤 Karaoké", Jeux: "🎲 Jeux" },
      err: { HORS_LIGNE: "La passerelle ne répond pas : réessaie dans un instant.", TOO_BIG: "Fichier trop gros (1 Go maximum).",
        QUOTA: "Trop d'envois aujourd'hui pour la résidence : réessaie demain.", RATE_LIMIT: "Doucement ! Trop d'actions d'un coup.",
        NETWORK: "Pas de connexion internet.", other: "Impossible pour l'instant." }
    },
    en: {
      off: "The residence gateway is off or offline: no party game right now.",
      offHint: "Games open as soon as the host starts the party on the projector.",
      joinT: "Join the game", name: "Your first name", join: "Let's go!", joining: "Joining the game…",
      you: "You are playing as {x}", score: "{x} pts", change: "Change name",
      wait: "Waiting for the host…", waitHint: "The game shows up here as soon as it starts: keep this page open.",
      board: "Leaderboard",
      bt: "Blind test", btTrack: "Track {i} / {n}", buzz: "BUZZ!", buzzLocked: "You already had a go on this track.",
      btMine: "🔔 It's you! Say your answer out loud.", btOther: "🔔 {x} buzzed…", btPause: "⏸ Paused", btWait: "Listen carefully…",
      btAnswer: "It was: {x}", btEnd: "Blind test over!",
      quiz: "Quiz", qNum: "Question {i} / {n}", qSent: "Answer sent ✓", qLeft: "{x} s", qRight: "Correct!", qWrong: "Missed…",
      qGain: "+{x} pts", qNone: "No answer", qEnd: "Quiz over!",
      kara: "Karaoke", kNow: "🎤 Now: {t} — sung by {b}", kQueue: "Queue", kEmpty: "Nobody in the queue: pick a song!",
      kSearch: "Search a song or an artist", kAdd: "Add", kRemove: "Remove", kNoSongs: "No song in the Karaoke folder yet.",
      kMore: "{x} songs: refine your search.", kAdded: "Added to the queue 🎤",
      kYt: "Or from YouTube: a title or a link", kYtPh: "Title and artist, or https://youtu.be/…", kYtSent: "Searching YouTube: the song will join the queue.",
      dT: "📤 Send videos, photos or music", dLead: "For the projector and the residence media library. An admin checks every file before it becomes visible.",
      dFiles: "Files (1 GB max each)", dFrom: "Your first name", dNote: "A note for the admin (optional)", dNotePh: "e.g. New Year's party, for Photos",
      dFolder: "For the folder", dAuto: "Choose for me", dSend: "Send", dKeep: "Keep this page open until the upload ends.",
      dSending: "{p} %", dWaitHub: "The gateway is fetching the file… {p} %", dDone: "✓ Received: waiting for approval", dErr: "⚠️ {x}", dCancel: "Cancel",
      dCanceled: "Cancelled", dBusy: "An upload is already running.", dType: "File type refused (videos, photos and music only).",
      folders: { Videos: "🎬 Videos", Photos: "📸 Photos", Musique: "🎵 Music", "Blind-test": "🎧 Blind test", Karaoke: "🎤 Karaoke", Jeux: "🎲 Games" },
      err: { HORS_LIGNE: "The gateway is not answering: try again in a moment.", TOO_BIG: "File too big (1 GB max).",
        QUOTA: "Too many uploads today for the residence: try again tomorrow.", RATE_LIMIT: "Easy! Too many actions at once.",
        NETWORK: "No internet connection.", other: "Not possible right now." }
    }
  };
  const fmt = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => (o && o[k] != null ? o[k] : ""));
  const LS_NAME = "leone.soiree.name";
  const EXT = /\.(mp4|m4v|webm|mkv|mov|jpe?g|png|gif|webp|heic|mp3|m4a|aac|ogg|opus|flac|wav)$/i;
  const KIND = (n) => /\.(mp4|m4v|webm|mkv|mov)$/i.test(n) ? "Videos" : /\.(jpe?g|png|gif|webp|heic)$/i.test(n) ? "Photos" : "Musique";
  const MB = 1048576;

  const picked = {};
  let timer = null, gen = 0, st = null, pid = null, joinedAs = "", lastErr = "", qDeadline = 0, qKey = "", kara = null, karaAt = 0, uploading = false;

  function render(ctx) {
    const { $, esc } = ctx;
    const L = TX[isFr(ctx) ? "fr" : "en"];
    const root = $("#soireeRoot");
    const myGen = ++gen;
    st = null; lastErr = "";
    clearTimeout(timer);
    const errText = (e) => L.err[e && e.code] || L.err.other;
    root.innerHTML = `<div id="srGame" aria-live="polite"></div>
      <section class="panel" id="srGroup"></section><section class="panel" id="srKits"></section>
      <section class="panel sr-depot" id="srDepot"></section>`;
    if (window.LEONE_KITS) LEONE_KITS.render(ctx, $("#srGroup"), $("#srKits")); // js/soiree-kits.js
    const game = $("#srGame"), depot = $("#srDepot");
    Store.soireePid().then((p) => { pid = p; paint(); });

    /* ---------- boucle : l'état de la soirée, une fois par seconde tant que la page est affichée ---------- */
    const alive = () => myGen === gen && !root.closest(".view").hidden;
    async function tick() {
      if (!alive()) return;
      let next = 1000;
      try {
        const r = await Store.soireeEtat(st && st.online ? st.ver : -1);
        if (!alive()) return;
        if (r.same) { if (st && st.online !== r.online) { st.online = r.online; paint(); } }
        else { st = r; paint(); if (window.LEONE_KITS) LEONE_KITS.fromParty((st.scores || []).map((x) => x.name)); }
        if (!r.online) next = 5000;
      } catch (e) { next = 4000; }
      if (document.hidden) next = Math.max(next, 4000);
      timer = setTimeout(tick, next);
    }
    tick();

    /* ---------- dessin ---------- */
    function me() { return st && st.moi && pid ? st.moi[pid] : null; }
    function paint() {
      if (!st) { game.innerHTML = `<p class="empty">…</p>`; return; }
      if (!st.online) {
        game.innerHTML = `<div class="panel sr-off"><p><strong>🌙 ${esc(L.off)}</strong></p><p class="sr-muted">${esc(L.offHint)}</p></div>`;
        paintDepot(); return;
      }
      const m = me();
      if (m && m.err && m.err !== lastErr) { ctx.toast(m.err); }
      lastErr = m && m.err || "";
      if (!m) { paintJoin(); paintDepot(); return; }
      const head = `<div class="sr-me"><span>${esc(fmt(L.you, { x: m.name }))}</span><strong class="sr-score">${esc(fmt(L.score, { x: m.score }))}</strong>${LEONE_INVITE.btn("#/soiree", `🎉 ${L.joinT}`, "")}</div>`;
      let body;
      if (st.mode === "blindtest" && st.bt) body = paintBt(st.bt, m);
      else if (st.mode === "quiz" && st.quiz) body = paintQuiz(st.quiz, m);
      else if (st.mode === "karaoke") body = null;
      else body = `<div class="panel sr-wait"><p class="sr-pulse" aria-hidden="true">🎉</p><p><strong>${esc(L.wait)}</strong></p><p class="sr-muted">${esc(L.waitHint)}</p></div>${boardHTML(8)}`;
      if (body === null) { paintKara(head, m); paintDepot(); return; }
      game.innerHTML = head + body;
      const bz = $("#srBuzz", game);
      if (bz) bz.addEventListener("click", () => send("buzz", {}, bz));
      game.querySelectorAll("[data-c]").forEach((b) => b.addEventListener("click", () => {
        game.querySelectorAll("[data-c]").forEach((x) => { x.disabled = true; });
        b.classList.add("is-picked");
        picked[qKey] = Number(b.dataset.c);
        send("repondre", { c: Number(b.dataset.c) });
      }));
      paintDepot();
    }
    function boardHTML(n) {
      const sc = (st.scores || []).slice(0, n);
      if (!sc.length) return "";
      const mine = me();
      return `<div class="panel sr-board"><h3>🏆 ${esc(L.board)}</h3><ol class="sr-rank">${sc.map((s) =>
        `<li class="${mine && s.name === mine.name ? "is-me" : ""}"><span>${esc(s.name)}</span><b>${esc(String(s.score))}</b></li>`).join("")}</ol></div>`;
    }
    function paintJoin() {
      if (joinedAs && Date.now() - joinedAs < 8000) { game.innerHTML = `<div class="panel"><p>${esc(L.joining)}</p></div>`; return; }
      let saved = ""; try { saved = localStorage.getItem(LS_NAME) || ""; } catch (e) { /* ignore */ }
      game.innerHTML = `<form class="panel sr-join" id="srJoin"><h2>🎮 ${esc(L.joinT)}</h2>
        <label>${esc(L.name)}<input type="text" name="n" maxlength="20" autocomplete="given-name" required value="${esc(saved)}"></label>
        <div class="btn-row"><button type="submit" class="btn btn-primary">${esc(L.join)}</button>${LEONE_INVITE.btn("#/soiree", `🎉 ${L.joinT}`, "")}</div></form>${boardHTML(5)}`;
      $("#srJoin").addEventListener("submit", async (e) => {
        e.preventDefault();
        const n = e.target.n.value.trim().slice(0, 20);
        if (!n) return;
        try { localStorage.setItem(LS_NAME, n); } catch (x) { /* ignore */ }
        const b = e.target.querySelector("button"); b.disabled = true;
        try { await Store.soireeSend("rejoindre", { name: n }); joinedAs = Date.now(); paintJoin(); }
        catch (x) { b.disabled = false; ctx.toast(errText(x)); }
      });
    }
    function paintBt(b, m) {
      let main;
      if (b.phase === "end") return `<div class="panel sr-card"><p class="kicker">🎧 ${esc(L.bt)}</p><h2>${esc(L.btEnd)}</h2></div>${boardHTML(10)}`;
      if (b.phase === "reveal") main = `<p class="sr-answer">🎶 ${esc(fmt(L.btAnswer, { x: b.answer || "" }))}</p>`;
      else if (b.phase === "buzz") main = `<p class="sr-buzzed ${m.mine ? "is-me" : ""}">${esc(m.mine ? L.btMine : fmt(L.btOther, { x: b.buzz || "" }))}</p>`;
      else {
        const can = b.phase === "play" && !m.locked;
        main = `<button class="sr-buzz" id="srBuzz" type="button" ${can ? "" : "disabled"}>${esc(L.buzz)}</button>
          <p class="sr-muted">${esc(m.locked ? L.buzzLocked : b.phase === "play" ? L.btWait : L.btPause)}</p>`;
      }
      return `<div class="panel sr-card"><p class="kicker">🎧 ${esc(L.bt)} · ${esc(fmt(L.btTrack, { i: b.i, n: b.n }))}</p>${main}</div>${boardHTML(5)}`;
    }
    function paintQuiz(q, m) {
      if (q.phase === "end") return `<div class="panel sr-card"><p class="kicker">❓ ${esc(L.quiz)}</p><h2>${esc(L.qEnd)}</h2></div>${boardHTML(10)}`;
      const key = q.i + ":" + q.q;
      if (key !== qKey) { qKey = key; qDeadline = Date.now() + (q.left || 0) * 1000; }
      const reveal = q.phase === "reveal";
      const letters = ["A", "B", "C", "D"];
      const choices = (q.choix || []).map((c, i) => {
        const cls = reveal ? (i === q.r ? "is-right" : i === m.choice ? "is-wrong" : "") : (m.answered && picked[key] === i ? "is-picked" : "");
        return `<button type="button" class="sr-choice c${i} ${cls}" data-c="${i}" ${m.answered || reveal ? "disabled" : ""}><b>${letters[i]}</b><span>${esc(c)}</span>${reveal && q.count ? `<em>${q.count[i] || 0}</em>` : ""}</button>`;
      }).join("");
      let foot = "";
      if (reveal) {
        foot = m.choice == null ? `<p class="sr-muted">${esc(L.qNone)}</p>`
          : `<p class="sr-result ${m.choice === q.r ? "is-right" : "is-wrong"}">${esc(m.choice === q.r ? L.qRight : L.qWrong)}${m.gain ? ` <b>${esc(fmt(L.qGain, { x: m.gain }))}</b>` : ""}</p>`;
        if (q.info) foot += `<p class="sr-muted">${esc(q.info)}</p>`;
      } else if (m.answered) foot = `<p class="sr-result">${esc(L.qSent)}</p>`;
      const left = Math.max(0, Math.round((qDeadline - Date.now()) / 1000));
      return `<div class="panel sr-card"><p class="kicker">❓ ${esc(L.quiz)} · ${esc(fmt(L.qNum, { i: q.i, n: q.n }))}${!reveal ? ` · <span id="srLeft">${esc(fmt(L.qLeft, { x: left }))}</span>` : ""}</p>
        <h2 class="sr-q">${esc(q.q || "")}</h2><div class="sr-choices">${choices}</div>${foot}</div>${reveal ? boardHTML(5) : ""}`;
    }
    // compte à rebours du quiz (sans redessiner les boutons)
    const cd = setInterval(() => {
      if (myGen !== gen) { clearInterval(cd); return; }
      const el = $("#srLeft", game);
      if (el) el.textContent = fmt(L.qLeft, { x: Math.max(0, Math.round((qDeadline - Date.now()) / 1000)) });
    }, 500);

    /* ---------- karaoké : la recherche reste en place pendant que la file se met à jour ---------- */
    function paintKara(head, m) {
      if (!$("#srKara", game)) {
        game.innerHTML = `<div id="srHead"></div><div class="panel sr-card" id="srKara"><p class="kicker">🎤 ${esc(L.kara)}</p><div id="srKNow"></div>
          <h3>${esc(L.kQueue)}</h3><ol class="sr-queue" id="srKQ"></ol>
          <label class="sr-search">${esc(L.kSearch)}<input type="text" id="srKS" autocomplete="off" enterkeyhint="search"></label><ul class="sr-songs" id="srKL"></ul>
          <form id="srYt"><label class="sr-search">▶ ${esc(L.kYt)}<input type="text" name="q" maxlength="200" autocomplete="off" required placeholder="${esc(L.kYtPh)}"></label><button class="btn btn-primary">＋ ${esc(L.kAdd)}</button></form></div>`;
        $("#srYt", game).addEventListener("submit", async (e) => {
          e.preventDefault();
          const f = e.target, q = f.q.value.trim();
          if (q && await send("kara_ajout", { yt: q }, f.querySelector("button"), L.kYtSent)) f.reset();
        });
        $("#srKS", game).addEventListener("input", songs);
        $("#srKL", game).addEventListener("click", (e) => { const b = e.target.closest("[data-add]"); if (b) send("kara_ajout", { id: b.dataset.add }, b, L.kAdded); });
        $("#srKQ", game).addEventListener("click", (e) => { const b = e.target.closest("[data-rm]"); if (b) send("kara_retirer", { id: b.dataset.rm }, b); });
        if (!kara || Date.now() - karaAt > 300000) Store.soireeKara().then((k) => { kara = k.items || []; karaAt = Date.now(); songs(); }).catch(() => {});
        else songs();
      }
      $("#srHead", game).innerHTML = head;
      const k = st.kara || {};
      $("#srKNow", game).innerHTML = k.cur ? `<p class="sr-answer">${esc(fmt(L.kNow, { t: k.cur.title + (k.cur.artist ? " · " + k.cur.artist : ""), b: k.cur.by }))}</p>` : "";
      const q = k.queue || [];
      $("#srKQ", game).innerHTML = q.length ? q.map((x, i) => `<li class="${x.pid === pid ? "is-me" : ""}"><span>${i + 1}. ${esc(x.title)}${x.artist ? ` <small>${esc(x.artist)}</small>` : ""}<small>· ${esc(x.by)}</small></span>
        ${x.pid === pid ? `<button class="btn btn-sm" type="button" data-rm="${esc(x.id)}">${esc(L.kRemove)}</button>` : ""}</li>`).join("") : `<li class="sr-muted">${esc(L.kEmpty)}</li>`;
    }
    function songs() {
      const box = $("#srKL", game); if (!box) return;
      if (!kara) { box.innerHTML = "<li>…</li>"; return; }
      if (!kara.length) { box.innerHTML = `<li class="sr-muted">${esc(L.kNoSongs)}</li>`; return; }
      const qq = ($("#srKS", game).value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
      const hit = kara.filter((s) => !qq || (s.title + " " + s.artist).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(qq));
      box.innerHTML = hit.slice(0, 40).map((s) => `<li><span>${esc(s.title)}${s.artist ? ` <small>${esc(s.artist)}</small>` : ""}</span><button class="btn btn-sm" type="button" data-add="${esc(s.id)}">＋ ${esc(L.kAdd)}</button></li>`).join("")
        + (hit.length > 40 ? `<li class="sr-muted">${esc(fmt(L.kMore, { x: hit.length }))}</li>` : "");
    }

    async function send(op, arg, btn, okMsg) {
      if (btn) btn.disabled = true;
      try { await Store.soireeSend(op, arg); if (okMsg) ctx.toast(okMsg); clearTimeout(timer); timer = setTimeout(tick, 700); return true; }
      catch (e) { ctx.toast(errText(e)); return false; }
      finally { if (btn) setTimeout(() => { btn.disabled = false; }, 1200); }
    }

    /* ---------- 📤 dépôt de médias ---------- */
    let depotDrawn = false;
    function paintDepot() {
      const on = st && st.online;
      if (!depotDrawn) {
        depotDrawn = true;
        let saved = ""; try { saved = localStorage.getItem(LS_NAME) || ""; } catch (e) { /* ignore */ }
        depot.innerHTML = `<h2>${esc(L.dT)}</h2><p class="sr-muted">${esc(L.dLead)}</p>
          <form id="srDF" class="sr-dform">
            <label>${esc(L.dFiles)}<input type="file" name="f" multiple required accept="video/*,image/*,audio/*,.mkv,.heic,.flac,.opus"></label>
            <div class="sr-grid"><label>${esc(L.dFrom)}<input type="text" name="de" maxlength="30" value="${esc(saved)}" autocomplete="given-name"></label>
            <label>${esc(L.dFolder)}<select name="dossier"><option value="">${esc(L.dAuto)}</option>${Object.entries(L.folders).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("")}</select></label></div>
            <label>${esc(L.dNote)}<input type="text" name="note" maxlength="200" placeholder="${esc(L.dNotePh)}"></label>
            <button class="btn btn-primary" id="srDGo">${esc(L.dSend)}</button><p class="sr-muted">${esc(L.dKeep)}</p></form>
          <ul class="sr-uploads" id="srDU"></ul>`;
        $("#srDF", depot).addEventListener("submit", (e) => { e.preventDefault(); upload(e.target); });
      }
      const go = $("#srDGo", depot);
      if (go) go.disabled = !on || uploading;
    }
    const readB64 = (blob) => new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result).split(",")[1] || "");
      r.onerror = () => rej(r.error);
      r.readAsDataURL(blob);
    });
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    async function upload(form) {
      if (uploading) { ctx.toast(L.dBusy); return; }
      const files = [...form.f.files];
      if (!files.length) return;
      const de = form.de.value.trim() || (me() && me().name) || "", note = form.note.value.trim(), dossier = form.dossier.value;
      try { if (de) localStorage.setItem(LS_NAME, de); } catch (e) { /* ignore */ }
      uploading = true; paintDepot();
      const list = $("#srDU", depot);
      for (const f of files) {
        const bar = document.createElement("progress"); bar.max = 100; bar.value = 0;
        const li = document.createElement("li");
        li.innerHTML = `<span class="sr-fn">${esc(f.name)} <small>${esc((f.size / MB).toFixed(1))} Mo</small></span><span class="sr-st"></span>`;
        li.insertBefore(bar, li.lastChild);
        const stEl = li.querySelector(".sr-st");
        const cancel = document.createElement("button"); cancel.type = "button"; cancel.className = "btn btn-sm"; cancel.textContent = L.dCancel;
        li.append(cancel); list.prepend(li);
        let stop = false, id = null;
        cancel.addEventListener("click", () => { stop = true; cancel.disabled = true; if (id) Store.soireeDepotAnnuler(id).catch(() => {}); });
        const fail = (msg) => { stEl.textContent = fmt(L.dErr, { x: msg }); li.classList.add("is-err"); cancel.remove(); };
        if (!EXT.test(f.name)) { fail(L.dType); continue; }
        if (f.size > 1024 * MB) { fail(L.err.TOO_BIG); continue; }
        try {
          const d = await Store.soireeDepotDebut({ nom: f.name.replace(/[\u0000-\u001f/\\<>:"|?*]/g, "_").slice(-120), taille: f.size, de, note, dossier: dossier || KIND(f.name) });
          id = d.id;
          let n = 0, tries = 0;
          while (n < d.morceaux && !stop) {
            const b64 = await readB64(f.slice(n * d.morceau, (n + 1) * d.morceau));
            let r;
            try { r = await Store.soireeDepotMorceau(id, n, b64); tries = 0; }
            catch (e) { if (e.code === "NETWORK" && ++tries < 6) { await sleep(2000 * tries); continue; } throw e; }
            if (r.wait) { stEl.textContent = fmt(L.dWaitHub, { p: Math.round(100 * n / d.morceaux) }); await sleep(1500); continue; }
            n = r.recus;
            bar.value = Math.round(100 * n / d.morceaux);
            stEl.textContent = fmt(L.dSending, { p: bar.value });
          }
          if (stop) { stEl.textContent = L.dCanceled; cancel.remove(); continue; }
          // la passerelle récupère les derniers morceaux
          for (let k = 0; k < 300 && !stop; k++) {
            const s = await Store.soireeDepotEtat(id);
            if (s.etat === "recu") { stEl.textContent = L.dDone; li.classList.add("is-done"); cancel.remove(); break; }
            if (s.etat !== "envoi") { fail(L.err.other); break; }
            stEl.textContent = fmt(L.dWaitHub, { p: Math.round(100 * s.lus / s.morceaux) });
            await sleep(2000);
          }
        } catch (e) { fail(errText(e)); }
      }
      uploading = false; form.reset(); try { form.de.value = localStorage.getItem(LS_NAME) || ""; } catch (e) { /* ignore */ } paintDepot();
    }
  }

  window.LEONE_SOIREE = { render };
})();
