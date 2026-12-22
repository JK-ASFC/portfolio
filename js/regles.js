/* LEONE — 📖 Règles de jeux (#/regles) : les fiches d'AniGame (github.com/JK-ASFC/anigame) aux couleurs de LEONE.
   Rien n'est recopié : les fiches sont LUES dans AniGame (même adresse jk-asfc.github.io), donc une règle ajoutée ou corrigée
   là-bas apparaît ici toute seule. On lit le JSON des fichiers data/dist/*.js sans exécuter leur code.
   • Jeux de société : toutes les règles, par famille.   • Jeux de groupe : ceux qui conviennent à des adultes (sans chants ni contes).
   Relié à la ludothèque (réglage « ludo ») : « 📍 À la résidence ». Si AniGame ne répond pas : lien vers le site. */
(function () {
  "use strict";
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const BASE = ((window.LEONE_CONFIG || {}).anigameUrl || "https://jk-asfc.github.io/anigame/").replace(/\/?$/, "/");
  const GROUP = { "brise-glace": ["🧊", "Brise-glace", "Ice-breakers"], "jeu-tele": ["📺", "Jeux télé", "TV games"], deduction: ["🕵️", "Déduction & rôles", "Deduction & roles"], enquete: ["🔍", "Enquête & escape", "Mystery & escape"],
    expression: ["🎭", "Expression & théâtre", "Acting"], musique: ["🎵", "Musique", "Music"], calme: ["🧠", "Calme & réflexion", "Calm & thinking"], cooperation: ["🤝", "Coopération", "Teamwork"], "grand-jeu": ["🗺️", "Grands jeux", "Big games"], sportif: ["🏃", "Sportif", "Active"] };
  const FAM_EN = { cartes: "Classic card games", des: "Dice games", plateau: "Classic board games", strategie: "Strategy", ambiance: "Party games", bluff: "Bluff & deduction", coop: "Co-operative", rapidite: "Speed & observation", adresse: "Dexterity", petits: "For little ones", papier: "Pen & paper" };
  const TX = {
    fr: { title: "Règles de jeux", lead: "Boîte sans notice, soirée improvisée ? Trouve un jeu et sa règle, expliquée simplement.", soc: "🎲 Jeux de société", grp: "🎉 Jeux de groupe", q: "Chercher un jeu : belote, Skyjo, dés…",
      players: "Joueurs", any: "Peu importe", time: "Durée", upTo: "{n} min max", all: "Toutes les familles", have: "📍 À la résidence", rnd: "🎲 Au hasard", count: "{n} jeux", none: "Aucun jeu ne correspond.", more: "Voir plus",
      back: "← Tous les jeux", mat: "🎒 Matériel", how: "🎯 Comment jouer", vari: "🔀 Variantes", tips: "💡 Conseils", safe: "🛟 Sécurité", official: "📄 Règle officielle", share: "📤 Partager", shared: "Lien copié ✓", age: "dès {n} ans",
      note: "Résumé écrit par AniGame : pour un point de détail, la règle officielle fait foi.", at: "À la résidence", ask: "voir la ludothèque", add: "➕ On l'a à la résidence", added: "Ajouté à la ludothèque ✓", del: "Retirer de la ludothèque", removed: "Retiré ✓",
      err: "Impossible de lire AniGame pour le moment.", open: "Ouvrir AniGame ↗", groupNote: "Pensés au départ pour des colos : adaptez-les à votre groupe.", from: "Fiches issues d'AniGame", minT: "{n} min", ludo: "📚 Ludothèque" },
    en: { title: "Game rules", lead: "Lost the instructions, or an unplanned evening? Find a game and its rules, simply explained (in French).", soc: "🎲 Board games", grp: "🎉 Group games", q: "Find a game: belote, Skyjo, dice…",
      players: "Players", any: "Any", time: "Length", upTo: "{n} min max", all: "All families", have: "📍 At the residence", rnd: "🎲 Surprise me", count: "{n} games", none: "No game matches.", more: "Show more",
      back: "← All games", mat: "🎒 What you need", how: "🎯 How to play", vari: "🔀 Variants", tips: "💡 Tips", safe: "🛟 Safety", official: "📄 Official rules", share: "📤 Share", shared: "Link copied ✓", age: "from age {n}",
      note: "Summary written by AniGame: the official rules prevail on details.", at: "At the residence", ask: "see the game library", add: "➕ We have it at the residence", added: "Added to the library ✓", del: "Remove from the library", removed: "Removed ✓",
      err: "AniGame can't be read right now.", open: "Open AniGame ↗", groupNote: "First written for holiday camps: adapt them to your group.", from: "Sheets from AniGame", minT: "{n} min", ludo: "📚 Game library" }
  };
  const T = (c) => TX[isFr(c) ? "fr" : "en"];
  const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const key = (s) => norm(s).replace(/['’]/g, " ").replace(/[^a-z0-9 ]/g, " ").replace(/^\s*(le|la|les|l|un|une)\s+/, "").replace(/\s+/g, " ").trim();
  const st = { tab: "soc", q: "", fam: "", n: 0, time: 0, have: false, shown: 40 };

  /* ---------- lecture d'AniGame ---------- */
  const cache = {};
  function pick(txt, name) { // « window.NOM=<json>; » → valeur
    const a = txt.indexOf(`window.${name}=`); if (a < 0) return null;
    const from = a + name.length + 8, end = txt.indexOf(";window.", from);
    return JSON.parse(txt.slice(from, end < 0 ? undefined : end).replace(/;\s*$/, ""));
  }
  function load(file) {
    if (!cache[file]) cache[file] = fetch(`${BASE}data/dist/${file}.js`).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then((t) => ({ games: (pick(t, "JEUX") || []).filter((j) => j && j.id && j.nom), fams: pick(t, "FAMILLES_SOCIETE") || [] })).catch((e) => { delete cache[file]; throw e; });
    return cache[file];
  }
  const adult = (j) => GROUP[j.categorie] && (!j.type || j.type === "jeu") && Array.isArray(j.age) && j.age[1] >= 14;
  const list = async (tab) => (tab === "grp" ? (await load("liste-jeux")).games.filter(adult) : (await load("liste-societe")).games);
  const library = async () => ((await Store.getSetting("ludo", []).catch(() => [])) || []);
  /** Nom d'un jeu de la ludothèque → lien vers sa règle (ou null) */
  async function links(names) { const by = {}; (await list("soc")).forEach((j) => (by[key(j.nom)] = `#/regles/${encodeURIComponent(j.id)}`)); return names.map((n) => by[key(n)] || null); }
  /** Pour la recherche du site */
  const index = async () => (await list("soc")).map((j) => ({ title: `📖 ${j.nom}`, sub: j.but, href: `#/regles/${encodeURIComponent(j.id)}`, words: j.nom }));

  const range = (a) => (!Array.isArray(a) ? "" : a[0] === a[1] ? `${a[0]}` : a[1] >= 99 ? `${a[0]}+` : `${a[0]}-${a[1]}`);
  const emo = (j, fams) => (GROUP[j.categorie] ? GROUP[j.categorie][0] : (fams.find((f) => f.cle === j.famille) || {}).emoji || "🎲");
  function fail(c, root) {
    const t = T(c); root.innerHTML = `<div class="empty"><p>${c.esc(t.err)}</p><a class="btn btn-primary" href="${c.esc(BASE)}societe.html" target="_blank" rel="noopener">${c.esc(t.open)}</a></div>`;
  }

  /* ---------- liste ---------- */
  async function renderList(c, root) {
    const t = T(c), e = c.esc, fr = isFr(c);
    let games, fams, lib;
    try { [games, { fams }, lib] = await Promise.all([list(st.tab), load("liste-societe"), library()]); } catch (err) { return fail(c, root); }
    const own = new Set(lib.map((r) => key(r[1])));
    const cats = st.tab === "soc" ? fams.map((f) => [f.cle, f.emoji, fr ? f.nom : FAM_EN[f.cle] || f.nom]) : Object.entries(GROUP).map(([k, v]) => [k, v[0], v[fr ? 1 : 2]]);
    const famOf = (j) => (st.tab === "soc" ? j.famille : j.categorie);
    if (st.fam && !cats.some((x) => x[0] === st.fam)) st.fam = "";
    const opt = (v, cur, l) => `<option value="${v}" ${String(v) === String(cur) ? "selected" : ""}>${e(l)}</option>`;
    root.innerHTML = `
      <div class="filters rg-tabs"><a class="chip ${st.tab === "soc" ? "is-active" : ""}" href="#/regles">${e(t.soc)}</a><a class="chip ${st.tab === "grp" ? "is-active" : ""}" href="#/regles/groupe">${e(t.grp)}</a><a class="chip" href="#/ligue/ludo">${e(t.ludo)}</a></div>
      <div class="rg-tools"><input type="search" id="rgQ" value="${e(st.q)}" placeholder="${e(t.q)}" aria-label="${e(t.q)}">
        <select id="rgF" aria-label="${e(t.all)}">${opt("", st.fam, t.all)}${cats.map((x) => opt(x[0], st.fam, `${x[1]} ${x[2]}`)).join("")}</select>
        <select id="rgN" aria-label="${e(t.players)}">${opt(0, st.n, `👥 ${t.players}`)}${[1, 2, 3, 4, 5, 6, 8, 10, 15, 20].map((n) => opt(n, st.n, `👥 ${n}`)).join("")}</select>
        <select id="rgT" aria-label="${e(t.time)}">${opt(0, st.time, `⏱️ ${t.time}`)}${[15, 30, 45, 60].map((n) => opt(n, st.time, t.upTo.replace("{n}", n))).join("")}</select></div>
      <div class="btn-row rg-bar"><strong id="rgCount" aria-live="polite"></strong>${st.tab === "soc" && lib.length ? `<button type="button" class="chip ${st.have ? "is-active" : ""}" id="rgHave" aria-pressed="${st.have}">${e(t.have)}</button>` : ""}<button type="button" class="btn btn-sm" id="rgRnd">${e(t.rnd)}</button></div>
      ${st.tab === "grp" ? `<p class="card-meta">${e(t.groupNote)}</p>` : ""}<div id="rgList"></div>`;
    let hit = [];
    const draw = () => {
      const w = norm(st.q).split(/\s+/).filter(Boolean);
      hit = games.filter((j) => (!st.fam || famOf(j) === st.fam) && (!st.n || (st.n >= j.joueurs[0] && st.n <= j.joueurs[1])) && (!st.time || j.duree <= st.time)
        && (st.tab !== "soc" || !st.have || own.has(key(j.nom))) && w.every((x) => norm(`${j.nom} ${j.but} ${(j.materiel || []).join(" ")}`).includes(x)));
      if (w.length) hit.sort((a, b) => norm(b.nom).includes(w[0]) - norm(a.nom).includes(w[0])); else hit.sort((a, b) => key(a.nom).localeCompare(key(b.nom)));
      c.$("#rgCount").textContent = t.count.replace("{n}", hit.length); c.$("#rgRnd").disabled = !hit.length;
      c.$("#rgList").innerHTML = hit.length ? `<div class="hub-grid is-list">${hit.slice(0, st.shown).map((j) => `<a class="hub-tile" href="#/regles/${encodeURIComponent(j.id)}"><span class="hub-ico" aria-hidden="true">${e(emo(j, fams))}</span>
        <span class="hub-txt"><strong>${e(j.nom)}</strong><small class="rg-but">${e(j.but)}</small><small class="rg-meta">👥 ${e(range(j.joueurs))} · ⏱️ ${e(t.minT.replace("{n}", j.duree))}${own.has(key(j.nom)) ? ` · 📍 ${e(t.at)}` : ""}</small></span></a>`).join("")}</div>
        ${hit.length > st.shown ? `<p class="rg-more"><button type="button" class="btn" id="rgMore">${e(t.more)}</button></p>` : ""}` : `<div class="empty">${e(t.none)}</div>`;
      const m = c.$("#rgMore"); if (m) m.onclick = () => { st.shown += 40; draw(); };
    };
    const set = (k, v) => { st[k] = v; st.shown = 40; draw(); };
    c.$("#rgQ").oninput = (ev) => set("q", ev.target.value);
    c.$("#rgF").onchange = (ev) => set("fam", ev.target.value);
    c.$("#rgN").onchange = (ev) => set("n", Number(ev.target.value));
    c.$("#rgT").onchange = (ev) => set("time", Number(ev.target.value));
    const h = c.$("#rgHave"); if (h) h.onclick = () => { set("have", !st.have); h.classList.toggle("is-active", st.have); h.setAttribute("aria-pressed", st.have); };
    c.$("#rgRnd").onclick = () => { if (hit.length) location.hash = `#/regles/${encodeURIComponent(hit[Math.floor(Math.random() * hit.length)].id)}`; };
    draw();
  }

  /* ---------- une règle ---------- */
  async function renderGame(c, root, id) {
    const t = T(c), e = c.esc;
    let j, fams, lib, admin;
    try { let d; [d, lib, admin] = await Promise.all([load("fiches"), library(), Store.isAdmin().catch(() => false)]); fams = d.fams; j = d.games.find((x) => x.id === id); } catch (err) { return fail(c, root); }
    const en = !isFr(c) && j && (window.LEONE_REGLES_EN || {})[j.id];
    if (en) j = { ...j, titreFr: j.nom, but: en[1], deroulement: en[2], sections: [], variantes: [], conseils: [], materiel: [], securite: "" };
    if (!j) { root.innerHTML = `<p><a class="btn btn-sm" href="#/regles">${e(t.back)}</a></p><div class="empty">${e(t.none)}</div>`; return; }
    const soc = j.categorie === "societe", row = lib.find((r) => key(r[1]) === key(j.nom));
    const li = (x) => { const s = String(x && typeof x === "object" ? x.texte || x.nom || "" : x), m = s.match(/^([^:.!?]{2,45}) : (.+)$/s); return `<li>${m ? `<b>${e(m[1])}</b> : ${e(m[2])}` : e(s)}</li>`; };
    const ul = (a, tag = "ul") => (a && a.length ? `<${tag}>${a.map(li).join("")}</${tag}>` : "");
    const block = (h, body) => (body ? `<section class="panel"><h2>${e(h)}</h2>${body}</section>` : "");
    const sec = (s) => block(s.titre, `${s.texte ? `<p>${e(s.texte)}</p>` : ""}${ul(s.items)}`);
    const first = (j.sections || []).filter((s) => soc && /Mise en place/.test(s.titre)), rest = (j.sections || []).filter((s) => !first.includes(s));
    const url = j.regle && /^https:\/\//.test(j.regle.url || "") ? j.regle.url : "";
    root.innerHTML = `<article class="rg-game"><p><a class="btn btn-sm" href="#/regles${soc ? "" : "/groupe"}">${e(t.back)}</a></p>
      <div class="panel"><h2 class="rg-name">${e(emo(j, fams))} ${e(en ? en[0] : j.nom)}</h2><p class="rg-goal">${e(j.but)}</p>
        <p class="rg-facts"><span>👥 ${e(range(j.joueurs))}</span><span>⏱️ ${e(t.minT.replace("{n}", j.duree))}</span>${soc && Array.isArray(j.age) ? `<span>🎂 ${e(t.age.replace("{n}", j.age[0]))}</span>` : ""}</p>
        ${row ? `<p class="notice">📍 ${e(t.at)}${row[4] ? ` : <b>${e(row[4])}</b>` : ""} · <a href="#/ligue/ludo">${e(t.ask)}</a></p>` : ""}
        <div class="btn-row"><button type="button" class="btn btn-primary btn-sm" id="rgShare">${e(t.share)}</button>${url ? `<a class="btn btn-sm" href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(t.official)} ↗</a>` : ""}
          ${admin && soc ? `<button type="button" class="btn btn-sm" id="rgLib">${e(row ? t.del : t.add)}</button>` : ""}</div></div>
      ${block(t.mat, ul(j.materiel))}${first.map(sec).join("")}${block(t.how, ul(j.deroulement, "ol"))}${rest.map(sec).join("")}${block(t.vari, ul(j.variantes))}${block(t.tips, ul(j.conseils))}${block(t.safe, j.securite ? `<p>${e(j.securite)}</p>` : "")}
      <p class="card-meta">${soc ? e(t.note) + " " : ""}<a href="${e(BASE)}jeu.html?id=${encodeURIComponent(j.id)}" target="_blank" rel="noopener">${e(t.from)} ↗</a>${en ? ` · ${e("English summary by LEONE. The full French sheet has more details and variants.")}` : ""}${!isFr(c) && !en && window.LEONE_APPX ? ` ${LEONE_APPX.tr(c, [j.nom, j.but, ...(j.deroulement || [])].join("\n"))}` : ""}</p></article>`;
    c.$("#rgShare").onclick = async () => {
      const link = `${location.href.split("#")[0].split("?")[0]}#/regles/${encodeURIComponent(j.id)}`, text = `${emo(j, fams)} ${j.nom} (👥 ${range(j.joueurs)} · ⏱️ ${j.duree} min)\n${j.but}`;
      try { if (navigator.share) await navigator.share({ title: j.nom, text, url: link }); else { await navigator.clipboard.writeText(`${text}\n${link}`); c.toast(t.shared); } } catch (err) { /* annulé */ }
    };
    const lb = c.$("#rgLib");
    if (lb) lb.onclick = async () => {
      lb.disabled = true;
      try {
        const now = await library(); // relue juste avant d'écrire : ne pas écraser l'ajout d'un autre organisateur
        const next = row ? now.filter((r) => key(r[1]) !== key(j.nom)) : [...now.filter((r) => key(r[1]) !== key(j.nom)), [emo(j, fams), j.nom, range(j.joueurs), `${j.duree} min`, ""]];
        await Store.saveSetting("ludo", next); c.toast(row ? t.removed : t.added); renderGame(c, root, id);
      } catch (err) { lb.disabled = false; c.toast(c.errMsg(err)); }
    };
  }

  async function render(c, sub) {
    const t = T(c), root = c.$("#rgRoot");
    c.$("#rgTitle").textContent = t.title; c.$("#rgLead").textContent = sub && sub !== "groupe" ? "" : t.lead;
    if (!root.childElementCount) root.innerHTML = `<p class="card-meta">⏳</p>`;
    if (sub && sub !== "groupe") return renderGame(c, root, sub);
    const tab = sub === "groupe" ? "grp" : "soc"; if (tab !== st.tab) Object.assign(st, { tab, q: "", fam: "", n: 0, time: 0, shown: 40, have: false });
    return renderList(c, root);
  }
  /** Trois jeux au hasard pour n joueurs et une durée maximale (table de jeu) */
  async function suggest(n, max, mine) {
    const [{ games, fams }, lib] = await Promise.all([load("liste-societe"), library()]), has = new Set(lib.map((r) => key(r[1])));
    const L = games.filter((j) => Array.isArray(j.joueurs) && j.joueurs[0] <= n && j.joueurs[1] >= n && Number(j.duree) <= max && (!mine || has.has(key(j.nom))));
    for (let i = L.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [L[i], L[k]] = [L[k], L[i]]; }
    return L.slice(0, 3).map((j) => ({ name: j.nom, emoji: emo(j, fams), goal: j.but, players: range(j.joueurs), min: j.duree, href: `#/regles/${encodeURIComponent(j.id)}` }));
  }
  window.LEONE_REGLES = { render, links, index, suggest };
})();
