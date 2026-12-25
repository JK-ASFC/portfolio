/* LEONE — 🍳 Cuisine → 👥 Ensemble : repas partagés de la semaine, anti-gaspi, minuteurs de la cuisine commune,
   recettes des résidents et calculateur de courses pour un événement (quantités selon le nombre d'inscrits). */
(function () {
  "use strict";
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const CATS = { apero: "🥂", entree: "🥗", plat: "🍝", dessert: "🍰", boisson: "🍹", petitdej: "🥣" };
  const TX = {
    fr: {
      cookT: "🍲 Repas partagés de la semaine", cookLead: "Quelqu'un cuisine un grand plat et propose des parts : inscris-toi pour venir manger.",
      cookNone: "Pas de repas partagé prévu cette semaine.", cookAdd: "＋ Je cuisine pour plusieurs", seeAll: "Tout voir",
      foodT: "🥕 Anti-gaspi", foodLead: "De la nourriture encore bonne, à donner avant qu'elle se perde.", foodNone: "Rien à récupérer pour l'instant.", foodAdd: "＋ J'ai de la nourriture à donner",
      tmT: "⏲️ Minuteurs de la cuisine commune", tmLead: "Préviens les autres : four, plaques ou machine occupés, et jusqu'à quand.",
      tmLabel: "Quoi ?", tmLabelPh: "ex : Four : lasagnes", tmMin: "Minutes", tmName: "Pseudo (facultatif)", tmStart: "▶️ Lancer", tmNone: "Rien en cours : la cuisine est libre !",
      tmLeft: "encore {x}", tmDone: "terminé", tmStop: "Arrêter", tmOk: "Minuteur lancé ✓",
      rrT: "👩‍🍳 Recettes des résidents", rrLead: "Partage la recette de ta famille, de ton pays ou ton plat d'étudiant préféré !", rrNone: "Pas encore de recette : sois le premier !",
      rrAdd: "＋ Partager ma recette", rrTitle: "Nom du plat", rrEmoji: "Emoji", rrCat: "Catégorie", rrServes: "Pour combien ?", rrMin: "Temps (min)",
      rrIng: "Ingrédients (un par ligne)", rrSteps: "Étapes (une par ligne)", rrOrigin: "Pays / origine (facultatif)", rrName: "Ton pseudo (facultatif)",
      rrSend: "Publier", rrSent: "Recette publiée ✓", rrBy: "par {x}", rrDel: "Retirer", rrCancel: "Annuler", rrNeed: "Il manque le nom, les ingrédients ou les étapes.",
      rrServesN: "{n} pers.", rrToList: "🛒 Ajouter à ma liste", rrListed: "Ajouté à la liste de courses ✓",
      evT: "🧮 Courses pour un événement", evLead: "Choisis un événement et des recettes : les quantités sont calculées pour le nombre d'inscrits.",
      evPick: "Événement", evNone: "Aucun événement à venir.", evPeople: "Nombre de personnes", evFrom: "({n} inscrits)", evSearch: "Ajouter une recette…",
      evChosen: "Recettes choisies", evEmpty: "Aucune recette choisie.", evTotal: "Coût estimé : {x}", evAdd: "🛒 Tout ajouter à ma liste", evAdded: "Ajouté à ta liste de courses ✓",
      evSee: "Voir la liste"
    },
    en: {
      cookT: "🍲 This week's shared meals", cookLead: "Someone cooks a big dish and offers portions: sign up to come and eat.",
      cookNone: "No shared meal planned this week.", cookAdd: "＋ I'm cooking for several", seeAll: "See all",
      foodT: "🥕 Food to share", foodLead: "Food that's still good, to give away before it goes to waste.", foodNone: "Nothing to pick up right now.", foodAdd: "＋ I have food to give away",
      tmT: "⏲️ Shared kitchen timers", tmLead: "Let others know: oven, hobs or machine in use, and until when.",
      tmLabel: "What?", tmLabelPh: "e.g. Oven: lasagne", tmMin: "Minutes", tmName: "Nickname (optional)", tmStart: "▶️ Start", tmNone: "Nothing running: the kitchen is free!",
      tmLeft: "{x} left", tmDone: "done", tmStop: "Stop", tmOk: "Timer started ✓",
      rrT: "👩‍🍳 Residents' recipes", rrLead: "Share your family's recipe, a dish from your country or your favourite student meal!", rrNone: "No recipes yet: be the first!",
      rrAdd: "＋ Share my recipe", rrTitle: "Dish name", rrEmoji: "Emoji", rrCat: "Category", rrServes: "Serves", rrMin: "Time (min)",
      rrIng: "Ingredients (one per line)", rrSteps: "Steps (one per line)", rrOrigin: "Country / origin (optional)", rrName: "Your nickname (optional)",
      rrSend: "Publish", rrSent: "Recipe published ✓", rrBy: "by {x}", rrDel: "Remove", rrCancel: "Cancel", rrNeed: "The name, ingredients or steps are missing.",
      rrServesN: "serves {n}", rrToList: "🛒 Add to my list", rrListed: "Added to the shopping list ✓",
      evT: "🧮 Shopping for an event", evLead: "Pick an event and recipes: quantities are worked out for the number of people signed up.",
      evPick: "Event", evNone: "No upcoming event.", evPeople: "Number of people", evFrom: "({n} signed up)", evSearch: "Add a recipe…",
      evChosen: "Chosen recipes", evEmpty: "No recipe chosen.", evTotal: "Estimated cost: {x}", evAdd: "🛒 Add everything to my list", evAdded: "Added to your shopping list ✓",
      evSee: "See the list"
    }
  };
  const T = (c) => TX[isFr(c) ? "fr" : "en"];
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } };
  const LS_EV = "leone.kshare.ev", LS_NAME = "leone.ligue.name";
  let tick = 0, openForm = false, evState = lsGet(LS_EV, { id: "", people: 0, recipes: [] });

  const when = (c, iso) => new Date(iso).toLocaleString(c.locale(), { weekday: "long", day: "numeric", hour: "2-digit", minute: "2-digit" });
  const left = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

  async function fill(c, box, K) {
    if (!box) return;
    const t = T(c), e = c.esc;
    clearInterval(tick);
    const [ads, timers, recipes, events, stats] = await Promise.all([
      Store.listClassifieds().catch(() => []), Store.listKitchenTimers().catch(() => []), Store.listResidentRecipes().catch(() => []),
      Store.listEvents().catch(() => []), Store.stats().catch(() => ({}))
    ]);
    const week = Date.now() + 7 * 864e5;
    const cook = ads.filter((a) => a.kind === "cook" && (!a.whenAt || new Date(a.whenAt) < week)).sort((a, b) => String(a.whenAt || "").localeCompare(String(b.whenAt || "")));
    const food = ads.filter((a) => a.kind === "food");
    const upcoming = events.filter((ev) => ev.start && new Date(ev.start) > Date.now() - 3 * 36e5).sort((a, b) => a.start.localeCompare(b.start));
    const ev = upcoming.find((x) => x.id === evState.id) || upcoming[0] || null;
    const signed = ev && stats[ev.id] ? stats[ev.id].headcount : 0;
    const people = evState.id === (ev && ev.id) && evState.people ? evState.people : Math.max(signed, 4);
    const chosen = evState.recipes.map((id) => K.D.recipes.find((r) => r.id === id)).filter(Boolean);
    const cost = chosen.reduce((n, r) => n + K.info(r).per * people, 0);
    const adCard = (a, icon) => `<li><span aria-hidden="true">${icon}</span><div><strong>${e(a.title)}</strong>${a.whenAt ? `<p>🗓️ ${e(when(c, a.whenAt))}</p>` : ""}${a.body ? `<p>${e(a.body.slice(0, 140))}</p>` : ""}</div>
      <span class="card-meta">${a.joins ? `🍽️ ${a.joins}` : ""}</span></li>`;

    box.innerHTML = `
      <div class="panel"><h2>${e(t.cookT)}</h2><p class="card-meta">${e(t.cookLead)}</p>
        ${cook.length ? `<ul class="vv-list">${cook.slice(0, 8).map((a) => adCard(a, "🍲")).join("")}</ul>` : `<p class="empty">${e(t.cookNone)}</p>`}
        <div class="btn-row"><a class="btn btn-primary btn-sm" href="#/ads/cook">${e(t.cookAdd)}</a>${cook.length ? `<a class="btn btn-sm" href="#/ads/cook">${e(t.seeAll)}</a>` : ""}</div></div>
      ${LEONE_KTOOLS.countryHTML(c, K, recipes, ads)}
      <div class="panel"><h2>${e(t.foodT)}</h2><p class="card-meta">${e(t.foodLead)}</p>
        ${food.length ? `<ul class="vv-list">${food.slice(0, 6).map((a) => adCard(a, "🥕")).join("")}</ul>` : `<p class="card-meta">${e(t.foodNone)}</p>`}
        <a class="btn btn-sm" href="#/ads/food">${e(t.foodAdd)}</a></div>
      <div class="panel"><h2>${e(t.tmT)}</h2><p class="card-meta">${e(t.tmLead)}</p>
        ${timers.length ? `<ul class="vv-list ks-timers">${timers.map((x) => `<li><span aria-hidden="true">⏲️</span><div><strong>${e(x.label)}</strong>${x.name ? `<p>${e(x.name)}</p>` : ""}</div>
          <span><b data-tend="${e(x.endsAt)}"></b> ${x.isMine ? `<button type="button" class="btn btn-sm btn-danger" data-tmdel="${e(x.id)}">${e(t.tmStop)}</button>` : ""}</span></li>`).join("")}</ul>` : `<p class="card-meta">✅ ${e(t.tmNone)}</p>`}
        <form class="form" id="ksTm" autocomplete="off"><div class="row">
          <div class="field"><label for="ks_tl">${e(t.tmLabel)}</label><input id="ks_tl" maxlength="40" placeholder="${e(t.tmLabelPh)}" required></div>
          <div class="field"><label for="ks_tm">${e(t.tmMin)}</label><input id="ks_tm" type="number" min="1" max="240" value="30"></div>
          <div class="field"><label for="ks_tn">${e(t.tmName)}</label><input id="ks_tn" maxlength="30" value="${e(String(lsGet(LS_NAME, "") || ""))}"></div></div>
          <button class="btn btn-primary btn-sm" type="submit">${e(t.tmStart)}</button></form></div>
      <div class="panel"><h2>${e(t.evT)}</h2><p class="card-meta">${e(t.evLead)}</p>
        ${upcoming.length ? `<div class="row"><div class="field"><label for="ks_ev">${e(t.evPick)}</label><select id="ks_ev">${upcoming.map((x) => `<option value="${e(x.id)}" ${ev && x.id === ev.id ? "selected" : ""}>${e(x.emoji || "📅")} ${e(isFr(c) ? x.title : x.title_en || x.title)} · ${e(new Date(x.start).toLocaleDateString(c.locale(), { day: "numeric", month: "short" }))}</option>`).join("")}</select></div>
          <div class="field"><label for="ks_pp">${e(t.evPeople)} <span class="card-meta">${e(t.evFrom.replace("{n}", signed))}</span></label><input id="ks_pp" type="number" min="1" max="200" value="${people}"></div></div>` : `<p class="card-meta">${e(t.evNone)}</p>`}
        <div class="field"><label for="ks_rq">${e(t.evSearch)}</label><input id="ks_rq" list="ksRecipes" autocomplete="off">
          <datalist id="ksRecipes">${K.D.recipes.map((r) => `<option value="${e(K.rname(r))}">`).join("")}</datalist></div>
        <h3>${e(t.evChosen)}</h3>${chosen.length ? `<ul class="vv-list">${chosen.map((r) => `<li><span aria-hidden="true">${r.emoji}</span><div><strong>${e(K.rname(r))}</strong><p>×${(people / r.serves).toFixed(1)}</p></div><button type="button" class="k-x" data-evrm="${e(r.id)}" aria-label="✕">✕</button></li>`).join("")}</ul>
          <p><b>${e(t.evTotal.replace("{x}", cost.toLocaleString(c.locale(), { style: "currency", currency: "EUR" })))}</b></p>
          <div class="btn-row"><button type="button" class="btn btn-primary" id="ksEvAdd">${e(t.evAdd)}</button><button type="button" class="btn" data-ktab="courses">${e(t.evSee)}</button></div>` : `<p class="card-meta">${e(t.evEmpty)}</p>`}</div>
      <div class="panel"><h2>${e(t.rrT)}</h2><p class="card-meta">${e(t.rrLead)}</p>
        <button type="button" class="btn btn-primary btn-sm" id="ksRrToggle" aria-expanded="${openForm}">${e(t.rrAdd)}</button>
        <form class="form" id="ksRr" ${openForm ? "" : "hidden"} autocomplete="off">
          <div class="row"><div class="field"><label for="rr_t">${e(t.rrTitle)}</label><input id="rr_t" maxlength="80" required></div>
          <div class="field" style="max-width:90px"><label for="rr_e">${e(t.rrEmoji)}</label><input id="rr_e" maxlength="4" value="🍽️"></div></div>
          <div class="row"><div class="field"><label for="rr_c">${e(t.rrCat)}</label><select id="rr_c">${Object.entries(CATS).map(([k, em]) => `<option value="${k}" ${k === "plat" ? "selected" : ""}>${em} ${k}</option>`).join("")}</select></div>
          <div class="field"><label for="rr_s">${e(t.rrServes)}</label><input id="rr_s" type="number" min="1" max="30" value="4"></div>
          <div class="field"><label for="rr_m">${e(t.rrMin)}</label><input id="rr_m" type="number" min="1" max="1440" value="30"></div></div>
          <div class="field"><label for="rr_i">${e(t.rrIng)}</label><textarea id="rr_i" rows="5" maxlength="1500" required></textarea></div>
          <div class="field"><label for="rr_st">${e(t.rrSteps)}</label><textarea id="rr_st" rows="6" maxlength="3000" required></textarea></div>
          <div class="row"><div class="field"><label for="rr_o">${e(t.rrOrigin)}</label><input id="rr_o" maxlength="40"></div>
          <div class="field"><label for="rr_n">${e(t.rrName)}</label><input id="rr_n" maxlength="30" value="${e(String(lsGet(LS_NAME, "") || ""))}"></div></div>
          <div class="hp" aria-hidden="true"><label>Website <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
          <div class="btn-row"><button class="btn btn-primary" type="submit">${e(t.rrSend)}</button><button class="btn" type="button" id="ksRrCancel">${e(t.rrCancel)}</button></div></form>
        ${recipes.length ? `<div class="ks-rr">${recipes.map((r) => `<details class="ks-rec"><summary><span aria-hidden="true">${e(r.emoji)}</span> <strong>${e(r.title)}</strong>
          <span class="card-meta">${CATS[r.cat] || ""} · ⏱️ ${r.minutes} min · ${e(t.rrServesN.replace("{n}", r.serves))}${r.origin ? ` · 🌍 ${e(r.origin)}` : ""}${r.name ? ` · ${e(t.rrBy.replace("{x}", r.name))}` : ""}</span></summary>
          <div class="ks-rec-body"><ul>${r.ingredients.split("\n").filter((x) => x.trim()).map((x) => `<li>${e(x)}</li>`).join("")}</ul>
          <ol>${r.steps.split("\n").filter((x) => x.trim()).map((x) => `<li>${e(x.replace(/^\d+[.)]\s*/, ""))}</li>`).join("")}</ol>
          ${window.LEONE_APPX ? `<p>${LEONE_APPX.tr(c, `${r.title}\n${r.ingredients}\n${r.steps}`)}</p>` : ""}
          ${r.isMine ? `<button type="button" class="btn btn-sm btn-danger" data-rrdel="${e(r.id)}">${e(t.rrDel)}</button>` : ""}</div></details>`).join("")}</div>` : `<p class="empty">${e(t.rrNone)}</p>`}</div>`;

    // décompte des minuteurs en direct
    const upd = () => box.querySelectorAll("[data-tend]").forEach((b) => { const ms = new Date(b.dataset.tend) - Date.now(); b.textContent = ms > 0 ? t.tmLeft.replace("{x}", left(ms)) : `✅ ${t.tmDone}`; });
    upd(); tick = setInterval(() => { if (!document.body.contains(box)) return clearInterval(tick); upd(); }, 1000);

    LEONE_KTOOLS.bindCountry(c, K, box, recipes, ads);
    const redraw = () => fill(c, box, K);
    const saveEv = () => lsSet(LS_EV, evState);
    box.onclick = async (ev2) => {
      const rm = ev2.target.closest("[data-evrm]"), td = ev2.target.closest("[data-tmdel]"), rd = ev2.target.closest("[data-rrdel]"), kt = ev2.target.closest("[data-ktab]");
      if (kt) { ev2.preventDefault(); return K.go(kt.dataset.ktab); }
      if (rm) { evState.recipes = evState.recipes.filter((x) => x !== rm.dataset.evrm); saveEv(); return redraw(); }
      if (ev2.target.id === "ksEvAdd") { chosen.forEach((r) => K.addToList(r.items, people / r.serves)); c.toast(t.evAdded); return; }
      if (ev2.target.id === "ksRrToggle") { openForm = !openForm; return redraw(); }
      if (ev2.target.id === "ksRrCancel") { openForm = false; return redraw(); }
      try {
        if (td) { await Store.removeKitchenTimer(td.dataset.tmdel); return redraw(); }
        if (rd && confirm(t.rrDel + " ?")) { await Store.removeResidentRecipe(rd.dataset.rrdel); return redraw(); }
      } catch (err) { c.toast(c.errMsg(err)); }
    };
    const sel = box.querySelector("#ks_ev"), pp = box.querySelector("#ks_pp"), rq = box.querySelector("#ks_rq");
    if (sel) sel.onchange = () => { evState.id = sel.value; evState.people = 0; saveEv(); redraw(); };
    if (pp) pp.onchange = () => { evState.id = ev ? ev.id : ""; evState.people = Math.max(1, Math.min(200, parseInt(pp.value, 10) || 1)); saveEv(); redraw(); };
    if (rq) rq.onchange = () => {
      const r = K.D.recipes.find((x) => K.rname(x) === rq.value.trim());
      if (r && !evState.recipes.includes(r.id)) { evState.recipes.push(r.id); if (ev) evState.id = ev.id; saveEv(); redraw(); }
    };
    const tf = box.querySelector("#ksTm");
    if (tf) tf.onsubmit = async (ev3) => {
      ev3.preventDefault();
      const label = box.querySelector("#ks_tl").value.trim(), min = parseInt(box.querySelector("#ks_tm").value, 10) || 30, name = box.querySelector("#ks_tn").value.trim();
      if (!label) return;
      if (!c.sensitiveOk(label, name)) return;
      try { await Store.postKitchenTimer(label, Math.max(1, Math.min(240, min)), name); c.toast(t.tmOk); redraw(); } catch (err) { c.toast(c.errMsg(err)); }
    };
    const rf = box.querySelector("#ksRr");
    if (rf) rf.onsubmit = async (ev4) => {
      ev4.preventDefault();
      if (rf.website.value) return;
      const v = (id) => box.querySelector(id).value.trim();
      const r = { title: v("#rr_t"), emoji: v("#rr_e") || "🍽️", cat: v("#rr_c"), serves: parseInt(v("#rr_s"), 10) || 4, minutes: parseInt(v("#rr_m"), 10) || 30,
        ingredients: v("#rr_i"), steps: v("#rr_st"), origin: v("#rr_o"), name: v("#rr_n") };
      if (r.title.length < 3 || r.ingredients.length < 3 || r.steps.length < 3) { c.toast(t.rrNeed); return; }
      if (!c.sensitiveOk(r.title, r.ingredients, r.steps, r.origin, r.name)) return;
      try { await Store.postResidentRecipe(r); c.toast(t.rrSent); openForm = false; redraw(); } catch (err) { c.toast(c.errMsg(err)); }
    };
  }
  window.LEONE_KSHARE = { fill };
})();
