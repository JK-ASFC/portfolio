/* LEONE — cinéma : visuel d'annonce d'une séance (image PNG 1080×1350, style écran cinema.html)
   à télécharger ou partager (WhatsApp…), en français ou en anglais. Aucun prénom n'y figure. */
(function () {
  "use strict";
  const W = 1080, H = 1350;
  const C = () => window.LEONE_CINE;
  const TX = {
    fr: {
      next: "PROCHAINE SÉANCE", tonight: "CE SOIR", today: "AUJOURD'HUI", tomorrow: "DEMAIN", room: "SALLE LEONE · 4K",
      audio: { vf: "VF", vo: "VO", vostfr: "VOSTFR" }, come: "🙋 Je viens !", book: "Réserve ta place sur le site", prog: "Programme et bande-annonce",
      kinds: { film: "FILM", serie: "SÉRIE", marathon: "MARATHON", match: "MATCH" }, at: "à",
      // boîte de dialogue
      dlgT: "🖼️ Visuel à partager", dlgLead: "L'image d'annonce de la séance, prête pour le groupe WhatsApp.", dl: "⬇️ Télécharger", share: "📤 Partager",
      caption: "Message à coller avec l'image", copy: "📋 Copier le message", copied: "Message copié ✓", wait: "Préparation de l'image…", noPoster: "L'affiche n'a pas pu être intégrée : une affiche générée la remplace.",
      close: "Fermer", btn: "🖼️ Visuel WhatsApp", capT: "🎬 {t} — {d} à {h}, salle LEONE.", capP: "Programme et réservation : {u}"
    },
    en: {
      next: "NEXT SCREENING", tonight: "TONIGHT", today: "TODAY", tomorrow: "TOMORROW", room: "LEONE ROOM · 4K",
      audio: { vf: "French dub", vo: "Original version", vostfr: "Original + subtitles" }, come: "🙋 I'm coming!", book: "Book your seat on the website", prog: "Programme and trailer",
      kinds: { film: "FILM", serie: "SERIES", marathon: "MARATHON", match: "MATCH" }, at: "at",
      dlgT: "🖼️ Image to share", dlgLead: "The screening announcement, ready for the WhatsApp group.", dl: "⬇️ Download", share: "📤 Share",
      caption: "Message to paste with the image", copy: "📋 Copy the message", copied: "Message copied ✓", wait: "Preparing the image…", noPoster: "The poster couldn't be included: a generated poster replaces it.",
      close: "Close", btn: "🖼️ WhatsApp image", capT: "🎬 {t} — {d} at {h}, LEONE room.", capP: "Programme and booking: {u}"
    }
  };
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  const site = () => location.origin + location.pathname.replace(/[^/]*$/, "");
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const dayTxt = (d, lang) => cap(d.toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { weekday: "long", day: "numeric", month: "long" }));
  const timeTxt = (d, lang) => (lang === "fr" ? `${d.getHours()}h${String(d.getMinutes()).padStart(2, "0")}` : d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }));
  function relTag(d, L) {
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const d0 = new Date(d); d0.setHours(0, 0, 0, 0);
    const n = Math.round((d0 - t0) / 864e5);
    return n === 0 ? (d.getHours() >= 17 ? L.tonight : L.today) : n === 1 ? L.tomorrow : L.next;
  }

  /* ---------- outils de dessin ---------- */
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function lines(g, text, maxW, max) {
    const words = String(text || "").replace(/\s+/g, " ").trim().split(" ");
    const out = []; let cur = "";
    for (const w of words) {
      const t = cur ? cur + " " + w : w;
      if (g.measureText(t).width <= maxW || !cur) cur = t; else { out.push(cur); cur = w; }
    }
    if (cur) out.push(cur);
    if (out.length > max) { out.length = max; let l = out[max - 1]; while (l && g.measureText(l + "…").width > maxW) l = l.replace(/\s*\S+$/, ""); out[max - 1] = (l || "") + "…"; }
    // un mot trop long : on le coupe
    return out.map((l) => { while (g.measureText(l).width > maxW && l.length > 2) l = l.slice(0, -2) + "…"; return l; });
  }
  function loadImg(url) {
    return new Promise((res) => {
      if (!url) return res(null);
      const img = new Image(); let done = false;
      const end = (v) => { if (!done) { done = true; res(v); } };
      img.crossOrigin = "anonymous"; img.referrerPolicy = "no-referrer";
      img.onload = () => {
        try { const t = document.createElement("canvas"); t.width = t.height = 1; t.getContext("2d").drawImage(img, 0, 0, 1, 1); t.getContext("2d").getImageData(0, 0, 1, 1); end(img); } catch (e) { end(null); } // image « bloquée » (CORS)
      };
      img.onerror = () => end(null);
      setTimeout(() => end(null), 8000);
      img.src = url;
    });
  }
  function cover(g, img, x, y, w, h) {
    const r = Math.max(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * r, ih = img.naturalHeight * r;
    g.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
  }
  function genPoster(g, s, x, y, w, h, bg) {
    const hue = [...String(s.title)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 360, 7);
    if (bg) { g.save(); g.globalAlpha = .55; cover(g, bg, x, y, w, h); g.restore(); }
    let gr = g.createRadialGradient(x + w / 2, y, 10, x + w / 2, y, h * .8);
    gr.addColorStop(0, `hsla(${hue},85%,60%,${bg ? .35 : .9})`); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, `hsla(${hue},60%,22%,${bg ? .2 : .7})`); gr.addColorStop(1, "rgba(0,0,0,.92)");
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.fillStyle = "#fff"; g.textAlign = "center";
    g.font = "22px 'Space Mono', monospace"; g.fillText("LEONE · CINÉMA", x + w / 2, y + 50);
    g.font = "52px Audiowide, sans-serif";
    const ls = lines(g, s.title, w - 50, 5);
    ls.forEach((l, i) => g.fillText(l, x + w / 2, y + h - 80 - (ls.length - 1 - i) * 60));
    if (s.year) { g.font = "26px 'Space Mono', monospace"; g.fillText(String(s.year), x + w / 2, y + h - 36); }
    g.textAlign = "left";
  }
  /** ⚽ Affiche d'un match : terrain, logo domicile en haut, « VS », logo extérieur en bas (initiales si le logo ne peut pas être dessiné). */
  function matchPoster(g, s, x, y, w, h, imgs) {
    const m = s.teams || {}, teams = [m.home || { name: "?" }, m.away || { name: "?" }];
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#0b3f2c" : "#0d4a33"; g.fillRect(x, y + (h / 8) * i, w, h / 8 + 1); }
    g.strokeStyle = "rgba(255,255,255,.22)"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke();
    g.beginPath(); g.arc(x + w / 2, y + h / 2, 48, 0, 7); g.stroke();
    g.textAlign = "center"; g.fillStyle = "#fff";
    g.font = "700 22px 'Space Mono', monospace"; g.fillText(lines(g, "⚽ " + (m.comp || "MATCH").toUpperCase(), w - 40, 1)[0], x + w / 2, y + 44);
    const size = 150;
    teams.forEach((t, i) => {
      const cy = y + (i ? h - 140 : 150), img = imgs[i];
      if (img) {
        const r = Math.min(size / img.naturalWidth, size / img.naturalHeight);
        g.save(); g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = 18;
        g.drawImage(img, x + w / 2 - (img.naturalWidth * r) / 2, cy - (img.naturalHeight * r) / 2 - 20, img.naturalWidth * r, img.naturalHeight * r); g.restore();
      } else {
        const hue = [...String(t.name)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 360, 7);
        g.beginPath(); g.arc(x + w / 2, cy - 20, size / 2, 0, 7); g.fillStyle = `hsl(${hue},65%,40%)`; g.fill();
        g.lineWidth = 5; g.strokeStyle = "rgba(255,255,255,.8)"; g.stroke();
        const ini = String(t.name || "?").replace(/^(FC|AS|SC|AC|RC|OGC|US|Stade|Olympique)\s+/i, "").split(/[\s-]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
        g.fillStyle = "#fff"; g.font = "64px Audiowide, sans-serif"; g.fillText(ini, x + w / 2, cy + 2);
      }
      g.fillStyle = "#fff"; g.font = "700 30px 'Space Grotesk', sans-serif";
      g.fillText(lines(g, t.name, w - 40, 1)[0] || "", x + w / 2, cy + size / 2 + 22);
    });
    g.font = "54px Audiowide, sans-serif"; g.fillStyle = "#ffc93c"; g.fillText("VS", x + w / 2, y + h / 2 + 19);
    g.textAlign = "left";
  }
  function chip(g, x, y, txt, opt = {}) {
    g.font = "600 28px 'Space Grotesk', sans-serif";
    const w = g.measureText(txt).width + 36;
    rr(g, x, y, w, 50, 25);
    if (opt.bg) { g.fillStyle = opt.bg; g.fill(); } else { g.strokeStyle = "rgba(246,238,220,.4)"; g.lineWidth = 2; g.stroke(); }
    g.fillStyle = opt.ink || "#f6eedc"; g.fillText(txt, x + 18, y + 35);
    return w;
  }

  /** Dessine le visuel et renvoie { blob, url, poster } (poster = false si l'affiche n'a pas pu être intégrée). */
  async function make(s, lang) {
    const L = TX[lang === "fr" ? "fr" : "en"], fr = lang === "fr";
    try { await Promise.all(["48px Audiowide", "28px 'Space Grotesk'", "24px 'Space Mono'"].map((f) => document.fonts.load(f))); } catch (e) { /* polices système */ }
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g = cv.getContext("2d");
    const d = new Date(s.startsAt);
    // fond « salle de cinéma »
    let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#1a030b"); gr.addColorStop(1, "#000"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    gr = g.createRadialGradient(330, 520, 20, 330, 520, 760); gr.addColorStop(0, "rgba(200,16,46,.45)"); gr.addColorStop(1, "rgba(200,16,46,0)"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    gr = g.createRadialGradient(W, H, 20, W, H, 700); gr.addColorStop(0, "rgba(255,201,60,.16)"); gr.addColorStop(1, "rgba(255,201,60,0)"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // guirlande d'ampoules
    g.fillStyle = "#ffd98a"; for (let x = 20; x < W; x += 40) { g.beginPath(); g.arc(x, 12, 5, 0, 7); g.fill(); }
    // logo LEONE + salle
    gr = g.createLinearGradient(0, 46, 0, 106); gr.addColorStop(0, "#ffd23f"); gr.addColorStop(.7, "#ff5a1f");
    g.save(); g.beginPath(); g.arc(90, 76, 30, 0, 7); g.clip(); g.fillStyle = gr; g.fillRect(60, 46, 60, 60);
    g.fillStyle = "#1a030b"; for (let yy = 80; yy < 110; yy += 9) g.fillRect(60, yy, 60, 4); g.restore();
    g.fillStyle = "#f6eedc"; g.font = "44px Audiowide, sans-serif"; g.fillText("LEONE", 138, 92);
    g.fillStyle = "#ffc93c"; g.font = "24px 'Space Mono', monospace"; g.textAlign = "right"; g.fillText(L.room, W - 60, 88); g.textAlign = "left";

    // affiche
    const px = 60, py = 150, pw = 400, ph = 600;
    const isMatch = s.kind === "match" && s.teams && s.teams.home;
    const crests = isMatch ? await Promise.all([s.teams.home.badge, s.teams.away.badge].map((u) => (C().okBadge(u) ? loadImg(u) : null))) : null;
    const real = isMatch ? null : await loadImg(s.posterUrl);
    const yt = !real && !isMatch && s.trailer ? await loadImg(C().ytThumb(s.trailer)) : null;
    g.save(); g.shadowColor = "rgba(0,0,0,.8)"; g.shadowBlur = 50; g.shadowOffsetY = 20; rr(g, px, py, pw, ph, 20); g.fillStyle = "#111"; g.fill(); g.restore();
    g.save(); rr(g, px, py, pw, ph, 20); g.clip();
    if (isMatch) matchPoster(g, s, px, py, pw, ph, crests); else if (real) cover(g, real, px, py, pw, ph); else genPoster(g, s, px, py, pw, ph, yt);
    g.restore();
    rr(g, px, py, pw, ph, 20); g.strokeStyle = "rgba(255,201,60,.45)"; g.lineWidth = 3; g.stroke();

    // colonne d'infos
    const ix = 510, iw = W - ix - 60;
    let y = 196;
    g.fillStyle = "#ffc93c"; g.font = "700 26px 'Space Mono', monospace";
    g.fillText(`${s.kind && s.kind !== "film" ? C().KINDS[s.kind].emoji + " " + L.kinds[s.kind] + " · " : ""}${relTag(d, L)}`, ix, y);
    // titre : taille adaptée (3 lignes max.)
    let size = 84, tl;
    for (; size >= 44; size -= 4) { g.font = `${size}px Audiowide, sans-serif`; tl = lines(g, s.title, iw, 3); if (tl.length < 3 || size <= 56) break; }
    y += 30;
    g.fillStyle = "#f6eedc"; g.save(); g.shadowColor = "rgba(200,16,46,.7)"; g.shadowBlur = 30;
    tl.forEach((l) => { y += size * 1.02; g.fillText(l, ix, y); }); g.restore();
    if (s.episode) { y += 46; g.font = "600 32px 'Space Grotesk', sans-serif"; g.fillStyle = "rgba(246,238,220,.8)"; lines(g, s.episode, iw, 1).forEach((l) => g.fillText(l, ix, y)); }
    y += 70; g.font = "700 40px 'Space Grotesk', sans-serif"; g.fillStyle = "#f6eedc";
    lines(g, dayTxt(d, lang), iw, 2).forEach((l, i) => { if (i) y += 48; g.fillText(l, ix, y); });
    y += 112; g.font = "104px Audiowide, sans-serif"; g.fillStyle = "#ffc93c"; g.fillText(timeTxt(d, lang), ix, y);
    if (y < py + ph - 10) {
      y += 60; g.font = "600 28px 'Space Grotesk', sans-serif"; g.fillStyle = "rgba(246,238,220,.75)";
      g.fillText(isMatch ? (s.teams.channel ? `📺 ${s.teams.channel}` : "") : `🔊 ${L.audio[s.audio || "vf"] || "VF"}${s.edition ? " · " + s.edition : ""}`, ix, y);
    }

    // pastilles
    y = Math.max(py + ph, y) + 50;
    let x = 60;
    const P = C().PLATFORMS[s.platform];
    const chips = (isMatch ? [[`⏱ ${C().fmtDuration(s.durationMin)}`], s.genre ? [`⚽ ${s.genre}`] : null, s.teams.channel ? [`📺 ${s.teams.channel}`, { bg: "#ffc93c", ink: "#1a030b" }] : null]
      : [[`⏱ ${C().fmtDuration(s.durationMin)}`], s.genre ? [s.genre] : null, [(C().AGES[s.age] || C().AGES.tp)[fr ? "fr" : "en"]], s.year ? [String(s.year)] : null,
        P && s.platform !== "none" && s.platform !== "other" ? [P.name, { bg: P.color, ink: P.ink }] : null]).filter(Boolean);
    chips.forEach(([t, o]) => { g.font = "600 28px 'Space Grotesk', sans-serif"; const w = g.measureText(t).width + 36; if (x + w > W - 60) { x = 60; y += 62; } x += chip(g, x, y, t, o) + 14; });
    y += 50;

    // message, puis épisodes ou résumé
    const footTop = H - 230;
    g.font = "30px 'Space Grotesk', sans-serif";
    if (s.message && y + 60 < footTop) { y += 52; g.fillStyle = "#ffc93c"; lines(g, "✨ " + s.message, W - 120, 2).forEach((l, i) => { if (i) y += 40; g.fillText(l, 60, y); }); }
    g.fillStyle = "rgba(246,238,220,.85)";
    const plan = s.kind !== "film" && s.parts && s.parts.length > 1 ? C().planOf(s) : [];
    if (plan.length) {
      const room = Math.max(1, Math.floor((footTop - y - 30) / 44));
      plan.slice(0, room).forEach((p) => { y += 44; g.font = "700 30px 'Space Mono', monospace"; g.fillStyle = "#ffc93c"; g.fillText(timeTxt(p.start, lang), 60, y); g.font = "30px 'Space Grotesk', sans-serif"; g.fillStyle = "rgba(246,238,220,.9)"; g.fillText(lines(g, p.title, W - 320, 1)[0] || "", 250, y); });
    } else {
      const syn = fr ? s.synopsis : s.synopsis_en || s.synopsis;
      const room = Math.floor((footTop - y - 30) / 42);
      if (syn && room > 0) { y += 14; lines(g, syn, W - 120, Math.min(5, room)).forEach((l) => { y += 42; g.fillText(l, 60, y); }); }
    }

    // pied : QR vers le programme + appel à venir
    g.fillStyle = "rgba(255,255,255,.06)"; rr(g, 40, H - 210, W - 80, 170, 26); g.fill();
    const mod = window.LEONE_QR ? (() => { try { return LEONE_QR.encode(site() + "#/cinema"); } catch (e) { return null; } })() : null;
    let tx = 80;
    if (mod) {
      const qs = 140, n = mod.length + 4, cell = qs / n, qx = 70, qy = H - 195;
      g.fillStyle = "#fff"; rr(g, qx - 6, qy - 6, qs + 12, qs + 12, 12); g.fill();
      g.fillStyle = "#000"; mod.forEach((row, r) => row.forEach((v, cI) => { if (v) g.fillRect(qx + (cI + 2) * cell, qy + (r + 2) * cell, Math.ceil(cell), Math.ceil(cell)); }));
      tx = qx + qs + 40;
    }
    g.fillStyle = "#f6eedc"; g.font = "700 40px 'Space Grotesk', sans-serif"; g.fillText(L.come, tx, H - 140);
    g.font = "30px 'Space Grotesk', sans-serif"; g.fillStyle = "rgba(246,238,220,.85)"; g.fillText(L.book, tx, H - 96);
    g.font = "24px 'Space Mono', monospace"; g.fillStyle = "#ffc93c"; g.fillText(lines(g, site().replace(/^https?:\/\//, "").replace(/\/$/, ""), W - tx - 70, 1)[0] || "", tx, H - 60);

    const blob = await new Promise((res) => cv.toBlob(res, "image/png"));
    return { blob, url: URL.createObjectURL(blob), poster: isMatch ? crests.every(Boolean) || !(s.teams.home.badge || s.teams.away.badge) : !!real || !s.posterUrl };
  }

  const fileName = (s, lang) => `leone-cinema-${String(s.title).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "seance"}-${new Date(s.startsAt).toISOString().slice(0, 10)}-${lang}.png`;
  const caption = (s, lang) => {
    const L = TX[lang], d = new Date(s.startsAt), m = s.kind === "match" && s.teams ? s.teams : null;
    const t = s.title + (s.episode ? " · " + s.episode : "") + (m && m.comp ? ` (${m.comp})` : "");
    let first = fill(L.capT, { t, d: lang === "fr" ? dayTxt(d, lang).toLowerCase() : dayTxt(d, lang), h: timeTxt(d, lang) });
    if (m) first = first.replace(/^🎬/, "⚽") + (m.channel ? ` 📺 ${m.channel}` : "");
    return `${first}\n${fill(L.capP, { u: site() + "#/cinema" })}`;
  };

  /** Boîte de dialogue : aperçu, téléchargement FR / EN, partage direct (téléphone) et message à coller. */
  async function open(c, s) {
    const uiFr = c.lang() === "fr" || String(c.lang()).startsWith("gcf");
    const U = TX[uiFr ? "fr" : "en"];
    let lang = uiFr ? "fr" : "en";
    const cache = {};
    let dlg = document.getElementById("cineShare");
    if (!dlg) {
      dlg = document.createElement("dialog"); dlg.id = "cineShare"; dlg.className = "cine-dialog cine-share";
      document.body.appendChild(dlg);
      dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-close]")) dlg.close(); });
    }
    dlg.onclose = () => { Object.values(cache).forEach((x) => x && URL.revokeObjectURL(x.url)); dlg.innerHTML = ""; };
    const get = async (l) => (cache[l] = cache[l] || await make(s, l));
    const canShare = (f) => { try { return !!(navigator.canShare && navigator.canShare({ files: [f] })); } catch (e) { return false; } };
    async function paint() {
      dlg.innerHTML = `<div class="cine-dialog-box"><button class="icon-btn cine-dialog-close" data-close aria-label="${c.esc(U.close)}">✕</button>
        <h2>${c.esc(U.dlgT)}</h2><p class="card-meta">${c.esc(U.dlgLead)}</p>
        <div class="cine-viewsw cs-langs" role="tablist">${["fr", "en"].map((l) => `<button type="button" role="tab" class="cine-tab ${lang === l ? "is-on" : ""}" aria-selected="${lang === l}" data-slang="${l}">${l === "fr" ? "🇫🇷 Français" : "🇬🇧 English"}</button>`).join("")}</div>
        <div class="cs-prev" aria-live="polite"><p class="card-meta">⏳ ${c.esc(U.wait)}</p></div>
        <div class="btn-row cs-acts"></div>
        <label class="field cs-cap"><span>${c.esc(U.caption)}</span><textarea rows="3" readonly>${c.esc(caption(s, lang))}</textarea></label>
        <button type="button" class="btn btn-sm" data-scopy>${c.esc(U.copy)}</button></div>`;
      if (!dlg.open) dlg.showModal();
      const r = await get(lang);
      if (!dlg.open) return;
      const file = new File([r.blob], fileName(s, lang), { type: "image/png" });
      dlg.querySelector(".cs-prev").innerHTML = `<img src="${r.url}" alt="${c.esc(s.title)}" width="540" height="675">${r.poster ? "" : `<p class="card-meta">${c.esc(U.noPoster)}</p>`}`;
      dlg.querySelector(".cs-acts").innerHTML = `<a class="btn btn-primary" href="${r.url}" download="${c.esc(file.name)}">${c.esc(U.dl)} (${lang.toUpperCase()})</a>${canShare(file) ? `<button type="button" class="btn" data-sshare>${c.esc(U.share)}</button>` : ""}`;
      const sh = dlg.querySelector("[data-sshare]");
      if (sh) sh.onclick = async () => { try { await navigator.share({ files: [file], text: caption(s, lang) }); } catch (e) { /* annulé */ } };
    }
    if (dlg._lang) dlg.removeEventListener("click", dlg._lang);
    dlg._lang = async (e) => {
      const b = e.target.closest("[data-slang]");
      if (b && b.dataset.slang !== lang) { lang = b.dataset.slang; paint(); return; }
      if (e.target.closest("[data-scopy]")) {
        const txt = caption(s, lang);
        try { await navigator.clipboard.writeText(txt); c.toast(U.copied); } catch (err) { const ta = dlg.querySelector(".cs-cap textarea"); ta.select(); }
      }
    };
    dlg.addEventListener("click", dlg._lang);
    paint();
  }

  window.LEONE_CINESHARE = { make, open, caption, T: TX };
})();
