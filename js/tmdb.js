/* LEONE — fiches de films et séries automatiques avec TMDB (The Movie Database, gratuit).
   Recherche, détails (affiche, résumé, durée, âge, genres, bande-annonce YouTube, plateforme
   en France), épisodes d'une saison. Clé : Organiser → Cinéma → « Clé TMDB ».
   « Ce site utilise l'API TMDB mais n'est ni approuvé ni certifié par TMDB. » */
(function () {
  "use strict";
  const API = "https://api.themoviedb.org/3";
  const IMG = "https://image.tmdb.org/t/p/";
  let keyCache = null;

  async function key() {
    if (keyCache !== null) return keyCache;
    keyCache = (await Store.tmdbKey().catch(() => "")) || "";
    return keyCache;
  }
  function setKey(k) { keyCache = k || ""; }

  async function api(path, params = {}) {
    const k = await key();
    if (!k) throw Object.assign(new Error("TMDB_KEY"), { code: "TMDB_KEY" });
    const url = new URL(API + path);
    Object.entries(params).forEach(([a, b]) => { if (b != null) url.searchParams.set(a, b); });
    const headers = { accept: "application/json" };
    if (/^eyJ/.test(k)) headers.Authorization = "Bearer " + k; // jeton « Read Access » (v4)
    else url.searchParams.set("api_key", k);                     // clé API (v3)
    let res;
    try { res = await fetch(url, { headers }); } catch (e) { throw Object.assign(new Error("NETWORK"), { code: "NETWORK" }); }
    if (res.status === 401) throw Object.assign(new Error("TMDB_KEY"), { code: "TMDB_KEY" });
    if (!res.ok) throw Object.assign(new Error("TMDB"), { code: "TMDB" });
    return res.json();
  }
  const PLACEHOLDER = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='500' height='750' viewBox='0 0 500 750'%3E%3Crect width='100%25' height='100%25' fill='%23ddd'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='40' fill='%23999'%3ENo Image%3C/text%3E%3C/svg%3E";
  const poster = (p, size = "w500") => (p ? IMG + size + p : PLACEHOLDER);
  const year = (d) => (d ? Number(String(d).slice(0, 4)) || null : null);

  /** Recherche films + séries. */
  async function search(q, lang = "fr-FR") {
    q = String(q || "").trim();
    if (q.length < 2) return [];
    const r = await api("/search/multi", { query: q, language: lang, include_adult: "false" });
    return (r.results || []).filter((x) => x.media_type === "movie" || x.media_type === "tv").slice(0, 10).map((x) => ({
      id: x.id, type: x.media_type, title: x.title || x.name || "", original: x.original_title || x.original_name || "",
      year: year(x.release_date || x.first_air_date), poster: poster(x.poster_path, "w185"), overview: x.overview || ""
    }));
  }

  const PLATFORM = (name) => (/disney/i.test(name) ? "disney" : /netflix/i.test(name) ? "netflix" : /amazon|prime/i.test(name) ? "prime" : /youtube/i.test(name) ? "youtube" : "");
  const AGE = (c) => { c = String(c || "").toUpperCase().replace(/[^0-9A-Z]/g, ""); if (["U", "TP", "TOUSPUBLICS", "0"].includes(c)) return "tp"; if (["10", "12", "16", "18"].includes(c)) return c; return ""; };
  function pickTrailer(videos) {
    const v = (videos && videos.results) || [];
    const yt = v.filter((x) => x.site === "YouTube");
    const score = (x) => (x.type === "Trailer" ? 0 : x.type === "Teaser" ? 2 : 4) + (x.iso_639_1 === "fr" ? 0 : 1) + (x.official ? 0 : 0.5);
    const best = yt.sort((a, b) => score(a) - score(b))[0];
    return best ? best.key : "";
  }

  /** Détails complets prêts à remplir une séance. */
  async function details(type, id) {
    const isTv = type === "tv";
    const extra = isTv ? "videos,content_ratings,watch/providers" : "videos,release_dates,watch/providers";
    const [fr, en] = await Promise.all([
      api(`/${isTv ? "tv" : "movie"}/${id}`, { language: "fr-FR", append_to_response: extra, include_video_language: "fr,en,null" }),
      api(`/${isTv ? "tv" : "movie"}/${id}`, { language: "en-US" }).catch(() => ({}))
    ]);
    let age = "";
    if (isTv) { const r = ((fr.content_ratings || {}).results || []).find((x) => x.iso_3166_1 === "FR"); age = AGE(r && r.rating); }
    else {
      const r = ((fr.release_dates || {}).results || []).find((x) => x.iso_3166_1 === "FR");
      age = AGE(r && (r.release_dates || []).map((x) => x.certification).find(Boolean));
    }
    const prov = (((fr["watch/providers"] || {}).results || {}).FR || {});
    const providers = [...(prov.flatrate || []), ...(prov.free || []), ...(prov.ads || [])].map((p) => p.provider_name);
    const platform = providers.map(PLATFORM).find(Boolean) || "";
    const runtime = isTv ? ((fr.episode_run_time || [])[0] || (fr.last_episode_to_air && fr.last_episode_to_air.runtime) || 45) : fr.runtime || 120;
    return {
      tmdbId: id, type, kind: isTv ? "serie" : "film",
      title: fr.title || fr.name || "", year: year(fr.release_date || fr.first_air_date),
      durationMin: runtime, genre: (fr.genres || []).slice(0, 2).map((g) => g.name).join(" · "), age: age || "tp",
      synopsis: (fr.overview || "").slice(0, 1200), synopsis_en: (en.overview || "").slice(0, 1200),
      posterUrl: poster(fr.poster_path), trailer: pickTrailer(fr.videos), platform, providers,
      seasons: isTv ? (fr.seasons || []).filter((s) => s.season_number > 0).map((s) => ({ n: s.season_number, name: s.name, count: s.episode_count })) : []
    };
  }

  /** Épisodes d'une saison (titre + durée). */
  async function season(tvId, n) {
    const r = await api(`/tv/${tvId}/season/${n}`, { language: "fr-FR" });
    return (r.episodes || []).map((e) => ({ n: e.episode_number, title: e.name || `Épisode ${e.episode_number}`, duration: e.runtime || 0 }));
  }

  /** Plateformes où le film / la série est disponible en France (abonnement, gratuit) : ["disney", "netflix", …]. */
  async function availableOn(type, id) {
    const r = await api(`/${type === "tv" ? "tv" : "movie"}/${id}/watch/providers`);
    const fr = (r.results || {}).FR || {};
    return [...new Set([...(fr.flatrate || []), ...(fr.free || []), ...(fr.ads || [])].map((p) => PLATFORM(p.provider_name)).filter(Boolean))];
  }
  /** Film de secours : 3 films proches (recommandations TMDB) disponibles sur une plateforme connue. */
  async function alternatives(type, id, max = 3) {
    const isTv = type === "tv";
    const r = await api(`/${isTv ? "tv" : "movie"}/${id}/recommendations`, { language: "fr-FR" }).catch(() => ({ results: [] }));
    const out = [];
    for (const x of (r.results || []).slice(0, 12)) {
      if (out.length >= max) break;
      const on = await availableOn(isTv ? "tv" : "movie", x.id).catch(() => []);
      if (on.length) out.push({ id: x.id, type: isTv ? "tv" : "movie", title: x.title || x.name || "", year: year(x.release_date || x.first_air_date), poster: poster(x.poster_path, "w185"), platforms: on });
    }
    return out;
  }
  window.LEONE_TMDB = { api, search, details, season, setKey, key, poster, availableOn, alternatives };
})();
