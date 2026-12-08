/* LEONE — ⚽ recherche d'équipes de foot et de leur logo.
   1. TheSportsDB (gratuit, sans compte), interrogé par la base Supabase (le navigateur ne peut pas l'appeler directement),
      puis directement au cas où (clé publique actuelle 123, puis l'ancienne 3) ;
   2. en secours, Wikipédia (l'image de la fiche du club, hébergée sur Wikimedia).
   Si rien ne répond, on garde le nom tapé : un écusson est généré avec les initiales. */
(function () {
  "use strict";
  const cache = new Map();
  const okBadge = (u) => /^https:\/\/((www\.|r2\.)?thesportsdb\.com|upload\.wikimedia\.org)\/[^\s"'<>]+$/.test(u || "") && String(u).length <= 500;

  async function getJSON(url) {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 7000);
    try {
      const r = await fetch(url, { signal: ctl.signal, referrerPolicy: "no-referrer", credentials: "omit" });
      if (!r.ok) throw new Error("HTTP " + r.status);
      return await r.json();
    } finally { clearTimeout(to); }
  }

  async function fromSportsDb(q, key) {
    const j = await getJSON(`https://www.thesportsdb.com/api/v1/json/${key}/searchteams.php?t=${encodeURIComponent(q)}`);
    return (Array.isArray(j && j.teams) ? j.teams : [])
      .filter((t) => !t.strSport || t.strSport === "Soccer")
      .map((t) => {
        const b = t.strBadge || t.strTeamBadge || "";
        return { name: String(t.strTeam || "").slice(0, 60), league: String(t.strLeague || ""), country: String(t.strCountry || ""), badge: okBadge(b) ? b : "" };
      });
  }

  async function fromWikipedia(q, lang) {
    const word = lang === "fr" ? "club de football" : "football club";
    const u = `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&generator=search&gsrnamespace=0&gsrlimit=8`
      + `&gsrsearch=${encodeURIComponent(q + " " + word)}&prop=pageimages|description&piprop=thumbnail&pithumbsize=200`;
    const j = await getJSON(u);
    const pages = ((j && j.query && j.query.pages) || []).slice().sort((a, b) => (a.index || 0) - (b.index || 0));
    return pages
      .filter((p) => /football|soccer|calcio|fútbol|fussball/i.test(p.description || "") && !/joueur|player|entraîneur|coach|stade|stadium|saison|season/i.test(p.description || ""))
      .map((p) => {
        const b = (p.thumbnail && p.thumbnail.source) || "";
        return { name: String(p.title || "").replace(/\s*\(.*\)$/, "").replace(/\s+(Football Club|F\.?C\.?)$/i, "").replace(/^Football Club (de |d')?/i, "").slice(0, 60), league: String(p.description || "").slice(0, 60), country: "", badge: okBadge(b) ? b : "" };
      });
  }

  /** Équipes de foot correspondant à la recherche : [{ name, league, country, badge }]. Lève une erreur seulement si aucune source ne répond. */
  async function searchTeams(q, lang) {
    q = String(q || "").trim();
    if (q.length < 2) return [];
    const k = q.toLowerCase();
    if (cache.has(k)) return cache.get(k);
    const fromBase = async () => ((window.Store && Store.sportsTeams ? await Store.sportsTeams(q) : []) || []).map((t) => ({ name: String(t.name || "").slice(0, 60), league: String(t.league || ""), country: String(t.country || ""), badge: okBadge(t.badge) ? t.badge : "" }));
    const sources = [fromBase, () => fromSportsDb(q, "123"), () => fromSportsDb(q, "3"), () => fromWikipedia(q, lang === "en" ? "en" : "fr"), () => fromWikipedia(q, lang === "en" ? "fr" : "en")];
    let answered = false, best = [];
    for (const src of sources) {
      try {
        const list = (await src()).filter((t) => t.name);
        answered = true;
        if (list.some((t) => t.badge)) { best = list; break; }
        if (!best.length) best = list;
      } catch (e) { /* source suivante */ }
    }
    if (!answered) throw new Error("NETWORK");
    best = best.slice(0, 8);
    cache.set(k, best);
    return best;
  }

  // Compétitions et chaînes proposées (on peut taper autre chose)
  const COMPS = ["Ligue des champions", "Ligue Europa", "Ligue Europa Conférence", "Ligue 1", "Coupe de France", "Premier League", "Liga", "Serie A", "Bundesliga",
    "Coupe du monde", "Euro", "Ligue des nations", "Match amical", "Trophée des champions"];
  const CHANNELS = ["Canal+", "beIN Sports", "DAZN", "Ligue 1+", "TF1", "M6", "France 2", "France 3", "L'Équipe", "Prime Video", "RMC Sport"];

  window.LEONE_SPORTS = { searchTeams, okBadge, COMPS, CHANNELS };
})();
