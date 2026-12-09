/* LEONE — visuels à partager (image PNG 1080×1350) : annonce d'un événement et classement des pronos.
   Même principe que le visuel cinéma : aperçu, version française ou anglaise, téléchargement,
   partage direct depuis un téléphone et message à coller. Aucun nom de famille ni numéro d'appartement :
   le classement n'affiche que les pseudos, l'événement aucun participant. */
(function () {
  "use strict";
  const W = 1080, H = 1350;
  const TX = {
    fr: {
      dlgT: "🖼️ Visuel à partager", dl: "⬇️ Télécharger", share: "📤 Partager", caption: "Message à coller avec l'image",
      copy: "📋 Copier le message", copied: "Message copié ✓", wait: "Préparation de l'image…", close: "Fermer",
      btnEv: "🖼️ Visuel à partager", btnBoard: "🖼️ Image du classement",
      leadEv: "L'annonce de l'événement, prête pour le groupe de la résidence.", leadBoard: "Le classement du moment, prêt à partager (pseudos uniquement).",
      come: "🙋 Dis-nous si tu viens !", answer: "Réponds sur le site", infoBig: "ℹ️ Pas besoin de s'inscrire", infoSmall: "Viens si tu en as envie ! Infos sur le site", capEvI: "Infos : {u}", bring: "On a besoin de", places: "{n} places", free: "Ouvert à tous les résidents",
      board: "CLASSEMENT", pts: "pts", top: "Le top {n}", players: "{n} joueurs", play: "🎯 Viens jouer !", playSub: "Pronostics entre voisins sur le site",
      capEv: "{e} {t} — {d} à {h}{l}.", capEvP: "Infos et inscription : {u}", capBoard: "🏆 Classement {lg} : {p} en tête avec {n} pts !", capBoardP: "Viens jouer : {u}",
      at: "à", today: "AUJOURD'HUI", tonight: "CE SOIR", tomorrow: "DEMAIN", soon: "BIENTÔT"
    },
    en: {
      dlgT: "🖼️ Image to share", dl: "⬇️ Download", share: "📤 Share", caption: "Message to paste with the image",
      copy: "📋 Copy the message", copied: "Message copied ✓", wait: "Preparing the image…", close: "Close",
      btnEv: "🖼️ Image to share", btnBoard: "🖼️ Leaderboard image",
      leadEv: "The event announcement, ready for the residence group.", leadBoard: "Today's leaderboard, ready to share (nicknames only).",
      come: "🙋 Let us know if you're coming!", answer: "Reply on the website", infoBig: "ℹ️ No need to sign up", infoSmall: "Come along if you like! Details on the website", capEvI: "Details: {u}", bring: "We need", places: "{n} spots", free: "Open to all residents",
      board: "LEADERBOARD", pts: "pts", top: "Top {n}", players: "{n} players", play: "🎯 Come and play!", playSub: "Predictions between neighbours on the website",
      capEv: "{e} {t} — {d} at {h}{l}.", capEvP: "Details and sign-up: {u}", capBoard: "🏆 {lg} leaderboard: {p} leads with {n} pts!", capBoardP: "Come and play: {u}",
      at: "at", today: "TODAY", tonight: "TONIGHT", tomorrow: "TOMORROW", soon: "COMING UP"
    }
  };
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  const site = () => location.origin + location.pathname.replace(/[^/]*$/, "");
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const dayTxt = (d, fr) => cap(d.toLocaleDateString(fr ? "fr-FR" : "en-GB", { weekday: "long", day: "numeric", month: "long" }));
  const timeTxt = (d, fr) => (fr ? `${d.getHours()}h${String(d.getMinutes()).padStart(2, "0")}` : d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }));
  const loc = (o, k, fr) => (fr ? o[k] : o[k + "_en"] || o[k]) || "";
  const slug = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "leone";
  // couleurs des thèmes d'événement (mêmes que le site)
  const THEMES = {
    sunset: ["#ffd23f", "#ff5a1f", "#ff4f8b"], ocean: ["#19b5a5", "#1d3fbb", "#14123a"], neon: ["#7b5cff", "#ff4f8b", "#14123a"],
    forest: ["#9be15d", "#19b5a5", "#14123a"], tricolore: ["#1d3fbb", "#fffaf0", "#e63946"], gold: ["#ffc93c", "#ff9f1c", "#5c3d00"]
  };

  /* ---------- dessin ---------- */
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function lines(g, text, maxW, max) {
    const words = String(text || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
    const out = []; let cur = "";
    for (const w of words) { const t = cur ? cur + " " + w : w; if (g.measureText(t).width <= maxW || !cur) cur = t; else { out.push(cur); cur = w; } }
    if (cur) out.push(cur);
    if (out.length > max) { out.length = max; let l = out[max - 1]; while (l && g.measureText(l + "…").width > maxW) l = l.replace(/\s*\S+$/, ""); out[max - 1] = (l || "") + "…"; }
    return out.map((l) => { while (g.measureText(l).width > maxW && l.length > 2) l = l.slice(0, -2) + "…"; return l; });
  }
  async function fonts() { try { await Promise.all(["48px Audiowide", "700 28px 'Space Grotesk'", "24px 'Space Mono'"].map((f) => document.fonts.load(f))); } catch (e) { /* polices système */ } }
  function logo(g, x, y, ink) {
    const gr = g.createLinearGradient(0, y - 30, 0, y + 30); gr.addColorStop(0, "#ffd23f"); gr.addColorStop(.7, "#ff5a1f");
    g.save(); g.beginPath(); g.arc(x, y, 30, 0, 7); g.clip(); g.fillStyle = gr; g.fillRect(x - 30, y - 30, 60, 60);
    g.fillStyle = "#14123a"; for (let yy = y + 4; yy < y + 34; yy += 9) g.fillRect(x - 30, yy, 60, 4); g.restore();
    g.fillStyle = ink; g.font = "44px Audiowide, sans-serif"; g.textAlign = "left"; g.fillText("LEONE", x + 48, y + 16);
  }
  function qrFooter(g, hash, big, small, dark) {
    g.fillStyle = dark ? "rgba(255,255,255,.08)" : "rgba(20,18,58,.06)"; rr(g, 40, H - 210, W - 80, 170, 26); g.fill();
    const mod = window.LEONE_QR ? (() => { try { return LEONE_QR.encode(site() + hash); } catch (e) { return null; } })() : null;
    let tx = 80;
    if (mod) {
      const qs = 140, n = mod.length + 4, cell = qs / n, qx = 70, qy = H - 195;
      g.fillStyle = "#fff"; rr(g, qx - 6, qy - 6, qs + 12, qs + 12, 12); g.fill();
      g.fillStyle = "#000"; mod.forEach((row, r) => row.forEach((v, ci) => { if (v) g.fillRect(qx + (ci + 2) * cell, qy + (r + 2) * cell, Math.ceil(cell), Math.ceil(cell)); }));
      tx = qx + qs + 40;
    }
    const ink = dark ? "#f6eedc" : "#14123a";
    g.textAlign = "left"; g.fillStyle = ink; g.font = "700 40px 'Space Grotesk', sans-serif"; g.fillText(lines(g, big, W - tx - 70, 1)[0] || "", tx, H - 140);
    g.font = "30px 'Space Grotesk', sans-serif"; g.globalAlpha = .85; g.fillText(lines(g, small, W - tx - 70, 1)[0] || "", tx, H - 96); g.globalAlpha = 1;
    g.font = "24px 'Space Mono', monospace"; g.fillStyle = dark ? "#ffc93c" : "#ff5a1f";
    g.fillText(lines(g, site().replace(/^https?:\/\//, "").replace(/\/$/, ""), W - tx - 70, 1)[0] || "", tx, H - 60);
  }
  const toBlob = (cv) => new Promise((res) => cv.toBlob(res, "image/png"));
  function relTag(d, L) {
    const t0 = new Date(); t0.setHours(0, 0, 0, 0); const d0 = new Date(d); d0.setHours(0, 0, 0, 0);
    const n = Math.round((d0 - t0) / 864e5);
    return n === 0 ? (d.getHours() >= 17 ? L.tonight : L.today) : n === 1 ? L.tomorrow : L.soon;
  }

  /** Annonce d'un événement : ev = événement du site (titre, date, lieu, description, besoins). */
  async function makeEvent(ev, lang) {
    const fr = lang === "fr", L = TX[fr ? "fr" : "en"];
    await fonts();
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g = cv.getContext("2d");
    const [c1, c2, c3] = THEMES[ev.theme] || THEMES.sunset;
    // fond : crème + grand soleil rayé aux couleurs du thème
    g.fillStyle = "#fffaf0"; g.fillRect(0, 0, W, H);
    let gr = g.createLinearGradient(0, 0, W, 760); gr.addColorStop(0, c1); gr.addColorStop(.55, c2); gr.addColorStop(1, c3);
    g.fillStyle = gr; g.fillRect(0, 0, W, 760);
    g.save(); g.globalAlpha = .9; gr = g.createLinearGradient(0, 80, 0, 420); gr.addColorStop(0, "#ffd23f"); gr.addColorStop(1, "#ff5a1f");
    g.beginPath(); g.arc(W - 190, 250, 170, 0, 7); g.fillStyle = gr; g.fill();
    g.fillStyle = c3; for (let yy = 272; yy < 420; yy += 30) g.fillRect(W - 360, yy, 340, 10 + (yy - 272) / 16); g.restore();
    // bande ondulée
    g.fillStyle = "#fffaf0"; g.beginPath(); g.moveTo(0, 760);
    for (let x = 0; x <= W; x += 20) g.lineTo(x, 740 + Math.sin(x / 60) * 14); g.lineTo(W, 800); g.lineTo(0, 800); g.closePath(); g.fill();
    logo(g, 90, 86, "#14123a");
    // étiquette + emoji
    const d = new Date(ev.start);
    g.font = "700 26px 'Space Mono', monospace"; const tag = `${relTag(d, L)}${loc(ev, "category", fr) ? " · " + loc(ev, "category", fr).toUpperCase() : ""}`;
    const tw = g.measureText(tag).width + 40; g.fillStyle = "#14123a"; rr(g, 60, 170, tw, 54, 27); g.fill();
    g.fillStyle = "#ffc93c"; g.fillText(tag, 80, 207);
    g.font = "140px serif"; g.fillText(ev.emoji || "🎉", 60, 400);
    // titre
    let size = 96, tl;
    for (; size >= 52; size -= 4) { g.font = `${size}px Audiowide, sans-serif`; tl = lines(g, loc(ev, "title", fr), W - 140, 3); if (tl.length <= 2 || size <= 60) break; }
    g.fillStyle = "#14123a"; let y = 450;
    g.save(); g.shadowColor = "rgba(255,255,255,.6)"; g.shadowBlur = 0; g.shadowOffsetX = 4; g.shadowOffsetY = 4;
    tl.forEach((l) => { y += size * 1.05; g.fillText(l, 60, y); }); g.restore();
    // date / heure / lieu
    y = Math.max(y + 40, 820);
    g.fillStyle = "#14123a"; g.font = "700 46px 'Space Grotesk', sans-serif"; g.fillText(dayTxt(d, fr), 60, y);
    y += 92; g.fillStyle = "#ff5a1f";
    const end = ev.end ? new Date(ev.end) : null;
    const hours = timeTxt(d, fr) + (end && end > d ? " → " + timeTxt(end, fr) : "");
    let hs = 96; do { g.font = `${hs}px Audiowide, sans-serif`; hs -= 6; } while (g.measureText(hours).width > W - 120 && hs > 40);
    g.fillText(hours, 60, y);
    y += 56; g.font = "600 32px 'Space Grotesk', sans-serif"; g.fillStyle = "#5d5a7d";
    const where = [loc(ev, "location", fr) ? "📍 " + loc(ev, "location", fr) : "", ev.capacity && !ev.infoOnly ? "👥 " + fill(L.places, { n: ev.capacity }) : L.free].filter(Boolean).join("   ");
    g.fillText(lines(g, where, W - 120, 1)[0] || "", 60, y);
    // besoins ou description
    const footTop = H - 230;
    const needs = (ev.items || []).slice(0, 6).map((it) => `${it.emoji || "•"} ${loc(it, "label", fr)}`);
    g.font = "30px 'Space Grotesk', sans-serif"; g.fillStyle = "#14123a";
    if (needs.length && y + 100 < footTop) {
      y += 60; g.font = "700 30px 'Space Grotesk', sans-serif"; g.fillText(L.bring + " :", 60, y);
      g.font = "30px 'Space Grotesk', sans-serif"; lines(g, needs.join("  ·  "), W - 120, Math.max(1, Math.floor((footTop - y - 20) / 42))).forEach((l) => { y += 42; g.fillText(l, 60, y); });
    } else if (loc(ev, "description", fr)) {
      const room = Math.floor((footTop - y - 30) / 42);
      if (room > 0) { y += 14; lines(g, loc(ev, "description", fr), W - 120, Math.min(4, room)).forEach((l) => { y += 42; g.fillText(l, 60, y); }); }
    }
    qrFooter(g, "#/event/" + encodeURIComponent(ev.id), ev.infoOnly ? L.infoBig : L.come, ev.infoOnly ? L.infoSmall : L.answer, false);
    return toBlob(cv);
  }

  /** Classement des pronos : list = [{ rank, pseudo, points, good, played }], league = nom affiché. */
  async function makeBoard(data, lang) {
    const fr = lang === "fr", L = TX[fr ? "fr" : "en"];
    await fonts();
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g = cv.getContext("2d");
    let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#221f5c"); gr.addColorStop(1, "#0b0a24"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    gr = g.createRadialGradient(W / 2, 330, 20, W / 2, 330, 620); gr.addColorStop(0, "rgba(255,201,60,.35)"); gr.addColorStop(1, "rgba(255,201,60,0)"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // confettis
    const conf = ["#ffc93c", "#ff5a1f", "#ff4f8b", "#19b5a5", "#7b5cff"];
    for (let i = 0; i < 70; i++) { const x = (i * 137) % W, yy = (i * 89) % 520 + 20; g.fillStyle = conf[i % 5]; g.save(); g.translate(x, yy); g.rotate(i); g.fillRect(-6, -3, 12, 6); g.restore(); }
    logo(g, 90, 86, "#f6eedc");
    g.textAlign = "center"; g.fillStyle = "#ffc93c"; g.font = "700 30px 'Space Mono', monospace"; g.fillText(`🏆 ${L.board}`, W / 2, 200);
    g.fillStyle = "#f6eedc"; g.font = "64px Audiowide, sans-serif"; g.fillText(lines(g, data.league, W - 120, 1)[0] || "", W / 2, 280);
    if (data.sub) { g.font = "28px 'Space Grotesk', sans-serif"; g.globalAlpha = .8; g.fillText(lines(g, data.sub, W - 120, 1)[0] || "", W / 2, 326); g.globalAlpha = 1; }
    const list = (data.list || []).slice(0, 10);
    // podium (3 premiers)
    const podium = [[0, W / 2, 230, "#ffc93c"], [1, W / 2 - 300, 170, "#d7d7e6"], [2, W / 2 + 300, 130, "#e09a5b"]];
    const base = 700;
    podium.forEach(([i, x, h, col]) => {
      const r = list[i]; if (!r) return;
      g.fillStyle = col; rr(g, x - 130, base - h, 260, h, 18); g.fill();
      g.fillStyle = "#14123a"; g.font = "64px Audiowide, sans-serif"; g.fillText(String(i + 1), x, base - h + 74);
      g.fillStyle = "#f6eedc"; g.font = "700 38px 'Space Grotesk', sans-serif"; g.fillText(lines(g, r.pseudo, 280, 1)[0] || "", x, base - h - 66);
      g.fillStyle = "#ffc93c"; g.font = "700 32px 'Space Mono', monospace"; g.fillText(`${r.points} ${L.pts}`, x, base - h - 22);
    });
    // suite du classement
    let y = base + 40;
    g.textAlign = "left";
    list.slice(3).forEach((r) => {
      if (y + 56 > H - 230) return;
      g.fillStyle = "rgba(255,255,255,.07)"; rr(g, 60, y, W - 120, 52, 14); g.fill();
      g.fillStyle = "#ffc93c"; g.font = "700 28px 'Space Mono', monospace"; g.fillText(String(r.rank), 84, y + 36);
      g.fillStyle = "#f6eedc"; g.font = "600 30px 'Space Grotesk', sans-serif"; g.fillText(lines(g, r.pseudo, W - 420, 1)[0] || "", 150, y + 36);
      g.textAlign = "right"; g.fillStyle = "#f6eedc"; g.font = "700 28px 'Space Mono', monospace"; g.fillText(`${r.points} ${L.pts}`, W - 84, y + 36); g.textAlign = "left";
      y += 62;
    });
    if (data.total) { g.textAlign = "center"; g.fillStyle = "rgba(246,238,220,.7)"; g.font = "26px 'Space Grotesk', sans-serif"; g.fillText(fill(L.players, { n: data.total }), W / 2, H - 240); g.textAlign = "left"; }
    qrFooter(g, data.hash || "#/paris", L.play, L.playSub, true);
    return toBlob(cv);
  }

  /** Boîte de dialogue commune : opt = { lead, name, make(lang) → blob, caption(lang) → texte }. */
  function open(c, opt) {
    const uiFr = c.lang() === "fr" || String(c.lang()).startsWith("gcf");
    const U = TX[uiFr ? "fr" : "en"];
    let lang = uiFr ? "fr" : "en";
    const cache = {};
    let dlg = document.getElementById("leoneShare");
    if (!dlg) {
      dlg = document.createElement("dialog"); dlg.id = "leoneShare"; dlg.className = "cine-dialog cine-share";
      document.body.appendChild(dlg);
      dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-close]")) dlg.close(); });
    }
    dlg.onclose = () => { Object.values(cache).forEach((x) => x && URL.revokeObjectURL(x.url)); dlg.innerHTML = ""; };
    const get = async (l) => { if (!cache[l]) { const blob = await opt.make(l); cache[l] = { blob, url: URL.createObjectURL(blob) }; } return cache[l]; };
    const canShare = (f) => { try { return !!(navigator.canShare && navigator.canShare({ files: [f] })); } catch (e) { return false; } };
    async function paint() {
      dlg.innerHTML = `<div class="cine-dialog-box"><button class="icon-btn cine-dialog-close" data-close aria-label="${c.esc(U.close)}">✕</button>
        <h2>${c.esc(U.dlgT)}</h2><p class="card-meta">${c.esc(opt.lead(U))}</p>
        <div class="cine-viewsw cs-langs" role="tablist">${["fr", "en"].map((l) => `<button type="button" role="tab" class="cine-tab ${lang === l ? "is-on" : ""}" aria-selected="${lang === l}" data-slang="${l}">${l === "fr" ? "🇫🇷 Français" : "🇬🇧 English"}</button>`).join("")}</div>
        <div class="cs-prev" aria-live="polite"><p class="card-meta">⏳ ${c.esc(U.wait)}</p></div>
        <div class="btn-row cs-acts"></div>
        <label class="field cs-cap"><span>${c.esc(U.caption)}</span><textarea rows="3" readonly>${c.esc(opt.caption(lang))}</textarea></label>
        <button type="button" class="btn btn-sm" data-scopy>${c.esc(U.copy)}</button></div>`;
      if (!dlg.open) dlg.showModal();
      const r = await get(lang);
      if (!dlg.open) return;
      const file = new File([r.blob], `${opt.name}-${lang}.png`, { type: "image/png" });
      dlg.querySelector(".cs-prev").innerHTML = `<img src="${r.url}" alt="" width="540" height="675">`;
      dlg.querySelector(".cs-acts").innerHTML = `<a class="btn btn-primary" href="${r.url}" download="${c.esc(file.name)}">${c.esc(U.dl)} (${lang.toUpperCase()})</a>${canShare(file) ? `<button type="button" class="btn" data-sshare>${c.esc(U.share)}</button>` : ""}`;
      const sh = dlg.querySelector("[data-sshare]");
      if (sh) sh.onclick = async () => { try { await navigator.share({ files: [file], text: opt.caption(lang) }); } catch (e) { /* annulé */ } };
    }
    if (dlg._h) dlg.removeEventListener("click", dlg._h);
    dlg._h = async (e) => {
      const b = e.target.closest("[data-slang]");
      if (b && b.dataset.slang !== lang) { lang = b.dataset.slang; paint(); return; }
      if (e.target.closest("[data-scopy]")) {
        try { await navigator.clipboard.writeText(opt.caption(lang)); c.toast(U.copied); } catch (err) { dlg.querySelector(".cs-cap textarea").select(); }
      }
    };
    dlg.addEventListener("click", dlg._h);
    paint();
  }

  function openEvent(c, ev) {
    open(c, {
      lead: (U) => U.leadEv, name: `leone-${slug(ev.title)}-${String(ev.start).slice(0, 10)}`,
      make: (l) => makeEvent(ev, l),
      caption: (l) => {
        const L = TX[l], fr = l === "fr", d = new Date(ev.start), where = loc(ev, "location", fr);
        return `${fill(L.capEv, { e: ev.emoji || "🎉", t: loc(ev, "title", fr), d: fr ? dayTxt(d, fr).toLowerCase() : dayTxt(d, fr), h: timeTxt(d, fr), l: where ? ", " + where : "" })}\n${fill(ev.infoOnly ? L.capEvI : L.capEvP, { u: site() + "#/event/" + encodeURIComponent(ev.id) })}`;
      }
    });
  }
  function openBoard(c, data) {
    open(c, {
      lead: (U) => U.leadBoard, name: `leone-classement-${slug(data.league)}-${new Date().toLocaleDateString("sv-SE")}`,
      make: (l) => makeBoard(data, l),
      caption: (l) => { const L = TX[l], top = (data.list || [])[0]; return `${top ? fill(L.capBoard, { lg: data.league, p: top.pseudo, n: top.points }) : "🏆 " + data.league}\n${fill(L.capBoardP, { u: site() + (data.hash || "#/paris") })}`; }
    });
  }
  const btn = (c, kind) => TX[c.lang() === "fr" || String(c.lang()).startsWith("gcf") ? "fr" : "en"][kind === "board" ? "btnBoard" : "btnEv"];

  // open / kit : réutilisés par les visuels du cinéma (affiche du mois, récap « Mon année ciné »)
  window.LEONE_SHAREVIS = { openEvent, openBoard, makeEvent, makeBoard, btn, open, kit: { W, H, rr, lines, fonts, logo, qrFooter, toBlob, slug, site } };
})();
