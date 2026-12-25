/* LEONE — 🍳 Cuisine : l'assistant pour bien manger sans se ruiner.
   • 🧊 Mon frigo : tu coches ce que tu as, il trouve les recettes (et ce qu'il manque) ;
   • 🎲 Surprise : une recette (ou un menu complet) au hasard, selon tes goûts ;
   • 📚 Recettes, 🎉 Fêtes (Noël, Jour de l'an, Galette, Chandeleur, Pâques, Thanksgiving, anniversaire…) ;
   • 🗓️ Menu de la semaine, 🛒 Liste de courses, ❤️ Favoris ;
   • ⚙️ Mes goûts : allergènes, aliments que je n'aime pas, végé / vegan, budget, temps ;
   • 👨‍🍳 Mode cuisine : une étape à la fois, en grand, avec minuteurs et écran toujours allumé.
   Tout est enregistré sur ce téléphone (aucun compte). Recettes en français ; prix indicatifs. */
(function () {
  "use strict";
  const LS = "leone.kitchen";
  const TX = {
    fr: {
      title: "Cuisine", lead: "Dis-moi ce qu'il y a dans ton frigo, je te trouve une recette. Bon, pas chère et selon tes goûts.",
      tabs: { frigo: "🧊 Mon frigo", ensemble: "👥 Ensemble", repas: "🍽️ Composer un repas", surprise: "🎲 Surprise", recettes: "📚 Recettes", fetes: "🎉 Fêtes", menu: "🗓️ Menu de la semaine", courses: "🛒 Courses", favoris: "❤️ Favoris", gouts: "⚙️ Mes goûts" },
      cats: { all: "Tout", apero: "🥂 Apéro", entree: "🥗 Entrée", plat: "🍝 Plat", dessert: "🍰 Dessert", boisson: "🍹 Boisson", petitdej: "🥣 Petit-déj & goûter" },
      occ: { noel: "🎄 Noël", nouvelan: "🥂 Jour de l'an", galette: "👑 Galette des rois", chandeleur: "🥞 Chandeleur", mardigras: "🎭 Mardi gras", stvalentin: "💘 Saint-Valentin",
             paques: "🐣 Pâques", ramadan: "🌙 Ramadan & Aïd", ete: "☀️ Été & barbecue", halloween: "🎃 Halloween", thanksgiving: "🦃 Thanksgiving", anniv: "🎂 Anniversaire", cine: "🍿 Soirée ciné" },
      allergens: { glu: "Gluten", cru: "Crustacés", oeu: "Œufs", poi: "Poisson", ara: "Arachides", soj: "Soja", lai: "Lait", noi: "Fruits à coque", cel: "Céleri", mou: "Moutarde", ses: "Sésame", sul: "Sulfites", lup: "Lupin", mol: "Mollusques" },
      diets: { all: "🍽️ Je mange de tout", vege: "🥕 Végétarien", vegan: "🌱 Vegan" }, vegan: "🌱 Vegan", vege: "🥕 Végé", nogluten: "🌾 Sans gluten",
      season: "C'est la saison : {x}", seeAll: "Voir les recettes", min: "min", perP: "/ pers.", serves: "{n} pers.", diff: ["", "Facile", "Moyen", "Chef"],
      fridgeT: "Qu'est-ce que tu as dans ton frigo ?", fridgeH: "Touche les ingrédients que tu as. Le sel, le poivre, l'huile, la farine et le sucre sont comptés d'office.",
      search: "Chercher un ingrédient…", clear: "Vider le frigo", mine: "Dans mon frigo ({n})", none: "Rien pour l'instant : ajoute 2 ou 3 ingrédients.",
      canDo: "✅ Tu as tout pour :", almost: "🛒 Il te manque 1 ou 2 ingrédients :", missing: "Manque : {x}", have: "{a}/{b} ingrédients", nothingMatch: "Pas encore de recette avec ces ingrédients. Ajoute-en d'autres !",
      groups: { leg: "🥦 Légumes & herbes", fru: "🍎 Fruits", via: "🥩 Viandes", poi: "🐟 Poissons", cre: "🧀 Crèmerie & œufs", fec: "🍝 Féculents & pains", epi: "🥫 Épicerie", con: "🧂 Sauces & épices", suc: "🍫 Sucré", boi: "🍷 Boissons" },
      surpriseT: "Une recette au hasard", surpriseBtn: "🎲 Surprends-moi !", another: "🔄 Une autre", menuBtn: "🍽️ Menu complet surprise (entrée, plat, dessert)", open: "Voir la recette →",
      noResult: "Aucune recette ne correspond à tes goûts et filtres. Essaie d'en enlever un.", respects: "Selon tes goûts : {x}",
      searchR: "Chercher une recette ou un ingrédient…", maxTime: "⏱️ Temps max", maxPrice: "💶 Budget max / pers.", any: "Peu importe", count: "{n} recettes",
      fetesT: "Recettes de fêtes", fetesH: "Choisis une occasion.",
      menuT: "Menu de la semaine", menuH: "Des plats variés, pas chers et selon tes goûts. Change ceux qui ne te plaisent pas.", days: ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"],
      nbMeals: "Repas", people: "Personnes", generate: "🎲 Générer le menu", swap: "🔄", total: "Total estimé : {x} ({y} par repas et par personne)", allToList: "🛒 Ajouter tout aux courses", added: "Ajouté à la liste de courses ✓",
      listT: "Liste de courses", listEmpty: "Ta liste est vide. Ajoute les ingrédients d'une recette ou du menu de la semaine.", addItem: "Ajouter un article…", clearDone: "Retirer les articles cochés", clearAll: "Tout effacer",
      share: "📤 Partager", copy: "📋 Copier", copied: "Copié ✓", estimated: "Estimation : {x}",
      favT: "Mes favoris", favEmpty: "Pas encore de favori : touche ❤️ sur une recette.", cookedT: "Déjà cuisiné",
      prefsT: "Mes goûts", allergT: "🚫 Mes allergies / intolérances", allergH: "Les recettes qui en contiennent sont cachées.", dietT: "🥗 Mon régime", dislikeT: "👎 Les aliments que je n'aime pas",
      noAlcohol: "🚫🍷 Sans alcool (ni boisson alcoolisée, ni vin dans les plats)", dislikeH: "Les recettes qui en contiennent sont cachées.", saved: "Enregistré ✓", warn: "⚠️ Vérifie toujours les étiquettes : les allergènes sont indicatifs (traces possibles).",
      ingredients: "Ingrédients", steps: "Préparation", tip: "💡 Astuce", fav: "❤️ Favori", unfav: "💔 Retirer des favoris", cookMode: "👨‍🍳 Mode cuisine", cooked: "✓ J'ai cuisiné ça", cookedN: "Cuisiné {n} fois",
      toList: "🛒 Ajouter ce qui manque aux courses", toListAll: "🛒 Ajouter aux courses", inFridge: "dans ton frigo", toTaste: "à volonté", contains: "Contient : {x}", conflict: "⚠️ Attention : contient {x}",
      price: "≈ {x} au total · {y} par personne", back: "← Retour", step: "Étape {i} / {n}", prev: "← Précédent", next: "Suivant →", done: "Bon appétit ! 😋", close: "Fermer", timer: "⏱️ Minuteur {x}", timerEnd: "⏰ Minuteur terminé !",
      mealT: "Composer un repas", mealH: "Le site compose un repas complet selon tes goûts. Relance un plat qui ne te plaît pas, ou verrouille ceux que tu gardes.",
      mealSlots: "Au menu", mealOcc: "Occasion", noOcc: "Aucune (tous les jours)", mealGo: "🎲 Composer mon repas", mealAgain: "🔄 Tout relancer (sauf 🔒)",
      reroll: "🔄 Autre", lock: "🔒 Garder", unlock: "🔓 Gardé", mealTotal: "Total pour {n} pers. : {x} · {y} par personne", mealTime: "Temps de préparation cumulé : {x}",
      mealList: "🛒 Tout ajouter aux courses", mealShare: "📤 Partager le menu", mealNone: "Pas de recette pour « {x} » avec tes goûts et filtres.", mealShareT: "🍽️ Notre menu",
      shareText: "🍳 Recette « {x} » sur LEONE", frOnly: "", units: { cs: "c. à soupe", cc: "c. à café" }, staples: "Placard (sel, poivre, huile…)"
    },
    en: {
      title: "Kitchen", lead: "Tell me what's in your fridge and I'll find you a recipe. Tasty, cheap and to your taste.",
      tabs: { frigo: "🧊 My fridge", ensemble: "👥 Together", repas: "🍽️ Meal builder", surprise: "🎲 Surprise", recettes: "📚 Recipes", fetes: "🎉 Holidays", menu: "🗓️ Weekly menu", courses: "🛒 Shopping", favoris: "❤️ Favourites", gouts: "⚙️ My tastes" },
      cats: { all: "All", apero: "🥂 Nibbles", entree: "🥗 Starter", plat: "🍝 Main", dessert: "🍰 Dessert", boisson: "🍹 Drink", petitdej: "🥣 Breakfast & snack" },
      occ: { noel: "🎄 Christmas", nouvelan: "🥂 New Year", galette: "👑 Epiphany (galette)", chandeleur: "🥞 Candlemas (crêpes)", mardigras: "🎭 Mardi Gras", stvalentin: "💘 Valentine's Day",
             paques: "🐣 Easter", ramadan: "🌙 Ramadan & Eid", ete: "☀️ Summer & BBQ", halloween: "🎃 Halloween", thanksgiving: "🦃 Thanksgiving", anniv: "🎂 Birthday", cine: "🍿 Movie night" },
      allergens: { glu: "Gluten", cru: "Crustaceans", oeu: "Eggs", poi: "Fish", ara: "Peanuts", soj: "Soy", lai: "Milk", noi: "Tree nuts", cel: "Celery", mou: "Mustard", ses: "Sesame", sul: "Sulphites", lup: "Lupin", mol: "Molluscs" },
      diets: { all: "🍽️ I eat everything", vege: "🥕 Vegetarian", vegan: "🌱 Vegan" }, vegan: "🌱 Vegan", vege: "🥕 Veggie", nogluten: "🌾 Gluten-free",
      season: "In season: {x}", seeAll: "See recipes", min: "min", perP: "/ person", serves: "serves {n}", diff: ["", "Easy", "Medium", "Chef"],
      fridgeT: "What's in your fridge?", fridgeH: "Tap what you have. Salt, pepper, oil, flour and sugar are assumed.",
      search: "Find an ingredient…", clear: "Empty the fridge", mine: "In my fridge ({n})", none: "Nothing yet: add 2 or 3 ingredients.",
      canDo: "✅ You have everything for:", almost: "🛒 Missing just 1 or 2 ingredients:", missing: "Missing: {x}", have: "{a}/{b} ingredients", nothingMatch: "No recipe with these ingredients yet. Add more!",
      groups: { leg: "🥦 Veg & herbs", fru: "🍎 Fruit", via: "🥩 Meat", poi: "🐟 Fish", cre: "🧀 Dairy & eggs", fec: "🍝 Starches & bread", epi: "🥫 Groceries", con: "🧂 Sauces & spices", suc: "🍫 Sweet", boi: "🍷 Drinks" },
      surpriseT: "A random recipe", surpriseBtn: "🎲 Surprise me!", another: "🔄 Another one", menuBtn: "🍽️ Full surprise menu (starter, main, dessert)", open: "See the recipe →",
      noResult: "No recipe matches your tastes and filters. Try removing one.", respects: "To your taste: {x}",
      searchR: "Search a recipe or an ingredient…", maxTime: "⏱️ Max time", maxPrice: "💶 Max budget / person", any: "Any", count: "{n} recipes",
      fetesT: "Holiday recipes", fetesH: "Pick an occasion.",
      menuT: "Weekly menu", menuH: "Varied, cheap meals to your taste. Swap the ones you don't fancy.", days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      nbMeals: "Meals", people: "People", generate: "🎲 Generate the menu", swap: "🔄", total: "Estimated total: {x} ({y} per meal per person)", allToList: "🛒 Add everything to the list", added: "Added to the shopping list ✓",
      listT: "Shopping list", listEmpty: "Your list is empty. Add a recipe's ingredients or the weekly menu.", addItem: "Add an item…", clearDone: "Remove ticked items", clearAll: "Clear all",
      share: "📤 Share", copy: "📋 Copy", copied: "Copied ✓", estimated: "Estimate: {x}",
      favT: "My favourites", favEmpty: "No favourite yet: tap ❤️ on a recipe.", cookedT: "Already cooked",
      prefsT: "My tastes", allergT: "🚫 My allergies / intolerances", allergH: "Recipes containing them are hidden.", dietT: "🥗 My diet", dislikeT: "👎 Foods I don't like",
      noAlcohol: "🚫🍷 No alcohol (no alcoholic drinks, no wine in dishes)", dislikeH: "Recipes containing them are hidden.", saved: "Saved ✓", warn: "⚠️ Always check labels: allergens are indicative (traces possible).",
      ingredients: "Ingredients", steps: "Method", tip: "💡 Tip", fav: "❤️ Favourite", unfav: "💔 Remove from favourites", cookMode: "👨‍🍳 Cooking mode", cooked: "✓ I cooked this", cookedN: "Cooked {n} times",
      toList: "🛒 Add missing items to the list", toListAll: "🛒 Add to the list", inFridge: "in your fridge", toTaste: "to taste", contains: "Contains: {x}", conflict: "⚠️ Careful: contains {x}",
      price: "≈ {x} in total · {y} per person", back: "← Back", step: "Step {i} / {n}", prev: "← Previous", next: "Next →", done: "Enjoy your meal! 😋", close: "Close", timer: "⏱️ Timer {x}", timerEnd: "⏰ Timer done!",
      mealT: "Meal builder", mealH: "The site builds a full meal to your taste. Reroll a dish you don't fancy, or lock the ones you keep.",
      mealSlots: "On the menu", mealOcc: "Occasion", noOcc: "None (any day)", mealGo: "🎲 Build my meal", mealAgain: "🔄 Reroll all (except 🔒)",
      reroll: "🔄 Another", lock: "🔒 Keep", unlock: "🔓 Kept", mealTotal: "Total for {n}: {x} · {y} per person", mealTime: "Total prep time: {x}",
      mealList: "🛒 Add everything to the list", mealShare: "📤 Share the menu", mealNone: "No recipe for “{x}” with your tastes and filters.", mealShareT: "🍽️ Our menu",
      shareText: "🍳 Recipe “{x}” on LEONE", units: { cs: "tbsp", cc: "tsp" }, staples: "Pantry (salt, pepper, oil…)"
    }
  };
  const OCC_ORDER = ["noel", "nouvelan", "galette", "chandeleur", "mardigras", "stvalentin", "paques", "ramadan", "ete", "halloween", "thanksgiving", "anniv", "cine"];
  const CATS = ["apero", "entree", "plat", "dessert", "boisson", "petitdej"];
  // accompagnements : pas proposés seuls dans le menu de la semaine
  const ALCOHOL = ["vinblanc", "vinrouge", "cidre", "cremant", "cassis", "rhum", "amer", "gin", "vodka", "biere"];
  const SIDES = ["puree-patdouce", "haricots-amandes", "gratin-dauphinois", "raclette"];

  const KT = window.LEONE_KTOOLS; // js/kitchen-tools.js : prix, matériel, équipe, grandes quantités, photos
  let c, L = "fr", tx = TX.fr, D = null, st = null;
  const ui = { openG: ["leg", "via", "cre", "fec"], tab: "frigo", q: "", cat: "all", maxTime: 0, maxPrice: 0, occ: "", fq: "", surprise: null, menu3: null, dq: "", cookIdx: 0, timer: null };

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m]);
  const fmt = (s, v = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => (k in v ? v[k] : `{${k}}`));
  const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
  const money = (v) => new Intl.NumberFormat(L === "fr" ? "fr-FR" : "en-GB", { style: "currency", currency: "EUR", minimumFractionDigits: v < 10 ? 2 : 0, maximumFractionDigits: 2 }).format(v);

  /* ---------------- Stockage ---------------- */
  function load() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(LS) || "{}") || {}; } catch (e) { s = {}; }
    return { prefs: { allergens: [], dislikes: [], diet: "all", ...(s.prefs || {}) }, fridge: s.fridge || [], favs: s.favs || [], cooked: s.cooked || {}, list: s.list || [], week: s.week || null, weekN: s.weekN || 5, weekP: s.weekP || 2, servings: s.servings || {}, prices: s.prices || {}, team: s.team || [], meal: { include: ["apero", "entree", "plat", "dessert"], occ: "", people: 4, picks: {}, locks: [], ...(s.meal || {}) } };
  }
  function save() { try { localStorage.setItem(LS, JSON.stringify(st)); } catch (e) { /* ignore */ } }

  /* ---------------- Calculs ---------------- */
  const ING = (id) => D.ingredients[id];
  // textes selon la langue (les recettes ont une version anglaise : r.en = { name, steps, tip })
  const iname = (g) => (g ? (L === "en" && g.en ? g.en : g.name) : "");
  const rname = (r) => (L === "en" && r.en && r.en.name ? r.en.name : r.name);
  const rsteps = (r) => (L === "en" && r.en && r.en.steps && r.en.steps.length ? r.en.steps : r.steps);
  const rtip = (r) => (L === "en" && r.en ? r.en.tip || "" : r.tip);
  function costOf(item, factor = 1) {
    const g = ING(item.id); if (!g || !item.qty) return 0;
    const q = item.qty * factor, mine = st && st.prices && st.prices[g.id]; // [prix payé, quantité] : js/kitchen-tools.js
    if (mine) return q / mine[1] * mine[0];
    return g.unit === "g" || g.unit === "ml" ? q / 1000 * g.price : q * g.price;
  }
  let infoCache = {};
  function info(r) {
    if (infoCache[r.id]) return infoCache[r.id];
    const al = new Set(); let meat = false, fish = false, anim = false, price = 0;
    r.items.forEach((it) => { const g = ING(it.id); g.allergens.forEach((a) => al.add(a)); meat = meat || g.meat; fish = fish || g.fish; anim = anim || g.anim; price += costOf(it); });
    return (infoCache[r.id] = { allergens: [...al], vege: !meat && !fish, vegan: !anim, nogluten: !al.has("glu"), price, per: price / r.serves });
  }
  function ok(r, f = {}) {
    const p = st.prefs, inf = info(r);
    if (p.diet === "vege" && !inf.vege) return false;
    if (p.diet === "vegan" && !inf.vegan) return false;
    if (p.allergens.some((a) => inf.allergens.includes(a))) return false;
    if (p.dislikes.some((d) => r.items.some((it) => it.id === d))) return false;
    if (p.noAlcohol && r.items.some((it) => ALCOHOL.includes(it.id))) return false;
    if (!KT.can(r, p)) return false;
    if (f.cat && f.cat !== "all" && r.cat !== f.cat) return false;
    if (f.maxTime && r.time > f.maxTime) return false;
    if (f.maxPrice && inf.per > f.maxPrice) return false;
    if (f.occ && !r.occ.includes(f.occ)) return false;
    return true;
  }
  function fridgeMatch(r) {
    const need = r.items.filter((it) => !ING(it.id).staple);
    const have = need.filter((it) => st.fridge.includes(it.id));
    return { need: need.length, have: have.length, missing: need.filter((it) => !st.fridge.includes(it.id)) };
  }
  // saison du moment (pour la mise en avant)
  function season() {
    const d = new Date(), m = d.getMonth() + 1, day = d.getDate(), y = d.getFullYear(), md = m * 100 + day;
    const ram = { 2027: [208, 311], 2028: [128, 227], 2029: [116, 215] }[y];
    if (ram && md >= ram[0] && md <= ram[1]) return "ramadan";
    if (md >= 1201 && md <= 1224) return "noel";
    if (md >= 1225) return "nouvelan";
    if (md <= 120) return "galette";
    if (md <= 205) return "chandeleur";
    if (md <= 214) return "stvalentin";
    if (md <= 229) return "mardigras";
    if (md >= 315 && md <= 430) return "paques";
    if (md >= 601 && md <= 831) return "ete";
    if (md >= 1010 && md <= 1031) return "halloween";
    if (md >= 1110 && md <= 1130) return "thanksgiving";
    return "";
  }

  /* ---------------- Affichage des quantités ---------------- */
  function qtyText(it, factor) {
    const g = ING(it.id);
    if (g.unit === "x" || !it.qty) return tx.toTaste;
    let q = it.qty * factor;
    if (g.unit === "g" || g.unit === "ml") {
      if (q >= 1000) return `${(Math.round(q / 100) / 10).toLocaleString(L)} ${g.unit === "g" ? "kg" : "L"}`;
      const r = q >= 100 ? Math.round(q / 10) * 10 : Math.round(q);
      return `${r} ${g.unit}`;
    }
    const nice = (x) => { const w = Math.floor(x), f = x - w; const fr = f < 0.13 ? "" : f < 0.38 ? "¼" : f < 0.63 ? "½" : f < 0.88 ? "¾" : ""; const ww = f >= 0.88 ? w + 1 : w; return (ww ? String(ww) : "") + fr || "¼"; };
    if (g.unit === "cs" || g.unit === "cc") return `${nice(q)} ${tx.units[g.unit]}`;
    return nice(q);
  }

  /* ---------------- Rendu ---------------- */
  function render(ctx, sub, id) {
    c = ctx;
    L = c.lang() === "fr" || String(c.lang()).startsWith("gcf") ? "fr" : "en";
    tx = TX[L];
    D = window.LEONE_KITCHEN_DATA;
    st = load(); K.L = L; K.D = D; infoCache = {};
    c.$("#kTitle").textContent = tx.title;
    c.$("#kLead").textContent = tx.lead;
    if (sub === "recette" && id) return renderRecipe(id);
    if (sub && tx.tabs[sub]) ui.tab = sub;
    if (sub === "fetes" && id && tx.occ[id]) ui.occ = id;
    draw();
  }
  const root = () => c.$("#kRoot");
  function go(tab) { ui.tab = tab; const h = `#/cuisine/${tab}`; if (location.hash !== h) history.replaceState(null, "", h); draw(); }

  function tabsHTML() {
    return `<nav class="k-tabs" aria-label="${esc(tx.title)}">${Object.entries(tx.tabs).map(([k, v]) => `<button type="button" class="chip ${ui.tab === k ? "is-active" : ""}" data-ktab="${k}" aria-pressed="${ui.tab === k}">${esc(v)}${k === "courses" && st.list.filter((x) => !x.done).length ? ` <span class="k-badge">${st.list.filter((x) => !x.done).length}</span>` : ""}${k === "frigo" && st.fridge.length ? ` <span class="k-badge">${st.fridge.length}</span>` : ""}</button>`).join("")}</nav>`;
  }
  function prefsLine() {
    const p = st.prefs, bits = [];
    if (p.diet !== "all") bits.push(tx.diets[p.diet]);
    if (p.allergens.length) bits.push("🚫 " + p.allergens.map((a) => tx.allergens[a]).join(", "));
    if (p.noAlcohol) bits.push(tx.noAlcohol.split(" (")[0]);
    if (KT.prefsText(K)) bits.push(KT.prefsText(K));
    if (p.dislikes.length) bits.push("👎 " + p.dislikes.map((d) => iname(ING(d))).filter(Boolean).join(", "));
    return bits.length ? `<p class="card-meta k-prefs">${esc(fmt(tx.respects, { x: bits.join(" · ") }))} · <a href="#/cuisine/gouts" data-ktab="gouts">⚙️</a></p>` : "";
  }
  function seasonHTML() {
    const s = season(); if (!s) return "";
    return `<a class="k-season" href="#/cuisine/fetes/${s}" data-kocc="${s}"><strong>${esc(fmt(tx.season, { x: tx.occ[s] }))}</strong><span>${esc(tx.seeAll)} →</span></a>`;
  }
  function badges(r) {
    const i = info(r), b = [];
    if (i.vegan) b.push(tx.vegan); else if (i.vege) b.push(tx.vege);
    if (i.nogluten) b.push(tx.nogluten);
    return b.map((x) => `<span class="k-tag">${esc(x)}</span>`).join("");
  }
  function card(r, extra = "") {
    const i = info(r), fav = st.favs.includes(r.id);
    return `<a class="k-card" href="#/cuisine/recette/${esc(r.id)}">
      <span class="k-emoji" aria-hidden="true">${r.emoji}</span>
      <span class="k-body"><strong>${esc(rname(r))}${fav ? " ❤️" : ""}</strong>
        <span class="k-meta">⏱️ ${r.time} ${esc(tx.min)} · 💶 ${esc(money(i.per))} ${esc(tx.perP)} · ${esc(tx.diff[r.diff])}</span>
        <span class="k-tags">${badges(r)}</span>${extra}</span></a>`;
  }
  function grid(list, extra) { return list.length ? `<div class="k-grid">${list.map((r) => card(r, extra ? extra(r) : "")).join("")}</div>` : `<div class="empty">${esc(tx.noResult)}</div>`; }

  function draw() {
    const views = { ensemble: () => `<div id="kShare" aria-live="polite"></div>`, frigo: viewFridge, repas: viewMeal, surprise: viewSurprise, recettes: viewRecipes, fetes: viewOcc, menu: viewMenu, courses: viewList, favoris: viewFavs, gouts: viewPrefs };
    const y = window.scrollY;
    root().innerHTML = `${tabsHTML()}${ui.tab !== "gouts" ? prefsLine() : ""}${["frigo", "repas", "surprise", "recettes"].includes(ui.tab) ? seasonHTML() : ""}<div class="k-view">${(views[ui.tab] || viewFridge)()}</div>`;
    bind();
    if (ui.tab === "ensemble" && window.LEONE_KSHARE) LEONE_KSHARE.fill(c, root().querySelector("#kShare"), api());
    if (window.scrollY !== y) window.scrollTo(0, y);
  }

  /* ----- 🧊 Mon frigo ----- */
  function chipHTML(g) { return `<button type="button" class="k-ing ${st.fridge.includes(g.id) ? "is-on" : ""}" data-king="${g.id}" aria-pressed="${st.fridge.includes(g.id)}">${g.emoji} ${esc(iname(g))}</button>`; }
  function fridgeMine() {
    if (!st.fridge.length) return "";
    return `<p class="k-mine"><strong>${esc(fmt(tx.mine, { n: st.fridge.length }))}</strong> ${st.fridge.map((id) => ING(id)).filter(Boolean).map(chipHTML).join("")}
      <button type="button" class="btn btn-sm" id="kClearF">${esc(tx.clear)}</button></p>`;
  }
  function fridgeResults() {
    if (!st.fridge.length) return `<p class="empty">${esc(tx.none)}</p>`;
    const res = D.recipes.filter((r) => ok(r)).map((r) => ({ r, m: fridgeMatch(r) })).filter((x) => x.m.have > 0);
    const full = res.filter((x) => x.m.missing.length === 0).sort((a, b) => b.m.have - a.m.have);
    const near = res.filter((x) => x.m.missing.length > 0 && x.m.missing.length <= 2).sort((a, b) => a.m.missing.length - b.m.missing.length || b.m.have - a.m.have);
    if (!full.length && !near.length) return `<p class="empty">${esc(tx.nothingMatch)}</p>`;
    const miss = (m) => `<span class="k-miss">${esc(fmt(tx.missing, { x: m.missing.map((it) => iname(ING(it.id))).join(", ") }))}</span>`;
    return `${full.length ? `<h2 class="k-h">${esc(tx.canDo)}</h2>${grid(full.slice(0, 60).map((x) => x.r), (r) => { const m = fridgeMatch(r); return `<span class="k-have">${esc(fmt(tx.have, { a: m.have, b: m.need }))}</span>`; })}` : ""}
      ${near.length ? `<h2 class="k-h">${esc(tx.almost)}</h2>${grid(near.slice(0, 36).map((x) => x.r), (r) => miss(fridgeMatch(r)))}` : ""}`;
  }
  function viewFridge() {
    const q = norm(ui.fq);
    const groups = {};
    Object.values(D.ingredients).filter((g) => !g.staple && (!q || norm(g.name + " " + (g.en || "")).includes(q))).forEach((g) => { (groups[g.group] = groups[g.group] || []).push(g); });
    Object.values(groups).forEach((l) => l.sort((a, b) => iname(a).localeCompare(iname(b), L)));
    return `<div class="panel"><h2>🧊 ${esc(tx.fridgeT)}</h2><p class="card-meta">${esc(tx.fridgeH)}</p>
      <div class="k-search"><input type="search" id="kFq" placeholder="${esc(tx.search)}" value="${esc(ui.fq)}" aria-label="${esc(tx.search)}"></div>
      <details class="k-photo"><summary>📷 ${L === "fr" ? "À partir d'une photo du frigo" : "From a photo of the fridge"}</summary><p class="card-meta">${L === "fr" ? "1. Envoie ta photo à ton appli d'IA habituelle (ChatGPT, Gemini, Claude…) avec la question déjà écrite. 2. Colle ou dicte sa réponse ici. La photo ne passe pas par notre site." : "1. Send your photo to your usual AI app (ChatGPT, Gemini, Claude…) with the question already written. 2. Paste or dictate its answer here. The photo never goes through our site."}</p>
        <div class="btn-row"><label class="btn btn-sm">📸 ${L === "fr" ? "Prendre et envoyer" : "Take and send"}<input type="file" id="kPh" accept="image/*" class="sr-only"></label><button type="button" class="btn btn-sm" id="kPhQ">📋 ${L === "fr" ? "Copier la question" : "Copy the question"}</button>${window.LEONE_VOICE && LEONE_VOICE.ok ? `<button type="button" class="btn btn-sm mic" id="kPhM" aria-pressed="false">🎤 ${L === "fr" ? "Dicter" : "Dictate"}</button>` : ""}</div>
        <div class="field"><label for="kPhT">${L === "fr" ? "La liste d'aliments" : "The list of foods"}</label><textarea id="kPhT" rows="3" placeholder="${L === "fr" ? "tomates, œufs, courgette…" : "tomatoes, eggs, courgette…"}"></textarea></div><button type="button" class="btn btn-primary btn-sm" id="kPhA">🧊 ${L === "fr" ? "Mettre dans mon frigo" : "Put in my fridge"}</button></details>
      <div id="kMine">${fridgeMine()}</div>
      <div class="k-ings" id="kIngs">${Object.keys(tx.groups).filter((k) => groups[k]).map((k) => `<details data-kg="${k}" ${q || ui.openG.includes(k) ? "open" : ""}><summary>${esc(tx.groups[k])}</summary><div>${groups[k].map(chipHTML).join("")}</div></details>`).join("")}</div></div>
      <div id="kFRes">${fridgeResults()}</div>`;
  }
  // noms courants que donne une appli d'IA, quand ils diffèrent du nom de notre liste
  const FOOD_ALIAS = { emmental: ["fromage râpé", "gruyère", "grated cheese"], poivron: ["pepper", "red pepper", "green pepper", "capsicum"], pdt: ["patate", "pomme de terre"], salade: ["laitue", "salad", "lettuce"], jambon: ["jambon", "ham"], poulet: ["poulet", "chicken"], hache: ["viande hachée", "steak haché", "mince", "ground beef"], saumon: ["saumon", "salmon"], thon: ["thon", "tuna"], yaourt: ["yaourt", "yogurt", "yoghurt"], steak: ["boeuf", "beef", "steak"], fromfrais: ["philadelphia", "saint môret"], courgette: ["zucchini"], pates: ["spaghetti", "penne", "coquillettes"] };
  /** Retrouve les ingrédients cités dans un texte libre (pluriels compris ; « tomate cerise » avant « tomate »). */
  function readFoods(text) {
    const flat = (x) => ` ${norm(x).replace(/œ/g, "oe").replace(/[^a-z0-9]+/g, " ").split(" ").filter((w) => w && !["de", "du", "des", "d", "l", "la", "le", "les", "a", "au", "of", "the"].includes(w)).map((w) => (w.length > 3 ? w.replace(/oes$/, "o").replace(/(s|x)$/, "") : w)).join(" ")} `;
    let s = flat(text); const all = []; Object.values(D.ingredients).filter((g) => !g.staple).forEach((g) => [g.name, g.en].forEach((n) => { if (n) [n, ...String(n).split(/[(/,)]/)].forEach((k) => { const f = flat(k); if (f.trim().length > 2) all.push([f, g.id]); }); }));
    Object.entries(FOOD_ALIAS).forEach(([id, l]) => { if (D.ingredients[id]) l.forEach((k) => all.push([flat(k), id])); });
    const out = new Set(); all.sort((a, b) => b[0].length - a[0].length).forEach(([k, id]) => { if (s.includes(k)) { out.add(id); s = s.split(k).join(" | "); } });
    return [...out];
  }
  function bindPhoto() {
    const fr = L === "fr", T = c.$("#kPhT"); if (!T) return;
    const Q = fr ? "Liste uniquement les aliments visibles sur cette photo de frigo, en français, séparés par des virgules, sans quantités ni phrase." : "List only the foods visible in this fridge photo, in English, separated by commas, with no quantities or sentences.";
    const copy = async () => { try { await navigator.clipboard.writeText(Q); c.toast(fr ? "Question copiée ✓" : "Question copied ✓"); } catch (e) { prompt("", Q); } };
    c.$("#kPhQ").onclick = copy;
    c.$("#kPh").onchange = async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; const d = { files: [f], text: Q }; if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share(d); } catch (x) { /* annulé */ } } else { await copy(); c.toast(fr ? "Question copiée : ouvre ton appli d'IA et ajoute la photo." : "Question copied: open your AI app and add the photo."); } };
    const m = c.$("#kPhM"); if (m) m.onclick = () => LEONE_VOICE.listen(m, fr ? "fr-FR" : "en-GB", (x) => { T.value += (T.value ? ", " : "") + x; }, () => c.toast(fr ? "Je n'ai rien entendu." : "I didn't hear anything."));
    c.$("#kPhA").onclick = () => { const ids = readFoods(T.value), add = ids.filter((id) => !st.fridge.includes(id)); if (!ids.length) return c.toast(fr ? "Je n'ai reconnu aucun aliment." : "I didn't recognise any food."); st.fridge = [...st.fridge, ...add]; save(); draw(); c.toast(fr ? `${ids.length} aliment${ids.length > 1 ? "s" : ""} reconnu${ids.length > 1 ? "s" : ""} ✓` : `${ids.length} food${ids.length > 1 ? "s" : ""} recognised ✓`); };
  }
  /** 📕 Livre de recettes : les favoris mis en page, à imprimer ou enregistrer en PDF. */
  function printBook() {
    const fr = L === "fr", R = st.favs.map((id) => D.recipes.find((r) => r.id === id)).filter(Boolean), w = R.length && window.open("", "_blank"); if (!w) return;
    const cats = Object.keys(tx.cats).filter((k) => R.some((r) => r.cat === k)), all = cats.flatMap((k) => R.filter((r) => r.cat === k)), title = fr ? "Mon livre de recettes" : "My recipe book";
    w.document.write(`<!doctype html><html lang="${fr ? "fr" : "en"}"><head><meta charset="utf-8"><title>${title}</title><style>@page{size:A4;margin:16mm}body{font-family:Georgia,serif;color:#14123a;margin:0;line-height:1.45}h1,h2,h3{font-family:system-ui,sans-serif}.cov{height:240mm;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;break-after:page}.cov h1{font-size:34pt;margin:8mm 0}.cov b{font-size:60pt}.toc{break-after:page}.toc li{margin:1.5mm 0}.r{break-before:page}.toc+.r{break-before:auto}.r h2{font-size:22pt;margin:0 0 2mm;border-bottom:2px solid #ff5a1f;padding-bottom:2mm}.m{color:#555;font-family:system-ui,sans-serif;font-size:10pt}.c{display:grid;grid-template-columns:62mm 1fr;gap:8mm}.c ul{padding:0;list-style:none}.c ul li{border-bottom:1px solid #ddd;padding:1.4mm 0;display:flex;justify-content:space-between;gap:3mm}.c ol li{margin-bottom:3mm}.t{background:#fff3df;padding:3mm;border-radius:2mm}</style></head><body>
      <div class="cov"><b>🍳</b><h1>${title}</h1><p>${R.length} ${fr ? (R.length > 1 ? "recettes" : "recette") : (R.length === 1 ? "recipe" : "recipes")} · LEONE</p></div><div class="toc"><h2>${fr ? "Sommaire" : "Contents"}</h2>${cats.map((k) => `<h3>${esc(tx.cats[k])}</h3><ul>${R.filter((r) => r.cat === k).map((r) => `<li>${r.emoji} ${esc(rname(r))}</li>`).join("")}</ul>`).join("")}</div>
      ${all.map((r) => { const f = ((st.servings && st.servings[r.id]) || r.serves) / r.serves; return `<div class="r"><h2>${r.emoji} ${esc(rname(r))}</h2><p class="m">${esc(tx.cats[r.cat])} · ${r.time} ${esc(tx.min)} · ${esc(tx.diff[r.diff])} · ${esc(fmt(tx.serves, { n: r.serves * f }))}</p><div class="c"><div><h3>${esc(tx.ingredients)}</h3><ul>${r.items.map((it) => `<li><span>${esc(iname(ING(it.id)))}</span><b>${esc(qtyText(it, f))}</b></li>`).join("")}</ul></div><div><h3>${esc(tx.steps)}</h3><ol>${rsteps(r).map((s) => `<li>${esc(s)}</li>`).join("")}</ol>${rtip(r) ? `<p class="t">${esc(tx.tip)} : ${esc(rtip(r))}</p>` : ""}</div></div></div>`; }).join("")}</body></html>`);
    w.document.close(); setTimeout(() => { try { w.focus(); w.print(); } catch (x) { /* fermé */ } }, 500);
  }
  // ajouter / retirer un ingrédient sans tout redessiner : les rayons restent ouverts et la page ne bouge pas
  function toggleFridge(id) {
    st.fridge = st.fridge.includes(id) ? st.fridge.filter((x) => x !== id) : [...st.fridge, id]; save();
    const on = st.fridge.includes(id);
    root().querySelectorAll(`#kIngs [data-king="${id}"]`).forEach((b) => { b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on); });
    const mine = c.$("#kMine"), res = c.$("#kFRes");
    if (mine) mine.innerHTML = fridgeMine();
    if (res) res.innerHTML = fridgeResults();
    const clr = c.$("#kClearF"); if (clr) clr.onclick = () => { st.fridge = []; save(); draw(); };
    const tab = root().querySelector('[data-ktab="frigo"]');
    if (tab) tab.innerHTML = esc(tx.tabs.frigo) + (st.fridge.length ? ` <span class="k-badge">${st.fridge.length}</span>` : "");
  }

  /* ----- 🍽️ Composer un repas ----- */
  const MEAL_SLOTS = ["apero", "entree", "plat", "dessert", "boisson"];
  function pickFor(cat, avoid) {
    const m = st.meal, f = { cat, maxTime: ui.maxTime, maxPrice: ui.maxPrice };
    let pool = D.recipes.filter((r) => ok(r, f) && !avoid.includes(r.id) && !(cat === "plat" && SIDES.includes(r.id)));
    if (m.occ) { const occPool = pool.filter((r) => r.occ.includes(m.occ)); if (occPool.length) pool = occPool; }
    // éviter que l'entrée et le plat reposent sur le même ingrédient principal
    const mains = Object.entries(m.picks).filter(([k]) => k !== cat).map(([, id]) => { const r = D.recipes.find((x) => x.id === id); return r && r.items[0] && r.items[0].id; });
    const varied = pool.filter((r) => !mains.includes(r.items[0] && r.items[0].id));
    if (varied.length) pool = varied;
    return pool.length ? pick(pool).id : "";
  }
  function compose(only) {
    const m = st.meal;
    (only ? [only] : m.include).forEach((cat) => {
      if (!only && m.locks.includes(cat) && m.picks[cat]) return;
      const avoid = [m.picks[cat]].filter(Boolean);
      m.picks[cat] = pickFor(cat, avoid);
    });
    Object.keys(m.picks).forEach((k) => { if (!m.include.includes(k)) delete m.picks[k]; });
    save();
  }
  function mealRecipes() { const m = st.meal; return m.include.map((cat) => [cat, D.recipes.find((r) => r.id === m.picks[cat])]); }
  function viewMeal() {
    const m = st.meal, rows = mealRecipes(), has = rows.some(([, r]) => r);
    const total = rows.reduce((t, [, r]) => t + (r ? info(r).per * m.people : 0), 0);
    const time = rows.reduce((t, [, r]) => t + (r ? r.time : 0), 0);
    return `<div class="panel"><h2>🍽️ ${esc(tx.mealT)}</h2><p class="card-meta">${esc(tx.mealH)}</p>
      <fieldset class="ww-set"><legend>${esc(tx.mealSlots)}</legend><div class="k-chips">${MEAL_SLOTS.map((k) => `<label class="chip k-slot ${m.include.includes(k) ? "is-active" : ""}"><input type="checkbox" data-kslot="${k}" ${m.include.includes(k) ? "checked" : ""}> ${esc(tx.cats[k])}</label>`).join("")}</div></fieldset>
      <div class="k-filters"><label>${esc(tx.mealOcc)} <select id="kMOcc"><option value="">${esc(tx.noOcc)}</option>${OCC_ORDER.map((o) => `<option value="${o}" ${m.occ === o ? "selected" : ""}>${esc(tx.occ[o])}</option>`).join("")}</select></label>
        <label>${esc(tx.people)} <select id="kMP">${[1, 2, 3, 4, 5, 6, 8, 10, 12].map((v) => `<option ${m.people === v ? "selected" : ""}>${v}</option>`).join("")}</select></label></div>
      ${filterSelects()}
      <div class="btn-row"><button type="button" class="btn btn-primary" id="kCompose">${esc(has ? tx.mealAgain : tx.mealGo)}</button></div></div>
      ${has ? `<ol class="k-meal">${rows.map(([cat, r]) => `<li><span class="k-day">${esc(tx.cats[cat])}</span>${r ? card(r) : `<div class="empty">${esc(fmt(tx.mealNone, { x: tx.cats[cat] }))}</div>`}
          <span class="k-meal-act"><button type="button" class="btn btn-sm" data-kre="${cat}">${esc(tx.reroll)}</button><button type="button" class="btn btn-sm ${m.locks.includes(cat) ? "btn-primary" : ""}" data-klock="${cat}" aria-pressed="${m.locks.includes(cat)}">${esc(m.locks.includes(cat) ? tx.unlock : tx.lock)}</button></span></li>`).join("")}</ol>
        <p class="notice">${esc(fmt(tx.mealTotal, { n: m.people, x: money(total), y: money(total / m.people) }))}<br>${esc(fmt(tx.mealTime, { x: time >= 60 ? Math.floor(time / 60) + " h " + String(time % 60).padStart(2, "0") : time + " " + tx.min }))}</p>
        <div class="btn-row"><button type="button" class="btn btn-primary" id="kMealList">${esc(tx.mealList)}</button><button type="button" class="btn" id="kMealShare">${esc(tx.mealShare)}</button></div>` : ""}`;
  }

  /* ----- 🎲 Surprise ----- */
  function catChips(sel) {
    return `<div class="k-chips" role="group">${Object.entries(tx.cats).map(([k, v]) => `<button type="button" class="chip ${ui.cat === k ? "is-active" : ""}" data-kcat="${k}" aria-pressed="${ui.cat === k}">${esc(v)}</button>`).join("")}</div>`;
  }
  function filters() { return { cat: ui.cat, maxTime: ui.maxTime, maxPrice: ui.maxPrice }; }
  function filterSelects() {
    return `<div class="k-filters">
      <label>${esc(tx.maxTime)} <select id="kMaxT"><option value="0">${esc(tx.any)}</option>${[15, 30, 45, 60].map((v) => `<option value="${v}" ${ui.maxTime === v ? "selected" : ""}>≤ ${v} ${esc(tx.min)}</option>`).join("")}</select></label>
      <label>${esc(tx.maxPrice)} <select id="kMaxP"><option value="0">${esc(tx.any)}</option>${[1, 2, 3, 5].map((v) => `<option value="${v}" ${ui.maxPrice === v ? "selected" : ""}>≤ ${esc(money(v))}</option>`).join("")}</select></label></div>`;
  }
  function viewSurprise() {
    const r = ui.surprise && D.recipes.find((x) => x.id === ui.surprise);
    const m3 = ui.menu3 && ui.menu3.map((id) => D.recipes.find((x) => x.id === id)).filter(Boolean);
    return `<div class="panel k-surprise"><h2>🎲 ${esc(tx.surpriseT)}</h2>${catChips()}${filterSelects()}
      <div class="btn-row"><button type="button" class="btn btn-primary" id="kRoll">${esc(r ? tx.another : tx.surpriseBtn)}</button><button type="button" class="btn" id="kRoll3">${esc(tx.menuBtn)}</button></div></div>
      ${r ? `<a class="k-big" href="#/cuisine/recette/${esc(r.id)}"><span class="k-big-emoji">${r.emoji}</span><strong>${esc(rname(r))}</strong>
        <span class="k-meta">${esc(tx.cats[r.cat])} · ⏱️ ${r.time} ${esc(tx.min)} · 💶 ${esc(money(info(r).per))} ${esc(tx.perP)}</span><span class="k-tags">${badges(r)}</span><span class="btn btn-primary">${esc(tx.open)}</span></a>` : ""}
      ${m3 && m3.length ? `<div class="k-grid">${m3.map((x) => card(x)).join("")}</div>` : ""}
      ${ui.surprise === "" ? `<div class="empty">${esc(tx.noResult)}</div>` : ""}`;
  }
  function roll() {
    const list = D.recipes.filter((r) => ok(r, filters()) && r.id !== ui.surprise);
    ui.menu3 = null; ui.surprise = list.length ? pick(list).id : "";
  }

  /* ----- 📚 Recettes ----- */
  function viewRecipes() {
    const q = norm(ui.q);
    const list = D.recipes.filter((r) => ok(r, filters()) && (!q || norm(r.name + " " + rname(r)).includes(q) || r.items.some((it) => norm(ING(it.id).name + " " + iname(ING(it.id))).includes(q))))
      .sort((a, b) => rname(a).localeCompare(rname(b), L));
    return `<div class="panel"><div class="k-search"><input type="search" id="kQ" placeholder="${esc(tx.searchR)}" value="${esc(ui.q)}" aria-label="${esc(tx.searchR)}"></div>${catChips()}${filterSelects()}
      <p class="card-meta">${esc(fmt(tx.count, { n: list.length }))}</p></div>${grid(list)}`;
  }

  /* ----- 🎉 Fêtes ----- */
  function viewOcc() {
    const cnt = (o) => D.recipes.filter((r) => r.occ.includes(o) && ok(r)).length;
    const cur = ui.occ;
    return `<div class="panel"><h2>🎉 ${esc(tx.fetesT)}</h2><p class="card-meta">${esc(tx.fetesH)}</p>
      <div class="k-occs">${OCC_ORDER.map((o) => `<button type="button" class="k-occ ${cur === o ? "is-on" : ""}" data-kocc="${o}"><span>${esc(tx.occ[o])}</span><small>${esc(fmt(tx.count, { n: cnt(o) }))}</small></button>`).join("")}</div></div>
      ${cur ? CATS.map((cat) => { const l = D.recipes.filter((r) => r.cat === cat && ok(r, { occ: cur })); return l.length ? `<h2 class="k-h">${esc(tx.cats[cat])}</h2>${grid(l)}` : ""; }).join("") : ""}`;
  }

  /* ----- 🗓️ Menu de la semaine ----- */
  function genWeek() {
    const pool = shuffle(D.recipes.filter((r) => r.cat === "plat" && !SIDES.includes(r.id) && ok(r, { maxTime: ui.maxTime, maxPrice: ui.maxPrice })));
    // on évite deux plats avec la même viande / le même féculent principal d'affilée : variété simple par ingrédient principal
    const out = [], used = new Set();
    for (const r of pool) { const main = r.items[0] && r.items[0].id; if (out.length >= st.weekN) break; if (used.has(main) && pool.length > st.weekN * 2) continue; used.add(main); out.push(r.id); }
    st.week = out; save();
  }
  function viewMenu() {
    const week = (st.week || []).map((id) => D.recipes.find((r) => r.id === id)).filter(Boolean);
    const tot = week.reduce((s, r) => s + info(r).per * st.weekP, 0);
    return `<div class="panel"><h2>🗓️ ${esc(tx.menuT)}</h2><p class="card-meta">${esc(tx.menuH)}</p>
      <div class="k-filters"><label>${esc(tx.nbMeals)} <select id="kWN">${[3, 4, 5, 6, 7].map((v) => `<option ${st.weekN === v ? "selected" : ""}>${v}</option>`).join("")}</select></label>
        <label>${esc(tx.people)} <select id="kWP">${[1, 2, 3, 4, 5, 6].map((v) => `<option ${st.weekP === v ? "selected" : ""}>${v}</option>`).join("")}</select></label></div>
      ${filterSelects()}
      <div class="btn-row"><button type="button" class="btn btn-primary" id="kGen">${esc(tx.generate)}</button></div></div>
      ${week.length ? `<ol class="k-week">${week.map((r, i) => `<li><span class="k-day">${esc(tx.days[i % 7])}</span>${card(r)}<button type="button" class="btn btn-sm" data-kswap="${i}" aria-label="${esc(tx.swap)}">${esc(tx.swap)}</button></li>`).join("")}</ol>
        <p class="notice">${esc(fmt(tx.total, { x: money(tot), y: money(tot / Math.max(1, week.length) / st.weekP) }))}</p>
        <div class="btn-row"><button type="button" class="btn btn-primary" id="kWeekList">${esc(tx.allToList)}</button></div>` : ""}`;
  }

  /* ----- 🛒 Courses ----- */
  function addToList(items, factor) {
    items.forEach((it) => {
      const g = ING(it.id); if (!g || g.staple) return;
      const row = st.list.find((x) => x.id === it.id && !x.done);
      if (row) row.qty = (row.qty || 0) + it.qty * factor;
      else st.list.push({ id: it.id, qty: it.qty * factor, done: false });
    });
    save();
  }
  function listLine(x) {
    if (!x.id) return x.name;
    const g = ING(x.id); return `${iname(g)} — ${qtyText({ id: x.id, qty: x.qty }, 1)}`;
  }
  function listText() { return st.list.filter((x) => !x.done).map((x) => "• " + listLine(x)).join("\n"); }
  function viewList() {
    const groups = {};
    st.list.forEach((x, i) => { const k = x.id ? ING(x.id).group : "zz"; (groups[k] = groups[k] || []).push([x, i]); });
    const est = st.list.filter((x) => !x.done && x.id).reduce((s, x) => s + costOf({ id: x.id, qty: x.qty }), 0);
    return `<div class="panel"><h2>🛒 ${esc(tx.listT)}</h2>
      <form class="k-search" id="kAddF"><input type="text" id="kAdd" placeholder="${esc(tx.addItem)}" maxlength="60"><button class="btn btn-sm" type="submit">+</button></form>
      ${st.list.length ? `${[...Object.keys(tx.groups), "zz"].filter((k) => groups[k]).map((k) => `<h3 class="k-gh">${esc(tx.groups[k] || "📝")}</h3><ul class="k-list">${groups[k].map(([x, i]) => `<li class="${x.done ? "is-done" : ""}"><label><input type="checkbox" data-kli="${i}" ${x.done ? "checked" : ""}> ${x.id ? ING(x.id).emoji + " " : ""}${esc(listLine(x))}</label><button type="button" class="k-x" data-kdel="${i}" aria-label="✕">✕</button></li>`).join("")}</ul>`).join("")}
        <p class="card-meta">${esc(fmt(tx.estimated, { x: money(est) }))}</p>
        <div class="btn-row"><button type="button" class="btn btn-sm" id="kShareL">${esc(tx.share)}</button><button type="button" class="btn btn-sm" id="kCopyL">${esc(tx.copy)}</button>
          <button type="button" class="btn btn-sm" id="kClearDone">${esc(tx.clearDone)}</button><button type="button" class="btn btn-sm btn-danger" id="kClearAll">${esc(tx.clearAll)}</button></div>`
        : `<p class="empty">${esc(tx.listEmpty)}</p>`}</div>`;
  }

  /* ----- ❤️ Favoris ----- */
  function viewFavs() {
    const favs = st.favs.map((id) => D.recipes.find((r) => r.id === id)).filter(Boolean);
    const cooked = Object.entries(st.cooked).sort((a, b) => b[1] - a[1]).map(([id, n]) => [D.recipes.find((r) => r.id === id), n]).filter((x) => x[0]);
    return `<h2 class="k-h">❤️ ${esc(tx.favT)}</h2>${favs.length ? `<div class="btn-row"><button type="button" class="btn btn-sm" id="kBook">📕 ${L === "fr" ? "Mon livre de recettes (PDF)" : "My recipe book (PDF)"}</button></div><div class="k-grid">${favs.map((r) => card(r)).join("")}</div>` : `<p class="empty">${esc(tx.favEmpty)}</p>`}
      ${cooked.length ? `<h2 class="k-h">👨‍🍳 ${esc(tx.cookedT)}</h2><div class="k-grid">${cooked.map(([r, n]) => card(r, `<span class="k-have">${esc(fmt(tx.cookedN, { n }))}</span>`)).join("")}</div>` : ""}`;
  }

  /* ----- ⚙️ Mes goûts ----- */
  function viewPrefs() {
    const p = st.prefs, q = norm(ui.dq);
    const cand = Object.values(D.ingredients).filter((g) => !g.staple && (!q || norm(g.name + " " + (g.en || "")).includes(q))).slice(0, q ? 40 : 0);
    return `<div class="panel form"><h2>⚙️ ${esc(tx.prefsT)}</h2>
      <fieldset class="ww-set"><legend>${esc(tx.dietT)}</legend>${Object.entries(tx.diets).map(([k, v]) => `<label class="ww-opt ${p.diet === k ? "is-on" : ""}"><input type="radio" name="kdiet" value="${k}" ${p.diet === k ? "checked" : ""}><span><strong>${esc(v)}</strong></span></label>`).join("")}</fieldset>
      <label class="check k-noalc"><input type="checkbox" id="kNoAlc" ${p.noAlcohol ? "checked" : ""}> ${esc(tx.noAlcohol)}</label>
      <fieldset class="ww-set"><legend>${esc(tx.allergT)}</legend><p class="card-meta">${esc(tx.allergH)}</p>
        <div class="k-allerg">${Object.entries(tx.allergens).map(([k, v]) => `<label class="check"><input type="checkbox" data-kal="${k}" ${p.allergens.includes(k) ? "checked" : ""}> ${esc(v)}</label>`).join("")}</div></fieldset>
      <fieldset class="ww-set"><legend>${esc(tx.dislikeT)}</legend><p class="card-meta">${esc(tx.dislikeH)}</p>
        <p>${p.dislikes.map((id) => ING(id)).filter(Boolean).map((g) => `<button type="button" class="k-ing is-off" data-kdis="${g.id}">${g.emoji} ${esc(iname(g))} ✕</button>`).join("")}</p>
        <div class="k-search"><input type="search" id="kDq" placeholder="${esc(tx.search)}" value="${esc(ui.dq)}" aria-label="${esc(tx.search)}"></div>
        <div>${cand.filter((g) => !p.dislikes.includes(g.id)).map((g) => `<button type="button" class="k-ing" data-kdis="${g.id}">${g.emoji} ${esc(iname(g))}</button>`).join("")}</div></fieldset>
      ${KT.prefsHTML(K)}
      <p class="card-meta">${esc(tx.warn)}</p></div>`;
  }

  /* ----- Fiche recette ----- */
  let factor = 1;
  function renderRecipe(id, stay) {
    const r = D.recipes.find((x) => x.id === id);
    if (!r) { ui.tab = "recettes"; return draw(); }
    const TM = KT.teamFromHash(), want = (TM && TM.n) || (st.servings && st.servings[r.id]);
    const n = want || r.serves; factor = n / r.serves;
    const i = info(r), fav = st.favs.includes(r.id);
    const conflict = i.allergens.filter((a) => st.prefs.allergens.includes(a));
    const dis = r.items.filter((it) => st.prefs.dislikes.includes(it.id)).map((it) => iname(ING(it.id)));
    const m = fridgeMatch(r);
    root().innerHTML = `<div class="k-recipe">
      <p><a href="#/cuisine/${esc(ui.tab)}" class="btn btn-sm" id="kBack">${esc(tx.back)}</a></p>
      <div class="panel k-head"><span class="k-hero" aria-hidden="true">${r.emoji}</span>
        <div><h2>${esc(rname(r))}</h2>
        <p class="k-meta">${esc(tx.cats[r.cat])} · ⏱️ ${r.time} ${esc(tx.min)} · ${esc(tx.diff[r.diff])}${r.occ.length ? " · " + r.occ.map((o) => esc(tx.occ[o])).join(" · ") : ""}</p>
        <p class="k-tags">${badges(r)}</p>
        <p class="k-price">💶 ${esc(fmt(tx.price, { x: money(i.price * factor), y: money(i.per) }))}</p>${KT.realCost(K, r)}${KT.needsHTML(K, r)}
        ${i.allergens.length ? `<p class="card-meta">${esc(fmt(tx.contains, { x: i.allergens.map((a) => tx.allergens[a]).join(", ") }))}</p>` : ""}
        ${conflict.length ? `<p class="notice k-warn">${esc(fmt(tx.conflict, { x: conflict.map((a) => tx.allergens[a]).join(", ") }))}</p>` : ""}
        ${dis.length ? `<p class="notice k-warn">👎 ${esc(dis.join(", "))}</p>` : ""}</div></div>
      <div class="btn-row"><button type="button" class="btn btn-primary" id="kCook">${esc(tx.cookMode)}</button>
        <button type="button" class="btn" id="kFav">${esc(fav ? tx.unfav : tx.fav)}</button>
        <button type="button" class="btn" id="kShare">${esc(tx.share)}</button>
        <button type="button" class="btn btn-sm" id="kCooked">${esc(tx.cooked)}${st.cooked[r.id] ? ` (${st.cooked[r.id]})` : ""}</button></div>
      <div class="k-cols">
        <div class="panel"><h3>${esc(tx.ingredients)}</h3>
          <div class="ww-step k-serv"><button class="btn btn-sm" type="button" data-kserv="-1">−</button><output>${esc(fmt(tx.serves, { n }))}</output><button class="btn btn-sm" type="button" data-kserv="1">+</button></div>${KT.bigHTML(K, r, n)}
          <ul class="k-ingl">${r.items.map((it) => { const g = ING(it.id); const has = st.fridge.includes(it.id) && !g.staple; return `<li class="${has ? "is-have" : ""}"><span>${g.emoji} ${esc(iname(g))}</span><strong>${esc(qtyText(it, factor))}</strong>${has ? `<small>✓ ${esc(tx.inFridge)}</small>` : ""}</li>`; }).join("")}</ul>
          <div class="btn-row"><button type="button" class="btn btn-sm" id="kToList">${esc(st.fridge.length && m.missing.length < m.need ? tx.toList : tx.toListAll)}</button></div></div>
        <div class="panel"><h3>${esc(tx.steps)}</h3>
          <ol class="k-steps">${rsteps(r).map((s, k) => `<li><label><input type="checkbox"> <span>${esc(s)}</span></label>${timerBtn(s)}</li>`).join("")}</ol>
          ${rtip(r) ? `<p class="notice">${esc(tx.tip)} : ${esc(rtip(r))}</p>` : ""}
          <p class="card-meta">${esc(tx.warn)}</p></div></div>
      ${KT.teamBlock(K, r, factor)}${KT.pricesHTML(K, r)}<div class="panel" id="kPhotos" hidden></div></div>`;
    K.open = "";
    bindRecipe(r); KT.bindRecipe(K, c, r, root(), factor); KT.photos(K, c, r);
    if (!stay) window.scrollTo(0, 0);
  }
  function stepMinutes(s) {
    const h = s.match(/(\d+)\s*h\s*(\d+)?/); if (h) return +h[1] * 60 + (+h[2] || 0);
    const m = s.match(/(\d+)\s*(?:à\s*\d+\s*)?min/); return m ? +m[1] : 0;
  }
  function timerBtn(s) { const mn = stepMinutes(s); return mn ? `<button type="button" class="btn btn-sm k-timer" data-ktimer="${mn}">${esc(fmt(tx.timer, { x: mn + " " + tx.min }))}</button>` : ""; }

  /* ----- Minuteur ----- */
  function startTimer(mn) {
    stopTimer();
    const end = Date.now() + mn * 60000;
    const el = document.createElement("div"); el.className = "k-timerbar"; el.setAttribute("role", "timer"); document.body.appendChild(el);
    const upd = () => {
      const left = Math.max(0, Math.round((end - Date.now()) / 1000));
      el.innerHTML = `⏱️ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} <button type="button" class="k-x" aria-label="✕">✕</button>`;
      el.querySelector("button").onclick = stopTimer;
      if (!left) { stopTimer(); c.toast(tx.timerEnd); beep(); try { navigator.vibrate && navigator.vibrate([300, 150, 300, 150, 300]); } catch (e) { /* ignore */ } }
    };
    upd(); ui.timer = { id: setInterval(upd, 1000), el };
  }
  function stopTimer() { if (ui.timer) { clearInterval(ui.timer.id); ui.timer.el.remove(); ui.timer = null; } }
  function beep() {
    try { const a = new (window.AudioContext || window.webkitAudioContext)(); [0, .35, .7].forEach((t) => { const o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.frequency.value = 880; g.gain.setValueAtTime(.25, a.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + t + .3); o.start(a.currentTime + t); o.stop(a.currentTime + t + .32); }); } catch (e) { /* ignore */ }
  }

  /* ----- 👨‍🍳 Mode cuisine ----- */
  let lock = null;
  async function cookMode(r) {
    ui.cookIdx = 0;
    try { if ("wakeLock" in navigator) lock = await navigator.wakeLock.request("screen"); } catch (e) { lock = null; }
    const dlg = document.createElement("div"); dlg.className = "k-cook"; dlg.setAttribute("role", "dialog"); dlg.setAttribute("aria-modal", "true"); document.body.appendChild(dlg);
    const close = () => { dlg.remove(); try { lock && lock.release(); } catch (e) { /* ignore */ } lock = null; document.removeEventListener("keydown", key); };
    const key = (e) => { if (e.key === "Escape") close(); if (e.key === "ArrowRight") show(ui.cookIdx + 1); if (e.key === "ArrowLeft") show(ui.cookIdx - 1); };
    document.addEventListener("keydown", key);
    function show(i) {
      const steps = rsteps(r), n = steps.length; ui.cookIdx = Math.max(0, Math.min(n, i));
      const end = ui.cookIdx === n, s = steps[ui.cookIdx];
      dlg.innerHTML = `<div class="k-cook-in"><div class="k-cook-top"><strong>${r.emoji} ${esc(rname(r))}</strong><button type="button" class="btn btn-sm" data-kc="close">${esc(tx.close)}</button></div>
        <div class="k-cook-bar"><i style="width:${Math.round(ui.cookIdx / n * 100)}%"></i></div>
        ${end ? `<p class="k-cook-step">${esc(tx.done)}</p>` : `<p class="card-meta">${esc(fmt(tx.step, { i: ui.cookIdx + 1, n }))}</p><p class="k-cook-step">${esc(s)}</p>${timerBtn(s)}`}
        ${ui.cookIdx === 0 ? `<details class="k-cook-ing"><summary>${esc(tx.ingredients)}</summary><ul>${r.items.map((it) => `<li>${ING(it.id).emoji} ${esc(iname(ING(it.id)))} — ${esc(qtyText(it, factor))}</li>`).join("")}</ul></details>` : ""}
        <div class="k-cook-nav"><button type="button" class="btn" data-kc="prev" ${ui.cookIdx === 0 ? "disabled" : ""}>${esc(tx.prev)}</button>
          ${end ? `<button type="button" class="btn btn-primary" data-kc="close">${esc(tx.close)}</button>` : `<button type="button" class="btn btn-primary" data-kc="next">${esc(tx.next)}</button>`}</div></div>`;
    }
    dlg.onclick = (e) => {
      const b = e.target.closest("[data-kc]"), t = e.target.closest("[data-ktimer]");
      if (t) return startTimer(+t.dataset.ktimer);
      if (!b) return;
      if (b.dataset.kc === "close") { if (ui.cookIdx >= r.steps.length) { st.cooked[r.id] = (st.cooked[r.id] || 0) + 1; save(); } close(); }
      if (b.dataset.kc === "next") show(ui.cookIdx + 1);
      if (b.dataset.kc === "prev") show(ui.cookIdx - 1);
    };
    show(0);
  }

  /* ---------------- Événements ---------------- */
  function bind() {
    const r = root();
    r.querySelectorAll("[data-ktab]").forEach((b) => b.onclick = (e) => { e.preventDefault(); go(b.dataset.ktab); });
    r.querySelectorAll("[data-kcat]").forEach((b) => b.onclick = () => { ui.cat = b.dataset.kcat; if (ui.tab === "surprise") roll(); draw(); });
    r.querySelectorAll("[data-kocc]").forEach((b) => b.onclick = (e) => { e.preventDefault(); ui.occ = b.dataset.kocc; ui.tab = "fetes"; history.replaceState(null, "", `#/cuisine/fetes/${ui.occ}`); draw(); });
    const sel = (id, k) => { const s = c.$(id); if (s) s.onchange = () => { ui[k] = +s.value; draw(); }; };
    sel("#kMaxT", "maxTime"); sel("#kMaxP", "maxPrice");
    const keepFocus = (id, k) => { const s = c.$(id); if (!s) return; s.oninput = () => { ui[k] = s.value; const pos = s.selectionStart; draw(); const n = c.$(id); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { /* ignore */ } }; };
    keepFocus("#kFq", "fq"); keepFocus("#kQ", "q"); keepFocus("#kDq", "dq");
    r.onclick = (e) => { const b = e.target.closest("[data-king]"); if (b && r.contains(b)) { e.preventDefault(); toggleFridge(b.dataset.king); } };
    r.querySelectorAll("details[data-kg]").forEach((d) => d.addEventListener("toggle", () => {
      const k = d.dataset.kg; ui.openG = d.open ? [...new Set([...ui.openG, k])] : ui.openG.filter((x) => x !== k);
    }));
    const on = (id, fn) => { const b = c.$(id); if (b) b.onclick = fn; };
    on("#kBook", printBook); bindPhoto();
    on("#kClearF", () => { st.fridge = []; save(); draw(); });
    on("#kRoll", () => { roll(); draw(); });
    on("#kRoll3", () => { st.meal.include = ["entree", "plat", "dessert"]; compose(); go("repas"); });
    r.querySelectorAll("[data-kslot]").forEach((b) => b.onchange = () => {
      const k = b.dataset.kslot; st.meal.include = MEAL_SLOTS.filter((x) => (x === k ? b.checked : st.meal.include.includes(x)));
      if (b.checked && Object.keys(st.meal.picks).length) compose(k); else { delete st.meal.picks[k]; save(); }
      draw();
    });
    const mo = c.$("#kMOcc"); if (mo) mo.onchange = () => { st.meal.occ = mo.value; st.meal.locks = []; compose(); draw(); };
    const mp = c.$("#kMP"); if (mp) mp.onchange = () => { st.meal.people = +mp.value; save(); draw(); };
    on("#kCompose", () => { compose(); draw(); });
    r.querySelectorAll("[data-kre]").forEach((b) => b.onclick = () => { compose(b.dataset.kre); draw(); });
    r.querySelectorAll("[data-klock]").forEach((b) => b.onclick = () => { const k = b.dataset.klock; st.meal.locks = st.meal.locks.includes(k) ? st.meal.locks.filter((x) => x !== k) : [...st.meal.locks, k]; save(); draw(); });
    on("#kMealList", () => { mealRecipes().forEach(([, x]) => { if (x) addToList(x.items, st.meal.people / x.serves); }); c.toast(tx.added); draw(); });
    on("#kMealShare", () => {
      const url = location.href.split("#")[0] + "#/cuisine/recette/";
      shareText(`${tx.mealShareT}\n${mealRecipes().filter(([, x]) => x).map(([cat, x]) => `${tx.cats[cat]} : ${rname(x)}\n${url}${x.id}`).join("\n")}`);
    });
    on("#kGen", () => { genWeek(); draw(); });
    const wn = c.$("#kWN"); if (wn) wn.onchange = () => { st.weekN = +wn.value; save(); };
    const wp = c.$("#kWP"); if (wp) wp.onchange = () => { st.weekP = +wp.value; save(); draw(); };
    r.querySelectorAll("[data-kswap]").forEach((b) => b.onclick = () => {
      const i = +b.dataset.kswap, pool = D.recipes.filter((x) => x.cat === "plat" && !SIDES.includes(x.id) && ok(x, { maxTime: ui.maxTime, maxPrice: ui.maxPrice }) && !st.week.includes(x.id));
      if (pool.length) { st.week[i] = pick(pool).id; save(); draw(); }
    });
    on("#kWeekList", () => { (st.week || []).forEach((id) => { const x = D.recipes.find((y) => y.id === id); if (x) addToList(x.items, st.weekP / x.serves); }); c.toast(tx.added); draw(); });
    const af = c.$("#kAddF"); if (af) af.onsubmit = (e) => { e.preventDefault(); const v = c.$("#kAdd").value.trim(); if (!v) return; st.list.push({ name: v.slice(0, 60), done: false }); save(); draw(); };
    r.querySelectorAll("[data-kli]").forEach((b) => b.onchange = () => { st.list[+b.dataset.kli].done = b.checked; save(); draw(); });
    r.querySelectorAll("[data-kdel]").forEach((b) => b.onclick = () => { st.list.splice(+b.dataset.kdel, 1); save(); draw(); });
    on("#kClearDone", () => { st.list = st.list.filter((x) => !x.done); save(); draw(); });
    on("#kClearAll", () => { if (confirm(tx.clearAll + " ?")) { st.list = []; save(); draw(); } });
    on("#kCopyL", async () => { try { await navigator.clipboard.writeText(listText()); c.toast(tx.copied); } catch (e) { prompt(tx.copy, listText()); } });
    on("#kShareL", () => shareText(`🛒 ${tx.listT}\n${listText()}`));
    r.querySelectorAll("input[name=kdiet]").forEach((b) => b.onchange = () => { st.prefs.diet = b.value; save(); c.toast(tx.saved); draw(); });
    KT.bindPrefs(K, r);
    const na = c.$("#kNoAlc"); if (na) na.onchange = () => { st.prefs.noAlcohol = na.checked; save(); c.toast(tx.saved); };
    r.querySelectorAll("[data-kal]").forEach((b) => b.onchange = () => { const a = b.dataset.kal; st.prefs.allergens = b.checked ? [...st.prefs.allergens, a] : st.prefs.allergens.filter((x) => x !== a); save(); c.toast(tx.saved); });
    r.querySelectorAll("[data-kdis]").forEach((b) => b.onclick = () => { const id = b.dataset.kdis; st.prefs.dislikes = st.prefs.dislikes.includes(id) ? st.prefs.dislikes.filter((x) => x !== id) : [...st.prefs.dislikes, id]; ui.dq = ""; save(); draw(); });
  }
  async function shareText(text) {
    try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener");
  }
  // changer le nombre de personnes quitte le lien d'équipe reçu (son nombre est dans l'adresse)
  function noTeam(r) { const T = KT.teamFromHash(); if (T) history.replaceState(null, "", `#/cuisine/recette/${r.id}/equipe/${st.servings[r.id]}/${encodeURIComponent(T.names.join(","))}`); }
  function bindRecipe(r) {
    const on = (id, fn) => { const b = c.$(id); if (b) b.onclick = fn; };
    on("#kBack", (e) => { e.preventDefault(); history.back(); });
    on("#kCook", () => cookMode(r));
    on("#kFav", () => { st.favs = st.favs.includes(r.id) ? st.favs.filter((x) => x !== r.id) : [...st.favs, r.id]; save(); renderRecipe(r.id); });
    on("#kCooked", () => { st.cooked[r.id] = (st.cooked[r.id] || 0) + 1; save(); renderRecipe(r.id); });
    on("#kShare", () => {
      const url = location.href.split("#")[0] + "#/cuisine/recette/" + r.id;
      shareText(`${fmt(tx.shareText, { x: rname(r) })}\n${r.items.map((it) => "• " + iname(ING(it.id)) + " — " + qtyText(it, factor)).join("\n")}\n${url}`);
    });
    on("#kToList", () => {
      const items = st.fridge.length ? r.items.filter((it) => !st.fridge.includes(it.id)) : r.items;
      addToList(items, factor); c.toast(tx.added);
    });
    root().querySelectorAll("[data-kserv]").forEach((b) => b.onclick = () => {
      st.servings = st.servings || {};
      const cur = st.servings[r.id] || r.serves;
      st.servings[r.id] = Math.max(1, Math.min(60, cur + +b.dataset.kserv)); save(); noTeam(r); renderRecipe(r.id, true);
    });
    root().querySelectorAll("[data-ktimer]").forEach((b) => b.onclick = () => startTimer(+b.dataset.ktimer));
  }

  // 👥 Ensemble (js/kitchen-share.js) : accès aux recettes et à la liste de courses
  // ce que js/kitchen-tools.js peut lire et faire
  const K = {
    L, D, open: "", esc, ING, iname, rname, rsteps, info, money, st: () => st, save, units: () => tx.units, qty: (it, f) => qtyText(it, f), timer: (s) => timerBtn(s), share: (x) => shareText(x),
    saved: () => c.toast(tx.saved), reprice: () => { infoCache = {}; }, redraw: (r) => renderRecipe(r.id, true),
    serve: (r, n) => { st.servings = st.servings || {}; st.servings[r.id] = n; save(); noTeam(r); renderRecipe(r.id, true); },
    timers: () => root().querySelectorAll("[data-ktimer]").forEach((b) => b.onclick = () => startTimer(+b.dataset.ktimer))
  };
  function api() { return { D, L, ING, ok, rname, iname, info, addToList: (items, factor) => { addToList(items, factor); }, go, esc, readFoods }; }
  window.LEONE_KITCHEN = { render, info, season };
})();
