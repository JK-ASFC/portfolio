/* LEONE — Secret Santa.
   1. Les résidents s'inscrivent (prénom + idée de cadeau facultative).
   2. L'organisateur lance le tirage au sort.
   3. Chacun découvre, sur son téléphone, à qui il offre un cadeau (budget max 15 €).
   Le tirage forme un seul grand cercle : personne ne se tire soi-même.
   Personne, pas même l'organisateur, ne voit les autres paires. */
(function () {
  "use strict";
  const CODE_KEY = "leone.santaCode";
  let viaCode = null; // résultat retrouvé avec un code (autre appareil), le temps de la visite

  const money = (c, n) => new Intl.NumberFormat(c.locale(), { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n || 15);
  const fmtCode = (s) => String(s || "").replace(/(.{5})(.{5})/, "$1-$2");
  const savedCode = () => { try { return localStorage.getItem(CODE_KEY) || ""; } catch (e) { return ""; } };
  const saveCode = (v) => { try { if (v) localStorage.setItem(CODE_KEY, v); else localStorage.removeItem(CODE_KEY); } catch (e) { /* ignore */ } };

  function codeForm(c) {
    return `<form class="santa-code" id="santaCodeForm" novalidate autocomplete="off">
        <label for="sc_code">${c.esc(c.t("santa.otherDevice"))}</label>
        <div class="santa-code-row"><input type="text" id="sc_code" maxlength="14" placeholder="${c.esc(c.t("santa.codePh"))}" autocapitalize="characters" spellcheck="false">
        <button class="btn btn-sm" type="submit">${c.esc(c.t("santa.find"))}</button></div>
      </form>`;
  }

  async function render(c) {
    const root = c.$("#santaRoot");
    let st;
    try { st = await Store.santaStatus(); } catch (err) { root.innerHTML = `<div class="empty">${c.esc(c.errMsg(err))}</div>`; return; }
    const v = st.me ? st : viaCode && viaCode.status === st.status ? viaCode : st;
    const budget = money(c, st.budget);
    const drawn = st.status === "drawn";
    let main = "";

    if (drawn && v.me && v.target) {
      main = `
        <div class="panel santa-result">
          <p class="eyebrow">${c.esc(c.t("santa.youGive"))}</p>
          <button type="button" class="santa-gift" id="santaReveal" aria-expanded="false">
            <span class="santa-gift-box" aria-hidden="true">🎁</span><span>${c.esc(c.t("santa.reveal"))}</span>
          </button>
          <div class="santa-target" id="santaTarget" hidden>
            <p class="santa-target-name">${c.esc(v.target.name)}</p>
            <p class="santa-target-wish">${v.target.wish ? `💡 ${c.esc(c.t("santa.theirWish", { x: v.target.wish }))}` : `✨ ${c.esc(c.t("santa.noWish"))}`}</p>
            <p class="santa-budget-big">🎁 ${c.esc(c.t("santa.budget", { x: budget }))}</p>
          </div>
          <p class="card-meta">🤫 ${c.esc(c.t("santa.secret"))}</p>
        </div>
        ${st.me ? wishForm(c, st.me.wish) : ""}`;
    } else if (drawn) {
      main = `<div class="panel"><p>${c.esc(c.t(v.me ? "santa.notIn" : "santa.closedJoin"))}</p>${codeForm(c)}</div>`;
    } else if (v.me) {
      const code = st.me ? savedCode() : "";
      main = `
        <div class="panel santa-joined">
          <h2>✅ ${c.esc(c.t("santa.joined", { x: v.me.name }))}</h2>
          <p>${c.esc(c.t("santa.wait"))}</p>
          ${code ? `<div class="santa-codebox"><span class="card-meta">${c.esc(c.t("santa.codeT"))}</span><strong>${c.esc(fmtCode(code))}</strong><small>${c.esc(c.t("santa.codeHint"))}</small></div>` : ""}
        </div>
        ${st.me ? wishForm(c, st.me.wish) + `<div class="btn-row"><button type="button" class="btn btn-danger btn-sm" id="santaLeave">${c.esc(c.t("santa.leave"))}</button></div>` : ""}`;
    } else {
      main = `
        <form class="panel form" id="santaJoin" novalidate autocomplete="off">
          <h2>🎅 ${c.esc(c.t("santa.joinT"))}</h2>
          <div class="field"><label for="sj_name">${c.esc(c.t("santa.name"))}</label>
            <input type="text" id="sj_name" name="sname" maxlength="40" required autocomplete="given-name"></div>
          <div class="field"><label for="sj_wish">${c.esc(c.t("santa.wish"))}</label>
            <textarea id="sj_wish" name="swish" maxlength="200" placeholder="${c.esc(c.t("santa.wishPh"))}"></textarea><small>${c.esc(c.t("santa.wishHint"))}</small></div>
          <div class="hp" aria-hidden="true"><label>Website <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
          <div class="btn-row"><button class="btn btn-primary" type="submit">${c.esc(c.t("santa.join"))}</button></div>
        </form>
        <div class="panel">${codeForm(c)}</div>`;
    }

    root.innerHTML = `
      <div class="santa-top">
        <span class="santa-chip santa-chip-budget">💶 ${c.esc(c.t("santa.budget", { x: budget }))}</span>
        <span class="santa-chip">👥 ${c.esc(c.tp("santa.count", st.count || 0))}</span>
        <span class="santa-chip ${drawn ? "is-drawn" : "is-open"}">${drawn ? "🎲 " + c.esc(c.t("santa.drawn")) : "✍️ " + c.esc(c.t("santa.open"))}</span>
      </div>
      <div class="santa-main">${main}</div>
      ${window.LEONE_SHAREVIS ? `<p class="santa-share">${visBtn(c)}</p>` : ""}`;
    bind(c, st);
    const vb = root.querySelector("[data-santavis]"); if (vb) vb.onclick = () => openVisual(c, st);
  }

  /* ---------- 🖼️ Visuel WhatsApp (image 1080×1350, français ou anglais) : aucun prénom, juste l'invitation ---------- */
  const VX = {
    fr: { btn: "🖼️ Visuel WhatsApp", lead: "L'invitation au Secret Santa, prête pour le groupe WhatsApp de la résidence.",
      kick: "ENTRE VOISINS", title: ["Secret", "Santa"], sub: "de la résidence LEONE", budget: "Budget max {x}", count: "{n} déjà inscrit·e·s",
      open: "✍️ Inscriptions ouvertes", drawn: "🎲 Le tirage a eu lieu !",
      steps: ["Inscris-toi sur le site (prénom + idée de cadeau)", "Tirage au sort : chacun pioche un voisin", "Découvre sur ton téléphone à qui tu offres 🎁"],
      stepsDrawn: ["Ouvre la page Secret Santa du site", "Touche le cadeau pour découvrir ton voisin", "Chut… garde le secret jusqu'à l'échange ! 🤫"],
      big: "🎅 Je participe !", bigDrawn: "🎁 À qui j'offre ?", small: "Tout se passe sur le site LEONE", smallDrawn: "Ton résultat t'attend sur le site",
      cap: "🎅 Secret Santa de la résidence ! Budget max {x}. {n}\nInscris-toi ici : {u}", capDrawn: "🎅 Le tirage du Secret Santa a eu lieu ! Découvre à qui tu offres un cadeau : {u}", capN: "Déjà {n} inscrit·e·s." },
    en: { btn: "🖼️ WhatsApp image", lead: "The Secret Santa invitation, ready for the residence WhatsApp group.",
      kick: "BETWEEN NEIGHBOURS", title: ["Secret", "Santa"], sub: "at the LEONE residence", budget: "Max budget {x}", count: "{n} already signed up",
      open: "✍️ Sign-ups open", drawn: "🎲 The draw is done!",
      steps: ["Sign up on the website (first name + gift idea)", "The draw: everyone gets a neighbour", "Find out on your phone who you're giving to 🎁"],
      stepsDrawn: ["Open the Secret Santa page on the website", "Tap the gift to find out your neighbour", "Shh… keep it secret until the exchange! 🤫"],
      big: "🎅 Count me in!", bigDrawn: "🎁 Who am I giving to?", small: "It all happens on the LEONE website", smallDrawn: "Your result is waiting on the website",
      cap: "🎅 Residence Secret Santa! Max budget {x}. {n}\nSign up here: {u}", capDrawn: "🎅 The Secret Santa draw is done! Find out who you're giving a gift to: {u}", capN: "{n} already signed up." }
  };
  const vfill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  const eur = (lang, n) => new Intl.NumberFormat(lang === "fr" ? "fr-FR" : "en-GB", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n || 15);

  async function makeVisual(st, lang) {
    const K = window.LEONE_SHAREVIS.kit, L = VX[lang], W = K.W, H = K.H, drawn = st.status === "drawn";
    await K.fonts();
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g = cv.getContext("2d");
    // nuit d'hiver rouge et vert, flocons
    let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#7a0f1c"); gr.addColorStop(.55, "#3d0a14"); gr.addColorStop(1, "#0c2a1c");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    gr = g.createRadialGradient(W - 200, 330, 10, W - 200, 330, 520); gr.addColorStop(0, "rgba(255,210,63,.35)"); gr.addColorStop(1, "rgba(255,210,63,0)"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    let seed = 7; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    g.fillStyle = "rgba(255,255,255,.75)"; for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(rnd() * W, rnd() * (H - 260), 1.5 + rnd() * 4, 0, 7); g.fill(); }
    // guirlande lumineuse
    const bulbs = ["#ffd23f", "#ff4f8b", "#19b5a5", "#9be15d", "#ff5a1f"];
    g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= W; x += 10) g.lineTo(x, 22 + Math.sin(x / 45) * 10); g.stroke();
    for (let x = 20, i = 0; x < W; x += 45, i++) { g.fillStyle = bulbs[i % bulbs.length]; g.beginPath(); g.ellipse(x, 34 + Math.sin(x / 45) * 10, 7, 11, 0, 0, 7); g.fill(); }
    K.logo(g, 90, 110, "#fff6e8");
    // petit sapin + cadeaux à droite
    g.font = "250px serif"; g.textAlign = "center"; g.fillText("🎄", W - 200, 440); g.font = "110px serif"; g.fillText("🎁", W - 320, 520); g.fillText("🎁", W - 90, 530); g.textAlign = "left";
    // titre
    g.fillStyle = "#ffd23f"; g.font = "700 26px 'Space Mono', monospace"; g.fillText("🎅 " + L.kick, 60, 220);
    g.fillStyle = "#fff6e8"; g.font = "150px Audiowide, sans-serif";
    g.save(); g.shadowColor = "rgba(0,0,0,.45)"; g.shadowOffsetX = 6; g.shadowOffsetY = 6;
    g.fillText(L.title[0], 60, 370); g.fillStyle = "#ffd23f"; g.fillText(L.title[1], 60, 520); g.restore();
    g.fillStyle = "#fff6e8"; g.font = "600 40px 'Space Grotesk', sans-serif"; g.fillText(L.sub, 64, 585);
    // pastilles : budget, inscrits, statut
    let x = 60, y = 640;
    const chip = (txt, bg, ink) => { g.font = "700 30px 'Space Grotesk', sans-serif"; const w = g.measureText(txt).width + 44; if (x + w > W - 60) { x = 60; y += 72; } K.rr(g, x, y, w, 58, 29); g.fillStyle = bg; g.fill(); g.fillStyle = ink; g.fillText(txt, x + 22, y + 40); x += w + 16; };
    chip("💶 " + vfill(L.budget, { x: eur(lang, st.budget) }), "#ffd23f", "#3d0a14");
    if (st.count) chip("👥 " + vfill(L.count, { n: st.count }), "rgba(255,255,255,.16)", "#fff6e8");
    chip(drawn ? L.drawn : L.open, drawn ? "#19b5a5" : "#9be15d", "#0c2a1c");
    // les 3 étapes
    y += 150;
    (drawn ? L.stepsDrawn : L.steps).forEach((t, i) => {
      g.fillStyle = "#c8102e"; g.beginPath(); g.arc(92, y - 12, 32, 0, 7); g.fill(); g.strokeStyle = "#ffd23f"; g.lineWidth = 3; g.stroke();
      g.fillStyle = "#fff"; g.font = "36px Audiowide, sans-serif"; g.textAlign = "center"; g.fillText(String(i + 1), 92, y + 1); g.textAlign = "left";
      g.fillStyle = "#fff6e8"; g.font = "600 34px 'Space Grotesk', sans-serif";
      K.lines(g, t, W - 220, 2).forEach((l, j) => g.fillText(l, 150, y + j * 42));
      y += 100;
    });
    K.qrFooter(g, "#/santa", drawn ? L.bigDrawn : L.big, drawn ? L.smallDrawn : L.small, true);
    return K.toBlob(cv);
  }
  function openVisual(c, st) {
    window.LEONE_SHAREVIS.open(c, {
      lead: () => VX[c.lang() === "fr" || String(c.lang()).startsWith("gcf") ? "fr" : "en"].lead,
      name: "leone-secret-santa",
      make: (l) => makeVisual(st, l),
      caption: (l) => {
        const L = VX[l], u = window.LEONE_SHAREVIS.kit.site() + "#/santa";
        return st.status === "drawn" ? vfill(L.capDrawn, { u }) : vfill(L.cap, { x: eur(l, st.budget), n: st.count ? vfill(L.capN, { n: st.count }) : "", u });
      }
    });
  }
  const visBtn = (c) => `<button type="button" class="btn btn-sm" data-santavis>${c.esc(VX[c.lang() === "fr" || String(c.lang()).startsWith("gcf") ? "fr" : "en"].btn)}</button>`;

  function wishForm(c, wish) {
    return `<form class="panel form santa-wish" id="santaWish" novalidate autocomplete="off">
        <div class="field"><label for="sw_wish">${c.esc(c.t("santa.wish"))}</label>
          <textarea id="sw_wish" maxlength="200" placeholder="${c.esc(c.t("santa.wishPh"))}">${c.esc(wish || "")}</textarea><small>${c.esc(c.t("santa.wishHint"))}</small></div>
        <div class="btn-row"><button class="btn btn-sm" type="submit">${c.esc(c.t("santa.saveWish"))}</button></div>
      </form>`;
  }

  function bind(c, st) {
    const reveal = c.$("#santaReveal");
    if (reveal) reveal.onclick = () => {
      reveal.hidden = true; reveal.setAttribute("aria-expanded", "true");
      const t = c.$("#santaTarget"); t.hidden = false; t.classList.add("is-in");
    };
    const join = c.$("#santaJoin");
    if (join) {
      const shownAt = Date.now();
      join.onsubmit = async (e) => {
        e.preventDefault();
        if (join.website.value) return;
        if (Date.now() - shownAt < 2000) { c.toast(c.t("form.tooFast")); return; }
        const name = join.sname.value.trim();
        if (!name) { c.toast(c.t("form.needName")); join.sname.focus(); return; }
        if (c.sensitiveOk && !c.sensitiveOk(name, join.swish.value)) return;
        const btn = c.$("button[type=submit]", join); btn.disabled = true;
        try {
          const res = await Store.santaJoin(name, join.swish.value);
          if (res && res.code) saveCode(res.code);
          render(c);
        } catch (err) { btn.disabled = false; c.toast(c.errMsg(err)); }
      };
    }
    const wish = c.$("#santaWish");
    if (wish) wish.onsubmit = async (e) => {
      e.preventDefault();
      const val = c.$("#sw_wish").value;
      if (c.sensitiveOk && !c.sensitiveOk(val)) return;
      try { await Store.santaSetWish(val); c.toast(c.t("santa.wishSaved")); } catch (err) { c.toast(c.errMsg(err)); }
    };
    const leave = c.$("#santaLeave");
    if (leave) leave.onclick = async () => {
      if (!confirm(c.t("santa.leaveConfirm"))) return;
      try { await Store.santaLeave(); saveCode(""); c.toast(c.t("santa.left")); render(c); } catch (err) { c.toast(c.errMsg(err)); }
    };
    const cf = c.$("#santaCodeForm");
    if (cf) cf.onsubmit = async (e) => {
      e.preventDefault();
      try { viaCode = await Store.santaLookup(c.$("#sc_code").value); render(c); } catch (err) { c.toast(c.errMsg(err)); }
    };
  }

  /* Bandeau sur l'accueil (novembre–décembre, tant qu'il y a quelque chose à faire) */
  async function renderHome(c, sel) {
    const box = c.$(sel);
    if (!box) return;
    const m = new Date().getMonth() + 1;
    if ((window.LEONE_CONFIG || {}).secretSanta !== true || (m !== 11 && m !== 12)) { box.innerHTML = ""; return; }
    let st;
    try { st = await Store.santaStatus(); } catch (e) { box.innerHTML = ""; return; }
    if (!st) { box.innerHTML = ""; return; }
    const drawn = st.status === "drawn";
    if (drawn && !st.me) { box.innerHTML = ""; return; }
    const msg = drawn ? c.t("santa.youGive") : st.me ? c.t("santa.joined", { x: st.me.name }) : c.t("santa.joinT");
    box.innerHTML = `<a class="santa-banner" href="#/santa">
        <span class="santa-banner-ico" aria-hidden="true">🎅</span>
        <span><strong>Secret Santa</strong><small>${c.esc(msg)} · ${c.esc(c.tp("santa.count", st.count || 0))} · ${c.esc(c.t("santa.budget", { x: money(c, st.budget) }))}</small></span>
        <span aria-hidden="true">→</span></a>`;
  }

  /* ---------- Organiser → Secret Santa ---------- */
  async function renderAdmin(c, tabs) {
    const root = c.$("#adminRoot");
    let st;
    try { st = await Store.santaAdminList(); } catch (err) { root.innerHTML = `${tabs}<div class="empty">${c.esc(c.errMsg(err))}</div>`; return; }
    const drawn = st.status === "drawn", n = st.participants.length;
    const when = st.drawnAt ? new Date(st.drawnAt).toLocaleString(c.locale(), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) : "";
    root.innerHTML = `${tabs}
      <div class="panel santa-admin">
        <h2>🎅 Secret Santa · ${c.esc(c.tp("santa.count", n))} · ${c.esc(c.t("santa.budget", { x: money(c, st.budget) }))}</h2>
        <p class="card-meta">🔒 ${c.esc(c.t("asanta.secretHint"))}</p>
        ${drawn ? `<p class="notice">🎲 ${c.esc(c.t("asanta.drawnOn", { x: when }))}</p>` : ""}
        <div class="btn-row">
          ${drawn ? `<button class="btn" id="saReset">${c.esc(c.t("asanta.reset"))}</button>`
                  : `<button class="btn btn-primary" id="saDraw" ${n < 3 ? "disabled" : ""}>🎲 ${c.esc(c.t("asanta.draw"))}</button>`}
          <button class="btn btn-danger btn-sm" id="saClear">${c.esc(c.t("asanta.clear"))}</button>
          ${window.LEONE_SHAREVIS ? visBtn(c) : ""}
        </div>
        ${!drawn && n < 3 ? `<p class="card-meta">${c.esc(c.t("asanta.needThree"))}</p>` : ""}
      </div>
      <h2 style="margin-top:24px">${c.esc(c.t("asanta.list"))}</h2>
      <div class="admin-list">${n ? st.participants.map((p) => `
        <div class="admin-row"><span class="em">🎁</span>
          <div><h3>${c.esc(p.name)}</h3><div class="meta">${c.esc(new Date(p.createdAt).toLocaleDateString(c.locale(), { day: "numeric", month: "long" }))}</div></div>
          <div class="admin-actions"><button class="btn btn-sm" data-sacode="${c.esc(p.id)}" data-name="${c.esc(p.name)}">🔑 ${c.esc(c.t("asanta.newCode"))}</button>${drawn ? "" : `<button class="btn btn-sm btn-danger" data-sarm="${c.esc(p.id)}" data-name="${c.esc(p.name)}">${c.esc(c.t("asanta.remove"))}</button>`}</div>
        </div>`).join("") : `<div class="empty">${c.esc(c.t("asanta.none"))}</div>`}</div>`;
    const act = async (fn, okMsg) => { try { await fn(); if (okMsg) c.toast(okMsg); renderAdmin(c, tabs); } catch (err) { c.toast(c.errMsg(err)); } };
    const draw = c.$("#saDraw");
    if (draw) draw.onclick = () => { if (confirm(c.t("asanta.drawConfirm", { n }))) act(() => Store.santaAdminDraw(), c.t("asanta.drawn")); };
    const reset = c.$("#saReset");
    if (reset) reset.onclick = () => { if (confirm(c.t("asanta.resetConfirm"))) act(() => Store.santaAdminReset()); };
    const vb = root.querySelector("[data-santavis]"); if (vb) vb.onclick = () => openVisual(c, { status: st.status, budget: st.budget, count: n });
    c.$("#saClear").onclick = () => { if (confirm(c.t("asanta.clearConfirm"))) act(() => Store.santaAdminClear()); };
    root.onclick = (e) => {
      const k = e.target.closest("[data-sacode]");
      if (k && confirm(c.t("asanta.newCodeConfirm", { x: k.dataset.name }))) {
        Store.santaAdminNewCode(k.dataset.sacode).then((r) => alert(c.t("asanta.newCodeShow", { x: k.dataset.name, y: r.code })))
          .catch((err) => c.toast(c.errMsg(err)));
        return;
      }
      const b = e.target.closest("[data-sarm]");
      if (b && confirm(c.t("asanta.removeConfirm", { x: b.dataset.name }))) act(() => Store.santaAdminRemove(b.dataset.sarm));
    };
  }

  window.LEONE_SANTA = { render, renderHome, renderAdmin, makeVisual };
})();
