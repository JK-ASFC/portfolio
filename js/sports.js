/* LEONE — ⚽ recherche d'équipes de foot et de leur logo (TheSportsDB, gratuit, sans compte).
   Si le service ne répond pas, on garde le nom tapé : un écusson est généré avec les initiales. */
(function () {
  "use strict";
  const API = "https://www.thesportsdb.com/api/v1/json/3/searchteams.php?t=";
  const cache = new Map();
  const okBadge = (u) => /^https:\/\/(www\.|r2\.)?thesportsdb\.com\/[^\s"'<>]+$/.test(u || "") && String(u).length <= 500;

  /** Équipes de foot dont le nom contient la recherche : [{ id, name, short, league, country, badge }]. */
  async function searchTeams(q) {
    q = String(q || "").trim();
    if (q.length < 2) return [];
    const k = q.toLowerCase();
    if (cache.has(k)) return cache.get(k);
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 8000);
    try {
      const r = await fetch(API + encodeURIComponent(q), { signal: ctl.signal, referrerPolicy: "no-referrer", credentials: "omit" });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const j = await r.json();
      const list = (Array.isArray(j && j.teams) ? j.teams : [])
        .filter((t) => !t.strSport || t.strSport === "Soccer")
        .slice(0, 8)
        .map((t) => {
          const b = t.strBadge || t.strTeamBadge || "";
          return { id: String(t.idTeam || ""), name: String(t.strTeam || "").slice(0, 60), short: String(t.strTeamShort || ""),
            league: String(t.strLeague || ""), country: String(t.strCountry || ""), badge: okBadge(b) ? b : "" };
        })
        .filter((t) => t.name);
      cache.set(k, list);
      return list;
    } finally { clearTimeout(to); }
  }

  // Compétitions et chaînes proposées (on peut taper autre chose)
  const COMPS = ["Ligue des champions", "Ligue Europa", "Ligue Europa Conférence", "Ligue 1", "Coupe de France", "Premier League", "Liga", "Serie A", "Bundesliga",
    "Coupe du monde", "Euro", "Ligue des nations", "Match amical", "Trophée des champions"];
  const CHANNELS = ["Canal+", "beIN Sports", "DAZN", "Ligue 1+", "TF1", "M6", "France 2", "France 3", "L'Équipe", "Prime Video", "RMC Sport"];

  window.LEONE_SPORTS = { searchTeams, okBadge, COMPS, CHANNELS };
})();
