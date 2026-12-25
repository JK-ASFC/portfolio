/* LEONE — 🍳 Cuisine, les outils en plus (rangés dans les onglets existants, pas de nouvelle page) :
   • 💶 Mes prix : le coût par portion calculé avec les prix que tu as vraiment payés (fiche recette) ;
   • 🔌 Mon matériel : four, plaques, casseroles… les recettes impossibles sont cachées (⚙️ Mes goûts) ;
   • 👥 Cuisiner à plusieurs : chacun reçoit sa part de la préparation et ses étapes (fiche recette) ;
   • 🍲 Grandes quantités : 10, 20 ou 40 personnes, temps et fournées ajustés (fiche recette) ;
   • 📷 Vos réalisations : les photos des résidents, validées par un organisateur (fiche recette) ;
   • 🌍 Cuisine d'un pays : recettes, musique et résidents volontaires (onglet 👥 Ensemble).
   Branché dans js/kitchen.js et js/kitchen-share.js. */
(function () {
  "use strict";
  const X = {
    fr: {
      toolsT: "🔌 Le matériel dont je dispose", toolsH: "Décoche ce qui manque ou ce qui est en panne : les recettes qui en ont besoin sont cachées. Le matériel est deviné à partir des étapes de chaque recette.",
      hobs: "Nombre de feux disponibles", hob0: "Aucun", hob1: "1 feu", hob2: "2 feux ou plus",
      tools: { oven: "Four", pot: "Casserole ou marmite", pan: "Poêle ou wok", mixer: "Mixeur ou blender", micro: "Micro-ondes", waffle: "Gaufrier", raclette: "Appareil à raclette" },
      needs: "Matériel", lacks: "⚠️ Il te manque : {x}", oneHob: "🔥 Avec un seul feu : cuis la casserole d'abord, garde-la couverte, puis passe à la poêle.", none: "aucun appareil",
      prT: "💶 Mes prix", prH: "Note ce que tu as payé et pour quelle quantité. Le coût de toutes les recettes suit, sur ce téléphone.", prPaid: "Prix payé (€)", prFor: "pour", prSave: "Enregistrer mes prix", prReset: "Revenir aux prix indicatifs", prSaved: "Prix enregistrés ✓",
      prReal: "Coût réel par portion : {x}", prHow: "Prix à toi : {n} sur {t}. Les autres sont indicatifs.", unit: "pièce(s)",
      bigT: "🍲 Pour beaucoup de monde", bigP: "{n} pers.", bigTime: "Compte environ {a} à une personne, ou {b} à {h}.", bigBatch: "Prévois {n} plats ou fournées de la taille de la recette d'origine.",
      bigPan: "À la poêle, il faudra environ {n} tournées : garde les premières au chaud dans un plat couvert.", bigPot: "Un grand volume met plus de temps à chauffer : compte {x} min de plus avant l'ébullition.",
      bigSalt: "Sel, épices et piment : mets-en les trois quarts, goûte, puis ajuste.", bigSafe: "Garde les plats chauds bien fumants (plus de 63 °C) et mets les restes au frigo dans les 2 heures.", bigCheck: "Ce sont des estimations : surveille la cuisson, pas seulement l'heure.",
      tmT: "👥 Cuisiner à plusieurs", tmH: "Écris les prénoms : la préparation est partagée et chacun reçoit ses étapes.", tmNames: "Prénoms, séparés par des virgules", tmPh: "Ana, Bob, Chloé", tmGo: "Répartir les tâches", tmMin: "Il faut au moins 2 prénoms différents.",
      tmPrep: "Préparer et peser", tmStep: "Étape {i}", tmAfter: "quand {x} a fini l'étape {i}", tmFirst: "dès que tout est préparé", tmMe: "Je suis", tmAll: "Tout le monde", tmShare: "📤 Envoyer la répartition", tmShareTxt: "👥 On cuisine « {x} » ensemble ! Ouvre le lien et touche ton prénom :", tmHelp: "Entre deux étapes : vaisselle, table et minuteur.", tmNote: "Chacun coche sur son téléphone : les coches ne passent pas d'un téléphone à l'autre.", tmChange: "Changer l'équipe",
      phT: "📷 Vos réalisations", phNone: "Pas encore de photo. Tu as cuisiné cette recette ? Montre le résultat !", phAdd: "＋ Ajouter ma photo", phCap: "Un mot sur ta version (facultatif)", phSend: "Envoyer", phOk: "Merci ! Ta photo s'affichera après validation ✓", phHint: "Le plat, pas les visages. Un organisateur valide avant l'affichage.", phPick: "Choisis d'abord une photo.",
      ctT: "🌍 Cuisine d'un pays", ctH: "Choisis un pays : des recettes, une ambiance musicale et des voisins pour cuisiner.", ctRec: "Recettes inspirées de ce pays", ctNb: "Recettes des résidents", ctNbNone: "Pas encore de recette d'un voisin pour ce pays. La tienne serait la première !", ctMus: "Ambiance musicale", ctVol: "Volontaires", ctVolNone: "Personne ne s'est encore proposé.",
      ctCook: "🙋 Je cuisine pour cette soirée", ctIdea: "💡 Proposer la soirée", ctAds: "J'aimerais cuisiner un plat ({x}) pour une soirée {x}. Qui vient cuisiner ou manger ?", ctAdT: "Soirée cuisine : {x}", ctIdeaD: "On cuisine ensemble des plats de ce pays ({r}), avec sa musique. Les résidents qui connaissent cette cuisine peuvent montrer leurs recettes.", ctNote: "Les recettes du site sont des versions simples et petit budget, pas des recettes traditionnelles exactes."
    },
    en: {
      toolsT: "🔌 Equipment I have", toolsH: "Untick what's missing or broken: recipes that need it are hidden. Equipment is worked out from each recipe's steps.",
      hobs: "Hobs available", hob0: "None", hob1: "1 hob", hob2: "2 hobs or more",
      tools: { oven: "Oven", pot: "Saucepan or pot", pan: "Frying pan or wok", mixer: "Blender or mixer", micro: "Microwave", waffle: "Waffle iron", raclette: "Raclette grill" },
      needs: "Equipment", lacks: "⚠️ You're missing: {x}", oneHob: "🔥 With one hob: cook the pot first, keep it covered, then use the pan.", none: "no appliance",
      prT: "💶 My prices", prH: "Write what you paid and for how much. Every recipe's cost follows, on this phone.", prPaid: "Price paid (€)", prFor: "for", prSave: "Save my prices", prReset: "Back to indicative prices", prSaved: "Prices saved ✓",
      prReal: "Real cost per portion: {x}", prHow: "Your own prices: {n} of {t}. The others are indicative.", unit: "item(s)",
      bigT: "🍲 For a crowd", bigP: "{n} people", bigTime: "Allow about {a} on your own, or {b} with {h} people.", bigBatch: "Plan {n} dishes or batches the size of the original recipe.",
      bigPan: "In a frying pan you'll need about {n} rounds: keep the first ones warm in a covered dish.", bigPot: "A big volume takes longer to heat: allow {x} more minutes before it boils.",
      bigSalt: "Salt, spices and chilli: add three quarters, taste, then adjust.", bigSafe: "Keep hot food steaming (above 63 °C) and refrigerate leftovers within 2 hours.", bigCheck: "These are estimates: watch the food, not just the clock.",
      tmT: "👥 Cook as a team", tmH: "Write the names: the prep is shared out and everyone gets their steps.", tmNames: "Names, separated by commas", tmPh: "Ana, Bob, Chloé", tmGo: "Share out the tasks", tmMin: "You need at least 2 different names.",
      tmPrep: "Prepare and weigh", tmStep: "Step {i}", tmAfter: "when {x} has finished step {i}", tmFirst: "as soon as everything is ready", tmMe: "I am", tmAll: "Everyone", tmShare: "📤 Send the task list", tmShareTxt: "👥 We're cooking “{x}” together! Open the link and tap your name:", tmHelp: "Between steps: washing up, table and timer.", tmNote: "Everyone ticks on their own phone: ticks aren't shared between phones.", tmChange: "Change the team",
      phT: "📷 Made by residents", phNone: "No photo yet. Cooked this recipe? Show us!", phAdd: "＋ Add my photo", phCap: "A word about your version (optional)", phSend: "Send", phOk: "Thanks! Your photo will show once approved ✓", phHint: "The dish, not faces. An organiser approves it before it shows.", phPick: "Choose a photo first.",
      ctT: "🌍 A country's cooking", ctH: "Pick a country: recipes, music and neighbours to cook with.", ctRec: "Recipes inspired by this country", ctNb: "Residents' recipes", ctNbNone: "No neighbour's recipe for this country yet. Yours would be the first!", ctMus: "Music", ctVol: "Volunteers", ctVolNone: "Nobody has offered yet.",
      ctCook: "🙋 I'll cook for this evening", ctIdea: "💡 Suggest the evening", ctAds: "I'd like to cook a dish ({x}) for a {x} evening. Who's coming to cook or eat?", ctAdT: "Cooking evening: {x}", ctIdeaD: "We cook dishes from this country together ({r}), with its music. Residents who know this cuisine can share their recipes.", ctNote: "The site's recipes are simple, low-budget versions, not exact traditional ones."
    }
  };
  const fmt = (s, v = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => (k in v ? v[k] : `{${k}}`));
  const strip = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

  /* ---------- 🔌 matériel : lu dans les étapes (en français) ---------- */
  const RE = {
    oven: /\bfour\b|enfourne|gratine|rotis|thermostat|\b1[5-9]0 ?°c|\b2[0-4]0 ?°c/,
    pan: /poele|\bwok\b|dorer|\bdore\b|dore-l|revenir|sauter|\bsaute|saisi|\bfrire|frais frire|friteuse|crepiere/,
    pot: /casserole|marmite|faitout|cocotte|bouill|ebullition|mijote|bain-marie|vapeur|fremi|al dente|cuis les pates|cuis le riz|cuis les pommes de terre|cuire les pommes de terre|cuire les pates|cuire le riz|infuser|fais chauffer|chauffe le lait|fais fondre|caramel/,
    mixer: /\bmixe|mixeur|blender|mixer\b/, micro: /micro-ondes/, waffle: /gaufrier/
  };
  const needCache = {};
  function need(r) {
    if (needCache[r.id]) return needCache[r.id];
    const out = new Set(); let cooks = false;
    r.steps.forEach((s0) => {
      const s = strip(s0), oven = RE.oven.test(s);
      if (oven) out.add("oven");
      if (RE.mixer.test(s)) out.add("mixer");
      if (RE.micro.test(s)) out.add("micro");
      if (RE.waffle.test(s)) out.add("waffle");
      if (RE.pot.test(s)) out.add("pot");
      if (RE.pan.test(s) && !(oven && !/poele|revenir/.test(s)) && !/gaufrier|grille-pain/.test(s)) out.add("pan");
      if ((r.cat === "plat" && /grill/.test(s)) || /\bcui[st]|\bcuire\b|chauffer?\b/.test(s)) cooks = cooks || !oven;
    });
    if (/^raclette/.test(r.id)) { out.add("raclette"); out.add("pot"); }
    if (cooks && !out.has("pot") && !out.has("pan") && !out.has("micro") && !out.has("waffle")) out.add(r.cat === "plat" || r.cat === "entree" ? "pan" : "pot");
    return (needCache[r.id] = [...out]);
  }
  const hobNeed = (r) => need(r).some((k) => k === "pot" || k === "pan");
  /** Ce qui manque pour une recette, selon prefs.noTools (matériel décoché) et prefs.hobs (0, 1 ou 2 feux). */
  function lacking(r, prefs) {
    const no = prefs.noTools || [], miss = need(r).filter((k) => no.includes(k));
    if (prefs.hobs === 0 && hobNeed(r)) miss.push("hobs");
    return miss;
  }
  const can = (r, prefs) => !((prefs.noTools || []).length || prefs.hobs === 0) || !lacking(r, prefs).length;

  function prefsHTML(K) {
    const t = X[K.L], e = K.esc, p = K.st().prefs, no = p.noTools || [], h = p.hobs == null ? 2 : p.hobs;
    return `<fieldset class="ww-set"><legend>${e(t.toolsT)}</legend><p class="card-meta">${e(t.toolsH)}</p>
      <div class="k-allerg">${Object.entries(t.tools).map(([k, v]) => `<label class="check"><input type="checkbox" data-ktool="${k}" ${no.includes(k) ? "" : "checked"}> ${e(v)}</label>`).join("")}</div>
      <div class="k-filters"><label>${e(t.hobs)} <select id="kHobs">${[0, 1, 2].map((n) => `<option value="${n}" ${h === n ? "selected" : ""}>${e(t[`hob${n}`])}</option>`).join("")}</select></label></div></fieldset>`;
  }
  function bindPrefs(K, root) {
    root.querySelectorAll("[data-ktool]").forEach((b) => b.onchange = () => {
      const p = K.st().prefs, no = (p.noTools || []).filter((x) => x !== b.dataset.ktool); if (!b.checked) no.push(b.dataset.ktool);
      p.noTools = no; K.save(); K.saved();
    });
    const h = root.querySelector("#kHobs"); if (h) h.onchange = () => { K.st().prefs.hobs = +h.value; K.save(); K.saved(); };
  }
  const prefsText = (K) => { const p = K.st().prefs, t = X[K.L], no = (p.noTools || []).map((k) => t.tools[k]).filter(Boolean); if (p.hobs === 0) no.push(`${t.hobs} : 0`); return no.length ? `🔌 ✗ ${no.join(", ")}` : ""; };

  /* ---------- 🍲 grandes quantités ---------- */
  function minutesOf(s) {
    const h = s.match(/(\d+)\s*h\b\s*(\d+)?/); if (h) return +h[1] * 60 + (+h[2] || 0);
    const m = s.match(/(\d+)\s*(?:à\s*\d+\s*)?min/); return m ? +m[1] : 0;
  }
  /** Temps estimé pour n personnes : la découpe grandit presque avec la quantité, la cuisson par fournées, le repos ne change pas. */
  function timing(r, n) {
    const k = Math.max(1, n / r.serves), nd = need(r);
    let rest = 0, cook = 0;
    r.steps.forEach((s0) => { const s = strip(s0), m = minutesOf(s0); if (!m) return; if (/repos|refroidi|frigo|refrig|congel|lever|mariner|prendre|tremper/.test(s)) rest += m; else cook += m; });
    cook = Math.min(cook, Math.max(0, r.time - 5)); rest = Math.min(rest, Math.max(0, r.time - cook - 5));
    const prep = Math.max(5, r.time - cook - rest), batches = Math.ceil(k - 0.01), oven = nd.includes("oven"), pan = nd.includes("pan") && !nd.includes("pot"), pot = nd.includes("pot");
    const heat = pot && k > 1.5 ? Math.min(40, Math.round(8 * Math.log2(k) / 5 + k * 2) ) : 0;
    const rounds = oven ? Math.ceil(batches / 2) : pan ? batches : 1; // deux plats à la fois dans un four
    const cookT = cook * rounds + heat, prepT = prep * Math.pow(k, 0.75);
    const helpers = n >= 30 ? 5 : n >= 15 ? 4 : 3, r5 = (x) => Math.max(5, Math.round(x / 5) * 5);
    return { alone: r5(prepT + cookT + rest), team: r5(prepT / helpers * 1.25 + cookT + rest), helpers, batches, rounds, heat, oven, pan: nd.includes("pan"), pot };
  }
  const dur = (m) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? " " + String(m % 60).padStart(2, "0") : ""}` : `${m} min`);
  function bigHTML(K, r, n) {
    const t = X[K.L], e = K.esc, T = timing(r, n), big = n >= r.serves * 2 && n >= 8, out = [];
    if (big && r.cat !== "boisson") {
      out.push(fmt(t.bigTime, { a: dur(T.alone), b: dur(T.team), h: T.helpers }));
      if (T.oven) out.push(fmt(t.bigBatch, { n: T.batches }));
      if (T.pan) out.push(fmt(t.bigPan, { n: T.batches }));
      if (T.pot && T.heat) out.push(fmt(t.bigPot, { x: T.heat }));
      out.push(t.bigSalt, t.bigSafe);
    }
    return `<div class="k-big-q"><p class="label">${e(t.bigT)}</p><div class="k-chips">${[10, 20, 40].map((x) => `<button type="button" class="chip ${n === x ? "is-active" : ""}" data-kbig="${x}" aria-pressed="${n === x}">${e(fmt(t.bigP, { n: x }))}</button>`).join("")}</div>
      ${out.length ? `<ul class="k-tips">${out.map((x) => `<li>${e(x)}</li>`).join("")}</ul><p class="card-meta">${e(t.bigCheck)}</p>` : ""}</div>`;
  }

  /* ---------- 💶 mes prix ---------- */
  const packOf = (g) => (g.unit === "g" || g.unit === "ml" ? 1000 : 1);
  const unitOf = (K, g) => (g.unit === "g" || g.unit === "ml" ? g.unit : g.unit === "p" ? X[K.L].unit : K.units()[g.unit] || "");
  function pricesHTML(K, r) {
    const t = X[K.L], e = K.esc, P = K.st().prices, rows = r.items.filter((it) => it.qty && K.ING(it.id).unit !== "x"), mine = rows.filter((it) => P[it.id]).length;
    return `<details class="panel k-prices" ${K.open === "prices" ? "open" : ""}><summary>${e(t.prT)}${mine ? ` (${mine})` : ""}</summary><p class="card-meta">${e(t.prH)}</p>
      <form id="kPrF"><ul class="k-prl">${rows.map((it) => { const g = K.ING(it.id), p = P[it.id], pack = p ? p[1] : packOf(g); return `<li><span>${g.emoji} ${e(K.iname(g))}</span>
        <span><input type="number" min="0.01" max="500" step="0.01" inputmode="decimal" data-kpr="${e(it.id)}" value="${p ? p[0] : ""}" placeholder="${g.price.toFixed(2)}" aria-label="${e(`${K.iname(g)} : ${t.prPaid}`)}"> € ${e(t.prFor)}
        <input type="number" min="0.1" max="50000" step="any" inputmode="decimal" data-kpq="${e(it.id)}" value="${pack}" aria-label="${e(`${K.iname(g)} : ${t.prFor}`)}"> ${e(unitOf(K, g))}</span></li>`; }).join("")}</ul>
      <div class="btn-row"><button type="submit" class="btn btn-primary btn-sm">${e(t.prSave)}</button>${mine ? `<button type="button" class="btn btn-sm" id="kPrR">${e(t.prReset)}</button>` : ""}</div></form></details>`;
  }
  function realCost(K, r) {
    const t = X[K.L], P = K.st().prices, rows = r.items.filter((it) => it.qty && K.ING(it.id).unit !== "x"), mine = rows.filter((it) => P[it.id]).length;
    return mine ? `<p class="k-price">🧾 ${K.esc(fmt(t.prReal, { x: K.money(K.info(r).per) }))}<br><small>${K.esc(fmt(t.prHow, { n: mine, t: rows.length }))}</small></p>` : "";
  }

  /* ---------- 👥 cuisiner à plusieurs ---------- */
  const cleanNames = (s) => { const seen = new Set(); return String(s || "").split(",").map((x) => x.replace(/\s+/g, " ").trim().slice(0, 20)).filter((x) => x && !seen.has(strip(x)) && seen.add(strip(x))).slice(0, 8); };
  /** Partage : les ingrédients à préparer du plus long au plus court, puis les étapes à tour de rôle. */
  function split(K, r, names) {
    const P = names.map((name) => ({ name, prep: [], steps: [] })), load = names.map(() => 0);
    const w = (it) => { const g = K.ING(it.id); return g.group === "leg" || g.group === "fru" ? 3 : g.group === "via" || g.group === "poi" ? 2.5 : 1; };
    r.items.filter((it) => !(K.ING(it.id).staple && K.ING(it.id).unit === "x")).slice().sort((a, b) => w(b) - w(a)).forEach((it) => { const i = load.indexOf(Math.min(...load)); P[i].prep.push(it); load[i] += w(it); });
    K.rsteps(r).forEach((s, i) => P[i % names.length].steps.push({ i, s }));
    return P;
  }
  function teamHTML(K, r, names, me, factor) {
    const t = X[K.L], e = K.esc;
    if (names.length < 2) {
      return `<details class="panel k-team" ${K.open === "team" ? "open" : ""}><summary>${e(t.tmT)}</summary><p class="card-meta">${e(t.tmH)}</p><form class="form" id="kTmF"><div class="field"><label for="kTmN">${e(t.tmNames)}</label><input type="text" id="kTmN" maxlength="180" placeholder="${e(t.tmPh)}" value="${e((K.st().team || []).join(", "))}" autocomplete="off"></div><button type="submit" class="btn btn-primary btn-sm">${e(t.tmGo)}</button></form></details>`;
    }
    const P = split(K, r, names), who = (i) => names[i % names.length];
    const shown = P.filter((p) => !me || p.name === me);
    return `<div class="panel k-team" id="kTeam"><h3>${e(t.tmT)}</h3><p class="card-meta">${e(t.tmMe)} :</p><div class="k-chips">${["", ...names].map((n) => `<button type="button" class="chip ${me === n ? "is-active" : ""}" data-kme="${e(n)}" aria-pressed="${me === n}">${e(n || t.tmAll)}</button>`).join("")}</div>
      ${shown.map((p) => `<section class="k-mate"><h4>${e(p.name)}</h4>${p.prep.length ? `<p><b>${e(t.tmPrep)}</b></p><ul class="k-steps">${p.prep.map((it) => `<li><label><input type="checkbox"> <span>${K.ING(it.id).emoji} ${e(K.iname(K.ING(it.id)))} — ${e(K.qty(it, factor))}</span></label></li>`).join("")}</ul>` : ""}
        ${p.steps.map(({ i, s }) => `<p><b>${e(fmt(t.tmStep, { i: i + 1 }))}</b> <span class="card-meta">${e(i ? fmt(t.tmAfter, { x: who(i - 1), i }) : t.tmFirst)}</span></p><ul class="k-steps"><li><label><input type="checkbox"> <span>${e(s)}</span></label>${K.timer(s)}</li></ul>`).join("")}</section>`).join("")}
      <p class="card-meta">${e(t.tmHelp)} ${e(t.tmNote)}</p><div class="btn-row"><button type="button" class="btn btn-primary btn-sm" id="kTmS">${e(t.tmShare)}</button><button type="button" class="btn btn-sm" id="kTmC">${e(t.tmChange)}</button></div></div>`;
  }

  /* ---------- 📷 vos réalisations ---------- */
  async function photos(K, c, r) {
    const box = document.getElementById("kPhotos"); if (!box) return;
    const t = X[K.L], e = K.esc; let list;
    try { list = await Store.recipePhotos(r.id); } catch (x) { box.remove(); return; } // base pas encore à jour : le bloc reste caché
    if (!box.isConnected) return;
    box.hidden = false;
    box.innerHTML = `<h3>${e(t.phT)}</h3>${list.length ? `<div class="gallery-grid">${list.map((p) => `<button type="button" class="gallery-item" data-zoom="${e(Store.uploadUrl(p.path))}" data-cap="${e(p.caption)}"><img src="${e(Store.uploadUrl(p.path))}" alt="${e(p.caption || K.rname(r))}" loading="lazy"></button>`).join("")}</div>` : `<p class="card-meta">${e(t.phNone)}</p>`}
      <details><summary>${e(t.phAdd)}</summary><form class="form" id="kPhF"><div class="field"><input type="file" id="kPhI" accept="image/*" aria-label="${e(t.phAdd)}"></div><div class="field"><label for="kPhC">${e(t.phCap)}</label><input type="text" id="kPhC" maxlength="140"></div><p class="card-meta">${e(t.phHint)}</p><button type="submit" class="btn btn-primary btn-sm">${e(t.phSend)}</button></form></details>`;
    LEONE_COMM.zoom(c, box);
    box.querySelector("#kPhF").onsubmit = async (ev) => {
      ev.preventDefault(); const f = box.querySelector("#kPhI").files[0], cap = box.querySelector("#kPhC").value.trim(), b = box.querySelector("[type=submit]");
      if (!f) return c.toast(t.phPick); if (!c.sensitiveOk(cap)) return; b.disabled = true;
      try { await Store.submitRecipePhoto(r.id, f, cap); c.toast(t.phOk); photos(K, c, r); } catch (x) { b.disabled = false; c.toast(c.errMsg(x)); }
    };
  }

  /* ---------- fiche recette : tout brancher ---------- */
  function needsHTML(K, r) {
    const t = X[K.L], e = K.esc, nd = need(r), miss = lacking(r, K.st().prefs);
    return `<p class="card-meta">🔌 ${e(t.needs)} : ${e(nd.length ? nd.map((k) => t.tools[k]).join(", ") : t.none)}</p>${miss.length ? `<p class="notice k-warn">${e(fmt(t.lacks, { x: miss.map((k) => t.tools[k] || t.hobs).join(", ") }))}</p>` : ""}${K.st().prefs.hobs === 1 && nd.includes("pot") && nd.includes("pan") ? `<p class="notice">${e(t.oneHob)}</p>` : ""}`;
  }
  // l'équipe est dans l'adresse : #/cuisine/recette/<id>/equipe/<personnes>/<Ana,Bob>
  function teamFromHash() {
    const p = location.hash.split("/"); if (p[4] !== "equipe") return null;
    try { return { n: Math.max(1, Math.min(60, parseInt(p[5], 10) || 0)) || 0, names: cleanNames(decodeURIComponent(p[6] || "")) }; } catch (x) { return null; }
  }
  let me = "", meFor = "";
  function bindRecipe(K, c, r, root, factor) {
    const t = X[K.L], q = (s) => root.querySelector(s), T = teamFromHash();
    root.querySelectorAll("[data-kbig]").forEach((b) => b.onclick = () => K.serve(r, +b.dataset.kbig));
    const f = q("#kPrF"); if (f) f.onsubmit = (ev) => {
      ev.preventDefault(); const P = K.st().prices;
      f.querySelectorAll("[data-kpr]").forEach((i) => { const id = i.dataset.kpr, v = parseFloat(i.value), n = parseFloat(f.querySelector(`[data-kpq="${id}"]`).value); if (v > 0 && n > 0) P[id] = [v, n]; else delete P[id]; });
      K.save(); K.reprice(); K.open = "prices"; c.toast(t.prSaved); K.redraw(r);
    };
    const pr = q("#kPrR"); if (pr) pr.onclick = () => { r.items.forEach((it) => delete K.st().prices[it.id]); K.save(); K.reprice(); K.open = "prices"; K.redraw(r); };
    const tf = q("#kTmF"); if (tf) tf.onsubmit = (ev) => {
      ev.preventDefault(); const N = cleanNames(q("#kTmN").value); if (N.length < 2) return c.toast(t.tmMin);
      K.st().team = N; K.save(); me = ""; history.replaceState(null, "", teamHash(r, N, Math.round(r.serves * factor))); K.redraw(r);
    };
    root.querySelectorAll("[data-kme]").forEach((b) => b.onclick = () => { me = b.dataset.kme; const box = q("#kTeam"); box.outerHTML = teamHTML(K, r, T.names, me, factor); bindRecipe(K, c, r, root, factor); K.timers(); });
    const s = q("#kTmS"); if (s) s.onclick = () => K.share(`${fmt(t.tmShareTxt, { x: K.rname(r) })}\n${location.href.split("#")[0]}${teamHash(r, T.names, Math.round(r.serves * factor))}`);
    const ch = q("#kTmC"); if (ch) ch.onclick = () => { K.open = "team"; history.replaceState(null, "", `#/cuisine/recette/${r.id}`); K.redraw(r); };
  }
  const teamHash = (r, N, n) => `#/cuisine/recette/${r.id}/equipe/${n}/${encodeURIComponent(N.join(","))}`;
  function teamBlock(K, r, factor) {
    const T = teamFromHash(), key = location.hash; if (key !== meFor) { me = ""; meFor = key; }
    return teamHTML(K, r, T ? T.names : [], me, factor);
  }

  /* ---------- 🌍 cuisine d'un pays ---------- */
  // code pays, nom FR, nom EN, recettes du site, ambiances musicales, mots reconnus dans « Pays / origine » des recettes de résidents
  const C = [
    ["MA", "Maroc", "Morocco", "harira tajine couscous msemen-fromage cornes-gazelle-faciles", ["chaâbi marocain", "gnaoua"], "maroc morocco marocain"],
    ["DZ", "Algérie", "Algeria", "chorba couscous-legumes merguez-semoule makrout-facile", ["raï", "chaâbi algérien"], "algerie algeria algerien kabyle"],
    ["TN", "Tunisie", "Tunisia", "bricks-thon chakchouka kefta-semoule makrout-facile", ["mezoued", "malouf tunisien"], "tunisie tunisia tunisien"],
    ["LB", "Liban", "Lebanon", "houmous baba-ganoush muhammara taboule falafels pain-pita-zaatar", ["dabké", "Fairuz"], "liban lebanon libanais"],
    ["TR", "Turquie", "Turkey", "kebab-maison ayran salade-concombre-yaourt boulettes-agneau", ["türkü", "Anadolu rock"], "turquie turkey turc"],
    ["IT", "Italie", "Italy", "bruschetta minestrone risotto gnocchi lasagnes focaccia tiramisu panna-cotta", ["canzone italiana", "tarentelle"], "italie italy italien"],
    ["ES", "Espagne", "Spain", "gaspacho tortilla-esp crevettes-ail calamars-frits churros sangria", ["flamenco", "rumba catalane"], "espagne spain espagnol"],
    ["PT", "Portugal", "Portugal", "accras sardines-grillees riz-lait soupe-chou", ["fado", "pimba"], "portugal portugais"],
    ["GR", "Grèce", "Greece", "tzatziki salade-grecque dip-feta pasteque-feta", ["rebetiko", "sirtaki"], "grece greece grec"],
    ["IN", "Inde", "India", "samoussas poulet-tandoori dahl curry-poischiche lassi-mangue chai", ["bollywood", "bhangra"], "inde india indien"],
    ["TH", "Thaïlande", "Thailand", "soupe-thai-coco salade-thai pad-thai-tofu riz-coco-mangue", ["mor lam", "luk thung"], "thailande thailand thai"],
    ["VN", "Vietnam", "Vietnam", "nems-poulet-four salade-crevettes-mangue nouilles-crevettes-coco", ["V-pop", "nhạc trịnh"], "vietnam vietnamien"],
    ["CN", "Chine", "China", "riz-cantonais nems-legumes boeuf-brocoli wok", ["mandopop", "guzheng"], "chine china chinois"],
    ["JP", "Japon", "Japan", "soupe-miso gyoza-faciles saumon-teriyaki bowl-poke-saumon matcha-latte", ["city pop", "enka"], "japon japan japonais"],
    ["MX", "Mexique", "Mexico", "guacamole nachos quesadillas tacos-boeuf chili margarita-fraise", ["mariachi", "cumbia mexicaine"], "mexique mexico mexicain"],
    ["GP", "Antilles", "French Caribbean", "accras cabillaud-coco-curry pina-colada rhum-arrange-ananas gateau-coco", ["zouk", "gwoka"], "guadeloupe martinique antilles haiti creole"],
    ["US", "États-Unis", "United States", "burger mac-cheese coleslaw onion-rings brownie cookies milkshake-vanille", ["country", "soul Motown"], "etats-unis usa united states americain"],
    ["FR", "France", "France", "soupe-oignon quiche tartiflette ratatouille bourguignon galettes crepes tarte-tatin", ["chanson française", "bal musette"], "france francais bretagne auvergne"],
    ["SN", "Sénégal", "Senegal", "", ["mbalax", "Youssou N'Dour"], "senegal senegalais"],
    ["CI", "Côte d'Ivoire", "Ivory Coast", "", ["coupé-décalé", "zouglou"], "cote d'ivoire ivory coast ivoirien"],
    ["CD", "Congo", "Congo", "", ["rumba congolaise", "ndombolo"], "congo congolais lingala"],
    ["PL", "Pologne", "Poland", "", ["disco polo", "folk polonais"], "pologne poland polonais"],
    ["UA", "Ukraine", "Ukraine", "", ["folk ukrainien", "pop ukrainienne"], "ukraine ukrainien"]];
  const flag = (cc) => String.fromCodePoint(...[...cc].map((x) => 127397 + x.charCodeAt(0)));
  let country = "";
  function countryHTML(c, K, recipes, ads) {
    const L = K.L, t = X[L], e = c.esc, q = L === "fr" ? 1 : 2, cur = C.find((x) => x[0] === country);
    const nb = (x) => recipes.filter((r) => x[5].split(" ").some((w) => w.length > 3 && strip(r.origin).includes(w)));
    let body = "";
    if (cur) {
      const R = cur[3].split(" ").map((id) => K.D.recipes.find((r) => r.id === id)).filter((r) => r && K.ok(r)), N = nb(cur), V = ads.filter((a) => a.kind === "cook" && (strip(a.title).includes(strip(cur[1])) || strip(a.title).includes(strip(cur[2]))));
      body = `<h3>${flag(cur[0])} ${e(cur[q])}</h3>
        ${R.length ? `<p><b>${e(t.ctRec)}</b></p><ul class="vv-list">${R.map((r) => `<li><span aria-hidden="true">${r.emoji}</span><div><strong>${e(K.rname(r))}</strong></div><a class="btn btn-sm" href="#/cuisine/recette/${e(r.id)}">→</a></li>`).join("")}</ul><p class="card-meta">${e(t.ctNote)}</p>` : ""}
        <p><b>${e(t.ctNb)}</b></p>${N.length ? `<ul>${N.map((r) => `<li>${e(r.emoji)} ${e(r.title)}${r.name ? ` · ${e(r.name)}` : ""}</li>`).join("")}</ul>` : `<p class="card-meta">${e(t.ctNbNone)}</p>`}
        <p><b>${e(t.ctMus)}</b></p><div class="btn-row">${cur[4].map((m) => `<a class="btn btn-sm" target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/results?search_query=${encodeURIComponent(m + " playlist")}">🎵 ${e(m)} ↗</a>`).join("")}</div>
        <p><b>${e(t.ctVol)}</b></p>${V.length ? `<ul>${V.map((a) => `<li>${e(a.name || "🙋")} · ${e(a.title)}${a.joins ? ` · 🍽️ ${a.joins}` : ""}</li>`).join("")}</ul>` : `<p class="card-meta">${e(t.ctVolNone)}</p>`}
        <div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-ctcook>${e(t.ctCook)}</button><button type="button" class="btn btn-sm" data-ctidea>${e(t.ctIdea)}</button></div>`;
    }
    return `<div class="panel" id="ksCountry"><h2>${e(t.ctT)}</h2><p class="card-meta">${e(t.ctH)}</p><div class="k-chips">${C.map((x) => `<button type="button" class="chip ${x[0] === country ? "is-active" : ""}" data-ct="${x[0]}" aria-pressed="${x[0] === country}">${flag(x[0])} ${e(x[q])}</button>`).join("")}</div>${body}</div>`;
  }
  function bindCountry(c, K, box, recipes, ads) {
    const t = X[K.L], el = box.querySelector("#ksCountry"); if (!el) return;
    el.onclick = (ev) => {
      const b = ev.target.closest("[data-ct]"), cur = C.find((x) => x[0] === country), nm = cur && cur[K.L === "fr" ? 1 : 2];
      if (b) { country = b.dataset.ct === country ? "" : b.dataset.ct; el.outerHTML = countryHTML(c, K, recipes, ads); return bindCountry(c, K, box, recipes, ads); }
      if (ev.target.closest("[data-ctcook]")) { LEONE_DRAFT.set("ad", { kind: "cook", title: fmt(t.ctAdT, { x: nm }), body: fmt(t.ctAds, { x: nm }) }); location.hash = "#/ads/cook"; }
      if (ev.target.closest("[data-ctidea]")) { const R = cur[3].split(" ").slice(0, 4).map((id) => K.D.recipes.find((r) => r.id === id)).filter(Boolean).map((r) => K.rname(r)).join(", "); LEONE_DRAFT.set("prop", { title: fmt(t.ctAdT, { x: nm }), desc: fmt(t.ctIdeaD, { r: R || "…" }) }); location.hash = "#/propose"; }
    };
  }

  /* ---------- ✏️ brouillon : une page prépare le formulaire d'une autre (annonce ou idée) ---------- */
  const KEY = "leone.draft.";
  window.LEONE_DRAFT = {
    set(k, v) { try { sessionStorage.setItem(KEY + k, JSON.stringify(v)); } catch (x) { /* ignore */ } },
    has(k) { try { return Boolean(sessionStorage.getItem(KEY + k)); } catch (x) { return false; } },
    take(k) { try { const v = JSON.parse(sessionStorage.getItem(KEY + k) || "null"); sessionStorage.removeItem(KEY + k); return v; } catch (x) { return null; } }
  };
  window.LEONE_KTOOLS = { need, can, lacking, prefsHTML, bindPrefs, prefsText, timing, bigHTML, pricesHTML, realCost, teamBlock, teamFromHash, needsHTML, photos, bindRecipe, countryHTML, bindCountry, countries: C, split };
})();
