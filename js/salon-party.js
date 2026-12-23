/* LEONE — 🎮 Jeux de groupe en ligne (salons) : dessin téléphone, petit bac, deux vérités un mensonge, devine le voisin, couleurs. */
(function () {
  "use strict";
  const S = LEONE_SALON, sum = (a, b) => { const o = { ...a }; Object.entries(b).forEach(([k, v]) => (o[k] = (Number(o[k]) || 0) + v)); return o; };
  const wait = (G, k) => `<p class="card-meta">✅ ${G.count(k)} / ${G.seats.length} ${G.esc(G.t("ont fini", "are done"))}</p>`;
  const opts = {}; // réglages choisis par l'hôte (gardés si la page du salon se redessine)
  const sel = (id, list, cur, label) => `<div class="field"><label for="${id}">${label}</label><select id="${id}">${list.map(([v, l]) => `<option value="${v}" ${String(v) === String(cur) ? "selected" : ""}>${l}</option>`).join("")}</select></div>`;
  document.addEventListener("change", (e) => { if (e.target && /^so_/.test(e.target.id)) opts[e.target.id] = e.target.type === "checkbox" ? e.target.checked : e.target.value; });

  /* ---------- 🎨 Dessin téléphone : phrase → dessin → phrase… ---------- */
  const IDEAS = { fr: ["Un pingouin qui fait la lessive", "Un chat en réunion", "La tour Eiffel en vacances", "Un dragon au supermarché", "Une licorne dans le métro", "Un fantôme qui a peur", "Un loup qui mange une pizza", "Un robot amoureux", "Une vache sur la Lune", "Le Père Noël à la plage", "Un requin chez le coiffeur", "Un escargot en moto", "Un cactus qui veut un câlin", "Une girafe dans l'ascenseur", "Un ninja en trottinette", "Un poulet champion olympique", "Un vampire chez le dentiste", "Une baleine en parachute", "Un extraterrestre qui perd ses clés", "Un ours qui fait du yoga"],
    en: ["A penguin doing the laundry", "A cat in a meeting", "The Eiffel Tower on holiday", "A dragon at the supermarket", "A unicorn on the metro", "A scared ghost", "A wolf eating a pizza", "A robot in love", "A cow on the Moon", "Santa at the beach", "A shark at the hairdresser's", "A snail on a motorbike", "A cactus that wants a hug", "A giraffe in the lift", "A ninja on a scooter", "A chicken winning the Olympics", "A vampire at the dentist", "A whale with a parachute", "An alien who lost its keys", "A bear doing yoga"] };
  let pad = null;
  const ti = (G) => { // ma tâche : chaîne sur laquelle je travaille à cette étape
    const o = G.state.order || [], n = o.length, i = o.indexOf(G.seat), s = G.state.step, ch = (i - s % n + n) % n;
    return { n, i, s, ch, k: `s${s}c${ch}`, prev: s ? `s${s - 1}c${ch}` : null, draw: s % 2 === 1 };
  };
  const tDone = (G) => G.have.filter((x) => x[0].startsWith(`s${G.state.step}c`)).length;
  const tAdvance = (G) => { const last = G.state.step + 1 >= G.state.steps, st = { ...G.state, step: G.state.step + 1 }; return last ? G.move({ ...G.state, ph: "album", c: 0, k: 1, sec: 0 }) : G.move({ ...st, sec: st.step % 2 ? G.state.sd : G.state.sw }); };
  async function tSend(G, auto) {
    const t = ti(G); if (G.state.ph !== "jeu" || G.has(t.k)) return;
    let d;
    if (t.draw) { d = { d: pad ? pad.data() : { s: [] } }; if (!auto && pad && pad.empty()) return; }
    else { const el = G.el("#gtTxt"); let v = el ? el.value.trim().slice(0, 100) : ""; if (!v) { if (!auto) return el && el.focus(); v = t.s ? "???" : IDEAS[G.lang][Math.floor(Math.random() * 20)]; } if (!auto && !G.c.sensitiveOk(v)) return; d = { x: v }; }
    const b = G.el("#gtOk"); if (b) b.disabled = true;
    if (!(await G.put(t.k, d)) && b) b.disabled = false;
  }
  S.add("telephone", {
    emoji: "🎨", name: ["Dessin téléphone", "Drawing telephone"], desc: ["Écris une phrase, l'autre la dessine, le suivant devine… et on découvre le massacre", "Write a sentence, someone draws it, the next one guesses… then enjoy the disaster"], min: 3, max: 12,
    how: [["Tout le monde écrit une phrase.", "Chacun reçoit la phrase d'un autre et la dessine.", "Le suivant ne voit que le dessin et écrit ce qu'il croit voir. Et ainsi de suite.", "À la fin, on regarde ensemble comment chaque phrase s'est transformée."], ["Everyone writes a sentence.", "Everyone gets someone else's sentence and draws it.", "The next player only sees the drawing and writes what they think it is. And so on.", "At the end you look together at how each sentence changed."]],
    options: (G) => sel("so_gt", [[60, G.t("Rapide · 60 s par dessin", "Fast · 60 s per drawing")], [90, G.t("Normal · 90 s", "Normal · 90 s")], [150, G.t("Artiste · 2 min 30", "Artist · 2 min 30")]], opts.so_gt || 90, G.esc(G.t("Rythme", "Pace"))),
    start(G) { const order = S.shuffle(G.seats), sd = +(opts.so_gt || 90), sw = Math.round(sd * .6); return { state: { ph: "jeu", order, step: 0, steps: Math.min(order.length, 8), sd, sw, sec: sw } }; },
    key: (G) => (G.state.ph === "album" ? `a${G.status}${G.state.c}-${G.state.k}` : `j${G.state.step}${G.has(ti(G).k)}`),
    update(G) { const w = G.el("#gtWait"); if (w) w.innerHTML = `✅ ${tDone(G)} / ${G.state.order.length}`; if (G.state.ph === "jeu" && tDone(G) >= G.state.order.length) tAdvance(G); },
    timeout: (G) => tSend(G, true), force: (G) => { if (G.state.ph === "jeu") tAdvance(G); },
    view(G) {
      const e = G.esc, st = G.state;
      if (st.ph === "album") return `<div id="gtAlb"><p class="card-meta">⏳</p></div>${G.status === "over" ? "" : G.host ? `<div class="btn-row sl-mid"><button type="button" class="btn btn-primary" id="gtNext">${e(G.t("Suite", "Next"))} →</button></div>` : `<p class="card-meta">${e(G.t("L'hôte fait défiler l'album.", "The host turns the pages."))}</p>`}`;
      const t = ti(G), head = `<p class="card-meta">${e(G.t("Étape", "Step"))} ${st.step + 1} / ${st.steps} · <span id="gtWait">✅ ${tDone(G)} / ${st.order.length}</span></p>`;
      if (G.has(t.k)) return `${head}<p class="sl-say">⏳ ${e(G.t("Envoyé ! On attend les autres…", "Sent! Waiting for the others…"))}</p>`;
      return `${head}<div class="panel">${t.s === 0 ? `<h2>✍️ ${e(G.t("Écris une phrase à dessiner", "Write a sentence to draw"))}</h2>` : `<div id="gtPrev"><p class="card-meta">⏳</p></div>`}
        ${t.draw ? `<div id="gtPad"></div>` : `<div class="field"><label for="gtTxt">${e(t.s ? G.t("Qu'est-ce que c'est ?", "What is it?") : G.t("Ta phrase", "Your sentence"))}</label><input type="text" id="gtTxt" maxlength="100" autocomplete="off" placeholder="${t.s ? "" : e(IDEAS[G.lang][Math.floor(Math.random() * 20)])}"></div>`}
        <button type="button" class="btn btn-primary" id="gtOk">✅ ${e(G.t("Envoyer", "Send"))}</button></div>`;
    },
    async bind(G) {
      const st = G.state, e = G.esc;
      if (st.ph === "album") return album(G);
      const t = ti(G); pad = null; if (tDone(G) >= st.order.length) return tAdvance(G); if (G.has(t.k)) return;
      if (t.draw) pad = LEONE_DRAW.pad(G.el("#gtPad"), G.fr);
      G.el("#gtOk").onclick = () => tSend(G);
      if (t.prev) { const r = (await G.read([t.prev]).catch(() => []))[0], box = G.el("#gtPrev"); if (box) box.innerHTML = r && r.data && r.data.x ? `<p class="card-meta">${e(G.t("Dessine :", "Draw:"))}</p><h2 class="gt-x">« ${e(r.data.x)} »</h2>` : LEONE_DRAW.svg(r && r.data && r.data.d); }
    }
  });
  async function album(G) {
    const st = G.state, n = st.order.length, e = G.esc, keys = Array.from({ length: st.steps }, (_, s) => `s${s}c${st.c}`), rows = await G.read(keys).catch(() => []), box = G.el("#gtAlb"); if (!box) return;
    box.innerHTML = `<h2>📖 ${e(G.t("Album", "Album"))} ${st.c + 1} / ${n} · ${e(G.name(st.order[st.c]))}</h2><div class="gt-alb">${keys.slice(0, st.k).map((k, s) => { const r = rows.find((x) => x.k === k), who = r ? r.seat : st.order[(st.c + s) % n]; return `<div class="gt-it ${s === st.k - 1 ? "is-new" : ""}"><small>${s % 2 ? "🎨" : "✍️"} ${e(G.name(who))}</small>${s % 2 ? LEONE_DRAW.svg(r && r.data.d) : `<p class="gt-x">« ${e(r && r.data.x ? r.data.x : "…")} »</p>`}</div>`; }).join("")}</div>`;
    const last = box.querySelector(".is-new"); if (last && st.k > 1) last.scrollIntoView({ block: "center", behavior: "smooth" });
    const b = G.el("#gtNext"); if (b) b.onclick = () => { b.disabled = true; if (st.k < st.steps) G.move({ ...st, k: st.k + 1 }); else if (st.c + 1 < n) G.move({ ...st, c: st.c + 1, k: 1 }); else G.move(st, { status: "over" }); };
  }

  /* ---------- 🔤 Petit bac ---------- */
  const CATS = { fr: ["Prénom", "Animal", "Pays ou ville", "Métier", "Fruit ou légume", "Objet", "Film ou série", "Marque", "Sport", "Plat ou boisson", "Célébrité", "Chose à la résidence"], en: ["First name", "Animal", "Country or city", "Job", "Fruit or vegetable", "Object", "Film or series", "Brand", "Sport", "Food or drink", "Celebrity", "Thing in the residence"] };
  const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/^(le|la|les|un|une|des|du|the|a|an)\s+|^(l|d)['’]\s*/, "").replace(/[^a-z0-9]/g, "");
  const good = (v, l) => norm(v).startsWith(String(l).toLowerCase()) && norm(v).length > 1;
  const letter = (used) => S.shuffle([..."ABCDEFGHIJLMNOPRSTV"].filter((x) => !(used || []).includes(x)))[0] || "S";
  const bacKey = (G) => `r${G.state.r}`, bacSend = (G) => { if (G.state.ph === "jeu" && !G.has(bacKey(G))) return G.put(bacKey(G), { a: G.state.cats.map((_, i) => { const x = G.el(`#bac${i}`); return x ? x.value.trim().slice(0, 40) : ""; }) }); };
  const bacCheck = (G) => { if (G.state.ph === "jeu") return G.move({ ...G.state, ph: "check", sec: 0 }); };
  const bacPoints = (G, rows, votes) => {
    const L = G.state.l, no = (s, c) => votes.filter((v) => v.data && v.data[`${s}-${c}`] && v.seat !== s).length * 2 > G.seats.length - 1, pts = {}, cell = {};
    G.state.cats.forEach((_, c) => { const val = rows.filter((r) => good(r.data.a && r.data.a[c], L) && !no(r.seat, c)); val.forEach((r) => { const same = val.filter((o) => norm(o.data.a[c]) === norm(r.data.a[c])).length > 1, p = same ? 5 : 10; pts[r.seat] = (pts[r.seat] || 0) + p; cell[`${r.seat}-${c}`] = p; }); });
    return { pts, cell };
  };
  let bacVote = {};
  S.add("bac", {
    emoji: "🔤", name: ["Petit bac", "Categories"], desc: ["Une lettre, des catégories, et le premier qui crie STOP !", "One letter, several categories, and the first to shout STOP!"], min: 2, max: 12,
    how: [["Une lettre est tirée : trouve un mot par catégorie qui commence par cette lettre.", "Le premier qui a tout rempli appuie sur STOP : les autres ont 8 secondes.", "Réponse unique : 10 points. La même qu'un autre : 5 points.", "Une réponse douteuse ? Touchez-la : refusée si plus de la moitié des autres la refusent."], ["A letter is drawn: find one word per category starting with it.", "The first to fill everything presses STOP: the others get 8 seconds.", "Unique answer: 10 points. Same as someone else's: 5 points.", "Doubtful answer? Tap it: rejected if more than half of the others reject it."]],
    options: (G) => `<div class="row">${sel("so_br", [[2, "2"], [3, "3"], [5, "5"], [7, "7"]], opts.so_br || 3, G.esc(G.t("Manches", "Rounds")))}${sel("so_bs", [[60, "60 s"], [90, "90 s"], [150, "2 min 30"]], opts.so_bs || 90, G.esc(G.t("Temps", "Time")))}${sel("so_bc", [[5, "5"], [7, "7"], [10, "10"]], opts.so_bc || 7, G.esc(G.t("Catégories", "Categories")))}</div>`,
    start(G) { const l = letter([]), all = CATS[G.lang], n = +(opts.so_bc || 7), sec = +(opts.so_bs || 90); bacVote = {}; return { state: { ph: "jeu", r: 1, rounds: +(opts.so_br || 3), cats: [...all.slice(0, 4), ...S.shuffle(all.slice(4)).slice(0, n - 4)], l, used: [l], base: sec, sec, score: {} } }; },
    key: (G) => `${G.state.r}${G.state.ph}${G.has(bacKey(G))}${G.state.ph === "check" ? G.have.filter((x) => x[0] === `v${G.state.r}` || x[0] === bacKey(G)).length + "|" + G.ver : ""}`,
    update(G) { const w = G.el("#bacW"); if (w) w.innerHTML = wait(G, bacKey(G)); const s = G.el("#bacStop"); if (s && G.state.stop != null) s.textContent = `✋ STOP · ${G.name(G.state.stop)}`; if (G.state.ph === "jeu" && G.count(bacKey(G)) >= G.seats.length) bacCheck(G); },
    timeout: (G) => bacSend(G), force: bacCheck,
    view(G) {
      const st = G.state, e = G.esc, L = `<div class="bac-l">${e(st.l)}</div><p class="card-meta">${e(G.t("Manche", "Round"))} ${st.r} / ${st.rounds}</p>`;
      if (G.status === "over") return `<h2>🏆 ${e(G.t("Résultats", "Results"))}</h2>${S.board(G, st.score || {})}`;
      if (st.ph === "check") return `${L}<h2>${e(G.t("On vérifie", "Let's check"))}</h2><p class="card-meta">${e(G.t("Touche une réponse pour la contester.", "Tap an answer to challenge it."))}</p><div id="bacRes"><p class="card-meta">⏳</p></div>`;
      if (G.has(bacKey(G))) return `${L}<p class="sl-say">⏳ ${e(G.t("Réponses envoyées", "Answers sent"))}</p><div id="bacW">${wait(G, bacKey(G))}</div>`;
      return `${L}<form class="panel form" id="bacF" autocomplete="off">${st.cats.map((x, i) => `<div class="field"><label for="bac${i}">${e(x)}</label><input type="text" id="bac${i}" maxlength="40"></div>`).join("")}<button class="btn btn-primary btn-lg" type="submit" id="bacStop">✋ ${st.stop != null ? `STOP · ${e(G.name(st.stop))}` : "STOP !"}</button></form><div id="bacW">${wait(G, bacKey(G))}</div>`;
    },
    async bind(G) {
      const st = G.state, e = G.esc;
      if (G.status !== "play") return;
      if (st.ph === "jeu") {
        if (G.count(bacKey(G)) >= G.seats.length) return bacCheck(G);
        const f = G.el("#bacF"); if (!f) return;
        const live = () => (document.querySelector("#bacF") ? LEONE_SALON._live() : null);
        f.onsubmit = async (ev) => {
          ev.preventDefault(); const empty = st.cats.findIndex((_, i) => !G.el(`#bac${i}`).value.trim()), X = live() || G;
          if (empty >= 0 && X.state.stop == null) { G.c.toast(G.t("Remplis toutes les cases avant de dire STOP.", "Fill every box before you call STOP.")); return G.el(`#bac${empty}`).focus(); }
          const a = { a: st.cats.map((_, i) => G.el(`#bac${i}`).value.trim().slice(0, 40)) };
          if (!(await X.put(bacKey(G), a))) return;
          const Y = LEONE_SALON._live(); if (Y && Y.state.ph === "jeu" && Y.state.stop == null && Y.left() > 8) Y.move({ ...Y.state, stop: Y.seat, sec: 8 });
        };
        return;
      }
      const vk = `v${st.r}`; G.forget(vk); G.forget(bacKey(G));
      const all = await G.read([bacKey(G), vk]).catch(() => []), rows = all.filter((x) => x.k === bacKey(G)), votes = all.filter((x) => x.k === vk), box = G.el("#bacRes"); if (!box) return;
      const mine = votes.find((x) => x.seat === G.seat); bacVote = { ...((mine && mine.data) || {}) }; const { pts, cell } = bacPoints(G, rows, votes);
      box.innerHTML = `${st.cats.map((x, c) => `<div class="bac-c"><h3>${e(x)}</h3><div class="bac-a">${G.seats.map((s) => { const r = rows.find((y) => y.seat === s), v = r && r.data.a ? String(r.data.a[c] || "") : "", p = cell[`${s}-${c}`]; return `<button type="button" class="${p ? "" : "is-no"} ${bacVote[`${s}-${c}`] ? "is-ch" : ""}" data-v="${s}-${c}" ${s === G.seat || !v ? "disabled" : ""}><small>${e(G.name(s))}</small>${e(v || "–")} <b>${p ? "+" + p : "0"}</b></button>`; }).join("")}</div></div>`).join("")}
        ${S.board(G, sum(st.score || {}, pts))}${G.host ? `<div class="btn-row sl-mid"><button type="button" class="btn btn-primary" id="bacN">${e(st.r >= st.rounds ? G.t("Voir le classement final", "See the final ranking") : G.t("Lettre suivante", "Next letter"))} →</button></div>` : ""}`;
      box.querySelectorAll("[data-v]").forEach((b) => b.onclick = () => { const k = b.dataset.v; if (bacVote[k]) delete bacVote[k]; else bacVote[k] = 1; G.put(vk, bacVote); });
      const n = G.el("#bacN"); if (n) n.onclick = () => { n.disabled = true; const score = sum(st.score || {}, pts), l = letter(st.used); if (st.r >= st.rounds) return G.move({ ...st, score, sec: 0 }, { status: "over" }); G.move({ ...st, score, r: st.r + 1, ph: "jeu", stop: null, l, used: [...st.used, l], sec: st.base }); };
    }
  });

  /* ---------- votes « qui / laquelle » : partagé par les deux jeux suivants ---------- */
  // st.i = numéro du vote ; clé g<i> = { v } ; phase vote → vu
  const voteDone = (G, who) => G.count(`g${G.state.i}`) >= G.seats.length - (who == null ? 0 : 1);

  /* ---------- 🤥 Deux vérités, un mensonge ---------- */
  S.add("verites", {
    emoji: "🤥", name: ["Deux vérités, un mensonge", "Two truths and a lie"], desc: ["Écris 3 choses sur toi, dont une fausse. Qui te connaît vraiment ?", "Write 3 things about you, one of them false. Who really knows you?"], min: 3, max: 15,
    start(G) { return { state: { ph: "ecrit", score: {} } }; },
    key: (G) => `${G.state.ph}${G.state.i}${G.has("w")}${G.has(`g${G.state.i}`)}${G.status}`,
    update(G) { const w = G.el("#dvW"), st = G.state; if (w) w.innerHTML = wait(G, st.ph === "ecrit" ? "w" : `g${st.i}`); this.auto(G); },
    auto(G) { const st = G.state; if (st.ph === "ecrit" && G.count("w") >= G.seats.length) return G.move({ ...st, ph: "vote", i: 0, order: S.shuffle(G.seats) }); if (st.ph === "vote" && voteDone(G, st.order[st.i])) this.reveal(G); },
    async reveal(G) { const st = G.state, who = st.order[st.i], k = `g${st.i}`; G.forget(k); const r = await G.read(["w", k]).catch(() => []), w = r.find((x) => x.k === "w" && x.seat === who), pts = {}; if (!w) return G.move({ ...st, ph: "vu", res: [] });
      const v = r.filter((x) => x.k === k && x.seat !== who).map((x) => [x.seat, Number(x.data.v)]); v.forEach(([s, a]) => { if (a === w.data.lie) pts[s] = 1; else pts[who] = (pts[who] || 0) + 1; }); G.move({ ...st, ph: "vu", res: v, lie: w.data.lie, score: sum(st.score, pts) }); },
    view(G) {
      const st = G.state, e = G.esc;
      if (G.status === "over") return `<h2>🏆 ${e(G.t("Résultats", "Results"))}</h2>${S.board(G, st.score || {})}`;
      if (st.ph === "ecrit") return G.has("w") ? `<p class="sl-say">⏳ ${e(G.t("On attend les autres…", "Waiting for the others…"))}</p><div id="dvW">${wait(G, "w")}</div>${G.host ? `<button type="button" class="btn btn-sm" id="dvGo">${e(G.t("Commencer sans les absents", "Start without the missing"))}</button>` : ""}`
        : `<form class="panel form" id="dvF" autocomplete="off"><h2>✍️ ${e(G.t("Trois choses sur toi", "Three things about you"))}</h2><p class="card-meta">${e(G.t("Coche celle qui est FAUSSE.", "Tick the one that's FALSE."))}</p>${[0, 1, 2].map((i) => `<div class="dv-r"><input type="text" id="dv${i}" maxlength="120" aria-label="${i + 1}" placeholder="${e([G.t("J'ai déjà sauté en parachute", "I've done a parachute jump"), G.t("Je parle 4 langues", "I speak 4 languages"), G.t("Je déteste le fromage", "I hate cheese")][i])}"><label><input type="radio" name="lie" value="${i}" ${i === 2 ? "checked" : ""}> 🤥</label></div>`).join("")}<button class="btn btn-primary" type="submit">${e(G.t("Envoyer", "Send"))}</button></form>`;
      return `<h2>${e(G.name(st.order[st.i]))} <small class="card-meta">${st.i + 1} / ${st.order.length}</small></h2><div id="dvB"><p class="card-meta">⏳</p></div>`;
    },
    async bind(G) {
      const st = G.state, e = G.esc, g = this; if (G.status !== "play") return; g.auto(G);
      const f = G.el("#dvF"); if (f) f.onsubmit = (ev) => { ev.preventDefault(); const a = [0, 1, 2].map((i) => G.el(`#dv${i}`).value.trim()); if (a.some((x) => !x)) return G.c.toast(G.t("Il faut 3 phrases.", "You need 3 sentences.")); if (!G.c.sensitiveOk(...a)) return; G.put("w", { a, lie: +f.lie.value }); };
      const go = G.el("#dvGo"); if (go) go.onclick = () => { const L = LEONE_SALON._live(), seats = L.seats.filter((s) => L.has("w", s)); if (seats.length < 2) return; L.move({ ...L.state, ph: "vote", i: 0, order: S.shuffle(seats) }); };
      if (st.ph === "ecrit") return;
      const who = st.order[st.i], w = (await G.read(["w"]).catch(() => [])).find((x) => x.seat === who), box = G.el("#dvB"); if (!box || !w) return;
      const a = (w.data.a || []).map(String), can = st.ph === "vote" && who !== G.seat && !G.has(`g${st.i}`);
      box.innerHTML = `<p>${e(st.ph === "vote" ? (who === G.seat ? G.t("Chut… les autres votent !", "Shh… the others are voting!") : can ? G.t("Laquelle est fausse ?", "Which one is false?") : G.t("Voté !", "Voted!")) : G.t("Le mensonge était…", "The lie was…"))}</p><div class="dv-l">${a.map((x, i) => `<button type="button" class="btn ${st.ph === "vu" ? (i === st.lie ? "is-lie" : "is-true") : ""}" data-pick="${i}" ${can ? "" : "disabled"}>${st.ph === "vu" ? (i === st.lie ? "🤥 " : "✅ ") : ""}${e(x)}${st.ph === "vu" ? `<small>${(st.res || []).filter((r) => r[1] === i).map((r) => e(G.name(r[0]))).join(", ")}</small>` : ""}</button>`).join("")}</div>
        ${st.ph === "vote" ? `<div id="dvW">${wait(G, `g${st.i}`)}</div>${G.host ? `<button type="button" class="btn btn-sm" id="dvR">${e(G.t("Révéler maintenant", "Reveal now"))}</button>` : ""}` : `${S.board(G, st.score)}${G.host ? `<button type="button" class="btn btn-primary" id="dvN">${e(G.t("Suivant", "Next"))} →</button>` : ""}`}`;
      if (can) box.querySelectorAll("[data-pick]").forEach((b) => b.onclick = () => { box.querySelectorAll("[data-pick]").forEach((x) => (x.disabled = true)); LEONE_SALON._live().put(`g${st.i}`, { v: +b.dataset.pick }); });
      const r = G.el("#dvR"), n = G.el("#dvN"); if (r) r.onclick = () => g.reveal(LEONE_SALON._live());
      if (n) n.onclick = () => { n.disabled = true; if (st.i + 1 >= st.order.length) G.move(st, { status: "over" }); else G.move({ ...st, ph: "vote", i: st.i + 1, res: null, lie: null }); };
    }
  });

  /* ---------- 🫵 Devine le voisin ---------- */
  const QS = [["Ton plat préféré ?", "Your favourite dish?"], ["Le pays où tu rêves d'aller ?", "The country you dream of visiting?"], ["Ta chanson honteuse ?", "Your guilty-pleasure song?"], ["Ton film doudou ?", "Your comfort film?"], ["Ce que tu fais en premier le matin ?", "The first thing you do in the morning?"], ["Un talent caché ?", "A hidden talent?"], ["Ta plus grande peur ?", "Your biggest fear?"], ["Ce que tu achèterais en premier si tu gagnais au loto ?", "First thing you'd buy if you won the lottery?"], ["Ton surnom d'enfance ?", "Your childhood nickname?"], ["L'objet que tu perds toujours ?", "The thing you always lose?"], ["Ton super-pouvoir idéal ?", "Your ideal superpower?"], ["L'aliment que tu détestes ?", "The food you can't stand?"], ["Ton métier de rêve à 8 ans ?", "Your dream job when you were 8?"], ["Ton excuse préférée quand tu es en retard ?", "Your favourite excuse for being late?"], ["Le dernier truc qui t'a fait rire ?", "The last thing that made you laugh?"], ["Ton snack de 2 h du matin ?", "Your 2 am snack?"],
    ["Le film que tu as vu le plus de fois ?", "The film you've seen the most times?"], ["Ta série du moment ?", "Your current series?"], ["Ton dessert préféré ?", "Your favourite dessert?"], ["Ton pire plat raté ?", "Your worst cooking disaster?"], ["Ta pizza idéale ?", "Your ideal pizza?"], ["Ce que tu mets dans une crêpe ?", "What do you put in a crêpe?"], ["Ta boisson préférée ?", "Your favourite drink?"], ["La première chose que tu cuisines en rentrant tard ?", "What do you cook when you get home late?"], ["Ton sport préféré à regarder ?", "Your favourite sport to watch?"], ["Ton jeu de société préféré ?", "Your favourite board game?"], ["Le jeu vidéo de ton enfance ?", "Your childhood video game?"], ["Ton dessin animé d'enfance ?", "Your childhood cartoon?"], ["La chanson qui te fait danser à coup sûr ?", "The song that always makes you dance?"], ["Le concert de tes rêves ?", "Your dream concert?"], ["L'artiste que tu écoutes en boucle ?", "The artist you play on repeat?"], ["Un film que tout le monde aime sauf toi ?", "A film everyone loves except you?"], ["Le dernier livre que tu as fini ?", "The last book you finished?"], ["Ton appli la plus utilisée ?", "Your most-used app?"], ["Ton émoji préféré ?", "Your favourite emoji?"], ["Ta photo de fond d'écran ?", "What's on your wallpaper?"], ["Ton mot préféré ?", "Your favourite word?"], ["Le mot que tu dis trop souvent ?", "The word you say too often?"], ["Ta ville préférée ?", "Your favourite city?"], ["Ton meilleur souvenir de vacances ?", "Your best holiday memory?"], ["Ton endroit préféré à Paris ou à Saint-Ouen ?", "Your favourite place in Paris or Saint-Ouen?"], ["Mer, montagne ou canapé ?", "Sea, mountains or sofa?"], ["Ta saison préférée, et pourquoi ?", "Your favourite season, and why?"], ["Ta fête préférée de l'année ?", "Your favourite celebration of the year?"], ["Le meilleur cadeau que tu aies reçu ?", "The best present you've ever had?"], ["Le pire cadeau que tu aies reçu ?", "The worst present you've ever had?"], ["Ton animal préféré ?", "Your favourite animal?"], ["Quel animal serais-tu ?", "Which animal would you be?"], ["Le nom que tu donnerais à un chat ?", "What would you call a cat?"], ["Quel personnage de fiction te ressemble ?", "Which fictional character are you like?"], ["Avec quelle célébrité dînerais-tu ?", "Which celebrity would you have dinner with?"], ["À quelle époque aimerais-tu vivre ?", "Which era would you like to live in?"], ["Ce que tu emporterais sur une île déserte ?", "What would you take to a desert island?"], ["Ton plus grand rêve ?", "Your biggest dream?"], ["Une chose à faire avant tes 40 ans ?", "One thing to do before you turn 40?"], ["Un truc que tu ne sais toujours pas faire ?", "Something you still can't do?"], ["Une chose que tu fais mieux que tout le monde ?", "Something you do better than anyone?"], ["Ta manie la plus bizarre ?", "Your weirdest habit?"], ["Ce qui t'énerve le plus dans les transports ?", "What annoys you most on public transport?"], ["Ce qui t'énerve le plus en colocation ?", "What annoys you most about flat-sharing?"], ["La corvée que tu détestes ?", "The chore you hate?"], ["La corvée que tu aimes bien en secret ?", "The chore you secretly enjoy?"], ["Ton heure de coucher réelle ?", "Your real bedtime?"], ["Combien de réveils mets-tu ?", "How many alarms do you set?"], ["Ton rituel du dimanche ?", "Your Sunday ritual?"], ["Ta plus grosse bêtise d'enfant ?", "The naughtiest thing you did as a child?"], ["Ta matière préférée à l'école ?", "Your favourite school subject?"], ["Ta matière détestée à l'école ?", "Your most hated school subject?"], ["Le métier que tu ne ferais jamais ?", "The job you'd never do?"], ["Ton dernier achat inutile ?", "Your last pointless purchase?"], ["L'objet auquel tu tiens le plus ?", "The object you treasure most?"], ["Le compliment qui te touche le plus ?", "The compliment that touches you most?"], ["La qualité que tu cherches chez un ami ?", "The quality you look for in a friend?"], ["Ton plus gros fou rire ?", "Your biggest fit of giggles?"], ["Ta phrase fétiche ?", "Your catchphrase?"], ["Trois mots pour te décrire ?", "Three words to describe you?"], ["Ta première impression de la résidence ?", "Your first impression of the residence?"], ["Ce que tu changerais dans la résidence ?", "What would you change about the residence?"], ["Si tu avais un food truck, tu vendrais quoi ?", "If you had a food truck, what would you sell?"], ["Si tu étais un plat, tu serais lequel ?", "If you were a dish, which one?"], ["Si tu étais une couleur, ce serait laquelle ?", "If you were a colour, which one?"], ["Si tu pouvais maîtriser une langue demain ?", "A language you'd like to master overnight?"], ["Le titre de ton autobiographie ?", "The title of your autobiography?"], ["La loi absurde que tu voterais ?", "The absurd law you'd pass?"], ["Ton costume idéal pour Halloween ?", "Your ideal Halloween costume?"], ["Ton pari le plus fou ?", "Your craziest bet?"]];
  S.add("voisin", {
    emoji: "🫵", name: ["Devine le voisin", "Guess the neighbour"], desc: ["Chacun répond en secret, puis on devine qui a dit quoi", "Everyone answers in secret, then you guess who said what"], min: 3, max: 15,
    start(G) { return { state: { ph: "ecrit", q: S.fresh(QS.map((_, i) => i), "voisin", 3), score: {} } }; },
    key: (G) => `${G.state.ph}${G.state.i}${G.has("a")}${G.has(`g${G.state.i}`)}${G.status}`,
    update(G) { const w = G.el("#dvW"), st = G.state; if (w) w.innerHTML = wait(G, st.ph === "ecrit" ? "a" : `g${st.i}`); this.auto(G); },
    begin(G) { const seats = G.seats.filter((s) => G.has("a", s)), pairs = S.shuffle(seats.flatMap((s) => [0, 1, 2].map((q) => [s, q]))).slice(0, Math.max(6, Math.min(12, seats.length * 2))); if (seats.length > 1) G.move({ ...G.state, ph: "vote", i: 0, pairs, who: seats }); },
    auto(G) { const st = G.state; if (st.ph === "ecrit" && G.count("a") >= G.seats.length) return this.begin(G); if (st.ph === "vote" && voteDone(G)) this.reveal(G); },
    async reveal(G) { const st = G.state, k = `g${st.i}`, who = st.pairs[st.i][0]; G.forget(k); const v = (await G.read([k]).catch(() => [])).filter((x) => x.seat !== who).map((x) => [x.seat, Number(x.data.v)]), pts = {}; v.forEach(([s, a]) => { if (a === who) pts[s] = 1; }); if (v.length && !v.some((x) => x[1] === who)) pts[who] = 2; G.move({ ...st, ph: "vu", res: v, score: sum(st.score, pts) }); },
    view(G) {
      const st = G.state, e = G.esc, q = (i) => e((QS[st.q[i]] || QS[0])[G.fr ? 0 : 1]);
      if (G.status === "over") return `<h2>🏆 ${e(G.t("Résultats", "Results"))}</h2>${S.board(G, st.score || {})}`;
      if (st.ph === "ecrit") return G.has("a") ? `<p class="sl-say">⏳ ${e(G.t("On attend les autres…", "Waiting for the others…"))}</p><div id="dvW">${wait(G, "a")}</div>${G.host ? `<button type="button" class="btn btn-sm" id="dvGo">${e(G.t("Commencer sans les absents", "Start without the missing"))}</button>` : ""}`
        : `<form class="panel form" id="dvF" autocomplete="off"><h2>🤫 ${e(G.t("Réponds en secret", "Answer in secret"))}</h2>${[0, 1, 2].map((i) => `<div class="field"><label for="dv${i}">${q(i)}</label><input type="text" id="dv${i}" maxlength="80"></div>`).join("")}<button class="btn btn-primary" type="submit">${e(G.t("Envoyer", "Send"))}</button></form>`;
      return `<p class="card-meta">${st.i + 1} / ${st.pairs.length}</p><h2>${q(st.pairs[st.i][1])}</h2><div id="dvB"><p class="card-meta">⏳</p></div>`;
    },
    async bind(G) {
      const st = G.state, e = G.esc, g = this; if (G.status !== "play") return; g.auto(G);
      const f = G.el("#dvF"); if (f) f.onsubmit = (ev) => { ev.preventDefault(); const a = [0, 1, 2].map((i) => G.el(`#dv${i}`).value.trim()); if (a.some((x) => !x)) return G.c.toast(G.t("Réponds aux 3 questions.", "Answer all 3 questions.")); if (!G.c.sensitiveOk(...a)) return; G.put("a", { a }); };
      const go = G.el("#dvGo"); if (go) go.onclick = () => g.begin(LEONE_SALON._live());
      if (st.ph === "ecrit") return;
      const [who, qi] = st.pairs[st.i], w = (await G.read(["a"]).catch(() => [])).find((x) => x.seat === who), box = G.el("#dvB"); if (!box || !w) return;
      const can = st.ph === "vote" && !G.has(`g${st.i}`);
      box.innerHTML = `<p class="gt-x">« ${e(w.data.a[qi])} »</p>${st.ph === "vote" ? (can ? (who === G.seat ? `<p>${e(G.t("C'est ta réponse ! Vote au hasard pour ne pas te trahir.", "That's your answer! Vote at random so you don't give yourself away."))}</p>` : `<p>${e(G.t("Qui a répondu ça ?", "Who said that?"))}</p>`) + S.pickList(G, st.who) : `<p class="sl-say">✅ ${e(G.t("Voté !", "Voted!"))}</p>`) + `<div id="dvW">${wait(G, `g${st.i}`)}</div>${G.host ? `<button type="button" class="btn btn-sm" id="dvR">${e(G.t("Révéler maintenant", "Reveal now"))}</button>` : ""}`
        : `<p class="sl-say is-you">👉 ${e(G.name(who))} !</p><p class="card-meta">${(st.res || []).map((r) => `${e(G.name(r[0]))} → ${e(G.name(r[1]))} ${r[1] === who ? "✅" : "❌"}`).join(" · ")}</p>${S.board(G, st.score)}${G.host ? `<button type="button" class="btn btn-primary" id="dvN">${e(G.t("Suivant", "Next"))} →</button>` : ""}`}`;
      if (can) box.querySelectorAll("[data-pick]").forEach((b) => b.onclick = () => { box.querySelectorAll("[data-pick]").forEach((x) => (x.disabled = true)); LEONE_SALON._live().put(`g${st.i}`, { v: +b.dataset.pick }); });
      const r = G.el("#dvR"), n = G.el("#dvN"); if (r) r.onclick = () => g.reveal(LEONE_SALON._live());
      if (n) n.onclick = () => { n.disabled = true; if (st.i + 1 >= st.pairs.length) G.move(st, { status: "over" }); else G.move({ ...st, ph: "vote", i: st.i + 1, res: null }); };
    }
  });

  /* ---------- 🙋 Je n'ai jamais ---------- */
  const JD = window.LEONE_JAMAIS;
  S.add("jamais", {
    emoji: "🙋", name: ["Je n'ai jamais", "Never have I ever"], desc: ["Réponds en secret sur ton téléphone, puis on découvre qui l'a déjà fait", "Answer in secret on your phone, then find out who has done it"], min: 2, max: 30,
    how: [["Une phrase s'affiche : « Je n'ai jamais… ».", "Chacun répond en secret : « Déjà fait » ou « Jamais ».", "Tout le monde a répondu : on découvre le résultat, et ceux qui veulent racontent.", "Tu ne veux pas répondre ? Touche « Je passe ». L'hôte peut aussi écrire ses propres phrases."], ["A sentence shows up: “Never have I ever…”.", "Everyone answers in secret: “Done it” or “Never”.", "Once everyone has answered, see the result, and tell the story if you like.", "Don't want to answer? Tap “Skip”. The host can also write their own sentences."]],
    options: (G) => `<div class="row">${sel("so_jt", [["tout", G.t("🎲 Tous les thèmes", "🎲 All themes")], ...JD.themes.map((x) => [x.id, `${x.emoji} ${G.esc(G.fr ? x.fr : x.en)}`])], opts.so_jt || "tout", G.esc(G.t("Thème", "Theme")))}${sel("so_jn", [[10, "10"], [15, "15"], [25, "25"]], opts.so_jn || 10, G.esc(G.t("Phrases", "Sentences")))}${sel("so_ja", [["oui", G.t("Avec les pseudos", "With nicknames")], ["non", G.t("Seulement le nombre", "Numbers only")]], opts.so_ja || "oui", G.esc(G.t("Résultat", "Result")))}</div>`,
    start(G) { const th = opts.so_jt || "tout", all = JD.themes.filter((x) => th === "tout" || x.id === th).flatMap((x) => x.cards.map((_, i) => [x.id, i])); return { state: { ph: "vote", i: 0, noms: (opts.so_ja || "oui") === "oui", cards: S.fresh(all, "jamais", +(opts.so_jn || 10)), n: {} } }; },
    key: (G) => `${G.state.ph}${G.state.i}${G.has(`g${G.state.i}`)}${G.status}`,
    txt(G, i) { const x = (G.state.cards || [])[i] || []; return typeof x === "string" ? x : JD.say(x[0], x[1], G.fr); },
    update(G) { const w = G.el("#dvW"); if (w) w.innerHTML = wait(G, `g${G.state.i}`); this.auto(G); },
    auto(G) { if (G.status === "play" && G.state.ph === "vote" && G.count(`g${G.state.i}`) >= G.seats.length) this.reveal(G); },
    async reveal(G) { const st = G.state, k = `g${st.i}`; G.forget(k); const r = await G.read([k]).catch(() => null); if (!r) return; const oui = r.filter((x) => x.data.v === 1).map((x) => x.seat), add = {}; oui.forEach((s) => (add[s] = 1)); G.move({ ...st, ph: "vu", oui: st.noms ? oui : null, nb: oui.length, non: r.filter((x) => x.data.v === 0).length, n: sum(st.n || {}, add) }); },
    view(G) {
      const st = G.state, e = G.esc, tot = (st.cards || []).length;
      if (G.status === "over") { const n = st.n || {}, by = G.seats.slice().sort((a, b) => (Number(n[b]) || 0) - (Number(n[a]) || 0)), v = (s) => Number(n[s]) || 0, top = by.filter((s) => v(s) === v(by[0])), low = by.filter((s) => v(s) === v(by[by.length - 1])), L = (a) => a.map((s) => e(G.name(s))).join(", ");
        return `<h2>🏁 ${e(G.t("Verdict", "Verdict"))}</h2>${st.noms ? `<p class="sl-say">🔥 ${L(top)} <small>${e(G.t("a tout vécu", "has done it all"))}</small></p><p class="sl-say">😇 ${L(low)} <small>${e(G.t("reste sage", "stays innocent"))}</small></p><ul class="vv-list">${by.map((s) => `<li><span aria-hidden="true">🙋</span><div><strong>${e(G.name(s))}</strong></div><b>${v(s)} / ${st.i + 1}</b></li>`).join("")}</ul>` : `<p>${e(G.t("Résultats anonymes : les secrets restent secrets !", "Anonymous results: secrets stay secret!"))}</p>`}`; }
      const head = `<p class="card-meta">${st.i + 1} / ${tot}</p><div class="panel jm"><h2>${e(this.txt(G, st.i))}</h2></div>`, host = G.host ? `<div class="btn-row sl-mid">` : "";
      if (st.ph === "vote") return head + (G.has(`g${st.i}`) ? `<p class="sl-say">🤫 ${e(G.t("Répondu !", "Answered!"))}</p>` : `<div class="jm-b"><button type="button" class="btn btn-primary btn-lg" data-jm="1">🙋 ${e(G.t("Déjà fait", "Done it"))}</button><button type="button" class="btn btn-lg" data-jm="0">🙅 ${e(G.t("Jamais", "Never"))}</button></div><p><button type="button" class="btn btn-sm" data-jm="2">${e(G.t("Je passe", "Skip"))}</button></p>`) + `<div id="dvW">${wait(G, `g${st.i}`)}</div>${host ? `${host}<button type="button" class="btn btn-sm" id="dvR">${e(G.t("Révéler maintenant", "Reveal now"))}</button></div>` : ""}`;
      return `${head}<p class="sl-say">🙋 ${Number(st.nb) || 0} ${e(G.t("déjà fait", "done it"))} · 🙅 ${Number(st.non) || 0} ${e(G.t("jamais", "never"))}</p>${st.oui ? `<ul class="sl-players">${st.oui.map((s) => `<li>🙋 ${e(G.name(s))}</li>`).join("")}</ul>` : ""}
        ${host ? `<details><summary>✍️ ${e(G.t("Écrire la prochaine phrase", "Write the next sentence"))}</summary><div class="field"><label for="jmT">${e(G.t("Je n'ai jamais…", "Never have I ever…"))}</label><input type="text" id="jmT" maxlength="120" autocomplete="off"></div></details>${host}<button type="button" class="btn btn-primary" id="dvN">${e(G.t("Suivante", "Next"))} →</button><button type="button" class="btn" id="jmF">🏁 ${e(G.t("Terminer", "Finish"))}</button></div>` : `<p class="card-meta">${e(G.t("Qui raconte ?", "Who's telling the story?"))}</p>`}`;
    },
    bind(G) {
      const st = G.state, g = this; if (G.status !== "play") return; g.auto(G);
      G.els("[data-jm]").forEach((b) => b.onclick = async () => { const all = G.els("[data-jm]"); all.forEach((x) => (x.disabled = true)); if (!(await LEONE_SALON._live().put(`g${st.i}`, { v: +b.dataset.jm }))) all.forEach((x) => (x.disabled = false)); });
      const r = G.el("#dvR"), n = G.el("#dvN"), f = G.el("#jmF"); if (r) r.onclick = () => g.reveal(LEONE_SALON._live());
      if (f) f.onclick = () => G.move(st, { status: "over" });
      if (n) n.onclick = () => {
        const own = G.el("#jmT").value.trim().replace(/^(je n['’]ai jamais|never have i ever)\s*/i, ""), cards = st.cards.slice(); if (own && !G.c.sensitiveOk(own)) return;
        if (own) cards.splice(st.i + 1, 0, `${G.t("Je n'ai jamais", "Never have I ever")} ${own}`); n.disabled = true;
        if (st.i + 1 >= cards.length) return G.move(st, { status: "over" }); G.move({ ...st, cards, ph: "vote", i: st.i + 1, oui: null });
      };
    }
  });

  /* ---------- 🌈 Arc-en-ciel : se défausser par couleur ou par symbole ---------- */
  // carte « r5 » : couleur r j v b + valeur 0-9, s = passe, i = sens inverse, p = +2 ; « xj » joker, « xq » joker +4
  const COL = { r: "#e5383b", j: "#ffc93c", v: "#2fa84f", b: "#2f8df5" }, CN = { r: ["Rouge", "Red"], j: ["Jaune", "Yellow"], v: ["Vert", "Green"], b: ["Bleu", "Blue"] };
  const deck = () => S.shuffle([..."rjvb"].flatMap((k) => [..."0112233445566778899ssiipp"].map((v) => k + v)).concat(["xj", "xj", "xj", "xj", "xq", "xq", "xq", "xq"]));
  const face = (v) => ({ s: "⊘", i: "⇄", p: "+2", j: "🌈", q: "+4" }[v] || v);
  const okCard = (x) => typeof x === "string" && /^([rjvb][0-9sip]|x[jq])$/.test(x);
  const cardHTML = (x, o = "") => `<button type="button" class="uc ${x[0] === "x" ? "is-x" : ""}" style="--uc:${COL[x[0]] || "#14123a"}" data-card="${x}" ${o}><b>${face(x[1])}</b></button>`;
  const nextSeat = (st, from, n = 1) => { const L = st.p.length, i = st.p.indexOf(from); return st.p[(((i + st.dir * n) % L) + L) % L]; };
  function draw(st, n) { let d = st.deck.slice(), pile = st.pile.slice(); const got = []; for (let i = 0; i < n; i++) { if (!d.length) { if (pile.length < 2) break; const top = pile.pop(); d = S.shuffle(pile); pile = [top]; } got.push(d.pop()); } return { got, st: { ...st, deck: d, pile } }; }
  let ask = null, busyT = false;
  S.add("arcenciel", {
    emoji: "🌈", name: ["Arc-en-ciel", "Rainbow"], desc: ["Même couleur ou même symbole : débarrasse-toi de toutes tes cartes", "Same colour or same symbol: get rid of all your cards"], min: 2, max: 8,
    how: [["Pose une carte de la même couleur ou du même symbole que celle du dessus.", "⊘ saute le joueur suivant, ⇄ change le sens, +2 fait piocher, 🌈 choisit la couleur, +4 aussi avec 4 cartes en plus.", "Tu ne peux pas jouer ? Pioche une carte : si elle convient, tu peux la poser.", "Le premier sans carte gagne la manche."], ["Play a card of the same colour or symbol as the top card.", "⊘ skips the next player, ⇄ reverses, +2 makes them draw, 🌈 picks the colour, +4 does that and adds 4 cards.", "Can't play? Draw one card: if it fits you may play it.", "First out of cards wins the round."]],
    start(G) { ask = null; let d = deck(), p = S.shuffle(G.seats), priv = {}, n = {}; p.forEach((s) => { priv[s] = { hand: d.splice(0, 7) }; n[s] = 7; }); const i = d.findIndex((x) => /^[rjvb][0-9]$/.test(x)), top = d.splice(i, 1)[0]; return { state: { p, dir: 1, deck: d, pile: [top], col: top[0], n, due: 0, score: G.state.last || {} }, turn: p[0], priv }; },
    view(G) {
      const st = G.state, e = G.esc, top = st.pile[st.pile.length - 1], hand = ((G.priv && G.priv.hand) || []).filter(okCard), fits = (x) => x[0] === "x" || x[0] === st.col || (top[0] !== "x" && x[1] === top[1]);
      const say = G.status === "over" ? `<p class="sl-say ${st.win === G.seat ? "is-win" : ""}">🏆 ${e(G.name(st.win))}</p>${S.board(G, st.score)}` : `<p class="sl-say ${G.myTurn ? "is-you" : ""}">${G.myTurn ? `👉 ${e(G.t("À toi", "Your turn"))}` : `⏳ ${e(G.name(G.turn))}`}</p>`;
      const order = hand.map((x, i) => [x, i]).sort((a, b) => a[0].localeCompare(b[0]));
      return `${say}<ul class="uc-pl">${st.p.map((s) => `<li class="${s === G.turn && G.status === "play" ? "is-on" : ""}">${e(G.name(s))} <b>${Number(st.n[s]) || 0} 🂠</b></li>`).join(`<li aria-hidden="true">${st.dir > 0 ? "→" : "←"}</li>`)}</ul>
        <div class="uc-mid">${okCard(top) ? cardHTML(top, "disabled") : ""}<span class="uc-col" style="background:${COL[st.col] || "#ccc"}">${e((CN[st.col] || ["", ""])[G.fr ? 0 : 1])}</span></div>
        ${G.status === "play" ? `${ask != null ? `<p>${e(G.t("Quelle couleur ?", "Which colour?"))}</p><div class="sl-pick">${Object.keys(COL).map((k) => `<button type="button" class="btn" data-col="${k}"><i class="p4-dot" style="background:${COL[k]}"></i> ${e(CN[k][G.fr ? 0 : 1])}</button>`).join("")}</div>` : ""}
        <div class="uc-hand">${order.map(([x, i]) => cardHTML(x, `data-i="${i}" ${G.myTurn && !st.due && fits(x) ? "" : "disabled"}`)).join("")}</div>
        ${G.myTurn && !st.due ? `<div class="btn-row sl-mid"><button type="button" class="btn" id="ucD">${st.drew ? `⏭️ ${e(G.t("Passer", "Pass"))}` : `🂠 ${e(G.t("Piocher", "Draw"))}`}</button></div>` : ""}` : ""}`;
    },
    async bind(G) {
      const st = G.state; if (!G.myTurn) { ask = null; return; } const hand = ((G.priv && G.priv.hand) || []).slice();
      if (st.due) { if (busyT) return; busyT = true; const { got, st: s2 } = draw(st, st.due), h = [...hand, ...got]; G.c.toast(G.t(`Tu pioches ${got.length} cartes et tu passes ton tour`, `You draw ${got.length} cards and miss your turn`)); await G.move({ ...s2, due: 0, drew: false, n: { ...st.n, [G.seat]: h.length } }, { turn: nextSeat(st, G.seat), priv: { [G.seat]: { hand: h } } }); busyT = false; return; }
      const again = () => { document.querySelector("#slBody").innerHTML = S.GAMES.arcenciel.view(G); S.GAMES.arcenciel.bind(G); };
      const play = (i, col) => {
        ask = null; const x = hand[i], h = hand.filter((_, k) => k !== i), n = { ...st.n, [G.seat]: h.length }, s2 = { ...st, pile: [...st.pile, x], col: col || x[0], n, drew: false };
        if (!h.length) return G.move({ ...s2, win: G.seat, score: sum(st.score || {}, { [G.seat]: 1 }) }, { status: "over", priv: { [G.seat]: { hand: h } } });
        if (x[1] === "i") s2.dir = -st.dir; if (x[1] === "p") s2.due = 2; if (x[1] === "q") s2.due = 4;
        const skip = x[1] === "s" || (x[1] === "i" && st.p.length === 2);
        G.move(s2, { turn: nextSeat(s2, G.seat, skip ? 2 : 1), priv: { [G.seat]: { hand: h } } });
      };
      G.els(".uc-hand [data-i]").forEach((b) => b.onclick = () => { const i = +b.dataset.i; if (hand[i][0] === "x") { ask = i; return again(); } G.els(".uc-hand button").forEach((y) => (y.disabled = true)); play(i); });
      G.els("[data-col]").forEach((b) => b.onclick = () => play(ask, b.dataset.col));
      const d = G.el("#ucD"); if (d) d.onclick = () => { d.disabled = true; ask = null; if (st.drew) return G.move({ ...st, drew: false }, { turn: nextSeat(st, G.seat) }); const { got, st: s2 } = draw(st, 1), h = [...hand, ...got]; G.move({ ...s2, drew: true, n: { ...st.n, [G.seat]: h.length } }, { turn: G.seat, priv: { [G.seat]: { hand: h } } }); };
    }
  });
})();
