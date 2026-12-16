/* LEONE — thème de Noël (site + écran TV).
   Actif automatiquement du 1er au 26 décembre inclus (heure de Paris), puis il disparaît tout seul.
   Neige animée en fond, sapins lumineux de part et d'autre du soleil, guirlande, bonnet sur le logo.
   Réglage : LEONE_CONFIG.christmas = "auto" (défaut) | "on" | "off".
   Aperçu à n'importe quelle date : ajouter ?noel=1 à l'adresse (ou ?noel=0 pour le couper).
   Respecte « réduire les animations » : neige et clignotements à l'arrêt. */
(function () {
  "use strict";
  const FROM = 1, TO = 26; // jours de décembre
  const TV = document.body.classList.contains("tv");
  const REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function parisDay() {
    try {
      const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", month: "numeric", day: "numeric" }).formatToParts(new Date());
      const get = (t) => Number((parts.find((p) => p.type === t) || {}).value);
      return { month: get("month"), day: get("day") };
    } catch (e) { const d = new Date(); return { month: d.getMonth() + 1, day: d.getDate() }; }
  }
  function wanted() {
    const q = new URLSearchParams(location.search).get("noel");
    if (q === "1") return true;
    if (q === "0") return false;
    if (window.LEONE_DOOM && window.LEONE_DOOM.isOn()) return false; // pendant le thème ou le grand final Doomsday
    const mode = String((window.LEONE_CONFIG || {}).christmas || "auto");
    if (mode === "on") return true;
    if (mode === "off") return false;
    const { month, day } = parisDay();
    return month === 12 && day >= FROM && day <= TO;
  }

  /* ---------- Sapin (SVG, lumières animées en CSS) ---------- */
  let treeN = 0;
  function treeSVG(cls) {
    const id = "xg" + (++treeN);
    const lights = [
      [50, 34, "a"], [42, 46, "b"], [60, 50, "c"], [34, 64, "d"], [52, 66, "a"], [68, 70, "b"],
      [28, 84, "c"], [44, 86, "d"], [62, 88, "a"], [76, 90, "c"], [38, 104, "b"], [56, 106, "d"], [72, 108, "a"], [24, 108, "b"]
    ];
    return `<svg class="xmas-tree ${cls}" viewBox="0 0 100 140" aria-hidden="true" focusable="false">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2fbf8f"/><stop offset="1" stop-color="#0d5c4a"/></linearGradient></defs>
      <rect x="44" y="116" width="12" height="16" rx="2" fill="#7a4a2a"/>
      <path d="M50 14 L74 50 L62 50 L84 82 L70 82 L94 118 L6 118 L30 82 L16 82 L38 50 L26 50 Z" fill="url(#${id})" stroke="#9ff5d6" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M34 60 Q52 68 66 56 M26 92 Q50 102 76 88" fill="none" stroke="#ffd23f" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>
      ${lights.map(([x, y, k]) => `<circle class="xl xl-${k}" cx="${x}" cy="${y}" r="3.2"/>`).join("")}
      <path class="xmas-star" d="M50 2 L53.5 10.5 L62.5 11 L55.5 16.5 L58 25 L50 20 L42 25 L44.5 16.5 L37.5 11 L46.5 10.5 Z"/>
    </svg>`;
  }
  const HAT = `<svg class="xmas-hat" viewBox="0 0 40 30" aria-hidden="true" focusable="false">
      <path d="M4 24 Q14 4 30 6 Q36 7 37 14 Q30 10 26 14 L34 24 Z" fill="#e8283c" stroke="#14123a" stroke-width="1.5" stroke-linejoin="round"/>
      <rect x="2" y="21" width="34" height="7" rx="3.5" fill="#fff" stroke="#14123a" stroke-width="1.5"/>
      <circle cx="37" cy="15" r="3.6" fill="#fff" stroke="#14123a" stroke-width="1.5"/>
    </svg>`;
  function garland(n) {
    return `<div class="xmas-garland" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="xb-${i % 4}"></i>`).join("")}</div>`;
  }

  /* ---------- Neige (canvas) ---------- */
  function snow(host, opts) {
    const cv = document.createElement("canvas");
    cv.className = "xmas-snow";
    cv.setAttribute("aria-hidden", "true");
    host.appendChild(cv);
    const ctx = cv.getContext("2d");
    let W = 0, H = 0, flakes = [], raf = 0, last = 0;
    function size() {
      const dpr = opts.fixedSize ? 1 : Math.min(2, window.devicePixelRatio || 1);
      W = opts.fixedSize ? opts.fixedSize[0] : window.innerWidth;
      H = opts.fixedSize ? opts.fixedSize[1] : window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      if (!opts.fixedSize) { cv.style.width = W + "px"; cv.style.height = H + "px"; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = opts.count(W);
      while (flakes.length < count) flakes.push(make(true));
      flakes.length = count;
    }
    function make(anywhere) {
      const r = 1 + Math.random() * (opts.maxR - 1);
      return { x: Math.random() * W, y: anywhere ? Math.random() * H : -10, r, vy: 18 + r * 14 + Math.random() * 12,
               sway: 10 + Math.random() * 25, phase: Math.random() * 6.28, a: .55 + Math.random() * .4 };
    }
    function draw(dt) {
      ctx.clearRect(0, 0, W, H);
      for (const f of flakes) {
        if (dt) { f.y += f.vy * dt; f.phase += dt * .9; if (f.y > H + 10) Object.assign(f, make(false)); }
        const x = f.x + Math.sin(f.phase) * f.sway;
        ctx.beginPath();
        ctx.arc(x, f.y, f.r, 0, 6.2832);
        ctx.fillStyle = `rgba(255,255,255,${f.a})`;
        ctx.fill();
        if (opts.outline) { ctx.lineWidth = .8; ctx.strokeStyle = "rgba(90,110,170,.35)"; ctx.stroke(); }
      }
    }
    function loop(t) {
      raf = requestAnimationFrame(loop);
      const dt = last ? Math.min(.05, (t - last) / 1000) : 0;
      if (opts.fps && last && t - last < 1000 / opts.fps) return;
      last = t;
      draw(dt);
    }
    size();
    if (REDUCED) { draw(0); } else { raf = requestAnimationFrame(loop); }
    const onResize = () => { size(); if (REDUCED) draw(0); };
    if (!opts.fixedSize) window.addEventListener("resize", onResize);
    const onVis = () => { if (REDUCED) return; if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!raf) { last = 0; raf = requestAnimationFrame(loop); } };
    document.addEventListener("visibilitychange", onVis);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", onResize); document.removeEventListener("visibilitychange", onVis); cv.remove(); };
  }

  /* ---------- Mise en place / retrait ---------- */
  let cleanup = null;
  function enable() {
    if (cleanup) return;
    const root = document.documentElement;
    root.classList.add("xmas");
    if (REDUCED) root.classList.add("xmas-still");
    const added = [];
    const put = (parent, html, where = "beforeend") => {
      if (!parent) return;
      parent.insertAdjacentHTML(where, html);
      added.push(where === "afterbegin" ? parent.firstElementChild : parent.lastElementChild);
    };
    let stopSnow;
    if (TV) {
      const stage = document.getElementById("stage");
      const sky = stage && stage.querySelector(".tv-sky");
      put(sky, treeSVG("xmas-tree-l") + treeSVG("xmas-tree-r"));
      added.push(...[...(sky ? sky.querySelectorAll(".xmas-tree") : [])]);
      put(stage && stage.querySelector(".tv-top"), garland(46));
      put(stage && stage.querySelector(".tv-logo"), HAT, "afterbegin");
      if (stage) stopSnow = snow(stage, { fixedSize: [1920, 1080], count: () => 140, maxR: 4.5, fps: 30 });
    } else {
      const sky = document.querySelector(".hero .hero-sky");
      put(sky, treeSVG("xmas-tree-l") + treeSVG("xmas-tree-r"));
      added.push(...[...(sky ? sky.querySelectorAll(".xmas-tree") : [])]);
      put(document.getElementById("topbar"), garland(window.innerWidth < 700 ? 18 : 34));
      put(document.querySelector(".topbar .logo"), HAT, "afterbegin");
      stopSnow = snow(document.body, { count: (w) => (w < 700 ? 38 : 70), maxR: 3.2, outline: true });
    }
    cleanup = () => {
      if (stopSnow) stopSnow();
      added.forEach((el) => el && el.remove());
      root.classList.remove("xmas", "xmas-still");
      cleanup = null;
    };
  }
  function check() { if (wanted()) enable(); else if (cleanup) cleanup(); }
  check();
  // l'écran TV tourne en continu : le thème s'allume et s'éteint tout seul aux bonnes dates
  setInterval(check, 10 * 60 * 1000);
  window.LEONE_XMAS = { isOn: () => Boolean(cleanup), check };
})();
