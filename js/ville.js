/* LEONE — 🏙️ Saint-Ouen & études : sessions de révision, sorties à Saint-Ouen-sur-Seine et alentour, bons plans étudiants.
   Les listes viennent des annonces (types study, outing, deal) ; les lieux et liens utiles se modifient dans Organiser → Résidence → Saint-Ouen
   (réglage « ville », éditeur dans js/orga.js). */
(function () {
  "use strict";
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const maps = (q) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  // valeurs par défaut (lieux connus de Saint-Ouen et services officiels) : modifiables dans la page
  const DEF = {
    lieux: [
      ["🛍️", "Marché aux Puces de Saint-Ouen", "Le plus grand marché d'antiquités et de brocante du monde (surtout le week-end).", maps("Marché aux Puces de Saint-Ouen")],
      ["🌳", "Grand Parc des Docks", "Grand parc au bord de la Seine : pique-nique, footing, jeux.", maps("Grand Parc des Docks Saint-Ouen")],
      ["🏰", "Château de Saint-Ouen", "Château et parc, expositions.", maps("Château de Saint-Ouen")],
      ["📚", "Médiathèques de Saint-Ouen", "Pour travailler au calme, emprunter des livres et des films.", maps("médiathèque Saint-Ouen-sur-Seine")],
      ["🏟️", "Stade de France", "À côté, à Saint-Denis : matchs et concerts.", maps("Stade de France")],
      ["🚇", "Métro 14 et 13, RER C", "Paris centre en quelques minutes avec la ligne 14.", maps("Mairie de Saint-Ouen métro")]
    ],
    plans: [
      ["🎓", "Mes services étudiant", "Bourses, logement, restos U du Crous, aides.", "https://www.messervices.etudiant.gouv.fr"],
      ["🍽️", "Restos U du Crous", "Repas à 1 € pour tous les étudiants depuis mai 2026, avec un compte Izly.", "https://www.crous-paris.fr"],
      ["🚇", "Navigo étudiant (imagine R)", "Le forfait transport annuel à tarif réduit pour les étudiants.", "https://www.iledefrance-mobilites.fr"],
      ["🏛️", "Musées nationaux gratuits", "Souvent gratuits pour les moins de 26 ans résidant dans l'UE (vérifie sur place).", "https://www.culture.gouv.fr"],
      ["💼", "1 jeune 1 solution", "Jobs, stages, alternance et aides pour les jeunes.", "https://www.1jeune1solution.gouv.fr"]
    ]
  };
  const TX = {
    fr: {
      title: "Saint-Ouen & études", lead: "Réviser ensemble, sortir à Saint-Ouen et dans le coin, et les bons plans étudiants.",
      stT: "📚 Sessions de révision", stLead: "Travaille avec d'autres résidents : matière, salle, heure.", stNone: "Pas de session prévue.", stAdd: "＋ Organiser une session",
      ouT: "🎟️ Sorties", ouLead: "Concerts, expos, marchés, matchs… qui vient avec toi ?", ouNone: "Pas de sortie proposée pour l'instant.", ouAdd: "＋ Proposer une sortie",
      deT: "💸 Bons plans des résidents", deNone: "Pas encore de bon plan partagé.", deAdd: "＋ Partager un bon plan",
      joT: "💼 Jobs, stages et enquêtes", joNone: "Pas d'offre en ce moment.", joAdd: "＋ Proposer ou chercher un job", suAdd: "＋ Trouver des participants",
      liT: "📍 À voir à Saint-Ouen", plT: "🎓 Liens utiles pour les étudiants", open: "Ouvrir", come: "{n} participant(s)",
      see: "Tout voir"
    },
    en: {
      title: "Saint-Ouen & studies", lead: "Study together, go out in Saint-Ouen and nearby, and student deals.",
      stT: "📚 Study sessions", stLead: "Work with other residents: subject, room, time.", stNone: "No session planned.", stAdd: "＋ Organise a session",
      ouT: "🎟️ Outings", ouLead: "Concerts, exhibitions, markets, matches… who's coming with you?", ouNone: "No outing suggested yet.", ouAdd: "＋ Suggest an outing",
      deT: "💸 Residents' good deals", deNone: "No good deal shared yet.", deAdd: "＋ Share a good deal",
      joT: "💼 Jobs, internships and surveys", joNone: "No offers right now.", joAdd: "＋ Offer or find a job", suAdd: "＋ Find participants",
      liT: "📍 Things to see in Saint-Ouen", plT: "🎓 Useful links for students", open: "Open", come: "{n} going",
      see: "See all"
    }
  };
  const T = (c) => TX[isFr(c) ? "fr" : "en"];
  const when = (c, iso) => new Date(iso).toLocaleString(c.locale(), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  async function render(c) {
    const t = T(c), e = c.esc, root = c.$("#villeRoot");
    c.$("#villeTitle").textContent = t.title; c.$("#villeLead").textContent = t.lead;
    const [ads, set, admin] = await Promise.all([Store.listClassifieds().catch(() => []), Store.getSetting("ville", null).catch(() => null), Store.isAdmin().catch(() => false)]);
    const data = set && set.lieux ? set : DEF;
    const by = (k) => ads.filter((a) => a.kind === k).sort((a, b) => String(a.whenAt || a.createdAt).localeCompare(String(b.whenAt || b.createdAt)));
    const adList = (list, none) => list.length ? `<ul class="vv-list">${list.slice(0, 6).map((a) => `<li><span aria-hidden="true">${{ study: "📚", outing: "🎟️", deal: "💸", job: "💼", survey: "🔬" }[a.kind]}</span><div>
      <strong>${e(a.title)}</strong>${a.whenAt ? `<p>🗓️ ${e(when(c, a.whenAt))}</p>` : ""}${a.body ? `<p>${e(a.body.slice(0, 120))}</p>` : ""}</div>
      <span>${a.link ? `<a class="btn btn-sm" href="${e(a.link)}" target="_blank" rel="noopener noreferrer">🔗</a>` : ""} ${a.joins ? `<span class="card-meta">${e(t.come.replace("{n}", a.joins))}</span>` : ""}</span></li>`).join("")}</ul>` : `<p class="card-meta">${e(none)}</p>`;
    const links = (rows) => `<ul class="vv-list">${rows.map((r) => `<li><span aria-hidden="true">${e(r[0])}</span><div><strong>${e(r[1])}</strong>${r[2] ? `<p>${e(r[2])}</p>` : ""}</div>
      ${/^https:\/\//.test(r[3] || "") ? `<a class="btn btn-sm" href="${e(r[3])}" target="_blank" rel="noopener noreferrer">${e(t.open)} ↗</a>` : "<span></span>"}</li>`).join("")}</ul>`;
    const adr = Array.isArray(data.adresses) && data.adresses.length ? data.adresses : null;
    root.innerHTML = `
      <div class="panel"><h2>${e(t.stT)}</h2><p class="card-meta">${e(t.stLead)}</p>${adList(by("study"), t.stNone)}
        <div class="btn-row"><a class="btn btn-primary btn-sm" href="#/ads/study">${e(t.stAdd)}</a></div></div>
      <div class="panel"><h2>${e(t.ouT)}</h2><p class="card-meta">${e(t.ouLead)}</p>${adList(by("outing"), t.ouNone)}
        <div class="btn-row"><a class="btn btn-primary btn-sm" href="#/ads/outing">${e(t.ouAdd)}</a></div></div>
      ${LEONE_QUARTIER.html(c, adr)}
      <div class="panel"><h2>${e(t.liT)}</h2>${links(data.lieux || [])}</div>
      <div class="panel"><h2>${e(t.deT)}</h2>${adList(by("deal"), t.deNone)}<div class="btn-row"><a class="btn btn-sm" href="#/ads/deal">${e(t.deAdd)}</a></div>
        <h2 style="margin-top:20px">${e(t.joT)}</h2>${adList(by("job"), t.joNone)}${adList(by("survey"), "")}<div class="btn-row"><a class="btn btn-sm" href="#/ads/job">${e(t.joAdd)}</a><a class="btn btn-sm" href="#/ads/survey">${e(t.suAdd)}</a></div>
        <h2 style="margin-top:20px">${e(t.plT)}</h2>${links(data.plans || [])}</div>
      ${admin ? LEONE_ORGA.editLink(c, "adresses") : ""}`;
    LEONE_QUARTIER.bind(c, adr);
  }
  window.LEONE_VILLE = { render, DEF };
})();
