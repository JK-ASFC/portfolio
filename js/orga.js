/* LEONE — 🗂️ Organiser : le rangement de l'espace des organisateurs.
   SECTIONS dit où se range chaque page (accueil, menu du haut et recherche s'en servent) : pour ajouter une page, une ligne suffit.
   Ce fichier dessine aussi l'accueil (#/admin), la page du hub (#/admin/hub) et l'éditeur de listes (#/admin/liste/…).
   Les adresses du hub ne sont pas dans le code (dépôt public) : réglage « hub_links », lisible par les organisateurs seulement. */
(function () {
  "use strict";
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const safe = (p, d) => Promise.resolve(p).then((x) => (x == null ? d : x), () => d);
  const santaOn = () => (window.LEONE_CONFIG || {}).secretSanta === true;
  const owner = () => Store.isOwner;
  /* page = [clé, emoji, [FR, EN], lien, mots pour la recherche, options]
     options : out = page du site qui contient des réglages (on y va, puis « ← Organiser » ramène ici) ; on = affichée seulement si vrai */
  const SECTIONS = [
    ["vie", "📅", ["Événements & infos", "Events & news"], [
      ["planning", "🗓️", ["Planning", "Planner"], "#/admin/planning", "calendrier date creer poser deplacer evenement soiree proposition agenda"],
      ["events", "🎉", ["Événements", "Events"], "#/admin/events", "soiree creer modifier reponses inscrits"],
      ["proposals", "💡", ["Propositions", "Suggestions"], "#/admin/proposals", "idee residents"],
      ["infos", "📢", ["Infos", "News"], "#/admin/infos", "annonce message urgence alerte bandeau"],
      ["notifs", "🔔", ["Notifications", "Notifications"], "#/admin/notifs", "push telephone envoyer cles automatique"],
      ["polls", "🗳️", ["Sondages", "Polls"], "#/admin/polls", "vote question"],
      ["photos", "📸", ["Photos", "Photos"], "#/admin/photos", "valider galerie recette"],
      ["ads", "🤝", ["Annonces", "Classifieds"], "#/admin/ads", "petites annonces pret don retirer"],
      ["pot", "🪙", ["Pot commun", "Common pot"], "#/admin/pot", "cagnotte argent depense ticket"]
    ]],
    ["maison", "🏡", ["Résidence", "Residence"], [
      ["guide", "📖", ["Mode d'emploi", "User guide"], "#/admin/guide", "article consigne laverie poubelle"],
      ["inventory", "📦", ["Inventaire", "Inventory"], "#/inventory", "materiel objet stock", { out: true }],
      ["places", "🗺️", ["Salles et locaux", "Rooms"], "#/admin/liste/places", "ou est quoi plan local velo"],
      ["etages", "🏢", ["Voisins par étage", "Neighbours by floor"], "#/admin/etages", "plan qui habite ou logement appartement chambre voisin", { on: owner }],
      ["contacts", "📞", ["Contacts", "Contacts"], "#/admin/liste/contacts", "urgence numero telephone gardien"],
      ["ville", "📍", ["Saint-Ouen", "Saint-Ouen"], "#/admin/liste/adresses", "bonnes adresses prix lieux liens etudiants a voir"],
      ["demarches", "📑", ["Démarches", "Paperwork"], "#/admin/liste/demarches", "bienvenue titre sejour caf visa banque papiers"],
      ["place", "🌤️", ["Météo & transports", "Weather & transport"], "#/admin/place", "ville metro bus"]
    ]],
    ["hub", "🛰️", ["Cinéma & hub", "Cinema & hub"], [
      ["cinema", "🍿", ["Séances", "Screenings"], "#/admin/cinema", "film avant-seance programme bande annonce tmdb"],
      ["regie", "🎬", ["Régie", "Control room"], "#/admin/regie", "projecteur telecommande volume allumer"],
      ["hub", "🛰️", ["Hub : liens et état", "Hub: links and status"], "#/admin/hub", "passerelle jellyfin console scan adresse blind test karaoke media"],
      ["printer", "🖨️", ["Imprimante", "Printer"], "#/admin/printer", "scanner encre cle hub"],
      ["playlist", "🎶", ["Playlist de soirée", "Party playlist"], "playlist.html", "spotify youtube karaoke projecteur chanson", { out: true }],
      ["music", "🎵", ["Musique", "Music"], "#/vivre/musique", "salle commune son volume", { out: true }],
      ["ecran", "📺", ["Écran TV", "TV screen"], "#/ecran", "dessin valider tele", { out: true }]
    ]],
    ["jeux", "🎮", ["Jeux", "Games"], [
      ["bets", "🎯", ["Paris & pronos", "Bets"], "#/admin/paris", "loup garou ligue candidats"],
      ["quiz", "🧠", ["Quiz & défi", "Quiz & challenge"], "#/admin/quiz", "question vendredi semaine mode soiree tv"],
      ["tournois", "🥊", ["Tournois", "Tournaments"], "#/admin/tournois", "coupe bracket"],
      ["ludo", "🎲", ["Ludothèque", "Game library"], "#/admin/liste/ludo", "jeux de societe"],
      ["contests", "🥔", ["Concours", "Contests"], "#/concours", "gout chips vote", { out: true }],
      ["floors", "🏢", ["Coupe des étages", "Floors cup"], "#/terrain/etages", "points equipe", { out: true }],
      ["escape", "🔓", ["Escape game", "Escape game"], "#/terrain/escape", "enigme cachette", { out: true }],
      ["hunt", "🧭", ["Chasse au trésor", "Treasure hunt"], "#/chasse", "qr indice", { out: true }],
      ["santa", "🎅", ["Secret Santa", "Secret Santa"], "#/admin/santa", "noel tirage", { on: santaOn }]
    ]],
    ["site", "⚙️", ["Le site", "The site"], [
      ["reglages", "🔧", ["Réglages du site", "Site settings"], "#/admin/reglages", "whatsapp instagram laverie washin contact mentions legales secret santa lien groupe"],
      ["team", "👥", ["Équipe & sauvegarde", "Team & backup"], "#/admin/team", "compte mot de passe acces journal restaurer", { on: owner }],
      ["stats", "📊", ["Statistiques", "Statistics"], "#/admin/stats", "visites participation chiffres"],
      ["passation", "🤝", ["Passation", "Handover"], "#/admin/passation", "tutoriel dossier transmettre"],
      ["prive", "🔒", ["Mes liens privés", "My private links"], "#/admin/prive", "raccourci personnel", { on: owner }]
    ]]
  ];
  const live = (p) => !(p[5] && p[5].on) || p[5].on();
  const pagesOf = (s) => s[3].filter(live);
  const nm = (c, x) => x[isFr(c) ? 0 : 1];
  const badge = (n) => (n ? ` <b class="oa-n">${n}</b>` : "");
  const countOf = (s, n) => pagesOf(s).reduce((a, p) => a + (n[p[0]] || 0), 0);

  /* ---------- menu du haut : 5 rubriques, puis les pages de la rubrique ouverte ---------- */
  function nav(c, active, n = {}) {
    const e = c.esc, fr = isFr(c), cur = SECTIONS.find((s) => s[3].some((p) => p[0] === active));
    const chip = (on, href, html, out) => `<a class="chip ${on ? "is-active" : ""}" href="${href}" ${on ? 'aria-current="page"' : ""} ${out ? "data-orga-out" : ""}>${html}</a>`;
    return `<nav class="oa-nav" aria-label="${e(c.t("nav.admin"))}">
      <div class="k-tabs oa-top">${chip(active === "dashboard", "#/admin", `🏠 ${fr ? "Accueil" : "Home"}`)}${SECTIONS.map((s) => chip(s === cur, pagesOf(s)[0][3], `${s[1]} ${e(nm(c, s[2]))}${badge(countOf(s, n))}`)).join("")}</div>
      ${cur ? `<div class="k-tabs oa-sub">${pagesOf(cur).map((p) => chip(p[0] === active, p[3], `${p[1]} ${e(nm(c, p[2]))}${badge(n[p[0]])}`, p[5] && p[5].out)).join("")}</div>` : ""}
    </nav>
    ${active === "etages" ? "" : `<p class="card-meta oa-warn">🔓 ${e(c.t("adm.publicWarn"))}</p>`}`; // « Voisins par étage » n'est pas publique
  }
  // garde l'onglet ouvert visible quand le menu défile (téléphone)
  function watchNav() {
    const root = document.getElementById("adminRoot"); if (!root) return;
    new MutationObserver(() => root.querySelectorAll(".oa-nav .k-tabs:not([data-ok])").forEach((r) => {
      r.dataset.ok = 1; const a = r.querySelector(".is-active"); if (a) r.scrollLeft = a.offsetLeft - r.offsetLeft - 20;
    })).observe(root, { childList: true });
  }

  /* ---------- pages du site ouvertes depuis Organiser : retour et réglages dépliés ---------- */
  const OUT = "leone.orga.out";
  const getOut = () => { try { return sessionStorage.getItem(OUT) || ""; } catch (e) { return ""; } };
  const setOut = (v) => { try { if (v) sessionStorage.setItem(OUT, v); else sessionStorage.removeItem(OUT); } catch (e) { /* ignore */ } };
  let arriving = false;
  document.addEventListener("click", (ev) => {
    const a = ev.target.closest && ev.target.closest("a[href]"); if (!a) return;
    if (dirty && a.getAttribute("href").startsWith("#") && !a.target && !confirm(dirty)) { ev.preventDefault(); ev.stopPropagation(); return; }
    if (a.hasAttribute("data-orga-out")) { setOut(a.getAttribute("href")); arriving = true; }
  }, true);
  /** Page ouverte depuis Organiser ? (js/hubs.js affiche alors « ← Organiser ») */
  function fromOrga() {
    const o = getOut(); if (!o) return false;
    if (location.hash === o || location.hash.startsWith(o + "/")) return true;
    setOut(""); return false;
  }
  function arrive() {
    if (!arriving) return; arriving = false;
    const v = document.querySelector(".view:not([hidden])"), box = v && v.querySelector(".vv-adm"); if (!box) return;
    if (box.tagName === "DETAILS") box.open = true;
    const go = () => box.isConnected && box.scrollIntoView({ block: "start" }); go(); setTimeout(go, 400); // une 2e fois : la page finit de se remplir
  }

  /* ---------- accueil ---------- */
  const norm = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  function boardHTML(c, n) {
    const e = c.esc;
    return `<div class="oa-board" id="oaBoard">${SECTIONS.map((s) => `<section class="panel oa-card"><h2>${s[1]} ${e(nm(c, s[2]))}</h2><ul>${pagesOf(s).map((p) =>
      `<li data-w="${e(norm([p[2].join(" "), s[2].join(" "), p[4]].join(" ")))}"><a href="${p[3]}" ${p[5] && p[5].out ? "data-orga-out" : ""}><span aria-hidden="true">${p[1]}</span> ${e(nm(c, p[2]))}${badge(n[p[0]])}</a></li>`).join("")}</ul></section>`).join("")}</div>`;
  }
  const ago = (c, ms) => { const m = Math.max(0, Math.round(ms / 6e4)), fr = isFr(c), x = m < 60 ? `${m} min` : m < 2880 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} ${fr ? "j" : "d"}`; return m < 1 ? (fr ? "à l'instant" : "just now") : fr ? `il y a ${x}` : `${x} ago`; };
  /** État du hub, d'après ce qu'il envoie déjà au site : [emoji, nom, ok, détail, lien] */
  async function health(c) {
    const fr = isFr(c), t = (a, b) => (fr ? a : b);
    const [reg, pr, net, mus] = await Promise.all([safe(Store.regieStatus(), null), safe(Store.printerStatus(), null), safe(Store.networkStatus(), null), safe(Store.musicState(), null)]);
    let st = {}; try { st = JSON.parse(reg.status) || {}; } catch (e) { /* ancienne régie ou rien */ }
    const age = (iso) => (iso ? Date.now() - new Date(iso) : null), never = t("jamais vu", "never seen");
    const rAge = reg && reg.lastSeen ? new Date(reg.now) - new Date(reg.lastSeen) : null, rOn = rAge != null && rAge < 6e4;
    const pAge = age(pr && pr.seen_at), pOn = pAge != null && pAge < 20 * 6e4, al = pr && Array.isArray(pr.alerts) ? pr.alerts.length : 0;
    const nAge = age(net && net.seenAt), nOn = nAge != null && nAge < 20 * 6e4, nOk = nOn && net.box && net.internet && net.dns;
    const mAge = age(mus && mus.seenAt), mOn = mAge != null && mAge < 2 * 6e4;
    const eve = rOn && st.eve && !st.eve.ok ? (Array.isArray(st.eve.p) ? st.eve.p : []) : [];
    return [
      ["🎬", t("Régie", "Control room"), rOn && !st.alert && !eve.length, !rOn ? (rAge == null ? never : t("arrêtée, vue ", "stopped, seen ") + ago(c, rAge)) : st.alert || (eve.length ? `${st.eve.t || ""} : ${eve.join(", ")}` : t("en marche", "running")), "#/admin/regie"],
      ["📽️", t("Projecteur", "Projector"), rOn && st.adb !== false ? true : null, !rOn ? "?" : st.adb === false ? t("éteint ou injoignable", "off or unreachable") : /awake/i.test(st.screen || "") ? t("allumé", "on") : t("en veille", "asleep"), "#/admin/regie"],
      ["🖨️", t("Imprimante", "Printer"), pOn && !al, !pOn ? (pAge == null ? never : t("sans nouvelles, vue ", "no news, seen ") + ago(c, pAge)) : al ? t(`${al} alerte(s)`, `${al} alert(s)`) : t("connectée", "connected"), "#/printer"],
      ["🌐", "Internet", nOk, !nOn ? (nAge == null ? never : t("sans nouvelles, vu ", "no news, seen ") + ago(c, nAge)) : nOk ? t("tout fonctionne", "all good") : t("problème détecté", "problem detected"), "#/vivre/wifi"],
      ["🎵", t("Musique", "Music"), mOn ? true : null, mOn ? (mus.playing ? t("en lecture", "playing") : t("prête", "ready")) : mAge == null ? never : t("sans nouvelles", "no news"), "#/vivre/musique"]
    ];
  }
  const healthHTML = (c, H) => `<ul class="oa-health">${H.map(([i, n, ok, d, h]) => `<li><a href="${h}"><span aria-hidden="true">${ok ? "🟢" : ok === null ? "⚪" : "🔴"}</span><span>${i} <strong>${c.esc(n)}</strong><small>${c.esc(d)}</small></span></a></li>`).join("")}</ul>`;

  /** Accueil d'Organiser. d = { todo: [[emoji, texte, nombre, lien]], next: html, n: pastilles } (préparé par js/community.js) */
  function renderHome(c, tabs, d) {
    const root = c.$("#adminRoot"), e = c.esc, fr = isFr(c), t = (a, b) => (fr ? a : b), todo = d.todo.filter((x) => x[2]);
    root.innerHTML = `${tabs}
      <div class="oa-head"><div class="field"><label class="sr-only" for="oaQ">${e(t("Chercher un réglage", "Find a setting"))}</label><input type="text" id="oaQ" enterkeyhint="search" placeholder="🔍 ${e(t("Que veux-tu modifier ?", "What do you want to change?"))}" autocomplete="off"></div>
        <a class="btn btn-primary" href="#/admin/planning">🗓️ ${e(t("Planifier un événement", "Plan an event"))}</a><button type="button" class="btn" id="logout">${e(c.t("adm.logout"))}</button></div>
      <p class="empty" id="oaNone" hidden>${e(t("Rien à ce nom. Essaie un autre mot.", "Nothing by that name. Try another word."))}</p>
      <div class="oa-now" id="oaNow">
        <section class="panel"><h2>✅ ${e(c.t("dash.todo"))}</h2>${todo.length ? `<ul class="todo-list">${todo.map(([i, l, x, h]) => `<li><a class="has-todo" href="${h}" ${h === "#/ecran" || h === "#/inventory" ? "data-orga-out" : ""}><span>${i} ${e(l)}</span><strong>${x}</strong></a></li>`).join("")}</ul>` : `<p>${e(t("Rien en attente, tout est à jour 👍", "Nothing waiting, all up to date 👍"))}</p>`}</section>
        <section class="panel"><h2>📅 ${e(c.t("dash.next"))}</h2>${d.next}</section>
        <section class="panel"><h2>🛰️ ${e(t("Le hub en ce moment", "The hub right now"))}</h2><div id="oaHub"><p class="card-meta">…</p></div><a class="link" href="#/admin/hub">${e(t("Tous les liens du hub", "All hub links"))} →</a></section>
      </div>
      ${boardHTML(c, d.n)}`;
    health(c).then((H) => { const b = c.$("#oaHub"); if (b) b.innerHTML = healthHTML(c, H); });
    c.$("#logout").onclick = async () => { await Store.logout(); window.dispatchEvent(new HashChangeEvent("hashchange")); };
    c.$("#oaQ").oninput = (ev) => {
      const w = norm(ev.target.value).split(/\s+/).filter(Boolean); let any = false;
      c.$$("#oaBoard .oa-card").forEach((s) => { let k = 0; s.querySelectorAll("li").forEach((l) => { const ok = w.every((x) => l.dataset.w.includes(x)); l.hidden = !ok; if (ok) k++; }); s.hidden = !k; if (k) any = true; });
      c.$("#oaNow").hidden = w.length > 0; c.$("#oaNone").hidden = any;
    };
  }

  /* ---------- éditeur de listes ---------- */
  let dirty = ""; // texte de la question posée si on quitte sans enregistrer
  window.addEventListener("beforeunload", (e) => { if (dirty) e.preventDefault(); });
  const HTTPS = /^https:\/\/[^\s<>"]+$/, HTTP = /^https?:\/\/[^\s<>"]+$/, SHARE = /^(\\\\|smb:\/\/)[^\s<>"]+$/; // SHARE : dossier partagé, à copier seulement
  const EMO = { t: ["Emoji", "Emoji"], max: 8, cls: "oa-emo" }, link = (max = 300) => ({ t: ["Lien (https)", "Link (https)"], type: "url", max });
  const NETS = [["", ["Partout", "Anywhere"]], ["wifi", ["Wi-Fi de la résidence", "Residence Wi-Fi"]], ["ts", ["Tailscale", "Tailscale"]]];
  const cityPart = (part, fields, min) => ({
    tab: "ville", see: "#/ville", fields, max: 40,
    load: async () => { const s = await Store.getSetting("ville", null); return part === "adresses" ? (s && Array.isArray(s.adresses) && s.adresses.length ? s.adresses : LEONE_QUARTIER.ADR) : (s && s.lieux ? s : LEONE_VILLE.DEF)[part] || []; },
    save: async (rows) => { const s = await Store.getSetting("ville", null), v = s && s.lieux ? { ...s } : { ...LEONE_VILLE.DEF }; v[part] = rows; await Store.saveSetting("ville", v); }, min
  });
  const setting = (key, def) => ({ load: async () => (await Store.getSetting(key, null)) || def(), save: (rows) => Store.saveSetting(key, rows) });
  const SPOT = [EMO, { t: ["Nom", "Name"], max: 60, need: true }, { t: ["Détail", "Detail"], max: 200 }, link()];
  // Une liste = des fiches ; une fiche = un tableau de textes, dans l'ordre des champs
  const LISTS = {
    places: { tab: "places", see: "#/vivre/plan", title: ["🗺️ Salles et locaux", "🗺️ Rooms and spaces"], hint: ["Une fiche sans détail reste cachée aux résidents. N'écris jamais un code d'accès.", "An entry without details stays hidden from residents. Never write an access code."], max: 40, blank: "📍",
      ...setting("places", () => LEONE_VIVRE.DEF_PLACES), fields: [EMO, { t: ["Nom", "Name"], max: 60, need: true }, { t: ["Où, comment (français)", "Where, how (French)"], max: 200, type: "area" }, { t: ["Où, comment (anglais)", "Where, how (English)"], max: 200, type: "area" }] },
    contacts: { tab: "contacts", see: "#/vivre/urgences", title: ["📞 Contacts de la résidence", "📞 Residence contacts"], hint: ["Affichés dans la page Urgences, visible par tous. Jamais un numéro de logement.", "Shown on the Emergencies page, visible to everyone. Never a flat number."], max: 40, blank: "📞",
      ...setting("contacts", () => []), fields: [EMO, { t: ["Nom", "Name"], max: 60, need: true }, { t: ["Numéro ou lien https", "Number or https link"], max: 200 }, { t: ["Note", "Note"], max: 200 }] },
    adresses: { ...cityPart("adresses", [EMO, { t: ["Nom", "Name"], max: 60, need: true }, { t: ["Nom en anglais", "Name in English"], max: 60 }, { t: ["Adresse", "Address"], max: 120 }, { t: ["Prix et infos (français)", "Price and info (French)"], max: 240, type: "area" }, { t: ["Prix et infos (anglais)", "Price and info (English)"], max: 240, type: "area" },
      { t: ["Date de la page source", "Date of the source page"], type: "date" }, { t: ["Contrôlé le", "Checked on"], type: "date" }, { ...link(), t: ["Lien de la source (https)", "Source link (https)"] }, { t: ["Latitude (pour la carte)", "Latitude (for the map)"], type: "num", max: 12 }, { t: ["Longitude", "Longitude"], type: "num", max: 12 }], 1), title: ["📍 Bonnes adresses", "📍 Good places"], hint: ["Mets « Contrôlé le » à jour quand tu vérifies un prix : après un an, le site affiche « Prix à confirmer ».", "Update “Checked on” when you check a price: after a year the site shows “Price to be confirmed”."], blank: "📍" },
    lieux: { ...cityPart("lieux", SPOT), title: ["🏙️ À voir à Saint-Ouen", "🏙️ Things to see"], blank: "📍" },
    plans: { ...cityPart("plans", SPOT), title: ["🎓 Liens utiles aux étudiants", "🎓 Useful student links"], blank: "🎓" },
    demarches: { tab: "demarches", see: "#/bienvenue", title: ["📑 Démarches en France", "📑 Paperwork in France"], hint: ["Affichées dans la page Bienvenue. Vérifie toujours sur la page officielle avant de changer un montant ou un délai.", "Shown on the Welcome page. Always check the official page before changing an amount or a deadline."], max: 30, blank: "📄", min: 1,
      load: async () => { await LEONE_DEMARCHES.load(true); return LEONE_DEMARCHES.rows(); }, save: async (rows) => { await Store.saveSetting("demarches", rows); await LEONE_DEMARCHES.load(true); },
      fields: [EMO, { t: ["Titre", "Title"], max: 80, need: true }, { t: ["Titre en anglais", "Title in English"], max: 80 }, { t: ["Pour qui", "For whom"], type: "select", opt: [["fr ue ext", ["Tout le monde", "Everyone"]], ["ue ext", ["Toutes les nationalités sauf française", "All but French nationals"]], ["ext", ["Hors Union européenne", "Outside the EU"]], ["ue", ["Union européenne", "European Union"]], ["fr", ["Nationalité française", "French nationals"]]] },
        { t: ["Quand (français)", "When (French)"], max: 80 }, { t: ["Quand (anglais)", "When (English)"], max: 80 }, { t: ["Étapes en français, une par ligne", "Steps in French, one per line"], type: "area", max: 2000, rows: 6 }, { t: ["Étapes en anglais, dans le même ordre", "Steps in English, same order"], type: "area", max: 2000, rows: 6 },
        { t: ["Texte du bouton", "Button text"], max: 40 }, { t: ["Texte du bouton en anglais", "Button text in English"], max: 40 }, { ...link(), t: ["Lien du bouton (https)", "Button link (https)"] }, { t: ["Sources, une par ligne : nom | lien https | AAAA-MM-JJ", "Sources, one per line: name | https link | YYYY-MM-DD"], type: "area", max: 1200 }, { t: ["Contrôlé le", "Checked on"], type: "date" }] },
    ludo: { tab: "ludo", see: "#/ligue/ludo", title: ["🎲 Ludothèque", "🎲 Game library"], hint: ["Le plus simple : ouvre un jeu dans « Règles de jeux » et touche « On l'a à la résidence ». Sinon, ajoute-le ici.", "Easiest: open a game in “Game rules” and tap “We have it at the residence”. Otherwise, add it here."], max: 200, blank: "🎲",
      ...setting("ludo", () => []), fields: [EMO, { t: ["Nom du jeu", "Game name"], max: 60, need: true }, { t: ["Joueurs (ex. 2-6)", "Players (e.g. 2-6)"], max: 20 }, { t: ["Durée", "Length"], max: 20 }, { t: ["Où il est rangé", "Where it's kept"], max: 60 }] },
    hub: { tab: "hub", see: "#/admin/hub", title: ["🛰️ Liens du hub", "🛰️ Hub links"], hint: ["Visibles par les organisateurs seulement. N'écris ici ni mot de passe, ni code, ni clé.", "Only organisers can see these. Never write a password, code or key here."], max: 40, blank: "🔗", sql: true, key: "hub_links",
      load: async () => (await Store.hubLinks()) || [], save: (rows) => Store.saveSetting("hub_links", rows),
      fields: [EMO, { t: ["Nom", "Name"], max: 60, need: true }, { t: ["Adresse web ou dossier partagé", "Web address or shared folder"], type: "text", http: true, need: true, max: 300 }, { t: ["À quoi ça sert", "What it's for"], max: 200 }, { t: ["Marche depuis", "Works from"], type: "select", opt: NETS }] },
    prive: { tab: "prive", see: "#/admin/prive", title: ["🔒 Mes liens privés", "🔒 My private links"], hint: ["Seul ton compte peut les lire. N'écris ici ni mot de passe, ni code, ni clé.", "Only your account can read them. Never write a password, code or key here."], max: 40, blank: "🔗", on: owner,
      ready: async () => (await Store.myLinks()) !== null, load: async () => (await Store.myLinks()) || [], save: (rows) => Store.saveMyLinks(rows) }
  };
  LISTS.prive.fields = LISTS.hub.fields;
  const CITY = ["adresses", "lieux", "plans"];

  async function renderList(c, tabsFor, id) {
    const L = LISTS[id]; if (!L || (L.on && !L.on())) { location.replace("#/admin"); return; }
    const root = c.$("#adminRoot"), e = c.esc, fr = isFr(c), t = (a, b) => (fr ? a : b), k = fr ? 0 : 1;
    const tabs = await tabsFor(L.tab), ready = L.ready ? await L.ready() : !L.sql || (await Store.hasSetting(L.key));
    const textOf = (r) => L.fields.map((f, j) => (f.type === "url" || f.http || f.type === "num" || f.type === "date" || f.type === "select" ? "" : r[j])).join(" ");
    let rows = (await L.load()).map((r) => L.fields.map((_, i) => String(r[i] == null || r[i] === 0 ? "" : r[i])).concat(r.slice(L.fields.length)));
    const seen = new Set(rows.map(textOf)); // l'alerte « donnée sensible » ne regarde que ce qui a changé
    const mark = (on) => { dirty = on ? t("Tes changements ne sont pas enregistrés. Quitter quand même ?", "Your changes aren't saved. Leave anyway?") : ""; const s = c.$("#oaSt"); if (s) s.textContent = on ? t("Pas encore enregistré", "Not saved yet") : ""; };
    const input = (f, i, v) => {
      const at = `data-f="${i}" aria-label="${e(f.t[k])}"`, mx = f.max ? `maxlength="${f.max}"` : "";
      return `<label class="field ${f.cls || ""} ${f.type === "area" ? "oa-wide" : ""}"><span>${e(f.t[k])}</span>${f.type === "area" ? `<textarea ${at} ${mx} rows="${f.rows || 2}">${e(v)}</textarea>`
        : f.type === "select" ? `<select ${at}>${f.opt.map(([x, l]) => `<option value="${x}" ${x === v ? "selected" : ""}>${e(l[k])}</option>`).join("")}</select>`
          : `<input type="${f.type === "date" ? "date" : f.type === "url" ? "url" : "text"}" ${f.type === "num" ? 'inputmode="decimal"' : ""} ${at} ${mx} value="${e(v)}">`}</label>`;
    };
    const card = (r, i, open) => `<details class="oa-row" data-i="${i}" ${open ? "open" : ""}><summary><span aria-hidden="true">${e(r[0])}</span> <span class="oa-nm">${e(r[1] || t("Nouvelle fiche", "New entry"))}</span></summary>
      <div class="oa-f">${L.fields.map((f, j) => input(f, j, r[j])).join("")}</div>
      <div class="btn-row"><button type="button" class="btn btn-sm" data-mv="-1" ${i ? "" : "disabled"}>↑ ${e(t("Monter", "Up"))}</button><button type="button" class="btn btn-sm" data-mv="1" ${i < rows.length - 1 ? "" : "disabled"}>↓ ${e(t("Descendre", "Down"))}</button><button type="button" class="btn btn-sm btn-danger" data-rm>${e(t("Retirer", "Remove"))}</button></div></details>`;
    const draw = (open) => { c.$("#oaRows").innerHTML = rows.length ? rows.map((r, i) => card(r, i, i === open)).join("") : `<p class="empty">${e(t("La liste est vide.", "The list is empty."))}</p>`; };
    mark(false);
    root.innerHTML = `${tabs}
      ${CITY.includes(id) ? `<div class="filters">${CITY.map((x) => `<a class="chip ${x === id ? "is-active" : ""}" href="#/admin/liste/${x}" ${x === id ? 'aria-current="page"' : ""}>${e(LISTS[x].title[k])}</a>`).join("")}</div>` : ""}
      <section class="panel"><div class="admin-bar"><h2>${e(L.title[k])}</h2><a class="btn btn-sm" href="${L.see}" ${L.see.startsWith("#/admin") ? "" : "data-orga-out"}>${e(c.t("adm.view"))}</a></div>
        ${L.hint ? `<p class="card-meta">${e(L.hint[k])}</p>` : ""}
        ${ready ? "" : `<p class="notice">⚙️ ${e(t("Pour enregistrer cette liste, il faut d'abord relancer supabase.sql dans Supabase.", "To save this list, supabase.sql must first be run again in Supabase."))}</p>`}
        <div id="oaRows"></div>
        <div class="oa-save"><button type="button" class="btn" id="oaAdd">＋ ${e(t("Ajouter", "Add"))}</button><button type="button" class="btn btn-primary" id="oaSave" ${ready ? "" : "disabled"}>${e(t("Enregistrer", "Save"))}</button><span id="oaSt" role="status"></span></div></section>`;
    draw(-1);
    const box = c.$("#oaRows"), at = (x) => Number(x.closest(".oa-row").dataset.i);
    box.oninput = (ev) => {
      const f = ev.target.closest("[data-f]"); if (!f) return;
      const i = at(f), j = Number(f.dataset.f); rows[i][j] = f.value; mark(true);
      if (j < 2) { const s = f.closest(".oa-row").querySelector("summary"); s.children[0].textContent = rows[i][0]; s.children[1].textContent = rows[i][1] || t("Nouvelle fiche", "New entry"); }
    };
    box.onclick = (ev) => {
      const mv = ev.target.closest("[data-mv]"), rm = ev.target.closest("[data-rm]"); if (!mv && !rm) return;
      const i = at(ev.target);
      if (rm) { rows.splice(i, 1); draw(-1); } else { const j = i + Number(mv.dataset.mv); [rows[i], rows[j]] = [rows[j], rows[i]]; draw(j); const b = c.$(`.oa-row[data-i="${j}"] [data-mv="${mv.dataset.mv}"]`); if (b && !b.disabled) b.focus(); }
      mark(true);
    };
    c.$("#oaAdd").onclick = () => {
      if (rows.length >= L.max) { c.toast(t(`${L.max} fiches au maximum.`, `${L.max} entries at most.`)); return; }
      rows.push(L.fields.map((f, i) => (i ? (f.type === "select" ? f.opt[0][0] : "") : L.blank))); draw(rows.length - 1); mark(true);
      const f = c.$(`.oa-row[data-i="${rows.length - 1}"] [data-f="1"]`); if (f) f.focus();
    };
    c.$("#oaSave").onclick = async () => {
      const stop = (i, j, msg) => { draw(i); const x = c.$(`.oa-row[data-i="${i}"] [data-f="${j}"]`); if (x) x.focus(); c.toast(msg); };
      const out = [];
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i].slice();
        for (let j = 0; j < L.fields.length; j++) {
          const f = L.fields[j]; let v = String(r[j] || "").trim().slice(0, f.max || 40);
          if (f.need && !v) return stop(i, j, `${f.t[k]} : ${t("à remplir.", "please fill in.")}`);
          if ((f.type === "url" || f.http) && v && !(f.http ? HTTP.test(v) || SHARE.test(v) : HTTPS.test(v))) return stop(i, j, f.http ? t("L'adresse doit commencer par http://, https://, smb:// ou \\\\.", "The address must start with http://, https://, smb:// or \\\\.") : t("Le lien doit commencer par https://.", "The link must start with https://."));
          if (f.type === "num") { v = v ? Number(v.replace(",", ".")) : 0; if (!isFinite(v) || Math.abs(v) > 180) return stop(i, j, `${f.t[k]} : ${t("nombre attendu.", "a number is expected.")}`); }
          r[j] = v;
        }
        out.push(r);
      }
      if (L.min && out.length < L.min) { c.toast(t("Garde au moins une fiche.", "Keep at least one entry.")); return; }
      if (id !== "hub" && id !== "prive" && !c.sensitiveOk(out.map(textOf).filter((x) => !seen.has(x)).join("\n"))) return;
      const b = c.$("#oaSave"); b.disabled = true;
      try { await L.save(out); mark(false); c.toast(t("Enregistré ✓", "Saved ✓")); await renderList(c, tabsFor, id); } catch (err) { b.disabled = false; c.toast(c.errMsg(err)); }
    };
  }

  /* ---------- 🛰️ hub ---------- */
  const CMDS = [["leone etat", "Services, réseau et adresse", "Services, network and address"], ["leone verifier", "Teste le site, le projecteur et l'imprimante", "Tests the site, projector and printer"], ["leone journal regie", "Messages de la régie en direct", "Live messages from the control room"], ["leone sauvegarde", "Sauvegarde le site maintenant", "Backs up the site now"], ["leone mettre-a-jour", "Installe la dernière version (jamais pendant un film)", "Installs the latest version (never during a film)"]];
  /** Une carte de lien : [emoji, nom, adresse, à quoi ça sert, réseau]. Un dossier partagé se copie, il ne s'ouvre pas depuis le navigateur. */
  function linkCard(c, r) {
    const e = c.esc, fr = isFr(c), k = fr ? 0 : 1, web = !SHARE.test(r[2]), net = (NETS.find((n) => n[0] && n[0] === r[4]) || [])[1];
    const txt = `<span class="hub-ico" aria-hidden="true">${e(r[0])}</span><span class="hub-txt"><strong>${e(r[1])}${web ? " ↗" : ""}</strong>${r[3] ? `<small>${e(r[3])}</small>` : ""}<code>${e(r[2].replace(/^https?:\/\//, ""))}</code>${net ? `<small>📶 ${e(net[k])}</small>` : ""}</span>`;
    return `<div class="oa-link">${web ? `<a href="${e(r[2])}" target="_blank" rel="noopener noreferrer">${txt}</a>` : `<div class="oa-share">${txt}</div>`}
          <button type="button" class="btn btn-sm" data-cp="${e(r[2])}" aria-label="${e(fr ? "Copier le lien" : "Copy link")} : ${e(r[1])}">📋</button></div>`;
  }
  /** Adresses publiques du site et de ses services (rien de privé ici) */
  function tools(c) {
    const t = (a, b) => (isFr(c) ? a : b), at = (f) => new URL(f, location.href.split("#")[0]).href;
    const db = ((window.LEONE_CONFIG || {}).supabaseUrl || "").match(/^https:\/\/([a-z0-9]+)\.supabase\.co/);
    return [
      ["📺", t("Écran TV", "TV screen"), at("tv.html"), t("Le carrousel de la salle commune", "The common room carousel")],
      ["🍿", t("Écran du cinéma", "Cinema screen"), at("cinema.html"), t("L'avant-séance sur le projecteur", "The pre-show on the projector")],
      ["🐙", "GitHub", "https://github.com/JK-ASFC/portfolio", t("Le code du site et les PR à fusionner", "The site's code and PRs to merge")],
      ["🗄️", "Supabase", "https://supabase.com/dashboard" + (db ? `/project/${db[1]}` : ""), t("La base de données", "The database")],
      ["🔑", "Tailscale", "https://login.tailscale.com/admin/machines", t("Les appareils connectés à distance", "Devices connected remotely")]
    ];
  }
  /** Liste de liens, ou la raison pour laquelle elle est vide (rows = null : base pas à jour) */
  function linkGrid(c, rows) {
    const e = c.esc, t = (a, b) => (isFr(c) ? a : b);
    return rows && rows.length ? `<div class="hub-grid oa-links">${rows.filter((r) => HTTP.test(r[2] || "") || SHARE.test(r[2] || "")).map((r) => linkCard(c, r)).join("")}</div>`
      : `<p class="empty">${e(rows ? t("Aucun lien pour l'instant. Ajoute-les avec « Modifier les liens ».", "No links yet. Add them with “Edit links”.") : t("Pour activer les liens, il faut relancer supabase.sql dans Supabase.", "To turn links on, supabase.sql must be run again in Supabase."))}</p>`;
  }
  const copyOn = (c, root) => { root.onclick = async (ev) => { const b = ev.target.closest("[data-cp]"); if (!b) return; try { await navigator.clipboard.writeText(b.dataset.cp); c.toast(isFr(c) ? "Copié ✓" : "Copied ✓"); } catch (x) { c.toast(b.dataset.cp); } }; };

  /* ---------- 🔒 liens privés du propriétaire ---------- */
  async function renderPrive(c, tabs) {
    if (!owner()) { location.replace("#/admin"); return; }
    const root = c.$("#adminRoot"), e = c.esc, t = (a, b) => (isFr(c) ? a : b), rows = await Store.myLinks();
    root.innerHTML = `${tabs}
      <section class="panel"><div class="admin-bar"><h2>🔒 ${e(t("Mes liens privés", "My private links"))}</h2><a class="btn btn-sm" href="#/admin/liste/prive">✏️ ${e(t("Modifier les liens", "Edit links"))}</a></div>
        <p class="card-meta">${e(t("Seul ton compte peut les lire : ni les autres organisateurs, ni les visiteurs.", "Only your account can read them: not other organisers, not visitors."))}</p>
        ${linkGrid(c, rows)}</section>`;
    copyOn(c, root);
  }

  async function renderHub(c, tabs) {
    const root = c.$("#adminRoot"), e = c.esc, fr = isFr(c), t = (a, b) => (fr ? a : b), k = fr ? 0 : 1;
    const rows = await safe(Store.hubLinks(), null);
    root.innerHTML = `${tabs}
      <section class="panel"><div class="admin-bar"><h2>🔗 ${e(t("Liens du hub", "Hub links"))}</h2><a class="btn btn-sm" href="#/admin/liste/hub">✏️ ${e(t("Modifier les liens", "Edit links"))}</a></div>
        ${linkGrid(c, rows)}</section>
      <section class="panel"><h2>🌐 ${e(t("Le site et ses outils", "The site and its tools"))}</h2><div class="hub-grid oa-links">${tools(c).map((r) => linkCard(c, r)).join("")}</div></section>
      <section class="panel"><h2>🩺 ${e(t("État du hub", "Hub status"))}</h2><div id="oaHub"><p class="card-meta">…</p></div></section>
      <section class="panel"><h2>⌨️ ${e(t("Commandes utiles", "Useful commands"))}</h2><p class="card-meta">${e(t("À taper dans un terminal, une fois connecté au hub.", "Type these in a terminal once connected to the hub."))}</p>
        <ul class="vv-list">${CMDS.map((x) => `<li><span aria-hidden="true">›</span><div><code>${x[0]}</code><p>${e(x[k + 1])}</p></div><button type="button" class="btn btn-sm" data-cp="${x[0]}" aria-label="${e(t("Copier", "Copy"))} ${x[0]}">📋</button></li>`).join("")}</ul></section>`;
    copyOn(c, root);
    const H = await health(c), b = c.$("#oaHub"); if (b) b.innerHTML = healthHTML(c, H);
  }

  /* ---------- ⚙️ Réglages du site ---------- */
  function renderSite(c, tabs) {
    const e = c.esc, fr = isFr(c), t = (a, b) => (fr ? a : b), cfg = window.LEONE_CONFIG, root = c.$("#adminRoot");
    const F = [
      ["whatsappUrl", t("💬 Groupe WhatsApp", "💬 WhatsApp group"), "https://chat.whatsapp.com/…"],
      ["instagramGroupUrl", t("📷 Groupe Instagram", "📷 Instagram group"), "https://ig.me/j/…"],
      ["laundryUrl", t("🧺 Laverie (WASHiN)", "🧺 Laundry (WASHiN)"), "https://washin.app/…"],
      ["creatorInstagram", t("✍️ Instagram du créateur, en bas de page", "✍️ Creator's Instagram, in the footer"), t("pseudo sans @", "username without @")],
      ["publisherName", t("⚖️ Éditeur du site (mentions légales)", "⚖️ Site publisher (legal notice)"), t("Vide = « Un résident »", "Empty = “A resident”")],
      ["contactEmail", t("📧 Email de contact (confidentialité)", "📧 Contact email (privacy)"), t("Vide = contact par Instagram", "Empty = contact through Instagram")]
    ];
    root.innerHTML = `${tabs}<form class="panel form" id="orgSite" novalidate><h2>⚙️ ${e(t("Réglages du site", "Site settings"))}</h2>
      <p class="card-meta">${e(t("Tout ce qui est écrit ici est visible par tous. Un champ vide cache le bouton correspondant.", "Everything here is visible to everyone. An empty field hides the matching button."))}</p>
      ${F.map(([k, l, ph]) => `<div class="field"><label for="os_${k}">${e(l)}</label><input type="text" id="os_${k}" name="${k}" maxlength="300" placeholder="${e(ph)}" value="${e(cfg[k] || "")}"></div>`).join("")}
      <label class="check"><input type="checkbox" name="secretSanta" ${cfg.secretSanta ? "checked" : ""}> <span>🎅 ${e(t("Activer le Secret Santa (novembre et décembre)", "Turn on Secret Santa (November and December)"))}</span></label>
      <div class="btn-row"><button class="btn btn-primary" type="submit">${e(t("Enregistrer", "Save"))}</button></div></form>`;
    const form = c.$("#orgSite");
    form.onsubmit = async (ev) => {
      ev.preventDefault();
      const d = Object.fromEntries(F.map(([k]) => [k, form[k].value.trim()])), bad = F.find(([k]) => !Store.siteOk(k, d[k]));
      if (bad) { c.toast(t("À corriger : ", "Please fix: ") + bad[1]); form[bad[0]].focus(); return; }
      d.secretSanta = form.secretSanta.checked;
      const b = form.querySelector("[type=submit]"); b.disabled = true;
      try { await Store.saveSite(d); c.toast(t("Enregistré ✓", "Saved ✓")); location.reload(); } catch (x) { c.toast(c.errMsg(x)); b.disabled = false; }
    };
  }
  watchNav();
  /** Lien « modifier » posé dans les pages publiques, pour les organisateurs. */
  const editLink = (c, id) => `<p class="btn-row"><a class="btn btn-sm" href="#/admin/liste/${id}">✏️ ${c.esc(isFr(c) ? "Modifier dans Organiser" : "Edit in Organiser")}</a></p>`;
  window.LEONE_ORGA = { nav, renderHome, renderList, renderHub, renderSite, renderPrive, fromOrga, arrive, editLink };
})();
