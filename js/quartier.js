/* LEONE — 📍 bonnes adresses étudiantes (prix, source, date de contrôle, carte) et 🚶 balades à faire ensemble.
   Affiché dans la page « Saint-Ouen & études » (js/ville.js). Aucune valeur n'est inventée : chaque prix vient de la page
   indiquée en source. Un organisateur peut remplacer la liste dans la page (réglage « ville », clé « adresses »).
   Une adresse = [emoji, nom, nom EN, adresse, prix, prix EN, date de la source (AAAA-MM-JJ ou ""), date de contrôle, lien source, lat, lon] */
(function () {
  "use strict";
  const SEEN = "2026-12-25";
  const ADR = [
    ["🍽️", "Restaurants du Crous", "Crous restaurants", "France", "Repas à 1 € pour tous les étudiants (un par service, avec un compte Izly). Plat et deux accompagnements au plus.", "€1 meal for every student (one per service, with an Izly account). Main dish and up to two sides.", "2026-05-04", SEEN, "https://www.service-public.gouv.fr/particuliers/actualites/A18811", 0, 0],
    ["🎬", "Espace 1789 (cinéma, spectacles)", "Espace 1789 (cinema, shows)", "2 rue Alexandre-Bachelet, Saint-Ouen", "Cinéma : 5,50 € pour les étudiants, 7 € plein tarif.", "Cinema: €5.50 for students, €7 full price.", "", SEEN, "https://www.offi.fr/cinema/espace-1789-2188.html", 48.90817, 2.33355],
    ["🏊", "Piscine Auguste-Delaune", "Auguste-Delaune swimming pool", "9 rue Anselme, Saint-Ouen", "Relevé début 2025 : 4,40 € pour les habitants de Saint-Ouen, 3,50 € en tarif réduit. Réservation en ligne obligatoire.", "As of early 2025: €4.40 for Saint-Ouen residents, €3.50 reduced. Online booking required.", "2025-01-21", SEEN, "https://www.sortiraparis.com/en/what-to-do-in-paris/sport-wellness/articles/323567-center-nautique-auguste-delaune-leisure-and-sports-pool-in-saint-ouen-93", 48.91049, 2.33405],
    ["📚", "Médiathèque Glarner", "Glarner library", "43 avenue du Capitaine-Glarner, Saint-Ouen", "Gratuit et ouvert à tous.", "Free and open to all.", "", SEEN, "https://www.mediatheques-plainecommune.fr/iguana/www.main.cls?surl=mediatheques", 0, 0],
    ["📚", "Médiathèque Lucie-Aubrac", "Lucie-Aubrac library", "13-15 rue Eugène-Berthoud, Saint-Ouen", "Gratuit et ouvert à tous.", "Free and open to all.", "", SEEN, "https://www.mediatheques-plainecommune.fr/iguana/www.main.cls?surl=mediatheques", 0, 0],
    ["📚", "Médiathèque Persépolis", "Persépolis library", "4 avenue Gabriel-Péri, Saint-Ouen", "⚠️ Fermée pour l'instant après un sinistre. Bibliobus cour des Lavandières le samedi, 10 h à 12 h.", "⚠️ Closed for now after damage. Library bus at cour des Lavandières on Saturdays, 10 am to noon.", "", SEEN, "https://www.mediatheques-plainecommune.fr/iguana/www.main.cls?surl=mediatheques", 48.91146, 2.33344],
    ["🌳", "Grand Parc des Docks et serre Wangari", "Grand Parc des Docks and Wangari greenhouse", "12 rue Albert-Dhalenne, Saint-Ouen", "Gratuit : pelouses, skate, jardins partagés, ateliers de jardinage.", "Free: lawns, skating, shared gardens, gardening workshops.", "2023-09-17", SEEN, "https://www.sortiraparis.com/arts-culture/balades/articles/299918-le-grand-parc-des-docks-de-saint-ouen-oasis-de-verdure-au-coeur-du-nouveau-quartier-des-docks", 48.9156, 2.32768],
    ["🥕", "Marché Ottino", "Ottino food market", "Saint-Ouen", "Mardi, vendredi et dimanche, 8 h à 14 h.", "Tuesday, Friday and Sunday, 8 am to 2 pm.", "", SEEN, "https://tourisme-plainecommune-paris.com/en/plan/where-eat/markets/marche-ottino-825405", 0, 0],
    ["🛍️", "Marché aux Puces", "Flea market", "110 rue des Rosiers, Saint-Ouen", "Samedi et dimanche 10 h à 18 h, lundi 11 h à 17 h, vendredi matin.", "Saturday and Sunday 10 am to 6 pm, Monday 11 am to 5 pm, Friday morning.", "", SEEN, "https://parisjetaime.com/shopping/marche-aux-puces-de-paris-saint-ouen-p3744", 0, 0],
    ["⛪", "Basilique de Saint-Denis", "Saint-Denis basilica", "1 rue de la Légion-d'Honneur, Saint-Denis", "Gratuit avant 26 ans pour les citoyens de l'UE et les personnes qui résident en France (apporte une pièce d'identité ou ton titre de séjour).", "Free under 26 for EU citizens and legal residents of France (bring ID or your residence permit).", "", SEEN, "https://uk.tourisme93.com/basilica/basilica-price.html", 48.93556, 2.35972],
    ["🚇", "Forfait imagine R Étudiant", "Imagine R student pass", "Île-de-France", "401,30 € pour l'année 2026-2027, frais compris, avant 26 ans. Payable en 9 fois.", "€401.30 for 2026-2027, fees included, under 26. Can be paid in 9 instalments.", "", SEEN, "https://www.iledefrance-mobilites.fr/titres-et-tarifs/detail/forfait-imagine-r-etudiant", 0, 0]
  ];
  // [emoji, nom, nom EN, point de rendez-vous, EN, étapes, étapes EN, points passés à l'itinéraire à pied]
  const RES = ["Devant l'entrée de la résidence", "Outside the residence entrance"];
  const WALKS = [
    ["🌳", "Le Grand Parc et la Seine", "The Grand Parc and the Seine", RES[0], RES[1], ["Le Grand Parc des Docks et sa serre", "Les quais de Seine", "Retour par la mairie de Saint-Ouen"], ["The Grand Parc des Docks and its greenhouse", "The banks of the Seine", "Back past Saint-Ouen town hall"], ["Grand Parc des Docks, Saint-Ouen", "Mairie de Saint-Ouen"]],
    ["🌉", "Le Village olympique et l'île", "The Olympic Village and the island", RES[0], RES[1], ["Les rues du Village olympique", "Le pont Louafi-Bouguera, réservé aux piétons, vélos et bus", "Le parc de L'Île-Saint-Denis, gratuit, le long du fleuve"], ["The Olympic Village streets", "The Louafi-Bouguera bridge, for walkers, bikes and buses only", "The L'Île-Saint-Denis park, free, along the river"], ["Pont Louafi Bouguera, Saint-Denis", "Parc départemental de L'Île-Saint-Denis"]],
    ["🛍️", "Les Puces un dimanche", "The flea market on a Sunday", "Devant la mairie de Saint-Ouen", "Outside Saint-Ouen town hall", ["Le marché Ottino, avant 14 h", "La rue des Rosiers et ses marchés, à partir de 10 h", "Une séance à l'Espace 1789 pour finir"], ["The Ottino food market, before 2 pm", "Rue des Rosiers and its markets, from 10 am", "A film at Espace 1789 to finish"], ["110 rue des Rosiers, Saint-Ouen", "Espace 1789, Saint-Ouen"]],
    ["⛪", "Jusqu'à la basilique", "To the basilica", RES[0], RES[1], ["Le Stade de France vu de près", "Le canal Saint-Denis", "La basilique, gratuite avant 26 ans sous conditions (fermée le dimanche matin)"], ["The Stade de France up close", "The Saint-Denis canal", "The basilica, free under 26 with conditions (closed on Sunday mornings)"], ["Stade de France", "Basilique cathédrale de Saint-Denis"]]
  ];
  const ok = (u) => /^https:\/\/[^\s<>"]+$/.test(u || "");
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const day = (c, d) => new Date(`${d}T12:00`).toLocaleDateString(c.locale(), { day: "numeric", month: "short", year: "numeric" });
  const isDay = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "") && !isNaN(new Date(`${d}T12:00`));
  const old = (r) => { const d = isDay(r[6]) ? r[6] : r[7]; return isDay(d) && Date.now() - new Date(`${d}T12:00`) > 365 * 864e5; };
  const route = (pts) => `https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=${encodeURIComponent(pts[pts.length - 1])}${pts.length > 1 ? `&waypoints=${encodeURIComponent(pts.slice(0, -1).join("|"))}` : ""}`;

  /* ---------- carte : tuiles publiques de l'IGN, chargées seulement après un appui ---------- */
  const Z = 14, N = 2 ** Z;
  const px = (lat, lon) => { const s = Math.sin(lat * Math.PI / 180); return [(lon + 180) / 360 * N, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * N]; };
  const tile = (x, y) => `https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&FORMAT=image/png&TILEMATRIXSET=PM&TILEMATRIX=${Z}&TILEROW=${y}&TILECOL=${x}`;
  function mapHTML(c, rows) {
    const t = (a, b) => (isFr(c) ? a : b), P = rows.map((r, i) => (r[9] && r[10] ? [i + 1, r[1], ...px(r[9], r[10])] : null)).filter(Boolean);
    if (!P.length) return "";
    const xs = P.map((p) => p[2]), ys = P.map((p) => p[3]), m = 0.18, x0 = Math.min(...xs) - m, y0 = Math.min(...ys) - m, w = Math.min(4, Math.max(1, Math.max(...xs) + m - x0)), h = Math.min(4, Math.max(0.7, Math.max(...ys) + m - y0));
    const T = [];
    for (let x = Math.floor(x0); x < x0 + w; x++) for (let y = Math.floor(y0); y < y0 + h; y++) T.push([x, y]);
    const pc = (v) => `${(v * 100).toFixed(2)}%`;
    return `<div class="qm" role="img" aria-label="${c.esc(t("Carte des adresses", "Map of the places"))}" style="aspect-ratio:${w.toFixed(3)}/${h.toFixed(3)}">
      ${T.map(([x, y]) => `<img src="${tile(x, y)}" alt="" style="left:${pc((x - x0) / w)};top:${pc((y - y0) / h)};width:${pc(1 / w)};height:${pc(1 / h)}">`).join("")}
      ${P.map((p) => `<b style="left:${pc((p[2] - x0) / w)};top:${pc((p[3] - y0) / h)}" title="${c.esc(p[1])}">${p[0]}</b>`).join("")}</div>
      <p class="card-meta">${c.esc(t("Fond de carte : © IGN, Géoplateforme. Les numéros sont ceux de la liste ; les adresses sans numéro sur la carte ont un lien « Y aller ».", "Base map: © IGN, Géoplateforme. Numbers match the list; places not on the map have a “Directions” link."))}</p>`;
  }

  function html(c, saved) {
    const e = c.esc, fr = isFr(c), t = (a, b) => (fr ? a : b), rows = saved || ADR;
    return `<div class="panel" id="qAdr"><h2>${e(t("📍 Bonnes adresses étudiantes", "📍 Good student places"))}</h2>
      <p class="card-meta">${e(t("Un prix a changé ? Regarde la source, puis dis-le nous.", "Has a price changed? Check the source, then tell us."))}</p>
      ${rows.some((r) => r[9]) ? `<div id="qMap"><button type="button" class="btn btn-sm" data-qmap>🗺️ ${e(t("Voir la carte", "Show the map"))}</button></div>` : ""}
      <ol class="vv-list q-list">${rows.map((r, i) => `<li><span aria-hidden="true">${e(r[0])}</span><div><strong>${i + 1}. ${e(fr ? r[1] : r[2] || r[1])}</strong><p>${e(r[3])}</p><p>${e(fr ? r[4] : r[5] || r[4])}</p>
        <p class="q-src">${old(r) ? `<b>⚠️ ${e(t("Prix à confirmer", "Price to be confirmed"))}</b> ` : ""}${isDay(r[7]) ? e(t(`Contrôlé le ${day(c, r[7])}`, `Checked on ${day(c, r[7])}`)) : ""}${isDay(r[6]) ? e(t(`, page du ${day(c, r[6])}`, `, page dated ${day(c, r[6])}`)) : ""}${ok(r[8]) ? ` · <a href="${e(r[8])}" target="_blank" rel="noopener noreferrer">${e(t("Source", "Source"))} ↗</a>` : ""}</p></div>
        ${/\d|Saint/.test(r[3]) ? `<a class="btn btn-sm" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${r[1]} ${r[3]}`)}" target="_blank" rel="noopener noreferrer">${e(t("Y aller", "Directions"))}</a>` : "<span></span>"}</li>`).join("")}</ol>
      <div class="btn-row"><button type="button" class="btn btn-sm" data-qadd>＋ ${e(t("Proposer une adresse", "Suggest a place"))}</button></div></div>
    <div class="panel" id="qWalk"><h2>${e(t("🚶 Balades à faire ensemble", "🚶 Walks to do together"))}</h2><p class="card-meta">${e(t("Choisis une balade, donne une heure : les voisins répondent « Je viens ».", "Pick a walk, set a time: neighbours tap “I'm coming”."))}</p>
      ${WALKS.map((w, i) => `<details class="q-walk"><summary>${w[0]} ${e(fr ? w[1] : w[2])}</summary><p>📍 <b>${e(t("Rendez-vous", "Meet"))}</b> : ${e(fr ? w[3] : w[4])}</p><ol>${(fr ? w[5] : w[6]).map((s) => `<li>${e(s)}</li>`).join("")}</ol>
        <div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-qwalk="${i}">${e(t("Proposer une date", "Suggest a date"))}</button><a class="btn btn-sm" href="${e(route(w[7]))}" target="_blank" rel="noopener noreferrer">${e(t("Itinéraire à pied", "Walking route"))} ↗</a></div></details>`).join("")}
      <p class="card-meta"><a href="#/histoire">🏘️ ${e(t("L'histoire du Village olympique", "The story of the Olympic Village"))}</a> · <a href="#/terrain/rallye">📸 ${e(t("En faire un rallye photo", "Turn it into a photo rally"))}</a></p></div>`;
  }
  function bind(c, saved) {
    const fr = isFr(c), t = (a, b) => (fr ? a : b), rows = saved || ADR, root = c.$("#villeRoot");
    root.onclick = (ev) => {
      const w = ev.target.closest("[data-qwalk]");
      if (ev.target.closest("[data-qmap]")) {
        const box = c.$("#qMap"); box.innerHTML = mapHTML(c, rows);
        box.querySelectorAll("img").forEach((i) => i.addEventListener("error", () => { i.remove(); if (!box.querySelector("img") && !box.querySelector(".q-off")) box.insertAdjacentHTML("beforeend", `<p class="card-meta q-off">${c.esc(t("Le fond de carte ne répond pas : utilise les liens « Y aller ».", "The base map isn't answering: use the “Directions” links."))}</p>`); }));
      }
      if (ev.target.closest("[data-qadd]")) { LEONE_DRAFT.set("ad", { kind: "deal", title: "", body: t("Adresse : \nPrix étudiant : \nVérifié le : ", "Address: \nStudent price: \nChecked on: ") }); location.hash = "#/ads/deal"; }
      if (w) { const x = WALKS[Number(w.dataset.qwalk)]; LEONE_DRAFT.set("ad", { kind: "outing", title: `${t("Balade", "Walk")} : ${fr ? x[1] : x[2]}`, body: `${t("Rendez-vous", "Meet")} : ${fr ? x[3] : x[4]}\n${(fr ? x[5] : x[6]).map((s) => `• ${s}`).join("\n")}`, link: route(x[7]) }); location.hash = "#/ads/outing"; }
    };
  }
  // réglage des organisateurs : emoji | nom | adresse | prix | contrôlé le (AAAA-MM-JJ) | lien source | lat, lon
  const toLine = (r) => [r[0], r[1], r[3], r[4], r[7], r[8], r[9] ? `${r[9]}, ${r[10]}` : ""].join(" | ");
  function fromLine(l) {
    const x = l.split("|").map((s) => s.trim()); if (!x[1]) return null;
    const g = (x[6] || "").split(",").map(Number), geo = g.length === 2 && g.every(isFinite) && Math.abs(g[0]) <= 85 && Math.abs(g[1]) <= 180;
    const base = ADR.find((r) => r[1] === x[1]); // l'anglais et la date de la source ne sont gardés que si le texte n'a pas bougé
    return [x[0] || "📍", x[1].slice(0, 60), base ? base[2] : "", (x[2] || "").slice(0, 120), (x[3] || "").slice(0, 240), base && base[4] === x[3] ? base[5] : "", base && base[4] === x[3] && base[7] === x[4] ? base[6] : "", isDay(x[4]) ? x[4] : "", ok(x[5]) ? x[5].slice(0, 300) : "", geo ? g[0] : 0, geo ? g[1] : 0];
  }
  window.LEONE_QUARTIER = { html, bind, toLine, fromLine, ADR };
})();
