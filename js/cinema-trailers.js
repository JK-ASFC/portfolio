/* LEONE — bandes-annonces automatiques de l'avant-séance : les films qui vont sortir au cinéma en France.
   Rien à tenir à jour : la liste vient de TMDB (js/tmdb.js) à chaque séance, et un film en sort dès qu'il est en salle.
   Une copie reste sur l'écran (localStorage) : si TMDB ne répond pas, c'est elle qui sert, avec les mêmes contrôles de date. */
(function () {
  "use strict";
  const KEY = "leone.trailers.v1";
  const FRESH = 12 * 3600e3, MAX_AGE = 45 * 864e5;   // copie « fraîche » 12 h, utilisable en secours 45 jours
  const AHEAD_DAYS = 150, KEEP = 24, WAIT = 7000;    // sorties des 5 prochains mois ; on n'attend jamais TMDB plus de 7 s
  const HORROR = 27;

  const day = (d) => { d = new Date(d); const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

  /** Vraie première sortie en salle en France (ni avant-première, ni streaming) : « AAAA-MM-JJ », et l'âge conseillé. */
  function frRelease(d) {
    const of = (c) => (((d.release_dates || {}).results || []).find((x) => x.iso_3166_1 === c) || {}).release_dates || [];
    const fr = of("FR");
    const inTheaters = fr.filter((x) => x.type === 2 || x.type === 3).map((x) => String(x.release_date || "").slice(0, 10)).filter((x) => /^\d{4}-\d\d-\d\d$/.test(x)).sort();
    const age = Math.max(0, ...fr.map((x) => Number(String(x.certification || "").replace(/\D/g, "")) || 0),
      of("US").some((x) => /^(R|NC-17)$/.test(x.certification || "")) ? 16 : 0); // avis français souvent connu tard : l'avis américain sert d'alerte
    return { date: inTheaters[0] || "", age };
  }
  /** Meilleure vidéo : bande-annonce avant teaser, VOSTFR d'abord (public international), puis VF, puis version originale ; la plus récente. */
  function pickVideo(d, now) {
    const list = ((d.videos || {}).results || []).filter((v) => v.site === "YouTube" && /^[A-Za-z0-9_-]{11}$/.test(v.key || "") && (v.type === "Trailer" || v.type === "Teaser")
      && !(now - new Date(v.published_at || now).getTime() > 400 * 864e5));
    const lang = (v) => (/vost|sous-titr/i.test(v.name || "") ? 0 : v.iso_639_1 === "fr" ? 1 : 2);
    const score = (v) => (v.type === "Trailer" ? 0 : 10) + lang(v) * 2 + (v.official ? 0 : 1);
    return list.sort((a, b) => score(a) - score(b) || String(b.published_at || "").localeCompare(String(a.published_at || "")))[0] || null;
  }

  async function download() {
    const now = Date.now(), T = window.LEONE_TMDB;
    const q = { language: "fr-FR", region: "FR", with_release_type: "2|3", include_adult: "false", sort_by: "popularity.desc",
      "release_date.gte": day(now + 864e5), "release_date.lte": day(now + AHEAD_DAYS * 864e5) };
    const pages = await Promise.all([1, 2].map((page) => T.api("/discover/movie", { ...q, page }).catch((e) => { if (page === 1) throw e; return {}; })));
    const ids = [...new Set(pages.flatMap((p) => (p.results || []).map((x) => x.id)))].slice(0, 30);
    const films = await Promise.all(ids.map(async (id) => {
      const d = await T.api("/movie/" + id, { language: "fr-FR", append_to_response: "videos,release_dates", include_video_language: "fr,en,null" }).catch(() => null);
      if (!d) return null;
      const r = frRelease(d), v = pickVideo(d, now);
      if (!v || !r.date) return null;
      return { id, title: String(d.title || "").slice(0, 80), date: r.date, age: r.age, horror: (d.genres || []).some((g) => g.id === HORROR), yt: v.key };
    }));
    const list = films.filter((f) => f && f.title && f.date > day(now)).slice(0, KEEP);
    if (!list.length) throw new Error("EMPTY"); // réponse vide : on garde l'ancienne copie
    try { localStorage.setItem(KEY, JSON.stringify({ at: now, list })); } catch (e) { /* stockage plein ou refusé */ }
    return list;
  }

  function saved() {
    try { const c = JSON.parse(localStorage.getItem(KEY)); return c && Array.isArray(c.list) && Date.now() - c.at < MAX_AGE ? c : null; } catch (e) { return null; }
  }
  /** Liste à jour. Ne lève jamais d'erreur et répond toujours en 7 s au plus. */
  async function load() {
    const c = saved();
    if (c && Date.now() - c.at < FRESH) return c.list;
    const late = new Promise((res) => setTimeout(() => res(null), WAIT));
    return (await Promise.race([download().catch(() => null), late])) || (c ? c.list : []);
  }

  /** Ordre de passage pour une séance : films pas encore sortis ce jour-là, adaptés au public, mélangés (le même ordre pour la même séance). */
  function forSession(list, s, at) {
    const open = ["16", "18"].includes(String(s.age)), limit = Number(s.age) || 0;
    const ok = list.filter((f) => f.date > day(at) && f.yt !== s.trailer && (open || (!f.horror && f.age <= limit)));
    let h = 2166136261;
    const seed = (t) => { h = 2166136261; for (const ch of t) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
    const mix = (a) => a.map((f) => [seed(s.id + ":" + f.id), f]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    return [...mix(ok.slice(0, 10)), ...mix(ok.slice(10))]; // les plus attendus d'abord
  }
  window.LEONE_TRAILERS = { load, forSession, pickVideo, frRelease };
})();
