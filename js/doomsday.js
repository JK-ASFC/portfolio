/* LEONE — « Doomsday » (hommage de fans, sans logo ni image officielle) : Avengers: Doomsday sort au cinéma
   le 16 décembre 2026.
   • Grand final : jusqu'au 17 décembre à 12 h (heure de Paris), chaque visiteur voit UNE seule fois une énorme
     animation qui chamboule le site, puis le thème de Noël revient. Après le 17 à midi, plus rien de Doomsday.
     Revoir le final : ?doomfinale=1.
   • Le thème complet (vert, étincelles, easter eggs) ne s'affiche plus qu'à la demande :
     LEONE_CONFIG.doomsday = "on", ou ?doom=1. "off" (ou ?doom=0) coupe tout, final compris.

   🥚 Easter eggs (à garder secrets… ou pas) :
   • mots à taper n'importe où (même dans la recherche) : doom, snap / thanos, hulk, thor, groot, spider, jarvis,
     wakanda, ironman / stark, avengers / assemble, strange, loki, shawarma, excelsior, cap ;
   • code Konami (↑↑↓↓←→←→BA) ;
   • 7 clics rapides sur le logo, appui long sur le soleil, double-clic sur le titre LEONE, 5 clics sur le compte à rebours ;
   • scène post-générique tout en bas de la page. */
(function () {
  "use strict";
  const RELEASE = { month: 12, day: 16 }; // sortie au cinéma
  const FINALE_END = Date.parse("2026-12-17T12:00:00+01:00"); // fin du grand final (heure de Paris)
  const REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const LS_POST = "leone.doom.post", LS_FINALE = "leone.doom.finale";
  const FR = () => String(document.documentElement.lang || "fr").toLowerCase().startsWith("fr") || String(document.documentElement.lang).startsWith("gcf");

  const T = {
    fr: {
      bar: "⚡ DOOMSDAY", left: "J-{n} avant la sortie d'Avengers: Doomsday au cinéma", today: "Avengers: Doomsday est sorti : il est au cinéma !",
      f1: "⚠️ ALERTE MULTIVERS", f2: "Le site est envahi…", f3: "AVENGERS: DOOMSDAY", f4: "est au cinéma depuis aujourd'hui !", f5: "« Je suis… inévitable. » 🫰", f6: "…mais LEONE résiste. Joyeux Noël ! 🎄", skip: "Passer ⏭",
      doom: ["Doom n'est pas impressionné.", "Doom vous observe depuis Latvérie 👁️", "À genoux devant Doom… ou au moins devant la salle ciné."],
      snap1: "Je suis… inévitable. 🫰", snap2: "…et nous, on est la résidence. Tout revient ! ✨",
      hulk: "HULK… RANGE… LA LAVERIE ! 💚", thor: "⚡ Le marteau a trouvé quelqu'un de digne !", groot: "Je s'appelle Groot. 🌱",
      spider: "🕸️ Ton sens d'araignée picote…", jarvis: ["J.A.R.V.I.S. en ligne.", "Analyse de la résidence… 100 %", "Wi-Fi « Leone R+1 » : opérationnel.", "Imprimante : prête.", "Salle ciné : prête pour Doomsday.", "Bonne soirée, monsieur. Ou madame."],
      wakanda: "Wakanda forever 🙅🏾", iron: "Je suis… LEONE. 🦾", assemble: "RASSEMBLEMENT ! 🛡️", strange: "🌀 Le Sorcier Suprême ouvre un portail…",
      loki: "🐍 Loki est passé par là. Tout est à l'envers.", shawarma: "🥙 Après la bataille : shawarma pour tout le monde ?", excelsior: "Excelsior ! 🕶️ Merci Stan.",
      cap: "🛡️ « Je pourrais faire ça toute la journée. »", konami: "↑↑↓↓←→←→BA : mode héros débloqué ! 🦸",
      portal: "🌀 7 clics : un portail s'ouvre sur le multivers…", sun: "☀️ Même pendant Doomsday, le soleil de LEONE brille toujours !",
      title: "DOOM", impatient: "Doom s'impatiente : {x}", post: "🎬 Scène post-générique",
      postText: "Il reste toujours quelqu'un après le générique… Rendez-vous à la salle ciné pour Doomsday. 🍿",
      console: "Bien joué, tu as ouvert la console ! Essaie de taper « jarvis » sur la page… 🤖"
    },
    en: {
      bar: "⚡ DOOMSDAY", left: "{n} days until Avengers: Doomsday hits cinemas", today: "Avengers: Doomsday is out: it's in cinemas now!",
      f1: "⚠️ MULTIVERSE ALERT", f2: "The site is under attack…", f3: "AVENGERS: DOOMSDAY", f4: "is in cinemas as of today!", f5: "“I am… inevitable.” 🫰", f6: "…but LEONE stands strong. Merry Christmas! 🎄", skip: "Skip ⏭",
      doom: ["Doom is not impressed.", "Doom is watching you from Latveria 👁️", "Kneel before Doom… or at least before the cinema room."],
      snap1: "I am… inevitable. 🫰", snap2: "…and we are the residence. Everything comes back! ✨",
      hulk: "HULK… TIDY… LAUNDRY ROOM! 💚", thor: "⚡ The hammer found someone worthy!", groot: "I am Groot. 🌱",
      spider: "🕸️ Your spider-sense is tingling…", jarvis: ["J.A.R.V.I.S. online.", "Scanning the residence… 100%", "Wi-Fi “Leone R+1”: up.", "Printer: ready.", "Cinema room: ready for Doomsday.", "Have a good evening."],
      wakanda: "Wakanda forever 🙅🏾", iron: "I am… LEONE. 🦾", assemble: "ASSEMBLE! 🛡️", strange: "🌀 The Sorcerer Supreme opens a portal…",
      loki: "🐍 Loki was here. Everything's upside down.", shawarma: "🥙 After the battle: shawarma for everyone?", excelsior: "Excelsior! 🕶️ Thank you, Stan.",
      cap: "🛡️ “I could do this all day.”", konami: "↑↑↓↓←→←→BA: hero mode unlocked! 🦸",
      portal: "🌀 7 clicks: a portal opens to the multiverse…", sun: "☀️ Even during Doomsday, LEONE's sun keeps shining!",
      title: "DOOM", impatient: "Doom is getting impatient: {x}", post: "🎬 Post-credits scene",
      postText: "There's always someone after the credits… See you in the cinema room for Doomsday. 🍿",
      console: "Nice, you opened the console! Try typing “jarvis” on the page… 🤖"
    }
  };
  const tx = () => T[FR() ? "fr" : "en"];
  const fmt = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (k in v ? v[k] : ""));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } };

  function parisNow() {
    try {
      const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date());
      const g = (t) => Number((p.find((x) => x.type === t) || {}).value);
      return { y: g("year"), m: g("month"), d: g("day") };
    } catch (e) { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }; }
  }
  function wanted() {
    const q = new URLSearchParams(location.search).get("doom");
    if (q === "1") return true;
    if (q === "0") return false;
    const mode = String((window.LEONE_CONFIG || {}).doomsday || "auto");
    if (mode === "on") return true;
    if (mode === "off") return false;
    return false; // le thème complet est terminé : seul le grand final (une fois) reste, jusqu'au 17 à midi
  }
  function finaleWanted() {
    const q = new URLSearchParams(location.search);
    if (q.get("doom") === "0" || String((window.LEONE_CONFIG || {}).doomsday || "auto") === "off") return false;
    if (q.get("doomfinale") === "1") return true;
    if (Date.now() >= FINALE_END) return false;
    return !lsGet(LS_FINALE, false);
  }
  function daysLeft() {
    const { y, m, d } = parisNow();
    const a = Date.UTC(y, m - 1, d), b = Date.UTC(2026, RELEASE.month - 1, RELEASE.day);
    return Math.round((b - a) / 86400000);
  }

  /* ---------- Effets ---------- */
  let fx = null;
  function layer() {
    if (!fx || !fx.isConnected) { fx = document.createElement("div"); fx.className = "doom-fx"; fx.setAttribute("aria-hidden", "true"); document.body.appendChild(fx); }
    return fx;
  }
  let sayT = 0;
  function say(text, cls = "") {
    let el = document.getElementById("doomSay");
    if (!el) { el = document.createElement("div"); el.id = "doomSay"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.className = "doom-say " + cls; el.textContent = text;
    void el.offsetWidth; el.classList.add("is-on");
    clearTimeout(sayT); sayT = setTimeout(() => el.classList.remove("is-on"), 2800);
  }
  function flash(color = "#7dffb2") {
    const f = document.createElement("div"); f.className = "doom-flash"; f.style.setProperty("--fc", color);
    layer().appendChild(f); setTimeout(() => f.remove(), 900);
  }
  function bodyFx(cls, ms) { if (REDUCED) return; document.body.classList.add(cls); setTimeout(() => document.body.classList.remove(cls), ms); }
  function rain(chars, n = 24, ms = 3200) {
    if (REDUCED) n = Math.min(n, 6);
    const L = layer();
    for (let i = 0; i < n; i++) {
      const s = document.createElement("span"); s.className = "doom-drop"; s.textContent = pick(chars);
      s.style.left = Math.random() * 100 + "vw"; s.style.animationDelay = Math.random() * 1.2 + "s";
      s.style.fontSize = 18 + Math.random() * 26 + "px"; s.style.animationDuration = 1.8 + Math.random() * 1.6 + "s";
      L.appendChild(s); setTimeout(() => s.remove(), ms + 1500);
    }
  }
  function bolt() {
    const L = layer(), x = 15 + Math.random() * 70;
    const svg = `<svg class="doom-bolt" style="left:${x}vw" viewBox="0 0 60 200" aria-hidden="true"><path d="M34 0 L8 92 L28 92 L14 200 L54 72 L32 72 L48 0 Z"/></svg>`;
    L.insertAdjacentHTML("beforeend", svg); const b = L.lastElementChild; setTimeout(() => b.remove(), 800);
  }
  function rings(colors) {
    const L = layer();
    colors.forEach((c, i) => { const r = document.createElement("div"); r.className = "doom-ring"; r.style.setProperty("--rc", c); r.style.animationDelay = i * 0.12 + "s"; L.appendChild(r); setTimeout(() => r.remove(), 2400); });
  }
  function portal() {
    const L = layer(), p = document.createElement("div"); p.className = "doom-portal";
    L.appendChild(p); setTimeout(() => p.remove(), 3200);
  }
  function web() {
    const L = layer();
    L.insertAdjacentHTML("beforeend", `<svg class="doom-web" viewBox="0 0 200 200" aria-hidden="true">
      ${[0, 18, 36, 54, 72, 90].map((a) => `<line x1="200" y1="0" x2="${200 - 200 * Math.cos(a * Math.PI / 180)}" y2="${200 * Math.sin(a * Math.PI / 180)}"/>`).join("")}
      ${[40, 80, 120, 160].map((r) => `<path d="M${200 - r} 0 ${[18, 36, 54, 72, 90].map((a) => `L${200 - r * Math.cos(a * Math.PI / 180)} ${r * Math.sin(a * Math.PI / 180)}`).join(" ")}"/>`).join("")}</svg>`);
    const w = L.lastElementChild; setTimeout(() => w.remove(), 6000);
  }
  function jarvis() {
    const L = layer(), h = document.createElement("div"); h.className = "doom-hud"; L.appendChild(h);
    const lines = tx().jarvis; let i = 0;
    const next = () => { if (i >= lines.length) { setTimeout(() => h.remove(), 2200); return; } const p = document.createElement("p"); p.textContent = "› " + lines[i++]; h.appendChild(p); setTimeout(next, 650); };
    next();
  }
  // claquement de doigts : la moitié des cartes part en poussière… puis tout revient
  function snap() {
    say(tx().snap1, "is-big");
    const view = document.querySelector("main .view:not([hidden])") || document.querySelector("main");
    const items = [...(view ? view.querySelectorAll(".panel, article, .card, .tb-tile, .event-card, .idea, .cine-card, li.idea") : [])].filter((el) => el.offsetParent);
    const half = items.sort(() => Math.random() - 0.5).slice(0, Math.ceil(items.length / 2));
    if (REDUCED) { half.forEach((el) => el.classList.add("doom-gone")); }
    else half.forEach((el, k) => setTimeout(() => el.classList.add("doom-dust"), k * 90));
    setTimeout(() => {
      half.forEach((el) => { el.classList.remove("doom-dust", "doom-gone"); el.classList.add("doom-back"); setTimeout(() => el.classList.remove("doom-back"), 1200); });
      say(tx().snap2, "is-big"); flash("#ffd23f");
    }, 4200);
  }

  const WORDS = {
    doom: () => { bolt(); setTimeout(bolt, 200); flash("#38ff8b"); say(pick(tx().doom), "is-doom"); },
    thanos: snap, snap: () => snap(),
    hulk: () => { bodyFx("doom-smash", 1300); flash("#43d15e"); say(tx().hulk, "is-hulk"); },
    thor: () => { bolt(); setTimeout(bolt, 150); setTimeout(bolt, 320); flash("#bfe6ff"); rain(["🔨"], 1, 1800); say(tx().thor); },
    groot: () => { rain(["🌱", "🍃", "🌿", "🪵"], 30); say(tx().groot); },
    spider: () => { web(); say(tx().spider); },
    jarvis: () => { jarvis(); },
    wakanda: () => { flash("#a970ff"); rings(["#a970ff", "#6a2cc9"]); say(tx().wakanda); },
    ironman: () => { flash("#ffb43c"); rings(["#e8283c", "#ffd23f"]); say(tx().iron); }, stark: () => WORDS.ironman(),
    avengers: () => assemble(), assemble: () => assemble(),
    strange: () => { portal(); say(tx().strange); },
    loki: () => { bodyFx("doom-loki", 3000); say(tx().loki); },
    shawarma: () => { rain(["🥙"], 18); say(tx().shawarma); },
    excelsior: () => { rain(["🕶️", "⭐"], 16); say(tx().excelsior); },
    cap: () => { rain(["🛡️"], 10); say(tx().cap); }
  };
  function assemble() { rings(["#e8283c", "#2f8df5", "#ffd23f", "#43d15e", "#a970ff", "#ff8c2b"]); flash("#ffffff"); say(tx().assemble, "is-big"); rain(["🛡️", "🔨", "🕸️", "🏹", "⚡", "🦾"], 22); }

  /* ---------- Bandeau compte à rebours ---------- */
  let barClicks = 0, barT = 0;
  function barHTML() {
    const n = daysLeft(), t = tx();
    return `<span class="doom-bar-tag">${t.bar}</span><span class="doom-bar-txt">${n > 0 ? fmt(t.left, { n }) : t.today}</span><span class="doom-bar-short">${n > 0 ? `⚡ J-${n} · Doomsday` : "⚡ Doomsday !"}</span>
      <button type="button" class="doom-x" id="doomX" aria-label="${FR() ? "Masquer" : "Hide"}">×</button>`;
  }
  function updateBar() {
    const b = document.getElementById("doomBar"); if (!b) return;
    b.innerHTML = barHTML();
    const x = document.getElementById("doomX"); if (x) x.onclick = (e) => { e.stopPropagation(); b.hidden = true; try { sessionStorage.setItem("leone.doom.bar", "0"); } catch (er) { /* ignore */ } };
    try { if (sessionStorage.getItem("leone.doom.bar") === "0") b.hidden = true; } catch (er) { /* ignore */ }
  }

  /* ---------- Étincelles vertes (canvas) ---------- */
  function sparks() {
    if (REDUCED) return () => {};
    const cv = document.createElement("canvas"); cv.className = "doom-sparks"; cv.setAttribute("aria-hidden", "true"); document.body.appendChild(cv);
    const ctx = cv.getContext("2d"); let W = 0, H = 0, P = [], raf = 0, last = 0;
    const make = (any) => ({ x: Math.random() * W, y: any ? Math.random() * H : H + 10, r: .6 + Math.random() * 2, vy: 14 + Math.random() * 30, a: .25 + Math.random() * .5, ph: Math.random() * 6.28 });
    function size() { W = innerWidth; H = innerHeight; cv.width = W; cv.height = H; const n = W < 700 ? 22 : 45; while (P.length < n) P.push(make(true)); P.length = n; }
    function loop(t) {
      raf = requestAnimationFrame(loop);
      const dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t;
      ctx.clearRect(0, 0, W, H);
      for (const p of P) {
        p.y -= p.vy * dt; p.ph += dt * 2; if (p.y < -10) Object.assign(p, make(false));
        ctx.beginPath(); ctx.arc(p.x + Math.sin(p.ph) * 8, p.y, p.r, 0, 6.2832);
        ctx.fillStyle = `rgba(80,255,150,${p.a * (0.6 + 0.4 * Math.sin(p.ph * 3))})`; ctx.shadowColor = "#38ff8b"; ctx.shadowBlur = 8; ctx.fill();
      }
    }
    size(); addEventListener("resize", size); raf = requestAnimationFrame(loop);
    const vis = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!raf) { last = 0; raf = requestAnimationFrame(loop); } };
    document.addEventListener("visibilitychange", vis);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", size); document.removeEventListener("visibilitychange", vis); cv.remove(); };
  }

  /* ---------- Mise en place ---------- */
  let on = false, stopSparks = null;
  const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let keys = [], typed = "", lastFire = "";
  function onWord(text) {
    if (text === lastFire) return; // même champ, même mot : une seule fois
    for (const w of Object.keys(WORDS)) {
      if (text.endsWith(w)) { lastFire = text; WORDS[w](); typed = ""; return; }
    }
  }
  function onKey(e) {
    if (!on) return;
    keys.push(e.key.length === 1 ? e.key.toLowerCase() : e.key); keys = keys.slice(-10);
    if (keys.join() === KONAMI.join()) { keys = []; assemble(); say(tx().konami, "is-big"); return; }
    if (e.key.length === 1 && /[a-z]/i.test(e.key) && !(e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName))) { typed = (typed + e.key.toLowerCase()).slice(-20); onWord(typed); }
  }
  // sur téléphone : les mots tapés dans un champ (ex. la recherche) comptent aussi
  function onInput(e) {
    if (!on || !e.target || !/^(INPUT|TEXTAREA)$/.test(e.target.tagName) || /password/i.test(e.target.type)) return;
    const v = String(e.target.value || "").toLowerCase().replace(/[^a-z]/g, "").slice(-20);
    if (v) onWord(v);
  }
  let logoClicks = 0, logoT = 0, pressT = 0;
  function onClick(e) {
    if (!on) return;
    if (e.target.closest(".topbar .logo")) {
      logoClicks++; clearTimeout(logoT); logoT = setTimeout(() => (logoClicks = 0), 2500);
      if (logoClicks >= 7) { logoClicks = 0; portal(); say(tx().portal); }
    }
    if (e.target.closest("#doomBar") && !e.target.closest("button")) {
      barClicks++; clearTimeout(barT); barT = setTimeout(() => (barClicks = 0), 2500);
      if (barClicks >= 5) {
        barClicks = 0;
        const end = Date.UTC(2026, 11, 15, 23, 0, 0); // 16 décembre 0 h, heure de Paris
        const s = Math.max(0, Math.round((end - Date.now()) / 1000));
        if (!s) { bolt(); say(tx().today, "is-doom"); return; }
        const txt = `${Math.floor(s / 86400)} j ${Math.floor(s % 86400 / 3600)} h ${Math.floor(s % 3600 / 60)} min ${s % 60} s`;
        bolt(); say(fmt(tx().impatient, { x: txt }), "is-doom");
      }
    }
  }
  function onDbl(e) {
    if (!on) return;
    const t = e.target.closest(".hero-title");
    if (t) { const old = t.textContent; t.textContent = tx().title; t.classList.add("doom-glitch"); flash("#38ff8b"); setTimeout(() => { t.textContent = old; t.classList.remove("doom-glitch"); }, 2000); }
  }
  function onDown(e) {
    if (!on || !e.target.closest(".hero .sun, .hero-sky")) return;
    clearTimeout(pressT); pressT = setTimeout(() => { rings(["#2f8df5", "#ffd23f", "#e8283c", "#a970ff", "#2fbf6f", "#ff8c2b"]); say(tx().sun); }, 1500);
  }
  const onUp = () => clearTimeout(pressT);
  // scène post-générique : rester tout en bas de la page quelques secondes
  let postT = 0;
  function onScroll() {
    if (!on) return;
    const bottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    clearTimeout(postT);
    if (bottom && !document.getElementById("doomPost")) postT = setTimeout(() => {
      const f = document.querySelector(".footer"); if (!f) return;
      f.insertAdjacentHTML("beforeend", `<div class="doom-post" id="doomPost"><strong>${tx().post}</strong><p>${tx().postText}</p></div>`);
      lsSet(LS_POST, true); rain(["🍿", "🎬"], 10);
    }, 3500);
  }


  /* ---------- Grand final : une seule fois par visiteur, puis retour à Noël ---------- */
  let finaleOn = false;
  function finale() {
    if (finaleOn || on) return;
    finaleOn = true;
    lsSet(LS_FINALE, true); // une seule fois, même si on quitte la page en cours de route
    const t = tx(), root = document.documentElement;
    enable();
    const bar = document.getElementById("doomBar"); if (bar) bar.hidden = true;
    if (window.LEONE_XMAS) window.LEONE_XMAS.check(); // Noël s'efface pendant l'invasion
    root.classList.add("doom-takeover");
    const stage = document.createElement("div"); stage.className = "doom-stage"; stage.setAttribute("role", "status");
    stage.innerHTML = `<div class="doom-stage-txt"><small></small><strong></strong><em></em></div><button type="button" class="doom-skip">${t.skip}</button>`;
    document.body.appendChild(stage);
    const sm = stage.querySelector("small"), big = stage.querySelector("strong"), em = stage.querySelector("em");
    const show = (a, b, c, cls = "") => { stage.className = "doom-stage is-on " + cls; sm.textContent = a || ""; big.textContent = b || ""; em.textContent = c || ""; };
    const timers = []; const at = (ms, fn) => timers.push(setTimeout(fn, ms));
    // tout ce qui se voit à l'écran se met à valser
    const victims = [...document.querySelectorAll(".topbar, #nav a, .hero-title, .hero .sun, main .panel, main .card, main article, main h1, main h2, main .btn, main li, main img, .footer")]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight * 1.3; }).slice(0, 60);
    const rnd = (a, b) => a + Math.random() * (b - a);
    victims.forEach((el) => {
      el.style.setProperty("--dx", rnd(-160, 160) + "px"); el.style.setProperty("--dy", rnd(-120, 120) + "px");
      el.style.setProperty("--dr", rnd(-35, 35) + "deg"); el.style.setProperty("--dr2", rnd(-540, 540) + "deg");
      el.style.setProperty("--dd", rnd(0, .5) + "s");
    });
    let ended = false;
    function restore() {
      if (ended) return; ended = true;
      timers.forEach(clearTimeout);
      victims.forEach((el) => { el.classList.remove("doom-tumble", "doom-crash"); el.classList.add("doom-back"); setTimeout(() => el.classList.remove("doom-back"), 1200); });
      document.body.classList.remove("doom-quake", "doom-smash");
      root.classList.remove("doom-takeover", "doom-glitching");
      show("", t.f6, "", "is-xmas");
      flash("#ffffff");
      setTimeout(() => {
        disable(); finaleOn = false; // le thème de Noël revient (disable() relance LEONE_XMAS.check)
        rain(["❄️", "🎄", "🎁", "⭐"], REDUCED ? 6 : 30);
      }, 300);
      setTimeout(() => { stage.classList.remove("is-on"); setTimeout(() => stage.remove(), 700); }, 2600);
    }
    stage.querySelector(".doom-skip").onclick = restore;
    if (REDUCED) { show(t.f1, t.f3, t.f4); at(3500, restore); return; }
    show(t.f1, "", t.f2, "is-alert");
    root.classList.add("doom-glitching"); flash("#38ff8b"); bolt();
    at(500, () => { bolt(); setTimeout(bolt, 150); document.body.classList.add("doom-quake"); });
    at(1300, () => { victims.forEach((el) => el.classList.add("doom-tumble")); flash("#e8283c"); rings(["#38ff8b", "#12b85a", "#e8283c"]); });
    at(2600, () => { show("", t.f3, t.f4, "is-title"); rain(["⚡", "💚", "🛡️", "🔨", "🕸️", "🦾"], 40, 4200); bolt(); setTimeout(bolt, 200); });
    at(5200, () => { victims.forEach((el) => el.classList.add("doom-crash")); document.body.classList.add("doom-smash"); flash("#38ff8b"); });
    at(6800, () => { show("", t.f5, "", "is-snap"); portal(); });
    at(8600, restore);
  }

  function enable() {
    if (on) return; on = true;
    const root = document.documentElement; root.classList.add("doom"); if (REDUCED) root.classList.add("doom-still");
    const bar = document.createElement("div"); bar.className = "doom-bar"; bar.id = "doomBar"; document.body.appendChild(bar); updateBar();
    stopSparks = sparks();
    addEventListener("keydown", onKey); document.addEventListener("input", onInput, true); document.addEventListener("click", onClick, true);
    document.addEventListener("dblclick", onDbl); document.addEventListener("pointerdown", onDown); document.addEventListener("pointerup", onUp); document.addEventListener("pointercancel", onUp);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("hashchange", updateBar);
    try { console.log("%c⚡ LEONE × DOOMSDAY ⚡", "font: 700 22px sans-serif; color: #38ff8b; background: #0b1a12; padding: 6px 12px; border-radius: 8px"); console.log(tx().console); } catch (e) { /* ignore */ }
  }
  function disable() {
    if (!on) return; on = false;
    document.documentElement.classList.remove("doom", "doom-still");
    ["doomBar", "doomSay", "doomPost"].forEach((id) => { const el = document.getElementById(id); if (el) el.remove(); });
    document.querySelectorAll(".doom-fx").forEach((el) => el.remove());
    if (stopSparks) stopSparks();
    removeEventListener("keydown", onKey); document.removeEventListener("input", onInput, true); document.removeEventListener("click", onClick, true);
    document.removeEventListener("dblclick", onDbl); document.removeEventListener("pointerdown", onDown);
    removeEventListener("scroll", onScroll);
    if (window.LEONE_XMAS) window.LEONE_XMAS.check(); // Noël reprend
  }
  function check() { if (wanted()) enable(); else if (!finaleOn) disable(); }
  function startFinale() {
    if (!finaleWanted()) return;
    const go = () => setTimeout(() => { if (finaleWanted() || new URLSearchParams(location.search).get("doomfinale") === "1") finale(); }, 1400);
    if (document.visibilityState === "visible") go();
    else { const v = () => { if (document.visibilityState === "visible") { document.removeEventListener("visibilitychange", v); go(); } }; document.addEventListener("visibilitychange", v); }
  }
  function boot() { check(); startFinale(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  setInterval(check, 10 * 60 * 1000);
  // la langue change sans recharger : on réécrit le bandeau
  new MutationObserver(updateBar).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  window.LEONE_DOOM = { isOn: () => on || wanted(), check, WORDS, snap, finale };
})();
