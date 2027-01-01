/* LEONE — cinéma : outils partagés par le site (onglet Cinéma, Organiser) et les écrans (cinema.html). */
(function () {
  "use strict";
  const PLATFORMS = {
    disney: { name: "Disney+", color: "#113ccf", ink: "#fff" },
    netflix: { name: "Netflix", color: "#e50914", ink: "#fff" },
    prime: { name: "Prime Video", color: "#00a8e1", ink: "#04121b" },
    youtube: { name: "YouTube", color: "#ff0033", ink: "#fff" },
    other: { name: "Autre / Other", color: "#555", ink: "#fff" }
  };
  const AGES = { tp: { fr: "Tous publics", en: "All ages" }, 10: { fr: "-10 ans", en: "10+" }, 12: { fr: "-12 ans", en: "12+" }, 16: { fr: "-16 ans", en: "16+" }, 18: { fr: "-18 ans", en: "18+" } };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

  /** Identifiant YouTube (11 caractères) depuis un lien ou un identifiant. */
  function ytId(s) {
    s = String(s || "").trim();
    if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
    const m = s.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : "";
  }
  const ytEmbed = (id, opts = {}) => `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=${opts.autoplay ? 1 : 0}&controls=${opts.controls ? 1 : 0}&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3${opts.mute ? "&mute=1" : ""}${opts.api ? "&enablejsapi=1" : ""}`;
  const ytThumb = (id) => `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`;

  const endOf = (s) => new Date(new Date(s.startsAt).getTime() + (s.durationMin || 120) * 60e3);
  const fmtDuration = (min) => { const h = Math.floor(min / 60), m = min % 60; return h ? `${h} h ${String(m).padStart(2, "0")}` : `${m} min`; };

  /* ---------- Matchs de foot : deux équipes (nom + logo), une compétition, une chaîne ---------- */
  const okBadge = (u) => /^https:\/\/((www\.|r2\.)?thesportsdb\.com|upload\.wikimedia\.org)\/[^\s"'<>]+$/.test(u || "") && String(u).length <= 500;
  const initials = (n) => String(n || "?").replace(/^(FC|AS|SC|AC|RC|OGC|US|Stade|Olympique)\s+/i, "").split(/[\s-]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
  const hueOf = (t) => [...String(t || "")].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 360, 7);
  /** Écusson : le logo s'il existe (l'écusson généré reste dessous si l'image ne charge pas). */
  function crestHTML(t, cls = "") {
    t = t || {};
    return `<span class="crest ${cls}" style="--h:${hueOf(t.name)}"><span class="crest-gen">${esc(initials(t.name))}</span>${okBadge(t.badge) ? `<img src="${esc(t.badge)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ""}</span>`;
  }
  /** Ligne « logo Équipe 1 – Équipe 2 logo » (cartes, planning). */
  function matchLineHTML(s) {
    const m = s.teams || {};
    if (!m.home || !m.away) return "";
    return `<span class="match-line">${crestHTML(m.home, "crest-sm")}<strong>${esc(m.home.name)}</strong><span class="match-vs">–</span><strong>${esc(m.away.name)}</strong>${crestHTML(m.away, "crest-sm")}</span>`;
  }
  /** Affiche d'un match : les deux logos face à face, la compétition et la chaîne. */
  function matchPosterHTML(s, cls = "") {
    const m = s.teams || {}, h = m.home || { name: "?" }, a = m.away || { name: "?" };
    return `<div class="cine-poster cine-poster-match ${cls}" style="--h1:${hueOf(h.name)};--h2:${hueOf(a.name)}">
        <span class="cpm-top">⚽ ${esc(m.comp || "Match")}</span>
        <span class="cpm-teams">${crestHTML(h, "crest-lg")}<span class="cpm-vs">VS</span>${crestHTML(a, "crest-lg")}</span>
        <span class="cpm-names"><strong>${esc(h.name)}</strong><strong>${esc(a.name)}</strong></span>
        ${m.channel ? `<span class="cpm-ch">📺 ${esc(m.channel)}</span>` : ""}
        <span class="cpm-brand">LEONE · CINÉMA</span></div>`;
  }

  /** Affiche : l'image si elle existe, sinon une affiche générée (titre + couleurs de la plateforme). */
  function posterHTML(s, cls = "") {
    if (s.kind === "match") return matchPosterHTML(s, cls);
    const p = PLATFORMS[s.platform] || PLATFORMS.other;
    const hue = [...String(s.title)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 360, 7);
    const gen = `<div class="cine-poster-gen" style="--h:${hue};--pc:${p.color}">
        <span class="cine-poster-gen-top">LEONE · CINÉMA</span>
        <span class="cine-poster-gen-title">${esc(s.title)}</span>
        <span class="cine-poster-gen-year">${s.year ? esc(s.year) : ""}</span>
        ${s.platform === "none" ? "" : `<span class="cine-poster-gen-plat">${esc(p.name)}</span>`}</div>`;
    if (s.posterUrl) {
      // affiche TMDB : taille adaptée à l'écran (w342 suffit sur téléphone) → pages plus légères
      const m = /^(https:\/\/image\.tmdb\.org\/t\/p\/)w\d+(\/[^\s"']+)$/.exec(s.posterUrl);
      const set = m ? ` srcset="${esc(m[1] + "w342" + m[2])} 342w, ${esc(m[1] + "w500" + m[2])} 500w" sizes="(max-width: 700px) 45vw, 300px"` : "";
      return `<div class="cine-poster ${cls}"><img src="${esc(s.posterUrl)}"${set} alt="${esc(s.title)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.onerror=null; this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22300%22 height=%22450%22 viewBox=%220 0 300 450%22><rect width=%22300%22 height=%22450%22 fill=%22%23ddd%22/><text x=%22150%22 y=%22225%22 font-family=%22Arial%22 font-size=%2220%22 text-anchor=%22middle%22>Poster indisponible</text></svg>'">${gen}</div>`;
    }
    if (s.trailer) return `<div class="cine-poster ${cls}"><img class="cine-poster-yt" src="${esc(ytThumb(s.trailer))}" alt="" loading="lazy" referrerpolicy="no-referrer">${gen}</div>`;
    return `<div class="cine-poster ${cls}">${gen}</div>`;
  }
  /** Images d'affiche qui ne chargent pas : on garde l'affiche générée (pas de gestionnaire en ligne : CSP). */
  function bindPosters(root) {
    (root || document).querySelectorAll(".cine-poster img, .crest img").forEach((img) => {
      if (img.complete && img.naturalWidth === 0) img.remove();
      else img.addEventListener("error", () => img.remove(), { once: true });
    });
  }
  const platformBadge = (key) => { const p = PLATFORMS[key] || PLATFORMS.other; return `<span class="cine-plat" style="background:${p.color};color:${p.ink}">${esc(p.name)}</span>`; };

  /** Parties d'une séance (un film = une seule partie) et horaire de chacune. */
  const partsOf = (s) => (s.kind !== "film" && s.parts && s.parts.length ? s.parts : [{ title: s.title, url: s.watchUrl, duration: s.durationMin }]);
  function planOf(s) {
    let t = new Date(s.startsAt).getTime();
    const br = s.kind === "film" ? 0 : Number(s.breakMin) || 0;
    const list = partsOf(s);
    return list.map((p, i) => { const start = new Date(t); t += p.duration * 60e3; const end = new Date(t); if (i < list.length - 1) t += br * 60e3; return { ...p, i, start, end }; });
  }
  const KINDS = { film: { emoji: "🎬", fr: "Film", en: "Film" }, serie: { emoji: "📺", fr: "Série", en: "Series" }, marathon: { emoji: "🍿", fr: "Marathon", en: "Marathon" }, match: { emoji: "⚽", fr: "Match", en: "Match" } };

  /* ---------- Programme d'avant-séance : une liste de lignes jouées dans l'ordre ----------
     yt     : bande-annonce YouTube { yt, title }      → jusqu'à la fin de la vidéo
     text   : annonce { emoji, title, text }           → 10 s
     media  : photo / vidéo { url, type, title, dur }  → photo 8 s, vidéo en entier
     films  : 🍿 bandes-annonces des films qui vont sortir au cinéma (auto, js/cinema-trailers.js) → remplit le temps libre
     coming : bandes-annonces des prochaines séances (auto)
     event  : prochain événement LEONE (auto) · sessions : prochaines séances (auto)
     quiz   : 🧠 quiz ciné (auto) : 3 questions, dont une sur le film de la séance
     bets   : 🎯 pronos (auto) : QR code et personnages, si la séance a sa ligue de pronos (ajouté tout seul s'il manque) */
  const PROG_KINDS = ["yt", "text", "media", "films", "coming", "event", "sessions", "quiz", "bets"];
  const okUrl = (u) => (/^https:\/\/[^\s"'<>]+$/.test(u || "") || /^data:image\/jpeg;base64,/.test(u || "")) && String(u).length < 2e6;
  function cleanProgram(list) {
    return (Array.isArray(list) ? list : []).slice(0, 40).map((x) => {
      const k = x && x.k;
      if (k === "yt") { const id = ytId(x.yt); return id ? { k, yt: id, title: String(x.title || "").trim().slice(0, 80) } : null; }
      if (k === "text") { const title = String(x.title || "").trim().slice(0, 80); return title ? { k, emoji: String(x.emoji || "").trim().slice(0, 8), title, text: String(x.text || "").trim().slice(0, 240) } : null; }
      if (k === "media") return okUrl(x.url) ? { k, url: String(x.url), type: x.type === "video" ? "video" : "image", title: String(x.title || "").trim().slice(0, 80), dur: Math.max(0, Math.min(1800, Math.round(Number(x.dur) || 0))) } : null;
      return PROG_KINDS.includes(k) ? { k } : null;
    }).filter(Boolean);
  }
  /** Programme par défaut : celui enregistré, sinon converti depuis les anciens réglages (bandes-annonces, pubs, médias, ordre). */
  function programOf(set) {
    set = set || {};
    if (Array.isArray(set.program)) return cleanProgram(set.program);
    const welcome = { k: "text", emoji: "🍿", title: "Bienvenue dans la salle LEONE", text: "Installez-vous confortablement, le film va bientôt commencer." };
    const clean = { k: "text", emoji: "♻️", title: "Une salle propre, c'est mieux !", text: "Merci de remporter vos déchets et de remettre la salle en ordre après la séance." };
    const tr = [{ k: "coming" }, ...(set.trailers || []).map((t) => ({ k: "yt", yt: t.yt, title: t.title || "" }))];
    const ads = [{ k: "event" }, { k: "sessions" }, ...(set.ads || []).map((a) => ({ k: "text", emoji: a.emoji || "📣", title: a.title, text: a.text })),
      ...(set.media || []).map((m) => ({ k: "media", url: m.url, type: m.type, title: m.title || "" }))];
    let mid;
    if (set.order === "ads") mid = [...ads, ...tr];
    else if (set.order === "trailers") mid = [...tr, ...ads];
    else { mid = []; for (let i = 0; i < Math.max(tr.length, ads.length); i++) { if (ads[i]) mid.push(ads[i]); if (tr[i]) mid.push(tr[i]); } }
    return cleanProgram([welcome, { k: "quiz" }, { k: "films" }, ...mid, clean]);
  }
  /** Durée estimée d'une ligne, en secondes (une bande-annonce YouTube ≈ 2 min 30). */
  const YT_EST = 150;
  function itemSec(x, nComing) {
    if (x.k === "yt") return YT_EST;
    if (x.k === "media") return x.type === "video" ? x.dur || 30 : 8;
    if (x.k === "coming") return (nComing || 0) * YT_EST;
    if (x.k === "films") return 0; // prend le temps que les autres lignes laissent
    if (x.k === "quiz") return 36;
    if (x.k === "bets") return 26;
    return 10;
  }
  window.LEONE_CINE = { cleanProgram, programOf, itemSec, YT_EST, PROG_KINDS, PLATFORMS, AGES, ytId, ytEmbed, ytThumb, endOf, fmtDuration, posterHTML, bindPosters, platformBadge, esc, partsOf, planOf, KINDS, okBadge, crestHTML, matchLineHTML, matchPosterHTML };
})();
