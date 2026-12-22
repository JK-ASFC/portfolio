/* LEONE — ✏️ ardoise partagée : dessin au doigt en traits (léger : quelques Ko), utilisée par le Dessin téléphone et les dessins de la TV.
   Un dessin = { s: [[couleur, épaisseur, [x, y, x, y…]]] }, x de 0 à 999, y de 0 à 749. svg() ne ressort QUE des nombres : sans danger. */
(function () {
  "use strict";
  const COLORS = ["#14123a", "#e5383b", "#ff8c2b", "#ffc93c", "#2fa84f", "#2f8df5", "#8b5cf6", "#ff6fb1", "#8a5a33", "#9aa0ad", "#ffffff"], SIZES = [6, 14, 34];
  const num = (v, max) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)));
  const clean = (d) => ({ s: (d && Array.isArray(d.s) ? d.s : []).slice(0, 600).filter((x) => Array.isArray(x) && Array.isArray(x[2]) && x[2].length > 1)
    .map((x) => [num(x[0], COLORS.length - 1), num(x[1], SIZES.length - 1), x[2].slice(0, 4000).map((v, i) => num(v, i % 2 ? 749 : 999))]) });
  const path = (p) => { let o = `M${p[0]} ${p[1]}`; if (p.length < 4) return o + "h.1"; for (let i = 2; i + 1 < p.length; i += 2) o += `L${p[i]} ${p[i + 1]}`; return o; };
  function svg(d, label) {
    const t = String(label || "").replace(/[&<>"']/g, "");
    return `<svg class="dw-svg" viewBox="0 0 1000 750" role="img" aria-label="${t || "Dessin"}"><rect width="1000" height="750" fill="#fff"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">${clean(d).s.map(([c, w, p]) =>
      `<path stroke="${COLORS[c]}" stroke-width="${SIZES[w]}" d="${path(p)}"/>`).join("")}</g></svg>`;
  }
  /** Ardoise dans `box` : renvoie { data(), empty(), clear() } */
  function pad(box, fr, start) {
    let S = clean(start).s, col = 0, size = 1, cur = null;
    box.innerHTML = `<div class="dw"><canvas width="1000" height="750" aria-label="${fr ? "Zone de dessin" : "Drawing area"}"></canvas>
      <div class="dw-tools"><div class="dw-cols">${COLORS.map((c, i) => `<button type="button" data-c="${i}" class="${i ? "" : "is-on"}" style="background:${c}" aria-label="${i === 10 ? (fr ? "Gomme" : "Eraser") : (fr ? "Couleur " : "Colour ") + (i + 1)}">${i === 10 ? "🧽" : ""}</button>`).join("")}</div>
      <div class="dw-acts">${SIZES.map((w, i) => `<button type="button" data-w="${i}" class="${i === 1 ? "is-on" : ""}" aria-label="${(fr ? "Épaisseur " : "Thickness ") + (i + 1)}"><i style="width:${6 + i * 7}px;height:${6 + i * 7}px"></i></button>`).join("")}
      <button type="button" data-a="undo" aria-label="${fr ? "Annuler" : "Undo"}">↩️</button><button type="button" data-a="clear" aria-label="${fr ? "Tout effacer" : "Clear all"}">🗑️</button></div></div></div>`;
    const cv = box.querySelector("canvas"), g = cv.getContext("2d");
    g.lineCap = g.lineJoin = "round";
    const stroke = ([c, w, p], from) => { g.strokeStyle = COLORS[c]; g.lineWidth = SIZES[w]; g.beginPath(); const i0 = Math.max(0, (from || 2) - 2); g.moveTo(p[i0], p[i0 + 1]); if (p.length < 4) g.lineTo(p[0] + .1, p[1]); for (let i = i0 + 2; i + 1 < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
    const redraw = () => { g.fillStyle = "#fff"; g.fillRect(0, 0, 1000, 750); S.forEach((x) => stroke(x)); };
    const at = (e) => { const r = cv.getBoundingClientRect(); return [num((e.clientX - r.left) / r.width * 1000, 999), num((e.clientY - r.top) / r.height * 750, 749)]; };
    const size0 = () => S.reduce((n, x) => n + x[2].length, 0);
    cv.onpointerdown = (e) => { if (size0() > 10000) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); cur = [col, size, at(e)]; S.push(cur); stroke(cur); };
    cv.onpointermove = (e) => {
      if (!cur) return; e.preventDefault();
      const [x, y] = at(e), p = cur[2], n = p.length; if (Math.hypot(x - p[n - 2], y - p[n - 1]) < 6) return;
      p.push(x, y); stroke(cur, n);
    };
    cv.onpointerup = cv.onpointercancel = () => { cur = null; };
    box.querySelector(".dw-tools").onclick = (e) => {
      const b = e.target.closest("button"); if (!b) return;
      const only = (k) => box.querySelectorAll(`[data-${k}]`).forEach((x) => x.classList.toggle("is-on", x === b));
      if (b.dataset.c) { col = +b.dataset.c; only("c"); } else if (b.dataset.w) { size = +b.dataset.w; only("w"); }
      else { if (b.dataset.a === "undo") S.pop(); else S = []; redraw(); }
    };
    redraw();
    return { data: () => clean({ s: S }), empty: () => !S.length, clear: () => { S = []; redraw(); } };
  }
  window.LEONE_DRAW = { pad, svg, clean };
})();
