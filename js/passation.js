/* LEONE — 🧭 Organiser → Passation (#/admin/passation) : un tutoriel de deux minutes pour la personne qui reprend le site,
   et le dossier de passation (page à imprimer, sans mot de passe) avec, pour le propriétaire, le fichier de données.
   Pas d'onglet en plus : on y arrive depuis le tableau de bord et depuis l'onglet Équipe. */
(function () {
  "use strict";
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  // [emoji, titre, EN, texte, EN, lien, libellé, EN]
  const STEPS = [
    ["🏠", "À quoi sert le site", "What the site is for", "Les résidents y trouvent les soirées, le cinéma, les jeux et la vie de la résidence, dans 4 onglets. Ils n'ont pas de compte à créer. Toi, tu fais tout depuis « Organiser ».", "Residents find parties, cinema, games and residence life there, in 4 tabs. They need no account. You do everything from “Organiser”.", "#/", "Voir l'accueil", "See the home page"],
    ["🔐", "Ton accès", "Your access", "Le propriétaire te crée un compte dans l'onglet Équipe. Chacun a le sien : on ne partage jamais un mot de passe, et le journal garde la trace de qui a fait quoi.", "The owner creates an account for you in the Team tab. Everyone has their own: never share a password, and the log records who did what.", "#/admin/team", "Onglet Équipe", "Team tab"],
    ["📅", "Créer une soirée", "Create an event", "« Nouvel événement » : une date, un lieu, ce qu'il faut apporter. Un modèle remplit tout pour toi. Les réponses arrivent en direct.", "“New event”: a date, a place, what to bring. A template fills everything in for you. Replies arrive live.", "#/admin/new", "Nouvel événement", "New event"],
    ["✅", "Le quart d'heure de la semaine", "Fifteen minutes a week", "Le tableau de bord liste ce qui t'attend : photos à valider, idées à lire, tickets de caisse qui manquent. Quand tout est à zéro, c'est fini.", "The dashboard lists what's waiting: photos to approve, ideas to read, missing receipts. When everything is at zero, you're done.", "#/admin", "Tableau de bord", "Dashboard"],
    ["🍿", "Une séance de cinéma", "A film night", "Tu programmes le film dans « Séances ». La régie allume le projecteur, lance le film, puis éteint. La veille, elle vérifie que tout est prêt et l'écrit dans l'onglet Régie.", "Schedule the film in “Screenings”. The control room turns the projector on, starts the film, then switches off. The day before, it checks everything is ready and says so in the Control room tab.", "#/admin/regie", "Régie", "Control room"],
    ["📣", "Prévenir les résidents", "Tell the residents", "Une « Info » reste affichée sur le site. Une notification fait vibrer les téléphones : garde-la pour ce qui compte vraiment.", "An “Info” stays on the site. A notification buzzes phones: keep it for what really matters.", "#/admin/infos", "Écrire une info", "Write an info"],
    ["🪙", "L'argent et le matériel", "Money and equipment", "Chaque dépense va dans la cagnotte avec la photo du ticket. L'inventaire dit ce que la résidence possède. Les résidents voient les deux.", "Every expense goes in the kitty with a photo of the receipt. The inventory shows what the residence owns. Residents can see both.", "#/admin/pot", "Cagnotte", "Kitty"],
    ["🛟", "Si quelque chose casse", "If something breaks", "Rien n'est perdu : le propriétaire télécharge une sauvegarde chaque mois dans l'onglet Équipe, et peut remettre ce qui a été supprimé. Le mode d'emploi technique est dans le fichier README du dépôt GitHub.", "Nothing is lost: the owner downloads a backup every month in the Team tab and can put back what was deleted. The technical guide is the README file in the GitHub repository.", "https://github.com/JK-ASFC/portfolio#readme", "Lire le README", "Read the README"]
  ];
  // à transmettre de personne à personne : le dossier dit quoi, jamais les codes
  const HAND = [
    ["Dépôt GitHub JK-ASFC/portfolio : ajouter la nouvelle personne comme collaboratrice, ou transférer le dépôt. Une fusion dans « main » met le site en ligne.", "GitHub repository JK-ASFC/portfolio: add the new person as a collaborator, or transfer the repository. Merging into “main” publishes the site."],
    ["Base Supabase : inviter la nouvelle personne dans l'organisation (Organization settings → Team).", "Supabase database: invite the new person to the organisation (Organization settings → Team)."],
    ["Compte du site : créer son compte dans Organiser → Équipe, puis retirer l'ancien une fois la passation finie.", "Site account: create their account in Organiser → Team, then remove the old one once the handover is over."],
    ["Groupe WhatsApp de la résidence : nommer la nouvelle personne administratrice.", "Residence WhatsApp group: make the new person an admin."],
    ["Cagnotte en ligne : changer de responsable et faire le compte ensemble.", "Online kitty: change the person in charge and check the balance together."],
    ["Projecteur, passerelle (PC de la résidence) et imprimante : montrer où ils sont et comment les rallumer. Changer leurs mots de passe ensemble.", "Projector, gateway (residence PC) and printer: show where they are and how to restart them. Change their passwords together."],
    ["Comptes de streaming du cinéma : décider qui les garde.", "Cinema streaming accounts: decide who keeps them."]
  ];
  /* ---------- filtre : aucun mot de passe, code ou clé dans ce qui sort ---------- */
  const SECRET_LINE = /mots? de passe|password|passwort|contraseña|\bpass\s*:|digicode|code (?:d['’]acc[eè]s|de la porte|wi-?fi|pin)|cl[ée] (?:wi-?fi|wpa|secr[eè]te|api)|\bwpa2?\b|\bpin\s*:/i;
  const SECRET_TOKEN = /eyJ[\w-]{16,}(?:\.[\w-]+)*|gh[pousr]_\w{16,}|github_pat_\w+|sb_(?:secret|publishable)_[\w-]+|sk-[\w-]{16,}|AIza[\w-]{20,}/g;
  const SECRET_KEY = /pass(?:word|wd)|secret|api_?key|token|vapid/i;
  const GONE = "[retiré : pouvait contenir un mot de passe]";
  const redact = (s) => String(s == null ? "" : s).split("\n").map((l) => (SECRET_LINE.test(l) ? GONE : l.replace(SECRET_TOKEN, GONE))).join("\n");
  const scrub = (v) => (typeof v === "string" ? redact(v) : Array.isArray(v) ? v.map(scrub) : v && typeof v === "object"
    ? Object.fromEntries(Object.entries(v).filter(([k]) => !SECRET_KEY.test(k)).map(([k, x]) => [k, scrub(x)])) : v);
  function cleanBackup(data) { const d = { ...data }; delete d.bet_config; return scrub(d); } // bet_config : code d'entrée des ligues
  const mask = (l) => (String(l).includes("@") ? String(l).replace(/^(.).*(@.*)$/, "$1…$2") : String(l));

  const save = (name, text, type) => { const u = URL.createObjectURL(new Blob([text], { type })), a = document.createElement("a"); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
  const safe = (p, d) => Promise.resolve(p).then((x) => (x == null ? d : x), () => d);

  async function dossier(c) {
    const fr = isFr(c), t = (a, b) => (fr ? a : b), e = (s) => c.esc(redact(s)), L = c.locale();
    const day = (d) => (d ? new Date(d).toLocaleString(L, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");
    const money = (x) => new Intl.NumberFormat(L, { style: "currency", currency: "EUR" }).format((x || 0) / 100);
    const [events, pot, inv, guide, infos, films, team, places, contacts, ville, ludo] = await Promise.all([
      safe(Store.listEvents(), []), safe(Store.getPot(), { entries: [], settings: {} }), safe(Store.getInventory(), { groups: [], items: [] }), safe(Store.listGuide(true), []), safe(Store.listAnnouncements(), []),
      safe(Store.cinemaList(), []), Store.isOwner ? safe(Store.teamList(), []) : [], safe(Store.getSetting("places", null), []), safe(Store.getSetting("contacts", null), []), safe(Store.getSetting("ville", null), {}), safe(Store.getSetting("ludo", null), [])]);
    const now = Date.now(), soon = events.filter((x) => new Date(x.start) > now).sort((a, b) => new Date(a.start) - new Date(b.start)), past = events.length - soon.length;
    const inn = pot.entries.filter((x) => x.kind === "in").reduce((n, x) => n + x.cents, 0), out = pot.entries.filter((x) => x.kind === "out").reduce((n, x) => n + x.cents, 0);
    const none = `<p><i>${e(t("Rien pour l'instant.", "Nothing yet."))}</i></p>`, ul = (a) => (a.length ? `<ul>${a.map((x) => `<li>${x}</li>`).join("")}</ul>` : none), h = (x) => `<h2>${e(x)}</h2>`;
    const rows = (a) => ul((Array.isArray(a) ? a : []).map((r) => e((Array.isArray(r) ? r : Object.values(r || {})).filter((x) => typeof x === "string" && x).join(" · "))).filter(Boolean));
    const site = location.origin + location.pathname;
    return `<!doctype html><html lang="${fr ? "fr" : "en"}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(t("LEONE : dossier de passation", "LEONE: handover file"))}</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:800px;margin:0 auto;padding:24px;color:#14123a}h1{margin:0}h2{margin:32px 0 8px;border-bottom:2px solid #ff5a1f}h3{margin:18px 0 4px}pre{white-space:pre-wrap;font:inherit;margin:0}.box li{list-style:"☐  ";margin:6px 0}.n{background:#fff3d6;padding:12px}@media print{h2{break-after:avoid}body{padding:0}}</style>
<h1>${e(t("LEONE : dossier de passation", "LEONE: handover file"))}</h1><p>${e(day(now))} · <a href="${e(site)}">${e(site)}</a></p>
<p class="n">${e(t("Ce dossier ne contient aucun code d'accès. Les accès se transmettent par invitation ou de vive voix, jamais par écrit.", "This file contains no access codes. Access is passed on by invitation or in person, never in writing."))}</p>
${h(t("1. À transmettre ensemble", "1. To hand over together"))}<ul class="box">${HAND.map((x) => `<li>${c.esc(x[fr ? 0 : 1])}</li>`).join("")}</ul>
${h(t("2. Le site en deux minutes", "2. The site in two minutes"))}${STEPS.map((s) => `<h3>${s[0]} ${c.esc(s[fr ? 1 : 2])}</h3><p>${c.esc(s[fr ? 3 : 4])}</p>`).join("")}
${team.length ? h(t("3. Qui a un accès", "3. Who has access")) + ul(team.map((m) => `${e(mask(m.login))} : ${e(m.owner ? t("propriétaire", "owner") : m.role === "admin" ? t("admin délégué", "delegated admin") : t("maître du jeu", "game master"))}`)) : ""}
${h(t("4. À venir", "4. Coming up"))}<p>${past} ${e(t("événement(s) déjà passé(s).", "past event(s)."))}</p>${ul(soon.map((x) => `<b>${e(day(x.start))}</b> : ${e(c.loc(x, "title"))}`))}<h3>${e(t("Cinéma", "Cinema"))}</h3>${ul(films.filter((x) => new Date(x.startsAt) > now).map((x) => `<b>${e(day(x.startsAt))}</b> : ${e(x.title)}`))}
${h(t("5. Cagnotte", "5. Kitty"))}<p><b>${e(t("Solde", "Balance"))} : ${e(money(inn - out))}</b> (${e(t("entrées", "in"))} ${e(money(inn))}, ${e(t("dépenses", "out"))} ${e(money(out))}). ${pot.entries.filter((x) => x.kind === "out" && !x.receiptUrl).length} ${e(t("dépense(s) sans ticket.", "expense(s) without a receipt."))}</p>${ul(pot.entries.slice(0, 30).map((x) => `${e(x.date || "")} : ${e(x.label)}, ${x.kind === "in" ? "+" : "−"}${e(money(x.cents))}`))}
${h(t("6. Inventaire", "6. Inventory"))}${inv.groups.map((g) => `<h3>${e(c.loc(g, "name"))}</h3>${ul(inv.items.filter((i) => i.groupId === g.id).map((i) => `${e(c.loc(i, "name"))} × ${Number(i.qty)}`))}`).join("") || none}<h3>${e(t("Jeux de société", "Board games"))}</h3>${rows(ludo)}
${h(t("7. La résidence", "7. The residence"))}<h3>${e(t("Salles et locaux", "Rooms and spaces"))}</h3>${rows(places)}<h3>${e(t("Contacts", "Contacts"))}</h3>${rows(contacts)}<h3>${e(t("Infos affichées", "Current notices"))}</h3>${ul(infos.map((x) => `<b>${e(c.loc(x, "title"))}</b> ${e(c.loc(x, "body") || "")}`))}${ville && ville.lieux ? `<h3>Saint-Ouen</h3>${rows([...(ville.lieux || []), ...(ville.plans || [])])}` : ""}
${h(t("8. Mode d'emploi de la résidence", "8. Residence guide"))}${guide.map((a) => `<h3>${e(c.loc(a, "title"))}</h3><pre>${e(c.loc(a, "body") || "")}</pre>`).join("") || none}</html>`;
  }

  let at = 0;
  async function renderAdmin(c, tabs) {
    const root = c.$("#adminRoot"), e = c.esc, fr = isFr(c), t = (a, b) => (fr ? a : b), D = new Date().toLocaleDateString("sv-SE");
    root.innerHTML = `${tabs}<div class="panel pa" id="paTuto"></div>
      <div class="panel"><h2>📦 ${e(t("Dossier de passation", "Handover file"))}</h2>
        <p>${e(t("Une page à imprimer ou à envoyer : ce qu'il faut transmettre, l'argent, le matériel, le mode d'emploi, ce qui est prévu. Aucun mot de passe : toute ligne qui en parle est retirée.", "One page to print or send: what to hand over, money, equipment, the guide, what's planned. No passwords: any line mentioning one is removed."))}</p>
        <div class="btn-row"><button type="button" class="btn btn-primary" id="paDoc">⬇️ ${e(t("Télécharger le dossier", "Download the file"))}</button>${Store.isOwner && Store.remote ? `<button type="button" class="btn" id="paData">⬇️ ${e(t("Les données du site", "The site's data"))}</button>` : ""}</div>
        <p class="card-meta">${e(t("Relis le dossier avant de l'envoyer.", "Read the file before you send it."))} ${Store.isOwner ? e(t("Le fichier de données contient les prénoms donnés par les résidents : remets-le en main propre à la personne qui reprend, à personne d'autre. Il se recharge dans l'onglet Équipe.", "The data file contains first names given by residents: hand it in person to your successor and no one else. It can be loaded back in the Team tab.")) : ""}</p>
        <h3>${e(t("À transmettre ensemble", "To hand over together"))}</h3><ul>${HAND.map((x) => `<li>${e(x[fr ? 0 : 1])}</li>`).join("")}</ul></div>`;
    const draw = (focus) => {
      const s = STEPS[at], ext = s[5].startsWith("https"), last = at === STEPS.length - 1;
      c.$("#paTuto").innerHTML = `<p class="card-meta">🧭 ${e(t("Reprendre le site en deux minutes", "Take over the site in two minutes"))} · ${at + 1} / ${STEPS.length}</p>
        <div class="vv-prog" role="progressbar" aria-valuemin="1" aria-valuemax="${STEPS.length}" aria-valuenow="${at + 1}"><span style="width:${Math.round((at + 1) / STEPS.length * 100)}%"></span></div>
        <h2 tabindex="-1">${s[0]} ${e(s[fr ? 1 : 2])}</h2><p class="pa-tx">${e(s[fr ? 3 : 4])}</p><p><a class="link" href="${s[5]}" ${ext ? 'target="_blank" rel="noopener noreferrer"' : ""}>${e(s[fr ? 6 : 7])} →</a></p>
        <div class="btn-row"><button type="button" class="btn" data-pa="-1" ${at ? "" : "disabled"}>← ${e(t("Avant", "Back"))}</button><button type="button" class="btn btn-primary" data-pa="1">${e(last ? t("Recommencer", "Start again") : t("Suivant", "Next"))}${last ? "" : " →"}</button></div>`;
      if (focus) c.$("#paTuto h2").focus();
    };
    draw();
    c.$("#paTuto").onclick = (ev) => { const b = ev.target.closest("[data-pa]"); if (b) { at = (at + Number(b.dataset.pa) + STEPS.length) % STEPS.length; draw(true); } };
    const run = (id, f) => { const b = c.$(id); if (b) b.onclick = async () => { b.disabled = true; try { await f(); c.toast(t("Téléchargé ✓", "Downloaded ✓")); } catch (x) { c.toast(c.errMsg(x)); } finally { b.disabled = false; } }; };
    run("#paDoc", async () => save(`leone-passation-${D}.html`, await dossier(c), "text/html"));
    run("#paData", async () => save(`leone-donnees-${D}.json`, JSON.stringify(cleanBackup(await Store.adminBackup()), null, 1), "application/json"));
  }
  const link = (c) => `<a class="link" href="#/admin/passation">🧭 ${c.esc(isFr(c) ? "Reprendre ou transmettre le site : tutoriel de deux minutes et dossier de passation" : "Take over or hand over the site: two-minute tutorial and handover file")} →</a>`;
  window.LEONE_PASSATION = { renderAdmin, link, redact, cleanBackup };
})();
