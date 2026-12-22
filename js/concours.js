/* LEONE — 🏆 Concours (#/concours) : goût des chips, aliments, cuisine. Notes sur 5 par critère, à l'aveugle si on veut. */
(function () {
  "use strict";
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf"), LJ = "leone.concours.jury";
  // modèles : modifiables avant de lancer
  const BRETS = ["Nature", "Bleu d'Auvergne", "Tartiflette", "Falafel libanais", "Aligot", "Oignon nouveau et crème", "Pizza", "Côte de bœuf grillée", "Kebab", "Poulet braisé", "La Paysanne", "Poivre de Sichuan", "Chocolat-piment", "Barbecue", "Chèvre et piment d'Espelette", "Tajine de poulet aux épices"];
  const TPL = [
    { e: "🥔", n: ["Chips Bret's", "Bret's crisps"], t: ["Concours de goût : chips Bret's", "Taste contest: Bret's crisps"], blind: true, crit: [["Goût", "Taste"], ["Intensité", "Strength"], ["Croquant", "Crunch"], ["J'en rachète", "I'd buy it again"]], items: BRETS },
    { e: "🧀", n: ["Aliments", "Food tasting"], t: ["Concours d'aliments", "Food tasting contest"], blind: true, crit: [["Goût", "Taste"], ["Texture", "Texture"], ["J'en reprends", "I'd have more"]], items: ["Marque A", "Marque B", "Marque distributeur", "Fait maison"] },
    { e: "👩‍🍳", n: ["Cuisine avec jury", "Cooking with a jury"], t: ["Concours de cuisine", "Cooking contest"], blind: false, jury: true, crit: [["Goût", "Taste"], ["Présentation", "Presentation"], ["Originalité", "Originality"]], items: ["Plat de …", "Plat de …"] }];
  let c, fr, e, t, root, open = null, tpl = 0;
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
  const crit = (x) => (Array.isArray(x.data.crit) ? x.data.crit : []).map((k) => (Array.isArray(k) ? k[fr ? 0 : 1] || k[0] : k));
  const stars = (name, v, lab) => `<div class="cc-s" role="radiogroup" aria-label="${e(lab)}"><span>${e(lab)}</span><div>${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="${name}" value="${n}" ${v === n ? "checked" : ""} aria-label="${n} / 5"><b>${n}</b></label>`).join("")}</div></div>`;
  const jury = (id, v) => { try { const o = JSON.parse(localStorage.getItem(LJ) || "{}"); if (v != null) { o[id] = v; localStorage.setItem(LJ, JSON.stringify(o)); } return o[id] || ""; } catch (x) { return ""; } };

  function votesHTML(x) {
    const names = x.names || [], K = crit(x), done = Object.keys(x.mine || {}).length, known = Array.isArray(x.data.items) ? x.data.items : null;
    return `<div class="vv-prog"><span style="width:${(100 * done) / x.n}%"></span></div><p class="card-meta">${done} / ${x.n} ${e(t("goûtés", "tasted"))} · 👥 ${x.voters} ${e(t(x.voters > 1 ? "votants" : "votant", x.voters === 1 ? "voter" : "voters"))}</p>
      ${x.has_jury ? `<details><summary>⚖️ ${e(t("Je suis dans le jury", "I'm on the jury"))}${jury(x.id) ? " ✓" : ""}</summary><div class="field"><label for="ccJ">${e(t("Code du jury", "Jury code"))}</label><input type="text" id="ccJ" maxlength="12" autocapitalize="characters" autocomplete="off" value="${e(jury(x.id))}"></div></details>` : ""}
      ${Array.from({ length: x.n }, (_, i) => { const m = (x.mine || {})[i + 1]; return `<details class="panel cc-i" data-i="${i + 1}"><summary><strong>${x.data.blind ? `N° ${i + 1}` : e(known ? known[i] : `N° ${i + 1}`)}</strong> ${m ? "✅" : ""}</summary><form class="form" data-v="${i + 1}">${K.map((k, q) => stars(`s${q}`, m && m.s[q], k)).join("")}
        ${x.data.blind ? `<div class="field"><label for="ccG${i}">🕵️ ${e(t("À ton avis, c'est quoi ?", "What do you think it is?"))}</label><select id="ccG${i}" name="g"><option value="">${e(t("Aucune idée", "No idea"))}</option>${names.map((n) => `<option ${m && m.g === n ? "selected" : ""}>${e(n)}</option>`).join("")}</select></div>` : ""}
        <button class="btn btn-primary" type="submit">${e(m ? t("Modifier ma note", "Change my score") : t("Noter", "Score it"))}</button></form></details>`; }).join("")}`;
  }
  function resultsHTML(x) {
    const K = crit(x), R = (x.results || []).slice().sort((a, b) => b.avg - a.avg || b.n - a.n), items = x.data.items || [], nm = (r) => e(items[r.item - 1] || `N° ${r.item}`);
    if (!R.length) return `<div class="empty">${e(t("Personne n'a voté.", "Nobody voted."))}</div>`;
    const J = R.filter((r) => r.jury != null).sort((a, b) => b.jury - a.jury)[0], hard = R.filter((r) => r.guesses >= 2).sort((a, b) => a.good / a.guesses - b.good / b.guesses)[0], easy = R.filter((r) => r.guesses >= 2).sort((a, b) => b.good / b.guesses - a.good / a.guesses)[0];
    const mine = x.data.blind ? Object.entries(x.mine || {}).filter(([i, m]) => m.g && m.g === items[i - 1]).length : 0;
    return `<p class="sl-say">🏆 ${nm(R[0])}</p>${J ? `<p>⚖️ ${e(t("Le choix du jury :", "The jury's choice:"))} <b>${nm(J)}</b> (${J.jury} / 5)</p>` : ""}${hard && easy && hard !== easy ? `<p>🕵️ ${e(t("Le plus facile à reconnaître :", "Easiest to recognise:"))} <b>${nm(easy)}</b> · ${e(t("le plus trompeur :", "trickiest:"))} <b>${nm(hard)}</b></p>` : ""}${x.data.blind && Object.keys(x.mine || {}).length ? `<p class="notice">👅 ${e(t(`Tu en as reconnu ${mine}.`, `You recognised ${mine}.`))}</p>` : ""}
      <ol class="lg-rank">${R.map((r, i) => `<li><span class="lg-pos">${["🥇", "🥈", "🥉"][i] || i + 1}</span><strong>${nm(r)}</strong><small class="cc-d">${x.data.blind ? `N° ${r.item} · ` : ""}${K.map((k, q) => `${e(k)} ${(r.crit || [])[q] ?? "–"}`).join(" · ")} · 👥 ${r.n}</small><b>${r.avg} / 5</b></li>`).join("")}</ol><button type="button" class="btn btn-sm" data-share="${e(x.id)}">📤 ${e(t("Partager le podium", "Share the podium"))}</button>`;
  }
  const admHTML = (x) => `<div class="panel vv-adm"><h3>🔧 ${e(t("Organisateurs", "Organisers"))}</h3>${x.data.blind && x.status === "open" ? `<details><summary>${e(t("Quel numéro est quoi ? (ne montre pas l'écran !)", "Which number is what? (don't show your screen!)"))}</summary><ol>${(x.data.items || []).map((n) => `<li>${e(n)}</li>`).join("")}</ol></details>` : ""}${x.jury ? `<p>⚖️ ${e(t("Code du jury :", "Jury code:"))} <b>${e(x.jury)}</b></p>` : ""}
    <div class="btn-row"><button type="button" class="btn ${x.status === "open" ? "btn-primary" : ""}" data-st="${x.status === "open" ? "done" : "open"}">${x.status === "open" ? `🏁 ${e(t("Terminer et révéler", "End and reveal"))}` : `↩️ ${e(t("Rouvrir les votes", "Reopen voting"))}`}</button><button type="button" class="btn btn-sm btn-danger" data-st="delete">${e(t("Supprimer", "Delete"))}</button></div></div>`;
  function newHTML() {
    const T = TPL[tpl], q = fr ? 0 : 1;
    return `<details class="panel vv-adm" id="ccNew"><summary>➕ ${e(t("Organiser un concours", "Run a contest"))}</summary><div class="filters">${TPL.map((x, i) => `<button type="button" class="chip ${i === tpl ? "is-active" : ""}" data-tpl="${i}">${x.e} ${e(x.n[q])}</button>`).join("")}</div>
      <form class="form" id="ccF"><div class="field"><label for="ccT">${e(t("Titre", "Title"))}</label><input type="text" id="ccT" maxlength="80" required value="${e(T.t[q])}"></div><div class="field"><label for="ccO">${e(t("Infos (date, lieu, allergènes…)", "Details (date, place, allergens…)"))}</label><input type="text" id="ccO" maxlength="200"></div>
      <div class="field"><label for="ccL">${e(t("Un produit ou un plat par ligne (2 à 40)", "One product or dish per line (2 to 40)"))}</label><textarea id="ccL" rows="8">${e(T.items.join("\n"))}</textarea></div><div class="field"><label for="ccK">${e(t("Critères notés sur 5 (un par ligne)", "Criteria scored out of 5 (one per line)"))}</label><textarea id="ccK" rows="4">${e(T.crit.map((k) => k[q]).join("\n"))}</textarea></div>
      <label><input type="checkbox" id="ccB" ${T.blind ? "checked" : ""}> 🙈 ${e(t("À l'aveugle : les numéros sont mélangés, les noms révélés à la fin", "Blind: numbers are shuffled, names revealed at the end"))}</label><div class="field"><label for="ccC">⚖️ ${e(t("Code du jury (facultatif)", "Jury code (optional)"))}</label><input type="text" id="ccC" maxlength="12" autocomplete="off" value="${T.jury ? "JURY" + Math.floor(10 + Math.random() * 90) : ""}"></div><button class="btn btn-primary" type="submit">▶️ ${e(t("Lancer", "Start"))}</button></form></details>`;
  }
  async function draw() {
    const [L, adm] = await Promise.all([Store.contests(), Store.isAdmin().catch(() => false)]), cur = L.find((x) => x.id === open);
    if (cur) {
      root.innerHTML = `<p><a class="btn btn-sm" href="#/concours">← ${e(t("Tous les concours", "All contests"))}</a></p><h2>${cur.status === "done" ? "🏁" : "🗳️"} ${e(cur.data.t)}</h2>${cur.data.note ? `<p>${e(cur.data.note)}</p>` : ""}${cur.status === "open" ? `<p class="card-meta">⚠️ ${e(t("Allergie ? Demande la liste des ingrédients avant de goûter.", "Any allergies? Ask for the ingredients before tasting."))}</p>` : ""}<div id="ccV">${cur.status === "done" ? resultsHTML(cur) : votesHTML(cur)}</div>${adm ? admHTML(cur) : ""}`;
      root.querySelectorAll("[data-v]").forEach((f) => f.onsubmit = async (ev) => {
        ev.preventDefault(); const K = crit(cur), s = K.map((_, q) => Number((f.querySelector(`[name=s${q}]:checked`) || {}).value) || 0), i = +f.dataset.v; if (s.some((v) => !v)) return c.toast(t("Donne une note à chaque critère.", "Score every criterion."));
        const jc = c.$("#ccJ"), code = jc ? jc.value.trim().toUpperCase() : ""; f.querySelector("[type=submit]").disabled = true;
        try { await Store.contestVote(cur.id, i, s, f.g && f.g.value ? f.g.value : null, code); if (jc) jury(cur.id, code); c.toast(t("Noté ✓", "Scored ✓")); await draw(); const n = root.querySelector(`[data-i="${i + 1}"]`); if (n) { n.open = true; n.scrollIntoView({ block: "center", behavior: "smooth" }); } }
        catch (x) { f.querySelector("[type=submit]").disabled = false; c.toast(x.code === "NOT_FOUND" && code ? t("Ce code du jury n'est pas le bon.", "That jury code is wrong.") : c.errMsg(x)); }
      });
      root.querySelectorAll("[data-st]").forEach((b) => b.onclick = async () => { const s = b.dataset.st; if (s !== "open" && !confirm(s === "done" ? t("Terminer les votes et tout révéler ?", "End voting and reveal everything?") : t("Supprimer ce concours et ses votes ?", "Delete this contest and its votes?"))) return; try { await Store.contestSet(cur.id, s); if (s === "delete") location.hash = "#/concours"; else draw(); } catch (x) { c.toast(c.errMsg(x)); } });
      const sh = root.querySelector("[data-share]"); if (sh) sh.onclick = async () => { const R = cur.results.slice().sort((a, b) => b.avg - a.avg).slice(0, 3), text = `🏆 ${cur.data.t}\n${R.map((r, i) => `${["🥇", "🥈", "🥉"][i]} ${cur.data.items[r.item - 1]} (${r.avg}/5)`).join("\n")}`, url = `${location.href.split("#")[0]}#/concours/${cur.id}`; try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text}\n${url}`); c.toast(t("Copié ✓", "Copied ✓")); } } catch (x) { /* annulé */ } };
      return;
    }
    root.innerHTML = `${L.length ? `<div class="hub-grid is-list">${L.map((x) => `<a class="hub-tile" href="#/concours/${e(x.id)}"><span class="hub-ico" aria-hidden="true">${x.status === "done" ? "🏆" : "🗳️"}</span><span class="hub-txt"><strong>${e(x.data.t)}</strong><small>${x.status === "done" ? e(t("Résultats", "Results")) : `${e(t("Vote ouvert", "Voting open"))} · ${x.n} ${e(t("à goûter", "to taste"))}`} · 👥 ${x.voters}</small></span></a>`).join("")}</div>` : `<div class="empty">${e(t("Pas de concours en ce moment. Une idée ? Demande aux organisateurs : chips Bret's à l'aveugle, fromages, glaces, plats maison…", "No contest right now. Got an idea? Ask the organisers: blind Bret's crisps, cheese, ice cream, home cooking…"))}</div>`}${adm ? newHTML() : ""}`;
    root.querySelectorAll("[data-tpl]").forEach((b) => b.onclick = () => { tpl = +b.dataset.tpl; c.$("#ccNew").outerHTML = newHTML(); c.$("#ccNew").open = true; bindNew(); }); bindNew();
  }
  function bindNew() {
    root.querySelectorAll("[data-tpl]").forEach((b) => b.onclick = () => { tpl = +b.dataset.tpl; c.$("#ccNew").outerHTML = newHTML(); c.$("#ccNew").open = true; bindNew(); });
    const f = c.$("#ccF"); if (!f) return;
    f.onsubmit = async (ev) => {
      ev.preventDefault(); const lines = (id, n) => [...new Set(c.$(id).value.split("\n").map((x) => x.trim().slice(0, 60)).filter(Boolean))].slice(0, n), T = TPL[tpl]; let items = lines("#ccL", 40); const K = lines("#ccK", 6), note = c.$("#ccO").value.trim(), blind = c.$("#ccB").checked;
      if (items.length < 2 || !K.length) return c.toast(t("Il faut au moins 2 produits différents et 1 critère.", "You need at least 2 different products and 1 criterion.")); if (!c.sensitiveOk(c.$("#ccT").value, note, items.join("\n"))) return;
      if (blind) items = shuffle(items); const crits = K.map((k) => T.crit.find((x) => x.includes(k)) || [k, k]);
      try { const id = await Store.contestSave({ t: c.$("#ccT").value.trim(), note, blind, crit: crits, items }, c.$("#ccC").value); location.hash = `#/concours/${id}`; } catch (x) { c.toast(c.errMsg(x)); }
    };
  }
  async function render(ctx, sub) {
    c = ctx; fr = isFr(c); e = c.esc; t = (a, b) => (fr ? a : b); root = c.$("#ccRoot"); open = sub || null;
    c.$("#ccTitle").textContent = t("Concours", "Contests"); c.$("#ccLead").textContent = sub ? "" : t("On goûte, on note, on compare. Chacun vote depuis son téléphone.", "Taste, score, compare. Everyone votes on their phone.");
    if (!Store.remote) { root.innerHTML = `<p class="notice">${e(t("Les concours ont besoin de la base partagée du site.", "Contests need the site's shared database."))}</p>`; return; }
    root.innerHTML = `<p class="card-meta">⏳</p>`; try { await draw(); } catch (x) { root.innerHTML = `<div class="empty">${e(c.errMsg(x))}</div>`; }
  }
  window.LEONE_CONCOURS = { render };
})();
