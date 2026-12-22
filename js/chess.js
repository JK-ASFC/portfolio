/* LEONE — ♟️ règles des échecs : coups légaux, roque, prise en passant, promotion, échec, mat, pat, nulles.
   Position = { b: 64 caractères (a8 → h1, « . » = vide, MAJUSCULES = blancs), w: trait aux blancs, k: droits de roque « KQkq », e: case en passant (-1), h: demi-coups sans prise }. */
(function () {
  "use strict";
  const START = { b: "rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR", w: true, k: "KQkq", e: -1, h: 0 };
  const isW = (p) => p !== "." && p === p.toUpperCase();
  const N = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]], K = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const DIR = { b: K.slice(4), r: K.slice(0, 4), q: K };
  const on = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8;
  function attacked(b, sq, byW) {
    const X = sq % 8, Y = sq >> 3, is = (x, y, set) => { if (!on(x, y)) return false; const p = b[y * 8 + x]; return p !== "." && isW(p) === byW && set.includes(p.toLowerCase()); };
    const d = byW ? 1 : -1; // un pion blanc attaque vers le haut (y décroissant)
    if (is(X - 1, Y + d, "p") || is(X + 1, Y + d, "p")) return true;
    if (N.some(([a, c]) => is(X + a, Y + c, "n")) || K.some(([a, c]) => is(X + a, Y + c, "k"))) return true;
    for (const [i, [a, c]] of K.entries()) { let x = X + a, y = Y + c; while (on(x, y) && b[y * 8 + x] === ".") { x += a; y += c; } if (is(x, y, i < 4 ? "rq" : "bq")) return true; }
    return false;
  }
  const check = (g, w = g.w) => attacked(g.b, g.b.indexOf(w ? "K" : "k"), !w);
  function pseudo(g) {
    const out = [], b = g.b, w = g.w;
    for (let s = 0; s < 64; s++) {
      const p = b[s]; if (p === "." || isW(p) !== w) continue;
      const x = s % 8, y = s >> 3, t = p.toLowerCase(), to = (q, m) => out.push({ f: s, t: q, ...m });
      if (t === "p") {
        const d = w ? -1 : 1, last = w ? 0 : 7, go = (q, m) => { if (q >> 3 === last) ["q", "r", "b", "n"].forEach((pr) => to(q, { ...m, pr })); else to(q, m); };
        const f1 = s + d * 8; if (b[f1] === ".") { go(f1); if (y === (w ? 6 : 1) && b[s + d * 16] === ".") to(s + d * 16, { dbl: true }); }
        [-1, 1].forEach((a) => { if (!on(x + a, y + d)) return; const q = f1 + a; if (b[q] !== "." && isW(b[q]) !== w) go(q); else if (q === g.e) to(q, { ep: true }); });
      } else if (t === "n" || t === "k") {
        (t === "n" ? N : K).forEach(([a, c]) => { if (on(x + a, y + c)) { const q = (y + c) * 8 + x + a; if (b[q] === "." || isW(b[q]) !== w) to(q); } });
        if (t === "k" && s === (w ? 60 : 4) && !attacked(b, s, !w)) {
          if (g.k.includes(w ? "K" : "k") && b[s + 1] === "." && b[s + 2] === "." && !attacked(b, s + 1, !w)) to(s + 2, { cs: true });
          if (g.k.includes(w ? "Q" : "q") && b[s - 1] === "." && b[s - 2] === "." && b[s - 3] === "." && !attacked(b, s - 1, !w)) to(s - 2, { cs: true });
        }
      } else DIR[t].forEach(([a, c]) => { let X = x + a, Y = y + c; while (on(X, Y)) { const q = Y * 8 + X; if (b[q] === ".") to(q); else { if (isW(b[q]) !== w) to(q); break; } X += a; Y += c; } });
    }
    return out;
  }
  function play(g, m) {
    const b = [...g.b], p = b[m.f], w = g.w, cap = b[m.t] !== "." || m.ep;
    b[m.t] = m.pr ? (w ? m.pr.toUpperCase() : m.pr) : p; b[m.f] = ".";
    if (m.ep) b[m.t + (w ? 8 : -8)] = ".";
    if (m.cs) { const r = m.t > m.f; b[r ? m.t - 1 : m.t + 1] = b[r ? m.t + 1 : m.t - 2]; b[r ? m.t + 1 : m.t - 2] = "."; }
    let k = g.k; const lose = { 60: "KQ", 4: "kq", 63: "K", 56: "Q", 7: "k", 0: "q" };
    [m.f, m.t].forEach((s) => [...(lose[s] || "")].forEach((c) => { k = k.replace(c, ""); }));
    return { b: b.join(""), w: !w, k, e: m.dbl ? (m.f + m.t) / 2 : -1, h: cap || p.toLowerCase() === "p" ? 0 : g.h + 1 };
  }
  const moves = (g) => pseudo(g).filter((m) => !check(play(g, m), g.w));
  /** "" (en cours) | "mat" | "pat" | "materiel" | "50" */
  function status(g) {
    if (!moves(g).length) return check(g) ? "mat" : "pat";
    const left = g.b.replace(/[.kK]/g, ""); if (!left || /^[bn]$/i.test(left)) return "materiel";
    return g.h >= 100 ? "50" : "";
  }
  const sq = (s) => "abcdefgh"[s % 8] + (8 - (s >> 3));
  const ok = (g) => Boolean(g && typeof g.b === "string" && /^[.pnbrqkPNBRQK]{64}$/.test(g.b) && g.b.includes("K") && g.b.includes("k") && typeof g.k === "string");
  window.LEONE_CHESS = { START, moves, play, status, check, sq, ok };
})();
