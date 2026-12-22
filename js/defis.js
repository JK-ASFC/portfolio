/* LEONE — 🗓️ Défis (#/defis) : défi du jour, sudoku, mots croisés de la semaine, pays mystère, memory.
   Tout est calculé dans le téléphone à partir de la date : la même grille pour toute la résidence, sans serveur. Progression gardée sur l'appareil. */
(function () {
  "use strict";
  const D = window.LEONE_DEFIS_DATA, isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf"), P = "leone.defis.";
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(P + k)); return v == null ? d : v; } catch (e) { return d; } }, set = (k, v) => { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) { /* plein */ } };
  const dayNo = (d = new Date()) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5), weekNo = () => Math.floor((dayNo() + 3) / 7); // semaine du lundi
  const rng = (s) => { let a = (s * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const shuf = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
  const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]/g, "");
  let c, fr, e, t, root;
  const done = (k) => { const L = get("fait", {}); L[k] = dayNo(); set("fait", L); }, isDone = (k) => get("fait", {})[k] === dayNo();
  const back = () => `<p><a class="btn btn-sm" href="#/defis">← ${e(t("Tous les défis", "All challenges"))}</a></p>`;
  async function share(text) { const url = location.href.split("#")[0].split("?")[0] + "#/defis"; try { if (navigator.share) await navigator.share({ title: "LEONE", text, url }); else { await navigator.clipboard.writeText(`${text}\n${url}`); c.toast(t("Copié ✓", "Copied ✓")); } } catch (x) { /* annulé */ } }

  /* ---------- 🔢 sudoku ---------- */
  function solve(g, lim, r) { // compte les solutions (jusqu'à lim), garde la première
    const R = Array(9).fill(0), C = Array(9).fill(0), B = Array(9).fill(0), b = (i) => 3 * Math.floor(i / 27) + Math.floor((i % 9) / 3); g = g.slice(); let n = 0, first = null;
    g.forEach((v, i) => { if (v) { const m = 1 << v; R[Math.floor(i / 9)] |= m; C[i % 9] |= m; B[b(i)] |= m; } });
    (function rec() {
      let bi = -1, bm = 0, bc = 10; for (let i = 0; i < 81; i++) if (!g[i]) { const m = ~(R[Math.floor(i / 9)] | C[i % 9] | B[b(i)]) & 1022; let k = 0; for (let x = m; x; x &= x - 1) k++; if (k < bc) { bc = k; bi = i; bm = m; if (k < 2) break; } }
      if (bi < 0) { n++; first = first || g.slice(); return; } let L = []; for (let v = 1; v < 10; v++) if (bm & (1 << v)) L.push(v); if (r) L = shuf(L, r);
      for (const v of L) { const m = 1 << v, y = Math.floor(bi / 9), x = bi % 9, z = b(bi); g[bi] = v; R[y] |= m; C[x] |= m; B[z] |= m; rec(); g[bi] = 0; R[y] &= ~m; C[x] &= ~m; B[z] &= ~m; if (n >= lim) return; }
    })();
    return { n, first };
  }
  function makeSudoku(seed, clues) { const r = rng(seed), full = solve(Array(81).fill(0), 1, r).first, g = full.slice(); let left = 81; for (const i of shuf([...Array(81).keys()], r)) { if (left <= clues) break; const v = g[i]; g[i] = 0; if (solve(g, 2).n > 1) g[i] = v; else left--; } return { g, full }; }
  function sudoku() {
    const LV = [[40, "Facile", "Easy"], [32, "Moyen", "Medium"], [26, "Difficile", "Hard"]]; let lv = get("sudlv", 0), sel = -1; if (!LV[lv]) lv = 0;
    const start = () => {
      const key = `sud${lv}`, day = dayNo(), { g, full } = makeSudoku(day * 10 + lv, LV[lv][0]); let s = get(key, null); if (!s || s.day !== day) s = { day, v: g.slice(), t0: Date.now() };
      const bad = (i) => s.v[i] && s.v.some((x, k) => k !== i && x === s.v[i] && (k % 9 === i % 9 || Math.floor(k / 9) === Math.floor(i / 9) || (Math.floor(k / 27) === Math.floor(i / 27) && Math.floor((k % 9) / 3) === Math.floor((i % 9) / 3))));
      const draw = () => {
        const win = s.v.every((x, i) => x === full[i]);
        root.innerHTML = `${back()}<h2>🔢 ${e(t("Sudoku du jour", "Today's sudoku"))}</h2><div class="filters">${LV.map((l, i) => `<button type="button" class="chip ${i === lv ? "is-active" : ""}" data-lv="${i}">${e(l[fr ? 1 : 2])}</button>`).join("")}</div>
          ${win ? `<p class="notice">🎉 ${e(t("Bravo, grille réussie !", "Well done, solved!"))} ${s.end ? `⏱️ ${Math.max(1, Math.round((s.end - s.t0) / 6e4))} min` : ""} <button type="button" class="btn btn-sm" id="dfS">📤 ${e(t("Partager", "Share"))}</button></p>` : ""}
          <div class="su">${s.v.map((v, i) => `<button type="button" data-i="${i}" class="${g[i] ? "is-fix" : ""} ${i === sel ? "is-sel" : ""} ${sel >= 0 && v && v === s.v[sel] && i !== sel ? "is-same" : ""} ${bad(i) ? "is-bad" : ""}" aria-label="${e(t("Ligne", "Row"))} ${Math.floor(i / 9) + 1}, ${e(t("colonne", "column"))} ${(i % 9) + 1}${v ? `, ${v}` : ""}">${v || ""}</button>`).join("")}</div>
          <div class="su-n">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" class="btn" data-n="${n}">${n}</button>`).join("")}<button type="button" class="btn" data-n="0" aria-label="${e(t("Effacer", "Erase"))}">⌫</button></div><div class="btn-row"><button type="button" class="btn btn-sm" id="suH">💡 ${e(t("Un indice", "A hint"))}</button><button type="button" class="btn btn-sm" id="suR">↺ ${e(t("Recommencer", "Start over"))}</button></div>`;
        const put = (i, n) => { if (i < 0 || g[i] || win) return; s.v[i] = n; if (s.v.every((x, k) => x === full[k])) { s.end = Date.now(); done("sudoku"); } set(key, s); draw(); };
        root.querySelectorAll("[data-i]").forEach((b) => b.onclick = () => { sel = +b.dataset.i; draw(); }); root.querySelectorAll("[data-n]").forEach((b) => b.onclick = () => put(sel, +b.dataset.n));
        root.querySelectorAll("[data-lv]").forEach((b) => b.onclick = () => { lv = +b.dataset.lv; set("sudlv", lv); sel = -1; start(); });
        c.$("#suH").onclick = () => { const L = s.v.map((x, i) => (x !== full[i] ? i : -1)).filter((i) => i >= 0 && !g[i]); if (!L.length) return; const i = L.includes(sel) ? sel : L[Math.floor(Math.random() * L.length)]; sel = i; put(i, full[i]); };
        c.$("#suR").onclick = () => { if (confirm(t("Effacer tes chiffres ?", "Erase your numbers?"))) { s = { day, v: g.slice(), t0: Date.now() }; set(key, s); draw(); } };
        const sh = c.$("#dfS"); if (sh) sh.onclick = () => share(t(`J'ai réussi le sudoku LEONE du jour (${LV[lv][1].toLowerCase()}) ! À toi 👇`, `I solved today's LEONE sudoku (${LV[lv][2].toLowerCase()})! Your turn 👇`));
        root.onkeydown = (ev) => { if (/^[1-9]$/.test(ev.key)) put(sel, +ev.key); else if (ev.key === "Backspace" || ev.key === "Delete") put(sel, 0); else { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }[ev.key]; if (d && sel >= 0) { ev.preventDefault(); sel = (sel + d + 81) % 81; draw(); } else return; } const b = root.querySelector(`[data-i="${sel}"]`); if (b) b.focus(); };
      }; draw();
    }; start();
  }

  /* ---------- ✏️ mots croisés ---------- */
  const N = 11;
  function makeCross(seed, bank) {
    let best = null;
    for (let tr = 0; tr < 12; tr++) {
      const r = rng(seed * 31 + tr), W = shuf(bank, r).filter((w) => w[0].length <= N), g = {}, put = [], at = (x, y) => g[y * 100 + x];
      const fits = (w, x, y, v) => { const n = w.length, dx = v ? 0 : 1, dy = v ? 1 : 0; if (x < 0 || y < 0 || x + dx * (n - 1) >= N || y + dy * (n - 1) >= N) return -1; if (at(x - dx, y - dy) || at(x + dx * n, y + dy * n)) return -1; let k = 0; for (let i = 0; i < n; i++) { const X = x + dx * i, Y = y + dy * i, l = at(X, Y); if (l) { if (l !== w[i]) return -1; k++; } else if (at(X + dy, Y + dx) || at(X - dy, Y - dx)) return -1; } return k === n ? -1 : k; };
      const place = (w, cl, x, y, v) => { for (let i = 0; i < w.length; i++) g[(y + (v ? i : 0)) * 100 + x + (v ? 0 : i)] = w[i]; put.push({ w, cl, x, y, v }); };
      const f = W.find((w) => w[0].length >= 7); place(f[0], f[1], Math.floor((N - f[0].length) / 2), 5, false);
      for (let pass = 0; pass < 2; pass++) for (const [w, cl] of W) { if (put.length >= 16) break; if (put.some((p) => p.w === w)) continue; let b = null; for (let v = 0; v < 2; v++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = fits(w, x, y, v); if (k > 0) { const s = k * 10 + w.length + r(); if (!b || s > b.s) b = { s, x, y, v }; } } if (b) place(w, cl, b.x, b.y, Boolean(b.v)); }
      if (!best || put.length > best.put.length) best = { g, put };
    }
    const xs = best.put.map((p) => p.x), ys = best.put.map((p) => p.y), mx = Math.min(...xs), my = Math.min(...ys); let num = 0; const nums = {}, cells = {};
    Object.entries(best.g).forEach(([k, l]) => { cells[(Math.floor(k / 100) - my) * 100 + (k % 100) - mx] = l; });
    best.put.forEach((p) => { p.x -= mx; p.y -= my; }); best.put.sort((a, b) => a.y - b.y || a.x - b.x).forEach((p) => { const k = p.y * 100 + p.x; if (!nums[k]) nums[k] = ++num; p.n = nums[k]; });
    const ks = Object.keys(cells).map(Number); return { cells, nums, put: best.put, w: Math.max(...ks.map((k) => k % 100)) + 1, h: Math.max(...ks.map((k) => Math.floor(k / 100))) + 1 };
  }
  function cross() {
    const wk = weekNo(), L = fr ? "fr" : "en", X = makeCross(wk + (fr ? 0 : 5000), D[L].split("\n").map((l) => l.split("|"))), key = `mots${L}`; let s = get(key, null); if (!s || s.wk !== wk) s = { wk, v: {} };
    const cellsOf = (p) => [...p.w].map((_, i) => (p.y + (p.v ? i : 0)) * 100 + p.x + (p.v ? 0 : i)); let cur = X.put[0];
    const clue = (p) => `<li><button type="button" class="mc-c" data-p="${X.put.indexOf(p)}"><b>${p.n}.</b> ${e(p.cl)} <small>(${p.w.length})</small></button></li>`;
    root.innerHTML = `${back()}<h2>✏️ ${e(t("Mots croisés de la semaine", "This week's crossword"))}</h2><p class="card-meta">${e(t("La même grille pour toute la résidence. Nouvelle grille chaque lundi. Sans accents.", "The same grid for the whole residence. A new one every Monday."))}</p><p id="mcW"></p><p class="mc-now" id="mcN" aria-live="polite"></p>
      <div class="mc" style="--w:${X.w}">${Array.from({ length: X.w * X.h }, (_, i) => { const k = Math.floor(i / X.w) * 100 + (i % X.w); return X.cells[k] ? `<label class="mc-x">${X.nums[k] ? `<small>${X.nums[k]}</small>` : ""}<input data-k="${k}" maxlength="2" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" inputmode="text" value="${e(s.v[k] || "")}" aria-label="${Math.floor(k / 100) + 1}-${(k % 100) + 1}"></label>` : "<i></i>"; }).join("")}</div>
      <div class="btn-row"><button type="button" class="btn btn-primary" id="mcV">✅ ${e(t("Vérifier", "Check"))}</button><button type="button" class="btn" id="mcL">💡 ${e(t("Une lettre", "A letter"))}</button></div>
      <div class="mc-l"><div><h3>→ ${e(t("Horizontal", "Across"))}</h3><ul>${X.put.filter((p) => !p.v).map(clue).join("")}</ul></div><div><h3>↓ ${e(t("Vertical", "Down"))}</h3><ul>${X.put.filter((p) => p.v).map(clue).join("")}</ul></div></div>`;
    const inp = (k) => root.querySelector(`[data-k="${k}"]`), all = [...root.querySelectorAll("[data-k]")];
    const mark = () => { const L2 = cellsOf(cur); all.forEach((i) => i.parentNode.classList.toggle("is-on", L2.includes(+i.dataset.k))); c.$("#mcN").innerHTML = `<b>${cur.n} ${cur.v ? "↓" : "→"}</b> ${e(cur.cl)} (${cur.w.length})`; };
    const win = () => { const ok = all.every((i) => i.value === X.cells[i.dataset.k]); if (ok) { done("mots"); s.ok = 1; set(key, s); c.$("#mcW").innerHTML = `<span class="notice">🎉 ${e(t("Grille terminée, bravo !", "Finished, well done!"))}</span>`; } return ok; };
    const at = (k) => X.put.filter((p) => cellsOf(p).includes(k));
    all.forEach((i) => {
      const k = +i.dataset.k; let was = false;
      i.onpointerdown = () => { was = document.activeElement === i; };
      i.onclick = () => { const o = at(k); if (was && o.length > 1) cur = o.find((p) => p !== cur) || cur; else if (!o.includes(cur)) cur = o[0]; mark(); i.select(); };
      i.onfocus = () => { if (!at(k).includes(cur)) { cur = at(k)[0]; mark(); } };
      i.oninput = () => { i.value = norm(i.value).toUpperCase().slice(-1); i.parentNode.classList.remove("is-no"); s.v[k] = i.value; set(key, s); if (i.value) { const L2 = cellsOf(cur), n = L2[L2.indexOf(k) + 1]; if (n != null) inp(n).focus(); } win(); };
      i.onkeydown = (ev) => { const L2 = cellsOf(cur), q = L2.indexOf(k); if (ev.key === "Backspace" && !i.value && q > 0) { ev.preventDefault(); inp(L2[q - 1]).focus(); } const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -100, ArrowDown: 100 }[ev.key], n = d && inp(k + d); if (n) { ev.preventDefault(); n.focus(); } };
    });
    root.querySelectorAll("[data-p]").forEach((b) => b.onclick = () => { cur = X.put[+b.dataset.p]; mark(); const i = cellsOf(cur).map(inp).find((x) => !x.value) || inp(cellsOf(cur)[0]); i.focus(); i.scrollIntoView({ block: "center", behavior: "smooth" }); });
    c.$("#mcV").onclick = () => { let bad = 0; all.forEach((i) => { const no = i.value && i.value !== X.cells[i.dataset.k]; i.parentNode.classList.toggle("is-no", Boolean(no)); if (no) bad++; }); if (!win()) c.toast(bad ? t(`${bad} lettre(s) à revoir`, `${bad} letter(s) to fix`) : t("Aucune erreur pour l'instant ✓", "No mistakes so far ✓")); };
    c.$("#mcL").onclick = () => { const k = cellsOf(cur).find((x) => inp(x).value !== X.cells[x]); if (k == null) return; inp(k).value = s.v[k] = X.cells[k]; set(key, s); win(); }; mark(); win();
  }

  /* ---------- 🌍 pays ---------- */
  const flag = (cc) => String.fromCodePoint(...[...cc].map((x) => 127397 + x.charCodeAt(0)));
  function countries() { let dn = null; try { dn = new Intl.DisplayNames([fr ? "fr" : "en"], { type: "region" }); } catch (x) { /* vieux navigateur */ } return D.pays.split("\n").map((l) => { const [cc, cf, ce, la, lo] = l.split("|"); return { cc, cap: fr ? cf : ce, la: +la, lo: +lo, name: dn ? dn.of(cc) : cc }; }).sort((a, b) => a.name.localeCompare(b.name)); }
  const far = (a, b) => { const r = Math.PI / 180, h = Math.sin((b.la - a.la) * r / 2) ** 2 + Math.cos(a.la * r) * Math.cos(b.la * r) * Math.sin((b.lo - a.lo) * r / 2) ** 2; return Math.round(12742 * Math.asin(Math.sqrt(h)) / 10) * 10; };
  const dir = (a, b) => { const r = Math.PI / 180, y = Math.sin((b.lo - a.lo) * r) * Math.cos(b.la * r), x = Math.cos(a.la * r) * Math.sin(b.la * r) - Math.sin(a.la * r) * Math.cos(b.la * r) * Math.cos((b.lo - a.lo) * r); return ["⬆️", "↗️", "➡️", "↘️", "⬇️", "↙️", "⬅️", "↖️"][Math.round(((Math.atan2(y, x) / r + 360) % 360) / 45) % 8]; };
  function geo() {
    const P2 = countries(), day = dayNo(), base = D.pays.split("\n").map((l) => l.slice(0, 2)), tgt = P2.find((p) => p.cc === shuf(base, rng(Math.floor(day / base.length) + 77))[day % base.length]); let s = get("pays", null); if (!s || s.day !== day) s = { day, g: [] };
    let q = null, ok = 0, tot = 0; const newQ = () => { const o = shuf(P2, Math.random).slice(0, 4), a = o[Math.floor(Math.random() * 4)]; q = { o, a, k: Math.random() < .5 }; };
    const draw = () => {
      const win = s.g.includes(tgt.cc), over = win || s.g.length >= 6, hints = [t(`Sa capitale commence par « ${tgt.cap[0]} »`, `Its capital starts with “${tgt.cap[0]}”`), t(`Son nom a ${norm(tgt.name).length} lettres`, `Its name has ${norm(tgt.name).length} letters`)].slice(0, Math.max(0, s.g.length - 2));
      root.innerHTML = `${back()}<h2>🌍 ${e(t("Pays mystère du jour", "Today's mystery country"))}</h2><p class="card-meta">${e(t("6 essais. Après chaque essai : la distance entre les capitales et la direction à suivre.", "6 guesses. After each one: the distance between capitals and the direction to go."))}</p>
        <ul class="vv-list">${s.g.map((cc) => { const p = P2.find((x) => x.cc === cc); return `<li><span aria-hidden="true">${flag(cc)}</span><div><strong>${e(p.name)}</strong></div><b>${cc === tgt.cc ? "🎯" : `${far(p, tgt).toLocaleString(c.locale())} km ${dir(p, tgt)}`}</b></li>`; }).join("")}</ul>
        ${over ? `<p class="notice">${win ? "🎉" : "🏁"} ${flag(tgt.cc)} <b>${e(tgt.name)}</b>, ${e(t("capitale", "capital"))} ${e(tgt.cap)}. <button type="button" class="btn btn-sm" id="gS">📤 ${e(t("Partager", "Share"))}</button></p>` : `${hints.map((h) => `<p>💡 ${e(h)}</p>`).join("")}<form class="row" id="gF"><div class="field"><label for="gI">${e(t("Ton essai", "Your guess"))} ${s.g.length + 1}/6</label><input type="text" id="gI" list="gL" autocomplete="off"><datalist id="gL">${P2.map((p) => `<option value="${e(p.name)}">`).join("")}</datalist></div><button class="btn btn-primary" type="submit">${e(t("Valider", "Guess"))}</button></form>`}
        <h2>🏳️ ${e(t("Entraînement", "Practice"))} <small class="card-meta">${ok} / ${tot}</small></h2><div class="panel"><p class="gt-x">${q.k ? `${e(t("Quel pays a pour capitale", "Which country has the capital"))} ${e(q.a.cap)} ?` : `${e(t("Quelle est la capitale de ce pays :", "What is the capital of this country:"))} ${flag(q.a.cc)} ${e(q.a.name)} ?`}</p><div class="sl-pick">${q.o.map((o) => `<button type="button" class="btn" data-o="${o.cc}">${e(q.k ? o.name : o.cap)}</button>`).join("")}</div></div>`;
      const f = c.$("#gF"); if (f) f.onsubmit = (ev) => { ev.preventDefault(); const p = P2.find((x) => norm(x.name) === norm(c.$("#gI").value)); if (!p) return c.toast(t("Choisis un pays de la liste.", "Pick a country from the list.")); if (s.g.includes(p.cc)) return c.toast(t("Déjà essayé !", "Already tried!")); s.g.push(p.cc); if (p.cc === tgt.cc) done("pays"); set("pays", s); draw(); const i = c.$("#gI"); if (i) i.focus(); };
      const sh = c.$("#gS"); if (sh) sh.onclick = () => share(`🌍 ${t("Pays mystère LEONE", "LEONE mystery country")} ${win ? s.g.length : "X"}/6\n${s.g.map((cc) => { const d = far(P2.find((x) => x.cc === cc), tgt); return cc === tgt.cc ? "🟩" : d < 1500 ? "🟨" : d < 5000 ? "🟧" : "🟥"; }).join("")}`);
      root.querySelectorAll("[data-o]").forEach((b) => b.onclick = () => { tot++; const good = b.dataset.o === q.a.cc; if (good) ok++; root.querySelectorAll("[data-o]").forEach((x) => { x.disabled = true; if (x.dataset.o === q.a.cc) x.classList.add("btn-primary"); }); b.textContent = `${good ? "✅" : "❌"} ${b.textContent}`; setTimeout(() => { if (!b.isConnected) return; newQ(); draw(); }, 1100); });
    }; newQ(); draw();
  }

  /* ---------- 🃏 memory ---------- */
  async function memory() {
    root.innerHTML = `${back()}<p class="card-meta">⏳</p>`; let ph = [];
    try { const ev = (await Store.listEvents()).filter((x) => new Date(x.start) < new Date()).slice(-6); ph = (await Promise.all(ev.map((x) => Store.listPhotos(x.id).catch(() => [])))).flat().map((p) => Store.uploadUrl(p.path)).filter(Boolean); } catch (x) { /* sans photos */ }
    const EMO = ["🍿", "🎬", "🧺", "🛗", "🍕", "🎲", "🐺", "🎤", "🏓", "🎅"], n = 8;
    const start = () => {
      const set8 = [...shuf([...new Set(ph)], Math.random), ...shuf(EMO, Math.random)].slice(0, n), cards = shuf([...set8, ...set8], Math.random); let open = [], found = new Set(), moves = 0, lock = false;
      root.innerHTML = `${back()}<h2>🃏 Memory</h2><p class="card-meta">${e(ph.length ? t("Avec les photos de la galerie.", "With photos from the gallery.") : t("Dès qu'il y aura des photos dans la galerie, elles apparaîtront ici.", "As soon as the gallery has photos, they'll show up here."))}</p><p id="meM" class="sl-say" aria-live="polite">0</p>
        <div class="me">${cards.map((_, i) => `<button type="button" data-m="${i}" aria-label="${e(t("Carte", "Card"))} ${i + 1}"><span>🦁</span></button>`).join("")}</div><div class="btn-row sl-mid"><button type="button" class="btn" id="meR">🔁 ${e(t("Nouvelle partie", "New game"))}</button></div>`;
      const B = [...root.querySelectorAll("[data-m]")], face = (i, on) => { B[i].classList.toggle("is-up", on); B[i].innerHTML = !on ? "<span>🦁</span>" : /^(https?:|data:|blob:)/.test(cards[i]) ? `<img src="${e(cards[i])}" alt="">` : `<span>${cards[i]}</span>`; }, info = () => { const best = get("memo", 0); c.$("#meM").textContent = `${moves} ${t("coups", "moves")}${best ? ` · ${t("record", "best")} ${best}` : ""}`; }; info();
      B.forEach((b, i) => b.onclick = () => {
        if (lock || open.includes(i) || found.has(i)) return; face(i, true); open.push(i); if (open.length < 2) return; moves++; const [a, z] = open;
        if (cards[a] === cards[z]) { found.add(a); found.add(z); open = []; if (found.size === cards.length) { const best = get("memo", 0); if (!best || moves < best) set("memo", moves); done("memory"); c.toast(t(`Bravo ! ${moves} coups`, `Well done! ${moves} moves`)); } } else { lock = true; setTimeout(() => { if (!B[a].isConnected) return; face(a, false); face(z, false); open = []; lock = false; }, 850); } info();
      }); c.$("#meR").onclick = start;
    }; start();
  }

  /* ---------- accueil ---------- */
  function home() {
    const day = dayNo(), J = D.jour.split("\n").map((l) => l.split("|")), j = J[(day * 7) % J.length], days = get("jours", []), has = days.includes(day); let streak = 0; for (let k = has ? day : day - 1; days.includes(k); k--) streak++;
    const G = [["sudoku", "🔢", t("Sudoku du jour", "Today's sudoku"), t("3 niveaux", "3 levels")], ["mots", "✏️", t("Mots croisés", "Crossword"), t("Nouvelle grille chaque lundi", "A new grid every Monday")], ["pays", "🌍", t("Pays mystère", "Mystery country"), t("6 essais, et un quiz des capitales", "6 guesses, plus a capitals quiz")], ["memory", "🃏", "Memory", t("Avec les photos de la résidence", "With the residence's photos")]];
    root.innerHTML = `<div class="panel df-j"><p class="card-meta">${e(t("Défi du jour", "Today's challenge"))}</p><h2>${j[0]} ${e(j[fr ? 1 : 2])}</h2><button type="button" class="btn ${has ? "" : "btn-primary"}" id="dfOk" aria-pressed="${has}">${has ? "✅ " + e(t("Fait !", "Done!")) : e(t("C'est fait", "I did it"))}</button><p>🔥 ${streak} ${e(t(streak > 1 ? "jours d'affilée" : "jour d'affilée", streak === 1 ? "day in a row" : "days in a row"))}</p>
      <p class="df-w" aria-hidden="true">${[6, 5, 4, 3, 2, 1, 0].map((k) => `<span class="${days.includes(day - k) ? "is-on" : ""}">${e(new Date(Date.now() - k * 864e5).toLocaleDateString(c.locale(), { weekday: "narrow" }))}</span>`).join("")}</p></div>
      <div class="hub-grid is-list">${G.map((g) => `<a class="hub-tile" href="#/defis/${g[0]}"><span class="hub-ico" aria-hidden="true">${g[1]}</span><span class="hub-txt"><strong>${e(g[2])} ${isDone(g[0]) ? "✅" : ""}</strong><small>${e(g[3])}</small></span></a>`).join("")}<a class="hub-tile" href="boite/mot-du-jour.html"><span class="hub-ico" aria-hidden="true">🟩</span><span class="hub-txt"><strong>${e(t("Mot du jour", "Word of the day"))}</strong><small>${e(t("5 lettres, 6 essais", "5 letters, 6 tries (French)"))}</small></span></a></div>`;
    c.$("#dfOk").onclick = () => { set("jours", (has ? days.filter((x) => x !== day) : [...days, day]).slice(-400)); home(); };
  }
  function render(ctx, sub) {
    c = ctx; fr = isFr(c); e = c.esc; t = (a, b) => (fr ? a : b); root = c.$("#dfRoot"); root.onkeydown = null;
    c.$("#dfTitle").textContent = t("Défis du jour", "Daily challenges"); c.$("#dfLead").textContent = sub ? "" : t("Les mêmes grilles pour toute la résidence : compare avec tes voisins.", "The same puzzles for the whole residence: compare with your neighbours.");
    return ({ sudoku, mots: cross, pays: geo, memory }[sub] || home)();
  }
  window.LEONE_DEFIS = { render, _t: { makeSudoku, solve, makeCross, far, dir } };
})();
