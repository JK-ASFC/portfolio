/* LEONE — 🎮 Salons : le moteur commun des jeux « chacun son téléphone ».
   Un jeu s'ajoute avec LEONE_SALON.add(clé, { emoji, name:[FR,EN], desc:[FR,EN], min, max, start(G), view(G), … }).
   Le moteur s'occupe du reste : créer, rejoindre (code / QR), joueurs, tour, chrono, reprise après une coupure, « à toi de jouer ».
   Adresses : #/salon (liste), #/salon/<jeu> (créer), #/salon/ABCD (rejoindre). Base : fonctions room_* de supabase.sql. */
(function () {
  "use strict";
  const GAMES = {}, ORDER = [];
  const add = (k, g) => { GAMES[k] = g; ORDER.push(k); };
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const LS_NAME = "leone.ligue.name";
  const lsName = (v) => { try { if (v != null) localStorage.setItem(LS_NAME, JSON.stringify(v)); return String(JSON.parse(localStorage.getItem(LS_NAME) || '""') || ""); } catch (e) { return ""; } };
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
  const ERR = { ROOM_NOT_FOUND: ["Salon introuvable : vérifie le code (il est peut-être fermé).", "Room not found: check the code (it may be closed)."], ROOM_STARTED: ["La partie a déjà commencé.", "The game has already started."],
    ROOM_FULL: ["Ce salon est complet.", "This room is full."], ROOM_NAME: ["Ce pseudo est déjà pris dans ce salon.", "That nickname is taken in this room."], ROOM_TURN: ["Ce n'est pas à toi de jouer.", "It's not your turn."] };
  const msg = (c, e) => (ERR[e && e.code] ? ERR[e.code][isFr(c) ? 0 : 1] : c.errMsg(e));

  let R = null; // salon ouvert : { code, data, key, timer, poll, fired }
  function stop() { if (!R) return; clearTimeout(R.poll); clearInterval(R.timer); R = null; }
  const shown = () => { const v = document.querySelector('.view[data-view="salon"]'); return v && !v.hidden; };

  /* ---------- liste, création ---------- */
  async function renderList(c, root, kind) {
    const fr = isFr(c), e = c.esc, t = (a, b) => (fr ? a : b), G0 = GAMES[kind];
    const mine = kind ? [] : await Store.roomMine().catch(() => []);
    if (!Store.remote) { root.innerHTML = `<p class="notice">${e(t("Les salons ont besoin de la base partagée du site.", "Rooms need the site's shared database."))}</p>`; return; }
    const nameField = `<div class="field"><label for="slName">${e(t("Ton pseudo", "Your nickname"))}</label><input type="text" id="slName" maxlength="24" autocomplete="nickname" value="${e(lsName())}"></div>`;
    if (G0) {
      root.innerHTML = `<form class="panel form" id="slNew"><h2>${G0.emoji} ${e(G0.name[fr ? 0 : 1])}</h2><p>${e(G0.desc[fr ? 0 : 1])}</p>
        <p class="card-meta">👥 ${G0.min === G0.max ? G0.min : `${G0.min}-${G0.max}`} · 📱 ${e(t("chacun son téléphone", "everyone on their phone"))}${G0.slow ? ` · ⏳ ${e(t("en direct ou chacun quand il peut", "live, or whenever each of you can"))}` : ""}</p>
        ${G0.how ? `<details><summary>${e(t("Comment jouer ?", "How to play?"))}</summary><ol class="sl-how">${G0.how[fr ? 0 : 1].map((x) => `<li>${e(x)}</li>`).join("")}</ol></details>` : ""}
        ${nameField}<div class="btn-row"><button class="btn btn-primary" type="submit">${e(t("Créer la partie", "Create the game"))}</button><a class="btn" href="#/salon">${e(t("Autres jeux", "Other games"))}</a></div><p class="card-meta">🔳 ${e(t("Le QR code pour faire entrer tes amis s'affiche juste après.", "The QR code to let your friends in appears right after."))}</p></form>`;
      c.$("#slNew").onsubmit = async (ev) => {
        ev.preventDefault(); const n = c.$("#slName").value.trim(); if (!n) return c.$("#slName").focus();
        if (!c.sensitiveOk(n)) return; lsName(n);
        try { const r = await Store.roomCreate(kind, n, G0.max); location.hash = `#/salon/${r.code}`; } catch (err) { c.toast(msg(c, err)); }
      };
      return;
    }
    root.innerHTML = `${mine.length ? `<div class="panel"><h2>${e(t("Mes parties en cours", "My current games"))}</h2><ul class="vv-list">${mine.filter((m) => GAMES[m.kind]).map((m) => `<li><span aria-hidden="true">${GAMES[m.kind].emoji}</span><div><strong>${e(GAMES[m.kind].name[fr ? 0 : 1])}</strong>
        <p>${m.with.length ? e(t("avec ", "with ") + m.with.slice(0, 5).join(", ")) : e(t("en attente de joueurs", "waiting for players"))}${m.my_turn ? ` · <b class="sl-you">👉 ${e(t("à toi de jouer", "your turn"))}</b>` : ""}</p></div><a class="btn btn-sm ${m.my_turn ? "btn-primary" : ""}" href="#/salon/${e(m.code)}">${e(t("Ouvrir", "Open"))}</a></li>`).join("")}</ul></div>` : ""}
      <form class="panel form sl-join" id="slJoin"><h2>${e(t("Rejoindre avec un code", "Join with a code"))}</h2><div class="row"><div class="field"><label for="slCode">${e(t("Code à 4 lettres", "4-letter code"))}</label><input type="text" id="slCode" maxlength="4" autocapitalize="characters" autocomplete="off" placeholder="ABCD"></div>
        <button class="btn btn-primary" type="submit">${e(t("Rejoindre", "Join"))}</button></div></form>
      <h2>${e(t("Créer une partie", "Create a game"))}</h2><div class="hub-grid is-list">${ORDER.map((k) => { const g = GAMES[k]; return `<a class="hub-tile" href="#/salon/${k}"><span class="hub-ico" aria-hidden="true">${g.emoji}</span><span class="hub-txt"><strong>${e(g.name[fr ? 0 : 1])}</strong><small>${e(g.desc[fr ? 0 : 1])}</small><small class="rg-meta">👥 ${g.min === g.max ? g.min : `${g.min}-${g.max}`}</small></span></a>`; }).join("")}</div>`;
    c.$("#slJoin").onsubmit = (ev) => { ev.preventDefault(); const x = c.$("#slCode").value.trim().toUpperCase(); if (/^[A-Z]{4}$/.test(x)) location.hash = `#/salon/${x}`; else c.$("#slCode").focus(); };
  }

  /* ---------- un salon ---------- */
  const link = (code) => `${location.href.split("#")[0].split("?")[0]}#/salon/${code}`;
  function wrap(c, d) { // ce que voit un jeu
    const fr = isFr(c), G = {
      ...d, state: d.state || {}, screen: Boolean(R && R.screen), c, fr, esc: c.esc, t: (a, b) => (fr ? a : b), shuffle, lang: fr ? "fr" : "en",
      seats: d.players.map((p) => p.seat), name: (s) => { const p = d.players.find((x) => x.seat === s); return p ? p.name : "?"; },
      myTurn: d.status === "play" && d.turn === d.seat, el: (s) => c.$(`#slBody ${s}`), els: (s) => [...document.querySelectorAll(`#slBody ${s}`)],
      has: (k, s) => d.have.some((x) => x[0] === k && x[1] === (s == null ? d.seat : s)), count: (k) => d.have.filter((x) => x[0] === k).length,
      left: () => (d.state && d.state.sec ? Math.max(0, d.state.sec - (Date.now() - d.phase0) / 1000) : null),
      /** nouvel état ; o = { status, turn, priv, phase, clear }. Si quelqu'un a joué entre-temps : on relit, sans écraser. */
      async move(state, o = {}) {
        try { await Store.roomMove(d.code, d.ver, state, { status: "play", turn: null, ...o }); await refresh(c, true); return true; }
        catch (err) {
          const old = err && err.code === "ROOM_CONFLICT"; if (!old) c.toast(msg(c, err)); await refresh(c, true);
          // seul un vote ou une réponse est arrivé entre-temps, l'état du jeu n'a pas bougé : on rejoue le même coup
          if (old && !o.again && R && R.G && R.code === d.code && R.data.status === d.status && JSON.stringify(R.data.state) === JSON.stringify(d.state)) return R.G.move(state, { ...o, again: true });
          return false;
        }
      },
      async put(k, data) { try { await Store.roomPut(d.code, k, data); await refresh(c, true); return true; } catch (err) { c.toast(msg(c, err)); return false; } },
      async read(keys) { const need = keys.filter((k) => !R || !R.cache[k]); if (need.length && R) { const rows = await Store.roomRead(d.code, need); need.forEach((k) => { R.cache[k] = rows.filter((x) => x.k === k); }); } return keys.flatMap((k) => (R && R.cache[k]) || []); },
      forget: (k) => { if (R) delete R.cache[k]; }
    };
    return G;
  }
  async function refresh(c, force) {
    const me = R; if (!me) return;
    clearTimeout(me.poll);
    try {
      const d = await Store.roomGet(me.code, me.data ? me.data.ver : -1);
      if (R !== me) return;
      if (!d.same) { d.phase0 = Date.now() - Number(d.age || 0); const was = me.data; me.data = d; if (was && was.status !== d.status) me.cache = {}; me.changed = Date.now(); if (was && (was.status !== d.status || was.phase0 + 1500 < d.phase0)) me.fired = false; draw(c, was); }
      me.err = 0;
    } catch (err) {
      if (R !== me) return;
      if (err && err.code === "ROOM_NOT_FOUND") { stop(); c.$("#slRoot").innerHTML = `<div class="empty">${c.esc(msg(c, err))}</div><p><a class="btn" href="#/salon">← ${c.esc(isFr(c) ? "Salons" : "Rooms")}</a></p>`; return; }
      me.err = (me.err || 0) + 1; if (force && me.err === 1) c.toast(msg(c, err));
    }
    const idle = Date.now() - me.changed; // plus rien ne bouge : on interroge moins souvent
    me.poll = setTimeout(() => { if (!shown()) return stop(); if (document.hidden) { me.poll = setTimeout(() => refresh(c), 3000); return; } refresh(c); }, me.err ? 5000 : idle > 6e5 ? 15000 : idle > 9e4 ? 5000 : 2000);
  }
  function lobbyHTML(c, d, g) {
    const fr = isFr(c), e = c.esc, t = (a, b) => (fr ? a : b), n = d.players.length, ok = n >= g.min;
    if (d.seat == null) return `<form class="panel form" id="slIn"><h2>${g.emoji} ${e(g.name[fr ? 0 : 1])}</h2><p>${e(g.desc[fr ? 0 : 1])}</p><p class="card-meta">👥 ${d.players.map((p) => e(p.name)).join(", ")}</p>
      <div class="field"><label for="slName">${e(t("Ton pseudo", "Your nickname"))}</label><input type="text" id="slName" maxlength="24" value="${e(lsName())}"></div><button class="btn btn-primary" type="submit">${e(t("Rejoindre", "Join"))}</button></form>`;
    return `<div class="panel sl-lobby"><div class="sl-code"><p class="card-meta">${e(t("Code du salon", "Room code"))}</p><strong>${e(d.code)}</strong><div class="btn-row"><button type="button" class="btn btn-sm btn-primary" data-sl="share">📤 ${e(t("Inviter", "Invite"))}</button></div></div>${LEONE_INVITE.img(`#/salon/${d.code}`, `${g.emoji} ${g.name[fr ? 0 : 1]}`, d.code)}</div>
      <div class="panel"><h2>👥 ${n} / ${d.max}</h2><ul class="sl-players">${d.players.map((p) => `<li>${p.host ? "👑 " : ""}${e(p.name)}${p.seat === d.seat ? ` <small>(${e(t("toi", "you"))})</small>` : ""}${d.host && p.seat !== d.seat ? ` <button type="button" class="k-x" data-kick="${p.seat}" aria-label="${e(t("Retirer", "Remove"))} ${e(p.name)}">✕</button>` : ""}</li>`).join("")}</ul>
      ${d.host ? `${g.options ? `<div id="slOpt">${g.options(wrap(c, d))}</div>` : ""}<div class="btn-row"><button type="button" class="btn btn-primary" data-sl="start" ${ok ? "" : "disabled"}>▶️ ${e(t("Commencer", "Start"))}</button></div>${ok ? "" : `<p class="card-meta">${e(t(`Il faut au moins ${g.min} joueurs.`, `You need at least ${g.min} players.`))}</p>`}` : `<p>⏳ ${e(t("L'hôte va lancer la partie…", "The host will start the game…"))}</p>`}
      ${g.how ? `<details><summary>${e(t("Comment jouer ?", "How to play?"))}</summary><ol class="sl-how">${g.how[fr ? 0 : 1].map((x) => `<li>${e(x)}</li>`).join("")}</ol></details>` : ""}</div>`;
  }
  /** 📽️ page projetée : #/salon/ABCD/ecran. L'écran prend une place « Écran », sauf si cet appareil est déjà dans le salon. */
  async function drawScreen(c, d, g, G, root) {
    const me = R, fr = isFr(c), t = (a, b) => (fr ? a : b);
    if (d.seat == null) {
      if (me.joining) return; me.joining = true; root.innerHTML = `<p class="card-meta">⏳</p>`;
      for (const n of ["Écran", "Écran 2", "Écran 3", "Écran 4"]) { try { await Store.roomJoin(d.code, n); break; } catch (err) { if (!err || err.code !== "ROOM_NAME") { root.innerHTML = `<div class="empty">${c.esc(msg(c, err))}</div>`; me.joining = false; return; } } }
      me.joining = false; if (R === me) refresh(c, true); return;
    }
    const key = `S|${c.lang()}|${d.status}|${d.status === "lobby" ? d.ver : g.key(G)}`; me.G = G;
    if (me.key === key && c.$("#slBody")) { if (g.update) g.update(G); return; } me.key = key; root.onclick = null;
    const qr = (() => { try { return LEONE_QR.svg(link(d.code), { dark: "#14123a", light: "#fff" }); } catch (x) { return ""; } })();
    root.innerHTML = `<div id="slBody" class="sc">${d.status === "lobby" ? `<h1>${g.emoji} ${c.esc(g.name[fr ? 0 : 1])}</h1><div class="sc-j"><div class="sl-qr">${qr}</div><div><p>${c.esc(t("Scanne, ou entre ce code dans Jouer en ligne", "Scan, or enter this code in Play online"))}</p><strong>${c.esc(d.code)}</strong></div></div><ul class="sl-players">${d.players.filter((p) => !/^Écran( \d)?$/.test(p.name)).map((p) => `<li>${c.esc(p.name)}</li>`).join("")}</ul>` : g.screen(G)}</div>`;
    if (d.status !== "lobby" && g.bindScreen) g.bindScreen(G);
    if (!me.snd) { const b = document.createElement("button"); b.type = "button"; b.className = "btn btn-primary sc-son"; b.textContent = t("🔊 Appuie sur OK (ou clique) : plein écran et son", "🔊 Press OK (or click): full screen and sound"); root.appendChild(b); b.focus({ preventScroll: true }); b.onclick = () => { me.snd = true; b.remove(); const el = document.documentElement; if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); if (d.status !== "lobby" && g.bindScreen) { const f = c.$("#riV iframe"); if (f) f.src = f.src; } }; }
  }
  function draw(c, was) {
    const d = R.data, g = GAMES[d.kind], root = c.$("#slRoot"), e = c.esc, fr = isFr(c), t = (a, b) => (fr ? a : b);
    if (!g) { root.innerHTML = `<div class="empty">${e(t("Recharge la page : ce jeu est plus récent que ta version du site.", "Reload the page: this game is newer than your version of the site."))}</div>`; return; }
    const inGame = d.status !== "lobby", G = wrap(c, d);
    if (R.screen && g.screen) return drawScreen(c, d, g, G, root);
    if (inGame && d.seat == null) { root.innerHTML = `<div class="empty">${g.emoji} ${e(ERR.ROOM_STARTED[fr ? 0 : 1])} ${e(t("Garde cette page ouverte : tu pourras entrer si l'hôte relance une partie.", "Keep this page open: you can join if the host starts another game."))}</div><p><a class="btn" href="#/salon">← ${e(t("Salons", "Rooms"))}</a></p>`; return; }
    const key = `${c.lang()}|${d.status}|${inGame && g.key ? g.key(G) : d.seat == null ? "entrer" : d.ver}`;
    if (R.key === key && c.$("#slBody")) { R.G = G; if (g.update) g.update(G); return; } // même écran : on ne touche pas à ce que le joueur écrit
    R.key = key; R.G = G;
    root.innerHTML = `${inGame ? `<div class="sl-top"><strong>${g.emoji} ${e(g.name[fr ? 0 : 1])}</strong><span class="sl-left" id="slLeft" hidden></span><span class="card-meta">${e(d.code)}</span></div>` : ""}<div id="slBody">${inGame ? g.view(G) : lobbyHTML(c, d, g)}</div>
      ${d.seat != null ? `<div class="btn-row sl-foot">${d.status === "over" && d.host ? `<button type="button" class="btn btn-primary" data-sl="again">🔁 ${e(t("Rejouer", "Play again"))}</button>` : ""}${d.host && d.status === "play" ? `<button type="button" class="btn btn-sm" data-sl="again">↩️ ${e(t("Retour au salon", "Back to the lobby"))}</button>` : ""}
        ${d.host ? `<button type="button" class="btn btn-sm btn-danger" data-sl="close">${e(t("Fermer le salon", "Close the room"))}</button>` : d.status !== "play" ? `<button type="button" class="btn btn-sm" data-sl="leave">${e(t("Quitter", "Leave"))}</button>` : ""}</div>` : ""}`;
    if (inGame && g.bind) g.bind(G);
    if (inGame && G.myTurn && was && !(was.turn === was.seat && was.status === "play")) { try { navigator.vibrate && navigator.vibrate(80); } catch (x) { /* ignore */ } }
    const f = c.$("#slIn");
    if (f) f.onsubmit = async (ev) => { ev.preventDefault(); const n = c.$("#slName").value.trim(); if (!n || !c.sensitiveOk(n)) return; lsName(n); try { await Store.roomJoin(d.code, n); await refresh(c, true); } catch (err) { c.toast(msg(c, err)); } };
    root.onclick = async (ev) => {
      const b = ev.target.closest("[data-sl]"), k = ev.target.closest("[data-kick]");
      if (k) { try { await Store.roomLeave(R.code, +k.dataset.kick); refresh(c, true); } catch (err) { c.toast(msg(c, err)); } return; }
      if (!b || b.disabled) return; const a = b.dataset.sl, G2 = R.G;
      if (a === "share") { const text = t(`Rejoins ma partie de ${g.name[0]} sur LEONE ! Code : ${d.code}`, `Join my ${g.name[1]} game on LEONE! Code: ${d.code}`); try { if (navigator.share) await navigator.share({ title: "LEONE", text, url: link(d.code) }); else { await navigator.clipboard.writeText(`${text}\n${link(d.code)}`); c.toast(t("Lien copié ✓", "Link copied ✓")); } } catch (x) { /* annulé */ } return; }
      if (a === "start") { b.disabled = true; const o = g.start(G2); await G2.move(o.state, { status: "play", turn: o.turn == null ? null : o.turn, priv: o.priv || null, clear: true }); if (R) R.cache = {}; b.disabled = false; return; }
      if (a === "again") { if (d.status === "play" && !confirm(t("Arrêter cette partie ?", "Stop this game?"))) return; if (d.status === "over") return G2.move({ last: d.state.score || null, prev: d.state.p || null }, { status: "lobby", clear: true }); return G2.move({}, { status: "lobby", clear: true }); }
      if (a === "close" && !confirm(t("Fermer le salon pour tout le monde ?", "Close the room for everyone?"))) return;
      if (a === "close" || a === "leave") { try { await Store.roomLeave(R.code, null); } catch (err) { c.toast(msg(c, err)); } stop(); location.hash = "#/salon"; }
    };
  }
  function clock(c) {
    const el = c.$("#slLeft"); if (!R || !R.G || !el) return;
    const l = R.G.left(), g = GAMES[R.data.kind];
    el.hidden = l == null || R.data.status !== "play"; if (el.hidden) return;
    el.textContent = `⏱️ ${Math.ceil(l)}`; el.classList.toggle("is-low", l <= 10);
    if (l <= 0 && !R.fired && g.timeout) { R.fired = true; g.timeout(R.G); }
    // filet : quelqu'un a perdu le réseau → 7 s après la fin, on avance sans lui
    if (l <= 0 && g.force && Date.now() - R.data.phase0 > (R.data.state.sec + 7) * 1000 && !(R.forced > Date.now() - 4000)) { R.forced = Date.now(); g.force(R.G); }
  }

  async function render(c, sub, mode) {
    const fr = isFr(c), root = c.$("#slRoot");
    c.$("#slTitle").textContent = fr ? "Jouer en ligne" : "Play online"; c.$("#slLead").textContent = sub ? "" : fr ? "Entre voisins, chacun sur son téléphone. Un code, et c'est parti." : "With neighbours, everyone on their own phone. One code and you're off.";
    if (/^[A-Z]{4}$/.test(sub || "")) {
      if (!Store.remote) return renderList(c, root);
      const screen = mode === "ecran"; if (R && R.code === sub && R.screen === screen) { R.key = null; draw(c); return; }
      stop(); R = { code: sub, screen, data: null, cache: {}, changed: Date.now(), key: null };
      root.innerHTML = `<p class="card-meta">⏳</p>`;
      R.timer = setInterval(() => clock(c), 250);
      return refresh(c, true);
    }
    stop(); root.onclick = null; return renderList(c, root, GAMES[sub] ? sub : "");
  }
  /** Bandeau de l'onglet Jeux : parties où c'est à moi de jouer */
  async function banner(c) {
    const el = c.$("#playTurn"); if (!el) return; el.innerHTML = "";
    if (!Store.remote) return; const fr = isFr(c), my = (await Store.roomMine().catch(() => [])).filter((m) => m.my_turn && GAMES[m.kind]);
    el.innerHTML = my.map((m) => `<a class="notice sl-ban" href="#/salon/${c.esc(m.code)}">${GAMES[m.kind].emoji} <b>${c.esc(fr ? "À toi de jouer" : "Your turn")}</b> · ${c.esc(GAMES[m.kind].name[fr ? 0 : 1])}${m.with[0] ? ` ${c.esc(fr ? "avec" : "with")} ${c.esc(m.with.slice(0, 3).join(", "))}` : ""} →</a>`).join("");
  }
  /** Boutons de choix d'un joueur (votes) */
  const pickList = (G, seats, mine) => `<div class="sl-pick">${seats.map((s) => `<button type="button" class="btn ${mine === s ? "btn-primary" : ""}" data-pick="${s}">${G.esc(G.name(s))}</button>`).join("")}</div>`;
  const board = (G, score) => `<ol class="lg-rank">${G.seats.slice().sort((a, b) => (Number(score[b]) || 0) - (Number(score[a]) || 0)).map((s, i) => `<li><span class="lg-pos">${["🥇", "🥈", "🥉"][i] || i + 1}</span><strong>${G.esc(G.name(s))}</strong><span></span><b>${Number(score[s]) || 0} pts</b></li>`).join("")}</ol>`;
  /** n cartes au hasard, d'abord celles qui ne sont pas encore sorties (retenu sur l'appareil de l'hôte) */
  function fresh(list, key, n) {
    const LS = "leone.salon.vus." + key, k = (x) => String(x); let seen = []; try { seen = JSON.parse(localStorage.getItem(LS) || "[]"); } catch (x) { /* ignore */ } if (!Array.isArray(seen)) seen = [];
    const mix = (a) => a.slice().sort(() => Math.random() - 0.5), nw = mix(list.filter((x) => !seen.includes(k(x)))), out = [...nw, ...mix(list.filter((x) => seen.includes(k(x))))].slice(0, n);
    if (nw.length < n) seen = seen.filter((s) => !list.some((x) => k(x) === s)); try { localStorage.setItem(LS, JSON.stringify([...new Set([...seen, ...out.map(k)])])); } catch (x) { /* ignore */ } return out;
  }
  window.LEONE_SALON = { link, fresh, _live: () => (R ? R.G : null), _redraw: (c) => { if (R && R.data) draw(c); }, render, add, banner, shuffle, pickList, board, GAMES };
})();
