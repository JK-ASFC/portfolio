/* LEONE — Cinéma : 🎟️ carte de fidélité (badges à 5, 10 et 25 films), mes chiffres, 🎁 « Mon année ciné » (image à partager),
   📊 la salle LEONE en chiffres, 🖼️ affiche du programme du mois, ✍️ critique de la semaine.
   Rien n'est lié à un nom : les films vus viennent de « Je viens » sur cet appareil. */
(function () {
  "use strict";
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const BADGES = [[5, "🥉"], [10, "🥈"], [25, "🥇"]];
  const TX = {
    fr: {
      cardT: "🎟️ Ma carte ciné", cardLead: "Un tampon par film vu (quand tu as cliqué « Je viens »). Badges à 5, 10 et 25 films !",
      badges: ["Cinéphile", "Habitué·e de la salle", "Pilier du cinéma LEONE"], next: "Encore {n} film(s) pour le badge {b}", all: "Tous les badges débloqués, bravo ! 🏆",
      meT: "📈 Mes chiffres", films: "films vus", avg: "ma note moyenne", genre: "genre préféré", since: "depuis",
      wrapBtn: "🎁 Mon année ciné (image à partager)", wrapLead: "Ton récap de l'année au cinéma LEONE, prêt pour le groupe.",
      roomT: "📊 La salle LEONE en {y}", sessions: "séances", viewers: "spectateurs", hours: "heures de film", ratings: "notes données", avgRoom: "note moyenne",
      top: "🏆 Les mieux notés", crowd: "🙋 Le plus de monde", day: "📅 Le jour préféré", genres: "🎭 Genres", days: ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"],
      posterBtn: "🖼️ Affiche du mois", posterLead: "Le programme du mois en une image, prêt pour le groupe de la résidence.",
      reviewT: "✍️ La critique de la semaine", anon: "un·e voisin·e",
      img: { year: "MON ANNÉE CINÉ", films: "films vus au cinéma LEONE", fav: "Mon genre préféré", best: "Mon coup de cœur", seen: "Mes films", cta: "🎬 Viens au cinéma LEONE !", ctaSub: "Programme et « Je viens » sur le site",
        prog: "PROGRAMME DU CINÉMA", none: "Programme à venir", more: "+ {n} autre(s) séance(s)", come: "🙋 Dis-nous si tu viens !", comeSub: "Programme complet sur le site", free: "Entrée libre · salle LEONE" },
      capW: "🎬 Mon année au cinéma LEONE : {n} film(s) vu(s) ! {u}", capP: "🎬 Le programme du cinéma LEONE ce mois-ci 🍿 {u}"
    },
    en: {
      cardT: "🎟️ My cinema card", cardLead: "One stamp per film seen (when you said “I'm coming”). Badges at 5, 10 and 25 films!",
      badges: ["Film lover", "Regular", "LEONE cinema pillar"], next: "{n} more film(s) for the {b} badge", all: "All badges unlocked, well done! 🏆",
      meT: "📈 My numbers", films: "films seen", avg: "my average rating", genre: "favourite genre", since: "since",
      wrapBtn: "🎁 My cinema year (image to share)", wrapLead: "Your year at the LEONE cinema, ready for the group chat.",
      roomT: "📊 The LEONE room in {y}", sessions: "screenings", viewers: "viewers", hours: "hours of film", ratings: "ratings given", avgRoom: "average rating",
      top: "🏆 Top rated", crowd: "🙋 Biggest crowd", day: "📅 Favourite day", genres: "🎭 Genres", days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      posterBtn: "🖼️ Monthly poster", posterLead: "This month's programme in one image, ready for the residence group.",
      reviewT: "✍️ Review of the week", anon: "a neighbour",
      img: { year: "MY CINEMA YEAR", films: "films seen at the LEONE cinema", fav: "My favourite genre", best: "My favourite", seen: "My films", cta: "🎬 Come to the LEONE cinema!", ctaSub: "Programme and “I'm coming” on the website",
        prog: "CINEMA PROGRAMME", none: "Programme coming soon", more: "+ {n} more screening(s)", come: "🙋 Tell us if you're coming!", comeSub: "Full programme on the website", free: "Free entry · LEONE room" },
      capW: "🎬 My year at the LEONE cinema: {n} film(s) seen! {u}", capP: "🎬 This month at the LEONE cinema 🍿 {u}"
    }
  };
  const T = (c) => TX[isFr(c) ? "fr" : "en"];
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  const num = (c, n) => Number(n || 0).toLocaleString(c.locale(), { maximumFractionDigits: 1 });
  const favGenre = (seen) => {
    const n = {};
    seen.forEach((x) => String(x.genre || "").split(/\s*[·,/]\s*/).filter(Boolean).forEach((g) => { n[g] = (n[g] || 0) + 1; }));
    return Object.entries(n).sort((a, b) => b[1] - a[1])[0];
  };

  /* ---------- 🎟️ carte de fidélité ---------- */
  function cardHTML(c, n) {
    const L = T(c), cells = 25, nextB = BADGES.find(([k]) => n < k);
    return `<section class="panel mf-sec cs-card"><h2>${c.esc(L.cardT)}</h2><p class="card-meta">${c.esc(L.cardLead)}</p>
      <div class="cs-stamps" role="img" aria-label="${c.esc(`${n} / ${cells}`)}">${Array.from({ length: cells }, (_, i) => {
        const b = BADGES.find(([k]) => k === i + 1);
        return `<span class="cs-stamp ${i < n ? "is-on" : ""} ${b ? "is-badge" : ""}">${i < n ? (b ? b[1] : "🎬") : b ? b[1] : i + 1}</span>`;
      }).join("")}</div>
      <div class="cs-badges">${BADGES.map(([k, e], i) => `<span class="cs-badge ${n >= k ? "is-on" : ""}">${e} ${c.esc(L.badges[i])} <small>(${k})</small></span>`).join("")}</div>
      <p class="card-meta">${c.esc(nextB ? fill(L.next, { n: nextB[0] - n, b: `${nextB[1]} ${L.badges[BADGES.indexOf(nextB)]}` }) : L.all)}</p></section>`;
  }

  /* ---------- 📊 la salle en chiffres ---------- */
  function roomHTML(c, st) {
    if (!st || !st.sessions) return "";
    const L = T(c);
    const tile = (v, l) => `<div class="cs-tile"><strong>${c.esc(v)}</strong><span>${c.esc(l)}</span></div>`;
    return `<section class="panel mf-sec"><h2>${c.esc(fill(L.roomT, { y: st.year }))}</h2>
      <div class="cs-tiles">${tile(num(c, st.sessions), L.sessions)}${tile(num(c, st.viewers), L.viewers)}${tile(num(c, Math.round(st.minutes / 60)), L.hours)}${tile(num(c, st.ratings), L.ratings)}${st.avg ? tile(`${num(c, st.avg)} ★`, L.avgRoom) : ""}</div>
      ${(st.top || []).length ? `<p><strong>${c.esc(L.top)}</strong> · ${st.top.map((x) => `${c.esc(x.title)} <small>(${num(c, x.avg)} ★)</small>`).join(" · ")}</p>` : ""}
      ${st.crowd ? `<p><strong>${c.esc(L.crowd)}</strong> · ${c.esc(st.crowd.title)} <small>(👥 ${num(c, st.crowd.seats)})</small></p>` : ""}
      ${st.weekday ? `<p><strong>${c.esc(L.day)}</strong> · ${c.esc(L.days[st.weekday - 1])}</p>` : ""}
      ${(st.genres || []).length ? `<p><strong>${c.esc(L.genres)}</strong> · ${st.genres.map((x) => c.esc(x.g)).join(", ")}</p>` : ""}
    </section>`;
  }

  /* ---------- Mes films : carte, mes chiffres, récap, la salle ---------- */
  async function renderMine(c, box, d) {
    if (!box) return;
    const L = T(c), seen = (d && d.seen) || [];
    const rated = seen.filter((x) => x.stars), avg = rated.length ? rated.reduce((n, x) => n + x.stars, 0) / rated.length : 0, fg = favGenre(seen);
    const first = seen.length ? seen[seen.length - 1].starts_at : null;
    const tile = (v, l) => `<div class="cs-tile"><strong>${c.esc(v)}</strong><span>${c.esc(l)}</span></div>`;
    box.innerHTML = `${cardHTML(c, seen.length)}
      ${seen.length ? `<section class="panel mf-sec"><h2>${c.esc(L.meT)}</h2>
        <div class="cs-tiles">${tile(num(c, seen.length), L.films)}${avg ? tile(`${num(c, avg)} ★`, L.avg) : ""}${fg ? tile(fg[0], L.genre) : ""}${first ? tile(new Date(first).toLocaleDateString(c.locale(), { month: "short", year: "numeric" }), L.since) : ""}</div>
        <div class="btn-row"><button type="button" class="btn btn-primary" data-cswrap>${c.esc(L.wrapBtn)}</button></div></section>` : ""}
      <div data-csroom></div>`;
    const w = box.querySelector("[data-cswrap]");
    if (w) w.onclick = () => openWrapped(c, seen);
    const st = await Store.cinemaStatsPublic().catch(() => null);
    const r = box.querySelector("[data-csroom]"); if (r) r.innerHTML = roomHTML(c, st);
  }

  /* ---------- 🎨 images (1080 × 1350) ---------- */
  const K = () => window.LEONE_SHAREVIS.kit;
  function bg(g, W, H) {
    let gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, "#2a0636"); gr.addColorStop(.55, "#14123a"); gr.addColorStop(1, "#05020c"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    gr = g.createRadialGradient(W * .8, 160, 10, W * .8, 160, 640); gr.addColorStop(0, "rgba(255,90,31,.45)"); gr.addColorStop(1, "rgba(255,90,31,0)"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    gr = g.createRadialGradient(120, H * .62, 10, 120, H * .62, 600); gr.addColorStop(0, "rgba(255,201,60,.22)"); gr.addColorStop(1, "rgba(255,201,60,0)"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = "#ffd98a"; for (let x = 20; x < W; x += 40) { g.beginPath(); g.arc(x, 12, 5, 0, 7); g.fill(); }
  }
  async function makeWrapped(seen, lang) {
    const k = K(), L = TX[lang], I = L.img, W = k.W, H = k.H;
    await k.fonts();
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d");
    bg(g, W, H); k.logo(g, 90, 86, "#f6eedc");
    const year = new Date().getFullYear(), list = seen.filter((x) => new Date(x.starts_at).getFullYear() === year);
    const use = list.length ? list : seen;
    g.fillStyle = "#ffc93c"; g.font = "700 30px 'Space Mono', monospace"; g.textAlign = "left"; g.fillText(`${I.year} · ${list.length ? year : ""}`.replace(/ · $/, ""), 70, 210);
    g.fillStyle = "#f6eedc"; g.font = "240px Audiowide, sans-serif"; g.save(); g.shadowColor = "rgba(255,90,31,.8)"; g.shadowBlur = 40; g.fillText(String(use.length), 60, 450); g.restore();
    g.font = "700 40px 'Space Grotesk', sans-serif"; k.lines(g, I.films, W - 140, 2).forEach((l, i) => g.fillText(l, 70, 520 + i * 50));
    let y = 640;
    const fg = favGenre(use), best = use.filter((x) => x.stars).sort((a, b) => b.stars - a.stars)[0];
    const card = (label, val) => {
      g.fillStyle = "rgba(255,255,255,.08)"; k.rr(g, 60, y, W - 120, 120, 24); g.fill();
      g.fillStyle = "#ffc93c"; g.font = "26px 'Space Mono', monospace"; g.fillText(label.toUpperCase(), 92, y + 44);
      g.fillStyle = "#f6eedc"; g.font = "700 40px 'Space Grotesk', sans-serif"; g.fillText(k.lines(g, val, W - 190, 1)[0] || "", 92, y + 94); y += 140;
    };
    if (fg) card(I.fav, fg[0]);
    if (best) card(I.best, `${best.title} ${"★".repeat(best.stars)}`);
    const titles = use.slice(0, 8).map((x) => x.title);
    if (titles.length && y < H - 330) {
      g.fillStyle = "#ffc93c"; g.font = "26px 'Space Mono', monospace"; g.fillText(I.seen.toUpperCase(), 70, y + 30);
      g.fillStyle = "rgba(246,238,220,.85)"; g.font = "30px 'Space Grotesk', sans-serif";
      k.lines(g, titles.join(" · "), W - 140, Math.max(1, Math.floor((H - 300 - y - 40) / 40))).forEach((l, i) => g.fillText(l, 70, y + 76 + i * 40));
    }
    const b = BADGES.filter(([n]) => use.length >= n).pop();
    if (b) { g.font = "120px sans-serif"; g.textAlign = "right"; g.fillText(b[1], W - 70, 450); g.textAlign = "left"; }
    k.qrFooter(g, "#/cinema", I.cta, I.ctaSub, true);
    return k.toBlob(cv);
  }
  function openWrapped(c, seen) {
    const k = K();
    window.LEONE_SHAREVIS.open(c, { lead: () => T(c).wrapLead, name: `leone-mon-annee-cine-${new Date().getFullYear()}`, make: (l) => makeWrapped(seen, l),
      caption: (l) => fill(TX[l].capW, { n: seen.length, u: k.site() + "#/cinema" }) });
  }

  /** Affiche du programme du mois (séances du mois en cours, ou du mois suivant après le 25). */
  async function makeMonthPoster(list, lang) {
    const k = K(), L = TX[lang], I = L.img, W = k.W, H = k.H, loc = lang === "fr" ? "fr-FR" : "en-GB";
    await k.fonts();
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d");
    bg(g, W, H); k.logo(g, 90, 86, "#f6eedc");
    const now = new Date(), ref = now.getDate() > 25 && !list.some((s) => new Date(s.startsAt).getMonth() === now.getMonth() && new Date(s.startsAt) > now) ? new Date(now.getFullYear(), now.getMonth() + 1, 1) : now;
    const items = list.filter((s) => !s.private && new Date(s.startsAt).getMonth() === ref.getMonth() && new Date(s.startsAt).getFullYear() === ref.getFullYear() && new Date(s.startsAt).getTime() + 3 * 3600e3 > now.getTime());
    const month = ref.toLocaleDateString(loc, { month: "long", year: "numeric" });
    g.fillStyle = "#ffc93c"; g.font = "700 30px 'Space Mono', monospace"; g.fillText(I.prog, 70, 210);
    g.fillStyle = "#f6eedc"; g.font = "96px Audiowide, sans-serif"; g.save(); g.shadowColor = "rgba(255,90,31,.8)"; g.shadowBlur = 30;
    g.fillText(k.lines(g, month.charAt(0).toUpperCase() + month.slice(1), W - 140, 1)[0], 64, 320); g.restore();
    let y = 400;
    const max = 8;
    if (!items.length) { g.font = "700 44px 'Space Grotesk', sans-serif"; g.fillText(I.none, 70, y + 60); }
    items.slice(0, max).forEach((s, i) => {
      const d = new Date(s.startsAt);
      g.fillStyle = i % 2 ? "rgba(255,255,255,.05)" : "rgba(255,255,255,.1)"; k.rr(g, 60, y, W - 120, 82, 18); g.fill();
      g.fillStyle = "#ffc93c"; g.font = "700 28px 'Space Mono', monospace"; g.textAlign = "left";
      g.fillText(d.toLocaleDateString(loc, { weekday: "short", day: "numeric" }).toUpperCase(), 88, y + 52);
      g.fillText(d.toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" }), 300, y + 52);
      g.fillStyle = "#f6eedc"; g.font = "700 34px 'Space Grotesk', sans-serif";
      const tag = s.audio && s.audio !== "vf" ? `  ${String(s.audio).toUpperCase()}` : "";
      g.fillText(k.lines(g, s.title + (s.episode ? " · " + s.episode : "") + tag, W - 120 - 400, 1)[0] || "", 440, y + 53);
      y += 94;
    });
    if (items.length > max) { g.fillStyle = "rgba(246,238,220,.75)"; g.font = "30px 'Space Grotesk', sans-serif"; g.fillText(fill(I.more, { n: items.length - max }), 70, y + 30); y += 50; }
    g.fillStyle = "rgba(246,238,220,.75)"; g.font = "28px 'Space Grotesk', sans-serif"; g.fillText(I.free, 70, Math.min(y + 40, H - 240));
    k.qrFooter(g, "#/cinema", I.come, I.comeSub, true);
    return k.toBlob(cv);
  }
  function openMonthPoster(c, list) {
    const k = K();
    window.LEONE_SHAREVIS.open(c, { lead: () => T(c).posterLead, name: `leone-programme-cinema-${new Date().toISOString().slice(0, 7)}`, make: (l) => makeMonthPoster(list, l),
      caption: (l) => fill(TX[l].capP, { u: k.site() + "#/cinema" }) });
  }

  /* ---------- ✍️ critique de la semaine ---------- */
  function reviewHTML(c, r) {
    if (!r || !r.comment) return "";
    const L = T(c);
    return `<figure class="cs-review"><figcaption><strong>${c.esc(L.reviewT)}</strong> · ${c.esc(r.title)} <span class="cs-review-st" aria-label="${r.stars}/5">${"★".repeat(r.stars)}</span></figcaption>
      <blockquote>« ${c.esc(r.comment)} »</blockquote><p class="card-meta">— ${c.esc(r.name || L.anon)}</p></figure>`;
  }

  window.LEONE_CINESTATS = { renderMine, openWrapped, openMonthPoster, makeWrapped, makeMonthPoster, reviewHTML, T };
})();
