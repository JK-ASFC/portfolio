/* LEONE — 🗂️ Rangement de l'onglet Organiser : rubriques (SECTIONS), page « Hub & liens » et page « Réglages du site ».
   Pour ajouter une page : une ligne dans SECTIONS. Le menu et la vue d'ensemble se mettent à jour tout seuls. */
(function () {
  "use strict";
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const santaOn = () => (window.LEONE_CONFIG || {}).secretSanta === true, owner = () => Store.isOwner;
  // rubrique : [id, emoji, [FR, EN], pages] · page : [clé, lien, emoji, clé de texte ou [FR, EN], description FR, EN, condition]
  // Les pages hors de #/admin portent leur propre bloc « organisateurs », ouvert tout seul quand on arrive d'ici (js/app.js).
  const SECTIONS = [
    ["home", "🏠", ["Accueil", "Overview"], [
      ["dashboard", "#/admin", "🏠", ["Vue d'ensemble", "Overview"], "À traiter et tout ce qui se modifie", "To do, and everything you can edit"],
      ["stats", "#/admin/stats", "📊", ["Chiffres", "Figures"], "Participation, cagnotte, visites", "Attendance, kitty, visits"]
    ]],
    ["life", "📅", ["Événements", "Events"], [
      ["events", "#/admin/events", "📅", "adm.tabEvents", "Créer, modifier, voir les réponses", "Create, edit, see replies"],
      ["proposals", "#/admin/proposals", "💡", "adm.tabProposals", "Répondre aux idées des résidents", "Reply to residents' ideas"],
      ["polls", "#/admin/polls", "🗳️", "adm.tabPolls", "Créer et fermer un sondage", "Create and close a poll"],
      ["photos", "#/admin/photos", "📸", "adm.tabPhotos", "Valider ou ajouter des photos", "Approve or add photos"]
    ]],
    ["place", "🏡", ["Résidence", "Residence"], [
      ["infos", "#/admin/infos", "📢", "adm.tabInfos", "Annonces et alerte urgente", "News and urgent alert"],
      ["guide", "#/admin/guide", "📖", "adm.tabGuide", "Les articles du mode d'emploi", "User guide articles"],
      ["ads", "#/admin/ads", "🤝", "adm.tabAds", "Retirer une petite annonce", "Remove a classified"],
      ["places", "#/vivre/plan", "📍", ["Salles et locaux", "Rooms and spaces"], "La liste « Où est quoi ? »", "The “Where is what?” list"],
      ["contacts", "#/vivre/urgences", "🆘", ["Contacts utiles", "Useful contacts"], "Les contacts de la page Urgences", "Contacts on the Emergencies page"],
      ["ville", "#/ville", "🏙️", "nav.ville", "Lieux, adresses et bons plans", "Places, addresses and deals"],
      ["place", "#/admin/place", "🌤️", ["Météo & transports", "Weather & transport"], "La ville et les lignes affichées", "The city and lines shown"]
    ]],
    ["stock", "🪙", ["Argent & matériel", "Money & equipment"], [
      ["pot", "#/admin/pot", "🪙", "adm.tabPot", "Dépenses, tickets, lien de la cagnotte", "Expenses, receipts, kitty link"],
      ["inventory", "#/inventory", "📦", "adm.tabInventory", "Le matériel commun et les quantités", "Shared equipment and quantities"],
      ["ludo", "#/ligue/ludo", "📚", ["Ludothèque", "Game library"], "Les jeux de société à emprunter", "Board games to borrow"]
    ]],
    ["games", "🎮", ["Jeux", "Games"], [
      ["bets", "#/admin/paris", "🎯", ["Paris & pronos", "Bets"], "Loup Garou, sport, résidence", "Werewolf, sport, residence"],
      ["quiz", "#/admin/quiz", "🧠", ["Quiz & défi", "Quiz & challenge"], "Quiz en direct, défi de la semaine, mode soirée", "Live quiz, weekly challenge, party mode"],
      ["tournois", "#/admin/tournois", "🥊", ["Tournois", "Tournaments"], "Inscriptions, tableau, scores", "Sign-up, bracket, scores"],
      ["concours", "#/concours", "🥔", ["Concours", "Contests"], "Dégustations et votes du jury", "Tastings and votes"],
      ["etages", "#/terrain/etages", "🏢", ["Coupe des étages", "Floors cup"], "Équipes et points", "Teams and points"],
      ["escape", "#/terrain/escape", "🔐", ["Escape game", "Escape game"], "Installer ou arrêter la partie", "Set up or end the game"],
      ["hunt", "#/chasse", "🗺️", ["Chasse au trésor", "Treasure hunt"], "Indices, QR codes, récompense", "Clues, QR codes, prize"],
      ["santa", "#/admin/santa", "🎅", ["Secret Santa", "Secret Santa"], "Inscriptions et tirage", "Sign-up and draw", santaOn]
    ]],
    ["cinema", "🎬", ["Cinéma & son", "Cinema & sound"], [
      ["cinema", "#/admin/cinema", "🍿", ["Séances & avant-séance", "Screenings & pre-show"], "Programmer un film, bandes-annonces", "Schedule a film, trailers"],
      ["regie", "#/admin/regie", "🛰️", ["Régie", "Control room"], "Télécommande et état du projecteur", "Projector remote and status"],
      ["musique", "#/vivre/musique", "🎵", ["Musique", "Music"], "La musique de la salle commune", "Common room music"],
      ["ecran", "#/ecran", "📺", ["Écran TV", "TV screen"], "Télécommande et dessins à valider", "Remote and drawings to approve"]
    ]],
    ["site", "⚙️", ["Hub & réglages", "Hub & settings"], [
      ["hub", "#/admin/hub", "🔗", ["Hub & liens utiles", "Hub & useful links"], "Toutes les adresses et commandes du hub", "All the hub's addresses and commands"],
      ["printer", "#/admin/printer", "🖨️", ["Imprimante", "Printer"], "Adresse, scan, clé du hub", "Address, scanning, hub key"],
      ["notifs", "#/admin/notifs", "🔔", ["Notifications", "Notifications"], "Envoyer un message, envois automatiques", "Send a message, automatic ones"],
      ["reglages", "#/admin/reglages", "⚙️", ["Réglages du site", "Site settings"], "WhatsApp, Instagram, laverie, contact", "WhatsApp, Instagram, laundry, contact"],
      ["team", "#/admin/team", "👥", ["Équipe", "Team"], "Comptes, journal, sauvegarde", "Accounts, log, backup", owner],
      ["passation", "#/admin/passation", "🧭", ["Passation", "Handover"], "Tutoriel et dossier à transmettre", "Tutorial and handover file"]
    ]]
  ];
  const name = (c, k) => (Array.isArray(k) ? k[isFr(c) ? 0 : 1] : c.t(k));
  const pagesOf = (s) => s[3].filter((p) => !p[6] || p[6]());

  /** Menu : une ligne de rubriques, puis les pages de la rubrique ouverte. badges = { clé de page: nombre à traiter } */
  function nav(c, active, badges) {
    const e = c.esc, cur = SECTIONS.find((s) => s[3].some((p) => p[0] === active)) || SECTIONS[0];
    const chip = (href, label, on, here, n) => `<a class="chip ${on ? "is-active" : ""}" href="${href}" ${on ? `aria-current="${here}"` : ""}>${e(label)}${n ? ` <span class="org-n">${n}</span>` : ""}</a>`;
    return `<nav class="org-nav" aria-label="${e(c.t("nav.admin"))}">
      <div class="org-secs">${SECTIONS.map((s) => chip(pagesOf(s)[0][1], `${s[1]} ${name(c, s[2])}`, s === cur, "true", pagesOf(s).reduce((n, p) => n + (badges[p[0]] || 0), 0))).join("")}</div>
      <div class="org-pages">${pagesOf(cur).map((p) => chip(p[1], `${p[2]} ${name(c, p[3])}`, p[0] === active, "page", badges[p[0]])).join("")}
        <button class="btn btn-sm org-out" type="button" id="logout">${e(c.t("adm.logout"))}</button></div>
    </nav>`;
  }
  /** Vue d'ensemble : toutes les pages modifiables, rangées par rubrique. */
  function map(c) {
    const e = c.esc, fr = isFr(c);
    return SECTIONS.slice(1).map((s) => `<section class="hub-group"><h2>${s[1]} ${e(name(c, s[2]))}</h2><div class="hub-grid is-icons">${pagesOf(s).map((p) =>
      `<a class="hub-tile" href="${p[1]}"><span class="hub-ico" aria-hidden="true">${p[2]}</span><span class="hub-txt"><strong>${e(name(c, p[3]))}</strong><small>${e(p[fr ? 4 : 5])}</small></span></a>`).join("")}</div></section>`).join("");
  }

  /* ---------- 🔗 Hub & liens utiles ---------- */
  // Adresses locales seulement : elles ne s'ouvrent que depuis le Wi-Fi de la résidence ou le Tailscale de l'organisateur.
  async function renderHub(c, tabs) {
    const e = c.esc, fr = isFr(c), t = (a, b) => (fr ? a : b), P = await Store.printerGet().catch(() => ({}));
    let host = "192.168.1.71"; try { host = new URL(P.hubUrl).hostname || host; } catch (x) { /* adresse par défaut */ }
    const lan = `http://${host}`, ts = "http://leone-hub", ip = P.ip || "192.168.1.115";
    const db = (Store.supabaseInfo() || { url: "" }).url.match(/^https:\/\/([a-z0-9]+)\.supabase\.co/);
    // [emoji, nom, description, adresse à ouvrir, ou texte à copier]
    const G = [
      [t("🏡 Depuis le Wi-Fi de la résidence", "🏡 From the residence Wi-Fi"), t(`Le hub est à l'adresse ${host}. Elle se change dans Hub & réglages → Imprimante.`, `The hub's address is ${host}. Change it in Hub & settings → Printer.`), [
        ["🎞️", "Jellyfin", t("Films, vidéos et photos de la résidence", "The residence's films, videos and photos"), lan + ":8096"],
        ["📠", t("Page de scan", "Scan page"), t("Scanner et état de l'imprimante", "Scan, and printer status"), lan + ":8080"],
        ["🎉", t("Soirée : écran", "Party: screen"), t("À ouvrir sur le projecteur", "Open it on the projector"), lan + ":8085/ecran"],
        ["🎤", t("Soirée : animateur", "Party: host"), t("Blind test, quiz, karaoké (code animateur demandé)", "Music quiz, trivia, karaoke (host code required)"), lan + ":8085/anim"],
        ["📁", t("Dossier partagé (Windows)", "Shared folder (Windows)"), t("À coller dans l'Explorateur, lecture seule", "Paste it into Explorer, read-only"), "", `\\\\${host}\\medias`],
        ["🍎", t("Dossier partagé (Mac)", "Shared folder (Mac)"), t("Finder → Aller → Se connecter au serveur", "Finder → Go → Connect to Server"), "", `smb://${host}/medias`],
        ["📡", t("Médias sur les TV (DLNA)", "Media on TVs (DLNA)"), t("Nombre de fichiers visibles par les TV", "Number of files TVs can see"), lan + ":8200"],
        ["🖨️", t("Imprimante", "Printer"), t("Sa page de réglages", "Its settings page"), `http://${ip}`],
        ["📶", "Box Internet", t("Réglages de la box", "Router settings"), "http://192.168.1.1"]
      ]],
      [t("🌍 De partout, avec Tailscale", "🌍 From anywhere, with Tailscale"), t("Seulement depuis tes appareils connectés à Tailscale.", "Only from your devices connected to Tailscale."), [
        ["🖥️", t("Console du hub", "Hub console"), t("Services, médias à valider, mesures", "Services, media to approve, measurements"), ts + ":8090"],
        ["🎞️", "Jellyfin", t("Le même, à distance", "The same, remotely"), ts + ":8096"],
        ["📠", t("Page de scan", "Scan page"), t("La même, à distance", "The same, remotely"), ts + ":8080"],
        ["🎤", t("Soirée : animateur", "Party: host"), t("La même, à distance", "The same, remotely"), ts + ":8085/anim"],
        ["🔑", "Tailscale", t("Appareils connectés", "Connected devices"), "https://login.tailscale.com/admin/machines"]
      ]],
      [t("⌨️ Commandes du hub", "⌨️ Hub commands"), t("À taper dans un terminal, une fois connecté au hub.", "Type them in a terminal once connected to the hub."), [
        ["🔌", t("Se connecter", "Connect"), t("Depuis ton PC, avec ta clé", "From your PC, with your key"), "", "ssh root@leone-hub"],
        ["🩺", t("État général", "Overall status"), t("Services, réseau, clés", "Services, network, keys"), "", "leone etat"],
        ["✅", t("Tout vérifier", "Check everything"), t("Projecteur, site, imprimante", "Projector, site, printer"), "", "leone verifier"],
        ["📽️", t("Menu de la régie", "Control room menu"), t("Associer, allumer ou éteindre le projecteur", "Pair the projector, turn it on or off"), "", "leone regie"],
        ["📜", t("Journal de la régie", "Control room log"), t("En direct, Ctrl+C pour quitter", "Live, Ctrl+C to quit"), "", "leone journal regie"],
        ["🗝️", t("Clé du hub", "Hub key"), t("Crée-la d'abord dans Imprimante", "Create it first in Printer"), "", "leone cle-hub"],
        ["⬆️", t("Mettre à jour", "Update"), t("Récupère la dernière version et relance les services", "Gets the latest version and restarts services"), "", "leone mettre-a-jour"]
      ]],
      [t("🌐 Le site", "🌐 The site"), "", [
        ["📺", t("Écran TV", "TV screen"), t("Le carrousel de la salle commune", "The common room carousel"), "tv.html"],
        ["🍿", t("Écran du cinéma", "Cinema screen"), t("L'avant-séance sur le projecteur", "The pre-show on the projector"), "cinema.html"],
        ["🐙", "GitHub", t("Le code du site", "The site's code"), "https://github.com/JK-ASFC/portfolio"],
        ["🗄️", "Supabase", t("La base de données", "The database"), "https://supabase.com/dashboard" + (db ? `/project/${db[1]}` : "")]
      ]]
    ];
    const root = c.$("#adminRoot");
    root.innerHTML = `${tabs}${G.map(([title, lead, rows]) => `<section class="panel"><h2>${e(title)}</h2>${lead ? `<p class="card-meta">${e(lead)}</p>` : ""}
      <ul class="vv-list org-links">${rows.map(([em, n, d, url, txt]) => `<li><span aria-hidden="true">${em}</span><div><strong>${e(n)}</strong><p>${e(d)}</p><code>${e(txt || url)}</code></div>
        ${url ? `<a class="btn btn-sm" href="${e(url)}" target="_blank" rel="noopener noreferrer" aria-label="${e(`${t("Ouvrir", "Open")} : ${n}`)}">${e(t("Ouvrir", "Open"))} ↗</a>` : `<button type="button" class="btn btn-sm" data-copy="${e(txt)}" aria-label="${e(`${t("Copier", "Copy")} : ${n}`)}">${e(t("Copier", "Copy"))}</button>`}</li>`).join("")}</ul></section>`).join("")}`;
    root.onclick = async (ev) => {
      const b = ev.target.closest("[data-copy]"); if (!b) return;
      try { await navigator.clipboard.writeText(b.dataset.copy); c.toast(t("Copié ✓", "Copied ✓")); } catch (x) { c.toast(b.dataset.copy); }
    };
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
      <p class="card-meta">${e(t("Tout ce qui est écrit ici est visible par tous. Un champ vide cache le bouton correspondant.", "Everything written here is visible to everyone. An empty field hides the matching button."))}</p>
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
  window.LEONE_ORG = { nav, map, renderHub, renderSite, SECTIONS };
})();
