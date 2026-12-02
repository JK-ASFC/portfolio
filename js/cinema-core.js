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
  const ytEmbed = (id, opts = {}) => `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=${opts.autoplay ? 1 : 0}&controls=${opts.controls ? 1 : 0}&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3${opts.mute ? "&mute=1" : ""}`;
  const ytThumb = (id) => `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`;

  const endOf = (s) => new Date(new Date(s.startsAt).getTime() + (s.durationMin || 120) * 60e3);
  const fmtDuration = (min) => { const h = Math.floor(min / 60), m = min % 60; return h ? `${h} h ${String(m).padStart(2, "0")}` : `${m} min`; };

  /** Affiche : l'image si elle existe, sinon une affiche générée (titre + couleurs de la plateforme). */
  function posterHTML(s, cls = "") {
    const p = PLATFORMS[s.platform] || PLATFORMS.other;
    const hue = [...String(s.title)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 360, 7);
    const gen = `<div class="cine-poster-gen" style="--h:${hue};--pc:${p.color}">
        <span class="cine-poster-gen-top">LEONE · CINÉMA</span>
        <span class="cine-poster-gen-title">${esc(s.title)}</span>
        <span class="cine-poster-gen-year">${s.year ? esc(s.year) : ""}</span>
        ${s.platform === "none" ? "" : `<span class="cine-poster-gen-plat">${esc(p.name)}</span>`}</div>`;
    if (s.posterUrl) return `<div class="cine-poster ${cls}"><img src="${esc(s.posterUrl)}" alt="${esc(s.title)}" loading="lazy" referrerpolicy="no-referrer">${gen}</div>`;
    if (s.trailer) return `<div class="cine-poster ${cls}"><img class="cine-poster-yt" src="${esc(ytThumb(s.trailer))}" alt="" loading="lazy" referrerpolicy="no-referrer">${gen}</div>`;
    return `<div class="cine-poster ${cls}">${gen}</div>`;
  }
  /** Images d'affiche qui ne chargent pas : on garde l'affiche générée (pas de gestionnaire en ligne : CSP). */
  function bindPosters(root) {
    (root || document).querySelectorAll(".cine-poster img").forEach((img) => {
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
  const KINDS = { film: { emoji: "🎬", fr: "Film", en: "Film" }, serie: { emoji: "📺", fr: "Série", en: "Series" }, marathon: { emoji: "🍿", fr: "Marathon", en: "Marathon" } };
  window.LEONE_CINE = { PLATFORMS, AGES, ytId, ytEmbed, ytThumb, endOf, fmtDuration, posterHTML, bindPosters, platformBadge, esc, partsOf, planOf, KINDS };
})();
