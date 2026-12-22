/* LEONE — 🎮 Duels en ligne (salons) : Puissance 4, morpion géant, échecs, bataille navale. */
(function () {
  "use strict";
  const S = LEONE_SALON, first = (G) => { const prev = G.state.prev; return Array.isArray(prev) && G.seats.includes(prev[1]) && G.seats.includes(prev[0]) ? [prev[1], prev[0]] : S.shuffle(G.seats).slice(0, 2); }; // revanche : on inverse
  const other = (G) => G.state.p.find((s) => s !== G.seat);
  const inPlay = (G) => (G.state.p || []).includes(G.seat);
  function headline(G) {
    const st = G.state, e = G.esc;
    if (G.status === "over") return `<p class="sl-say ${st.win === G.seat ? "is-win" : ""}">${st.win == null ? `🤝 ${e(G.t("Match nul", "Draw"))}` : st.win === G.seat ? `🏆 ${e(G.t("Gagné !", "You won!"))}` : `🏁 ${e(G.t(`${G.name(st.win)} gagne`, `${G.name(st.win)} wins`))}`}${st.why ? ` <small>(${e(G.t(...(WHY[st.why] || ["", ""])))})</small>` : ""}</p>`;
    return `<p class="sl-say ${G.myTurn ? "is-you" : ""}">${G.myTurn ? `👉 ${e(G.t("À toi de jouer", "Your turn"))}` : `⏳ ${e(G.t(`Au tour de ${G.name(G.turn)}`, `${G.name(G.turn)}'s turn`))}`}</p>`;
  }
  const WHY = { mat: ["échec et mat", "checkmate"], pat: ["pat", "stalemate"], materiel: ["matériel insuffisant", "insufficient material"], 50: ["50 coups sans prise", "50-move rule"], abandon: ["abandon", "resignation"], rep: ["position répétée 3 fois", "threefold repetition"] };
  const resignBtn = (G) => (G.myTurn ? `<div class="btn-row"><button type="button" class="btn btn-sm" data-resign>🏳️ ${G.esc(G.t("Abandonner", "Resign"))}</button></div>` : "");
  const bindResign = (G) => { const b = G.el("[data-resign]"); if (b) b.onclick = () => { if (confirm(G.t("Abandonner la partie ?", "Resign the game?"))) G.move({ ...G.state, win: other(G), why: "abandon" }, { status: "over" }); }; };

  /* ---------- 🔴 Puissance 4 ---------- */
  function p4win(b) {
    for (let r = 0; r < 6; r++) for (let k = 0; k < 7; k++) { const v = b[r * 7 + k]; if (v === ".") continue;
      for (const [dr, dk] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { const L = [0, 1, 2, 3].map((i) => [r + dr * i, k + dk * i]); if (L.every(([y, x]) => y < 6 && x >= 0 && x < 7 && b[y * 7 + x] === v)) return L.map(([y, x]) => y * 7 + x); } }
    return null;
  }
  S.add("p4", {
    emoji: "🔴", name: ["4 à la suite", "Four in a row"], desc: ["Aligne 4 jetons avant ton voisin", "Line up 4 discs before your neighbour"], min: 2, max: 2, slow: true,
    start(G) { const p = first(G); return { state: { p, b: ".".repeat(42) }, turn: p[0] }; },
    view(G) {
      const b = String(G.state.b || "").padEnd(42, "."), w = p4win(b) || [];
      return `${headline(G)}<div class="p4" role="grid">${[0, 1, 2, 3, 4, 5, 6].map((k) => `<button type="button" class="p4-col" data-col="${k}" ${G.myTurn && b[k] === "." ? "" : "disabled"} aria-label="${G.t("Colonne", "Column")} ${k + 1}">${[0, 1, 2, 3, 4, 5].map((r) => { const i = r * 7 + k; return `<i class="${b[i] === "0" ? "is-a" : b[i] === "1" ? "is-b" : ""} ${w.includes(i) ? "is-w" : ""} ${G.state.last === i ? "is-last" : ""}"></i>`; }).join("")}</button>`).join("")}</div>
        <p class="card-meta sl-vs"><i class="p4-dot is-a"></i> ${G.esc(G.name(G.state.p[0]))} · <i class="p4-dot is-b"></i> ${G.esc(G.name(G.state.p[1]))}</p>${resignBtn(G)}`;
    },
    bind(G) {
      bindResign(G);
      G.els("[data-col]").forEach((el) => el.onclick = () => {
        if (!G.myTurn) return; const k = +el.dataset.col, b = [...G.state.b]; let r = 5; while (r >= 0 && b[r * 7 + k] !== ".") r--; if (r < 0) return;
        const i = r * 7 + k; b[i] = String(G.state.p.indexOf(G.seat)); const nb = b.join(""), w = p4win(nb), full = !nb.includes("."), st = { ...G.state, b: nb, last: i };
        G.els("[data-col]").forEach((x) => (x.disabled = true));
        if (w || full) G.move({ ...st, win: w ? G.seat : null }, { status: "over" }); else G.move(st, { turn: other(G) });
      });
    }
  });

  /* ---------- ❌ Morpion géant ---------- */
  const L3 = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const win3 = (a) => { for (const [x, y, z] of L3) if ((a[x] === "0" || a[x] === "1") && a[x] === a[y] && a[x] === a[z]) return a[x]; return [...a].includes(".") ? "" : "="; };
  const bigOf = (b) => Array.from({ length: 9 }, (_, i) => win3(b.slice(i * 9, i * 9 + 9)) || ".").join("");
  S.add("morpion", {
    emoji: "❌", name: ["Morpion géant", "Ultimate tic-tac-toe"], desc: ["9 morpions dans un : ta case choisit la grille de l'autre", "9 boards in one: your square picks your opponent's board"], min: 2, max: 2, slow: true,
    how: [["Le plateau contient 9 petits morpions. Gagne-en 3 alignés pour remporter la partie.", "La case que tu joues envoie ton adversaire dans la petite grille à la même place : si tu joues en haut à gauche, il doit jouer dans la grille en haut à gauche.", "Si cette grille est déjà finie, il joue où il veut."],
      ["The board holds 9 small tic-tac-toe boards. Win 3 in a row to win the game.", "The square you play sends your opponent to the matching small board: play top-left and they must play in the top-left board.", "If that board is already finished, they can play anywhere."]],
    start(G) { const p = first(G); return { state: { p, b: ".".repeat(81), go: -1 }, turn: p[0] }; },
    view(G) {
      const b = String(G.state.b || "").padEnd(81, "."), big = bigOf(b), sym = { 0: "❌", 1: "⭕" };
      return `${headline(G)}${G.myTurn && G.state.go >= 0 ? `<p class="card-meta">${G.esc(G.t("Joue dans la grille orange.", "Play in the orange board."))}</p>` : ""}<div class="mg">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((g) => {
        const free = big[g] === ".", act = G.status === "play" && free && (G.state.go < 0 || G.state.go === g);
        return `<div class="mg-g ${act ? "is-act" : ""} ${free ? "" : "is-done"}">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => { const v = b[g * 9 + k]; return `<button type="button" data-m="${g * 9 + k}" ${G.myTurn && act && v === "." ? "" : "disabled"} class="${G.state.last === g * 9 + k ? "is-last" : ""}" aria-label="${g + 1}-${k + 1}">${sym[v] || ""}</button>`; }).join("")}${free ? "" : `<b class="mg-w">${sym[big[g]] || "="}</b>`}</div>`;
      }).join("")}</div><p class="card-meta sl-vs">❌ ${G.esc(G.name(G.state.p[0]))} · ⭕ ${G.esc(G.name(G.state.p[1]))}</p>${resignBtn(G)}`;
    },
    bind(G) {
      bindResign(G);
      G.els("[data-m]").forEach((el) => el.onclick = () => {
        if (!G.myTurn) return; const i = +el.dataset.m, b = [...G.state.b]; b[i] = String(G.state.p.indexOf(G.seat));
        const nb = b.join(""), big = bigOf(nb), w = win3(big), go = big[i % 9] === "." ? i % 9 : -1, st = { ...G.state, b: nb, last: i, go };
        G.els("[data-m]").forEach((x) => (x.disabled = true));
        if (w) G.move({ ...st, win: w === "=" ? null : G.seat }, { status: "over" }); else G.move(st, { turn: other(G) });
      });
    }
  });

  /* ---------- ♟️ Échecs ---------- */
  const GL = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
  let sel = -1, prom = null;
  S.add("echecs", {
    emoji: "♟️", name: ["Échecs", "Chess"], desc: ["En direct, ou un coup par jour comme par courrier", "Live, or one move a day like by post"], min: 2, max: 2, slow: true,
    start(G) { const p = first(G); sel = -1; prom = null; return { state: { p, g: LEONE_CHESS.START, hist: [], pos: [] }, turn: p[0] }; },
    view(G) {
      const X = LEONE_CHESS, g = X.ok(G.state.g) ? G.state.g : X.START, white = G.state.p[0] === G.seat || !inPlay(G), ms = G.myTurn ? X.moves(g) : [], hist = (G.state.hist || []).map(String);
      const lastM = G.state.last || [], targets = sel >= 0 ? ms.filter((m) => m.f === sel).map((m) => m.t) : [], chk = X.check(g) ? g.b.indexOf(g.w ? "K" : "k") : -1;
      const order = Array.from({ length: 64 }, (_, i) => (white ? i : 63 - i));
      return `${headline(G)}${chk >= 0 && G.status === "play" ? `<p class="card-meta">⚠️ ${G.esc(G.t("Échec !", "Check!"))}</p>` : ""}<div class="ch">${order.map((s) => { const p = g.b[s]; return `<button type="button" data-sq="${s}" class="${((s % 8) + (s >> 3)) % 2 ? "is-dk" : ""} ${s === sel ? "is-sel" : ""} ${targets.includes(s) ? "is-to" : ""} ${lastM.includes(s) ? "is-last" : ""} ${s === chk ? "is-chk" : ""}" aria-label="${X.sq(s)}${p === "." ? "" : " " + p}">${p === "." ? "" : `<span class="${p === p.toUpperCase() ? "w" : "b"}">${GL[p.toLowerCase()]}\ufe0e</span>`}</button>`; }).join("")}</div>
        ${prom ? `<div class="sl-pick">${["q", "r", "b", "n"].map((k) => `<button type="button" class="btn" data-prom="${k}">${GL[k]}\ufe0e ${G.esc({ q: G.t("Dame", "Queen"), r: G.t("Tour", "Rook"), b: G.t("Fou", "Bishop"), n: G.t("Cavalier", "Knight") }[k])}</button>`).join("")}</div>` : ""}
        <p class="card-meta sl-vs">♔ ${G.esc(G.name(G.state.p[0]))} · ♚ ${G.esc(G.name(G.state.p[1]))}</p>${hist.length ? `<details><summary>${G.esc(G.t("Coups joués", "Moves"))} (${hist.length})</summary><p class="ch-h">${hist.map((m, i) => `${i % 2 ? "" : `${i / 2 + 1}. `}${G.esc(m)}`).join(" ")}</p></details>` : ""}${resignBtn(G)}`;
    },
    bind(G) {
      const X = LEONE_CHESS, g = G.state.g, redraw = () => { document.querySelector("#slBody").innerHTML = S.GAMES.echecs.view(G); S.GAMES.echecs.bind(G); };
      bindResign(G);
      const go = (m) => {
        sel = -1; prom = null; const n = X.play(g, m), s = X.status(n), p = g.b[m.f].toUpperCase(), key = n.b + n.w + n.k + n.e;
        const pos = [...(n.h === 0 ? [] : G.state.pos || []), key], rep = pos.filter((x) => x === key).length >= 3;
        const txt = (m.cs ? (m.t > m.f ? "O-O" : "O-O-O") : (p === "P" ? "" : p) + X.sq(m.f) + (g.b[m.t] !== "." || m.ep ? "x" : "-") + X.sq(m.t) + (m.pr ? "=" + m.pr.toUpperCase() : "")) + (s === "mat" ? "#" : X.check(n) ? "+" : "");
        const st = { ...G.state, g: n, last: [m.f, m.t], pos: pos.slice(-100), hist: [...(G.state.hist || []), txt].slice(-400) };
        if (s || rep) G.move({ ...st, win: s === "mat" ? G.seat : null, why: s || "rep" }, { status: "over" }); else G.move(st, { turn: other(G) });
      };
      G.els("[data-sq]").forEach((el) => el.onclick = () => {
        if (!G.myTurn) return; const s = +el.dataset.sq, ms = X.moves(g), hit = ms.filter((m) => m.f === sel && m.t === s);
        if (hit.length > 1) { prom = hit; return redraw(); }
        if (hit.length) return go(hit[0]);
        prom = null; sel = s !== sel && ms.some((m) => m.f === s) ? s : -1; redraw();
      });
      G.els("[data-prom]").forEach((el) => el.onclick = () => go(prom.find((m) => m.pr === el.dataset.prom)));
    }
  });

  /* ---------- 🚢 Bataille navale (8 × 8) ---------- */
  const FLEET = [4, 3, 3, 2];
  function fleet() {
    for (;;) { const used = new Set(), out = [];
      for (const n of FLEET) { let ok = false; for (let k = 0; k < 60 && !ok; k++) { const h = Math.random() < .5, x = Math.floor(Math.random() * (h ? 9 - n : 8)), y = Math.floor(Math.random() * (h ? 8 : 9 - n)), c = Array.from({ length: n }, (_, i) => (y + (h ? 0 : i)) * 8 + x + (h ? i : 0));
        if (c.some((v) => [-9, -8, -7, -1, 0, 1, 7, 8, 9].some((d) => used.has(v + d) && Math.abs((v % 8) - ((v + d) % 8)) <= 1))) continue; c.forEach((v) => used.add(v)); out.push(c); ok = true; } if (!ok) break; }
      if (out.length === FLEET.length) return out; }
  }
  let mineF = null;
  const shotsAt = (G, s) => (G.state.sh && G.state.sh[s]) || [];
  const cell = (x) => (x == null ? "" : x.h ? (x.d ? "is-sunk" : "is-hit") : "is-miss");
  S.add("navale", {
    emoji: "🚢", name: ["Bataille navale", "Battleships"], desc: ["Cache ta flotte, coule celle du voisin", "Hide your fleet, sink your neighbour's"], min: 2, max: 2, slow: true,
    how: [["Place ta flotte : 4 bateaux (4, 3, 3 et 2 cases) qui ne se touchent pas.", "Chacun son tour, touche une case de la mer adverse. 💥 touché, • raté.", "Le premier qui coule toute la flotte adverse gagne. Le résultat d'un tir s'affiche quand l'autre a le jeu ouvert."],
      ["Place your fleet: 4 ships (4, 3, 3 and 2 squares) that don't touch.", "Take turns tapping a square of the enemy sea. 💥 hit, • miss.", "First to sink the whole enemy fleet wins. A shot's result shows once the other player has the game open."]],
    start(G) { mineF = null; return { state: { p: first(G), ready: [], sh: {}, phase: "place" } }; },
    key: (G) => `${G.state.phase}|${G.state.phase === "place" ? (G.state.ready || []).includes(G.seat) : G.ver}`,
    view(G) {
      const e = G.esc, st = G.state, grid = (cls, f) => `<div class="bn ${cls}">${Array.from({ length: 64 }, (_, i) => f(i)).join("")}</div>`;
      if (st.phase === "place") {
        if ((st.ready || []).includes(G.seat)) return `<p class="sl-say">⏳ ${e(G.t("Ta flotte est prête. L'autre place la sienne…", "Your fleet is ready. Your opponent is placing theirs…"))}</p>`;
        mineF = mineF || fleet(); const all = mineF.flat();
        return `<p class="sl-say is-you">${e(G.t("Place ta flotte", "Place your fleet"))}</p>${grid("", (i) => `<i class="${all.includes(i) ? "is-ship" : ""}"></i>`)}<div class="btn-row sl-mid"><button type="button" class="btn" data-shuf>🎲 ${e(G.t("Autre disposition", "Another layout"))}</button><button type="button" class="btn btn-primary" data-ok>⚓ ${e(G.t("Prêt", "Ready"))}</button></div>`;
      }
      const foe = other(G), mine = (G.priv && G.priv.ships) || [], all = mine.flat(), A = shotsAt(G, foe), B = shotsAt(G, G.seat), at = (L, i) => L.find((x) => x.c === i), pend = st.pend && st.pend.by === G.seat ? st.pend.c : -1;
      const left = (L) => FLEET.length - new Set(L.filter((x) => x.d).map((x) => x.d)).size;
      return `${headline(G)}<div class="bn-2"><div><h3>🎯 ${e(G.t(`Mer de ${G.name(foe)}`, `${G.name(foe)}'s sea`))} <small>${left(A)} 🚢</small></h3>${grid("is-foe", (i) => { const x = at(A, i); return `<button type="button" data-sh="${i}" ${G.myTurn && !x && i !== pend ? "" : "disabled"} class="${cell(x)} ${i === pend ? "is-pend" : ""}" aria-label="${"ABCDEFGH"[i % 8]}${(i >> 3) + 1}">${x ? (x.h ? "💥" : "•") : i === pend ? "…" : ""}</button>`; })}</div>
        <div><h3>🛟 ${e(G.t("Ta flotte", "Your fleet"))} <small>${left(B)} 🚢</small></h3>${grid("", (i) => { const x = at(B, i); return `<i class="${all.includes(i) ? "is-ship" : ""} ${cell(x)}">${x ? (x.h ? "💥" : "•") : ""}</i>`; })}</div></div>${resignBtn(G)}`;
    },
    bind(G) {
      const st = G.state, b = G.el("[data-shuf]"), ok = G.el("[data-ok]"); bindResign(G);
      if (b) b.onclick = () => { mineF = fleet(); document.querySelector("#slBody").innerHTML = S.GAMES.navale.view(G); S.GAMES.navale.bind(G); };
      if (ok) ok.onclick = async () => {
        ok.disabled = true; const L = S._live() || G, s0 = L.state, ready = [...(s0.ready || []).filter((x) => x !== G.seat), G.seat], both = ready.length >= 2; // l'autre a pu être prêt avant moi
        await L.move({ ...s0, ready, phase: both ? "tir" : "place" }, { turn: both ? st.p[0] : null, priv: { [G.seat]: { ships: mineF } } }); ok.disabled = false;
      };
      if (G.myTurn && st.pend && st.pend.by !== G.seat) return resolve(G);
      G.els("[data-sh]").forEach((el) => el.onclick = () => { if (!G.myTurn) return; G.els("[data-sh]").forEach((x) => (x.disabled = true)); G.move({ ...st, pend: { by: G.seat, c: +el.dataset.sh } }, { turn: other(G) }); });
    }
  });
  function resolve(G) { // le téléphone visé répond « touché / raté » tout seul
    const st = G.state, ships = (G.priv && G.priv.ships) || [], c = Number(st.pend.c), L = shotsAt(G, G.seat).slice(), k = ships.findIndex((s) => s.includes(c));
    L.push({ c, h: k >= 0 ? 1 : 0 });
    if (k >= 0 && ships[k].every((v) => L.some((x) => x.c === v))) L.forEach((x) => { if (ships[k].includes(x.c)) x.d = k + 1; });
    const lost = ships.length && ships.flat().every((v) => L.some((x) => x.c === v)), n = { ...st, pend: null, sh: { ...st.sh, [G.seat]: L } };
    if (lost) G.move({ ...n, win: other(G) }, { status: "over" }); else G.move(n, { turn: G.seat });
  }
})();
