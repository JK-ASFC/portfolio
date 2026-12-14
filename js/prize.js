/* LEONE — 🥚 easter egg : taper « RESIDENCELEONE » dans une barre de recherche du site
   (majuscules, minuscules, espaces ou accents : peu importe) déclenche une explosion
   et annonce qu'on vient de gagner une place de cinéma de son choix. */
(function () {
  "use strict";
  const CODE = "residenceleone";
  const REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clean = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "");
  const isFr = () => { const l = String(document.documentElement.lang || "fr").toLowerCase(); return l.startsWith("fr") || l.startsWith("gcf"); };
  const TX = {
    fr: { title: "Félicitations !", body: "Tu viens de remporter une place de cinéma de ton choix ! 🍿",
      how: "Fais une capture d'écran de ce message et montre-la à l'organisateur pour récupérer ton lot.", ok: "Trop bien ! 🎬", won: "Gagné le" },
    en: { title: "Congratulations!", body: "You've just won a cinema ticket for the film of your choice! 🍿",
      how: "Take a screenshot of this message and show it to the organiser to claim your prize.", ok: "Awesome! 🎬", won: "Won on" }
  };

  const css = `
.lp-layer{position:fixed;inset:0;z-index:2147483000;pointer-events:none;overflow:hidden}
.lp-flash{position:absolute;inset:0;background:radial-gradient(circle at var(--x) var(--y),#fff 0,#ffd23f 18%,#ff5a1f 38%,transparent 70%);animation:lpFlash .9s ease-out forwards}
.lp-boom{position:absolute;left:var(--x);top:var(--y);font-size:120px;transform:translate(-50%,-50%) scale(.2);animation:lpBoom 1s cubic-bezier(.2,1.6,.4,1) forwards}
.lp-ring{position:absolute;left:var(--x);top:var(--y);width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;border:6px solid var(--rc);animation:lpRing 1.1s ease-out forwards}
.lp-bit{position:absolute;left:var(--x);top:var(--y);width:var(--s);height:calc(var(--s)*.6);border-radius:2px;background:var(--c);animation:lpBit var(--d) cubic-bezier(.15,.7,.3,1) forwards}
.lp-emo{position:absolute;left:var(--x);top:var(--y);font-size:var(--s);animation:lpBit var(--d) cubic-bezier(.15,.7,.3,1) forwards}
.lp-shake{animation:lpShake .5s linear}
@keyframes lpFlash{0%{opacity:0}12%{opacity:1}100%{opacity:0}}
@keyframes lpBoom{60%{transform:translate(-50%,-50%) scale(1.6);opacity:1}100%{transform:translate(-50%,-50%) scale(2.4);opacity:0}}
@keyframes lpRing{to{transform:scale(28);opacity:0;border-width:1px}}
@keyframes lpBit{0%{transform:translate(0,0) rotate(0)}100%{transform:translate(var(--tx),var(--ty)) rotate(var(--r));opacity:0}}
@keyframes lpShake{0%,100%{transform:none}20%{transform:translate(-8px,4px)}40%{transform:translate(7px,-5px)}60%{transform:translate(-5px,-3px)}80%{transform:translate(4px,5px)}}
.lp-modal{position:fixed;inset:0;z-index:2147483001;display:grid;place-items:center;padding:16px;background:rgba(20,18,58,.72);animation:lpFade .3s ease-out}
.lp-card{width:min(420px,100%);background:#fffaf0;color:#14123a;border-radius:24px;padding:26px 22px 20px;text-align:center;box-shadow:0 0 0 4px #ffd23f,0 20px 60px rgba(0,0,0,.45);animation:lpPop .5s cubic-bezier(.2,1.6,.4,1)}
.lp-ticket{font-size:64px;line-height:1;display:inline-block;animation:lpWiggle 1.2s ease-in-out infinite}
.lp-card h2{font-family:Audiowide,"Space Grotesk",sans-serif;font-size:30px;margin:10px 0 6px;color:#e63946}
.lp-card p{font-size:18px;font-weight:600;line-height:1.35;margin:0 0 10px}
.lp-card .lp-how{font-size:14px;font-weight:400;opacity:.75}
.lp-card .lp-when{font-family:"Space Mono",monospace;font-size:12px;opacity:.6;margin-bottom:14px}
.lp-card button{font:inherit;font-weight:700;font-size:17px;border:0;border-radius:99px;padding:12px 26px;background:#ff5a1f;color:#fff;cursor:pointer}
@keyframes lpFade{from{opacity:0}}
@keyframes lpPop{from{transform:scale(.6);opacity:0}}
@keyframes lpWiggle{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(8deg) scale(1.08)}}`;

  function addCss() {
    if (document.getElementById("lpCss")) return;
    const s = document.createElement("style"); s.id = "lpCss"; s.textContent = css; document.head.appendChild(s);
  }

  function explode(x, y) {
    const L = document.createElement("div"); L.className = "lp-layer";
    L.style.setProperty("--x", x + "px"); L.style.setProperty("--y", y + "px");
    let html = `<div class="lp-flash"></div><div class="lp-boom">💥</div>`;
    ["#ffd23f", "#ff5a1f", "#e63946", "#7e22ce"].forEach((c, i) => { html += `<div class="lp-ring" style="--rc:${c};animation-delay:${i * 0.09}s"></div>`; });
    const cols = ["#ffd23f", "#ff5a1f", "#e63946", "#25d366", "#3a86ff", "#7e22ce", "#fffaf0"];
    const big = Math.max(window.innerWidth, window.innerHeight);
    for (let i = 0; i < 110; i++) {
      const a = Math.random() * Math.PI * 2, dist = big * (0.25 + Math.random() * 0.6);
      const st = `--tx:${Math.cos(a) * dist}px;--ty:${Math.sin(a) * dist + 120}px;--r:${Math.random() * 900 - 450}deg;--d:${1.1 + Math.random() * 1.1}s`;
      html += i % 9 === 0
        ? `<div class="lp-emo" style="${st};--s:${26 + Math.random() * 18}px">${["🎟️", "🍿", "🎬", "⭐", "🎉"][i % 5]}</div>`
        : `<div class="lp-bit" style="${st};--s:${7 + Math.random() * 9}px;--c:${cols[i % cols.length]}"></div>`;
    }
    L.innerHTML = html;
    document.body.appendChild(L);
    document.body.classList.add("lp-shake");
    setTimeout(() => document.body.classList.remove("lp-shake"), 550);
    setTimeout(() => L.remove(), 2600);
    try { if (navigator.vibrate) navigator.vibrate([60, 40, 120]); } catch (e) { /* ignore */ }
  }

  function showPrize() {
    if (document.querySelector(".lp-modal")) return;
    const t = isFr() ? TX.fr : TX.en;
    const when = new Date().toLocaleString(isFr() ? "fr-FR" : "en-GB", { dateStyle: "long", timeStyle: "short" });
    const m = document.createElement("div"); m.className = "lp-modal";
    m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-labelledby", "lpTitle");
    m.innerHTML = `<div class="lp-card"><div class="lp-ticket" aria-hidden="true">🎟️</div><h2 id="lpTitle">${t.title}</h2>
      <p>${t.body}</p><p class="lp-how">${t.how}</p><div class="lp-when">${t.won} ${when}</div>
      <button type="button">${t.ok}</button></div>`;
    const close = () => { m.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    m.addEventListener("click", (e) => { if (e.target === m || e.target.closest("button")) close(); });
    document.addEventListener("keydown", onKey);
    document.body.appendChild(m);
    m.querySelector("button").focus();
  }

  function trigger(input) {
    addCss();
    try { input.blur(); } catch (e) { /* ignore */ }
    const r = input.getBoundingClientRect();
    const x = r.width ? r.left + r.width / 2 : window.innerWidth / 2, y = r.height ? r.top + r.height / 2 : window.innerHeight / 2;
    if (REDUCED) { showPrize(); return; }
    explode(x, y);
    setTimeout(showPrize, 700);
  }

  // Une seule fois par saisie : il faut effacer le mot pour pouvoir relancer l'effet.
  const armed = new WeakMap();
  document.addEventListener("input", (e) => {
    const el = e.target;
    if (!el || el.tagName !== "INPUT" || el.type !== "search") return;
    const hit = clean(el.value).includes(CODE);
    if (hit && !armed.get(el)) { armed.set(el, true); trigger(el); }
    else if (!hit) armed.set(el, false);
  }, true);

  window.LEONE_PRIZE = { trigger: () => trigger(document.activeElement || document.body) };
})();
