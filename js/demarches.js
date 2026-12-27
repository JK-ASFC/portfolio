/* LEONE — 📑 guide des démarches françaises, affiché sous les premiers pas de « Bienvenue » (js/vivre.js).
   Chaque fiche résume une page officielle, avec sa date et le jour du contrôle : rien n'est écrit de mémoire.
   q = pour qui : fr (nationalité française), ue (Union européenne, EEE, Suisse), ext (autres pays). */
(function () {
  "use strict";
  const SEEN = "2026-12-25", SP = "https://www.service-public.gouv.fr/particuliers/vosdroits/";
  const DEF = [
    { id: "sejour", i: "🛂", q: "ext", n: ["Valider ton visa, puis renouveler ton titre de séjour", "Validate your visa, then renew your residence permit"], when: ["Dans les 3 mois après ton arrivée", "Within 3 months of arriving"],
      s: [["Valide ton visa long séjour (VLS-TS) en ligne dans les 3 mois. La taxe est de 100 €.", "Validate your long-stay visa (VLS-TS) online within 3 months. The tax is €100."],
        ["Garde la confirmation : elle prouve que tu es en règle.", "Keep the confirmation: it proves your stay is legal."],
        ["Pour rester un an de plus, demande la carte « étudiant » en ligne, entre 4 et 2 mois avant la fin du document actuel.", "To stay another year, apply online for the student card between 4 and 2 months before your current document ends."],
        ["En retard, tu risques 180 € de plus.", "If you're late, you may pay €180 more."]], src: [["Service Public", SP + "F2231?lang=fr", "2026-12-18"]], go: ["Site des étrangers en France", "Foreigners in France website", "https://administration-etrangers-en-france.interieur.gouv.fr"] },
    { id: "ue", i: "🇪🇺", q: "ue", n: ["Venir de l'Union européenne", "Coming from the European Union"], when: ["Avant de partir", "Before you leave"],
      s: [["Demande la carte européenne d'assurance maladie (CEAM) dans ton pays. Elle doit être valable jusqu'à la fin de l'année universitaire.", "Ask for the European Health Insurance Card (EHIC) in your country. It must be valid until the end of the academic year."],
        ["Avec un formulaire S1 ou sans document, inscris-toi à l'assurance maladie française (fiche suivante).", "With an S1 form or no document, register with French health insurance (next card)."]], src: [["Service Public", SP + "F675?lang=fr", "2026-08-13"]] },
    { id: "sante", i: "🩺", q: "ue ext", n: ["T'inscrire à l'assurance maladie", "Register for health insurance"], when: ["Dès que tu as ton certificat de scolarité", "As soon as you have your enrolment certificate"],
      s: [["L'inscription est gratuite et obligatoire. Elle se fait après ton arrivée, sur le site réservé aux étudiants étrangers.", "Registration is free and compulsory. Do it after you arrive, on the website for foreign students."],
        ["Prépare ton passeport ou ta carte d'identité et ton attestation d'inscription : le site te dit quels papiers ajouter.", "Get your passport or ID and your enrolment certificate ready: the website tells you what else to add."],
        ["Tu as une carte européenne valable toute l'année ? Tu n'as pas à t'inscrire.", "Got a European card valid all year? You don't need to register."],
        ["Besoin d'aide : 3646, du lundi au vendredi, 8 h 30 à 17 h 30. Tu peux demander quelqu'un qui parle anglais.", "Need help: 3646, Monday to Friday, 8:30 am to 5:30 pm. You can ask for someone who speaks English."]], src: [["Service Public", SP + "F675?lang=fr", "2026-08-13"], ["etudiant.gouv.fr", "https://www.etudiant.gouv.fr/fr/la-couverture-sante-pour-les-etudiants-internationaux-217", ""]], go: ["S'inscrire", "Register", "https://etudiant-etranger.ameli.fr"] },
    { id: "psy", i: "💛", q: "fr ue ext", n: ["Parler à quelqu'un quand ça ne va pas", "Talk to someone when things are hard"], when: ["À tout moment", "Any time"],
      s: [["Le 3040 est gratuit et confidentiel, pour les étudiants, en journée.", "3040 is free and confidential, for students, during the day."],
        ["Nightline répond le soir, de 21 h à 2 h 30.", "Nightline answers in the evening, 9 pm to 2:30 am."],
        ["Santé Psy Étudiant : jusqu'à 12 séances par an avec un psychologue, sans rien avancer.", "Santé Psy Étudiant: up to 12 sessions a year with a psychologist, nothing to pay up front."],
        ["En danger immédiat, appelle le 15 ou le 112.", "In immediate danger, call 15 or 112."]], src: [["Service Public", "https://www.service-public.gouv.fr/particuliers/actualites/A18990?lang=fr", ""]], go: ["Trouver un psychologue", "Find a psychologist", "https://santepsy.etudiant.gouv.fr"] },
    { id: "logement", i: "🔑", q: "fr ue ext", n: ["Emménager : état des lieux et assurance", "Moving in: inventory and insurance"], when: ["Le jour des clés, puis dans les 10 jours", "Key day, then within 10 days"],
      s: [["Remplis l'état des lieux avec soin et prends des photos : il sera comparé à celui de ton départ.", "Fill in the inventory carefully and take photos: it will be compared with the one made when you leave."],
        ["Un défaut oublié ? Tu as 10 jours pour demander une correction, et le premier mois de chauffe pour le chauffage.", "Missed a defect? You have 10 days to ask for a correction, and the first month of heating for the heating system."],
        ["Un locataire doit assurer son logement au moins contre les « risques locatifs » (feu, explosion, dégât des eaux) et donner l'attestation à la remise des clés. Vérifie si ton loyer la comprend déjà.", "A tenant must at least insure against “risques locatifs” (fire, explosion, water damage) and hand over the certificate on key day. Check whether your rent already includes it."]], src: [["État des lieux", SP + "F31270?lang=fr", "2026-03-10"], ["Assurance", SP + "F1349?quest0=0", "2025-04-16"]] },
    { id: "caf", i: "🏠", q: "fr ue ext", n: ["Demander l'aide au logement (Caf)", "Apply for housing benefit (Caf)"], when: ["Dès l'emménagement", "As soon as you move in"],
      s: [["Fais la demande en ligne dès que tu habites ici. Le premier versement arrive en général environ 2 mois après.", "Apply online as soon as you live here. The first payment usually comes about 2 months later."],
        ["Hors Union européenne, EEE et Suisse, avec un titre « étudiant » : depuis le 1er juillet 2026, il faut aussi une bourse sur critères sociaux, un emploi ou une alternance.", "From outside the EU, EEA and Switzerland, on a student permit: since 1 July 2026 you also need a means-tested grant, a job or a work-study contract."],
        ["Une question : 09 69 32 52 52, du lundi au vendredi, 9 h à 16 h 30.", "Any question: 09 69 32 52 52, Monday to Friday, 9 am to 4:30 pm."]], src: [["Service Public", SP + "F1563?lang=fr", "2026-07-01"]], go: ["Aller sur caf.fr", "Go to caf.fr", "https://www.caf.fr"] },
    { id: "banque", i: "💳", q: "fr ue ext", n: ["Ouvrir un compte en banque", "Open a bank account"], when: ["La première semaine", "Your first week"],
      s: [["Prépare une pièce d'identité et un justificatif de domicile de moins de 3 mois.", "Get an ID and a proof of address under 3 months old."],
        ["Une banque refuse, ou ne répond pas en 15 jours ? Demande la lettre de refus.", "A bank refuses, or doesn't answer within 15 days? Ask for the refusal letter."],
        ["La Banque de France désigne alors une banque qui doit t'ouvrir un compte. C'est le « droit au compte » : il est gratuit, carte comprise, quelle que soit ta nationalité.", "Banque de France then names a bank that must open an account for you. This “right to an account” is free, card included, whatever your nationality."]], src: [["Service Public", SP + "F2417?lang=fr", "2026-10-19"]], go: ["Banque de France", "Banque de France", "https://www.banque-france.fr/fr/a-votre-service/particuliers/droit-au-compte-bancaire"] },
    { id: "travail", i: "💼", q: "ext", n: ["Travailler pendant tes études", "Work during your studies"], when: ["Avant de signer un contrat", "Before you sign a contract"],
      s: [["Avec un titre « étudiant », tu peux travailler 964 heures par an sans autorisation. Ton employeur te déclare au moins 2 jours ouvrés avant.", "With a student permit you can work 964 hours a year without authorisation. Your employer declares you at least 2 working days before."],
        ["Au-delà, ton titre de séjour peut être retiré ou ne pas être renouvelé.", "Go over it and your permit can be withdrawn or not renewed."],
        ["Tu es de nationalité algérienne : ton employeur doit demander une autorisation avant, et la limite est la moitié du temps annuel.", "If you are Algerian: your employer must ask for authorisation first, and the limit is half the yearly working time."]], src: [["Service Public", SP + "F2713?lang=fr", ""]] }
  ];
  const KEY = "leone.demarches", WHO = "leone.demarches.qui";
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (x) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (x) { /* ignore */ } };
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const ok = (u) => /^https:\/\/[^\s<>"]+$/.test(u || ""), isDay = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "") && !isNaN(new Date(`${d}T12:00`));
  /* Modifiable dans Organiser → Résidence → Démarches (réglage « demarches », éditeur dans js/orga.js).
     Une ligne = [emoji, titre, EN, pour qui, quand, EN, étapes, EN, bouton, EN, lien, sources, contrôlé le, identifiant] */
  const toRow = (x) => [x.i, x.n[0], x.n[1], x.q, x.when[0], x.when[1], x.s.map((s) => s[0]).join("\n"), x.s.map((s) => s[1]).join("\n"), ...(x.go || ["", "", ""]), x.src.map((s) => s.filter(Boolean).join(" | ")).join("\n"), x.seen || SEEN, x.id];
  function fromRow(r) {
    const L = (v) => String(v || "").split("\n").map((l) => l.trim()).filter(Boolean), en = L(r[7]);
    let h = 7; for (const ch of String(r[1])) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return { id: /^[a-z0-9]{2,20}$/.test(r[13] || "") ? r[13] : "x" + h.toString(36), i: r[0] || "📄", q: r[3] || "fr ue ext", n: [r[1], r[2] || r[1]], when: [r[4] || "", r[5] || r[4] || ""], s: L(r[6]).map((x, i) => [x, en[i] || x]),
      src: L(r[11]).map((l) => l.split("|").map((x) => x.trim())).filter((x) => ok(x[1])).map((x) => [x[0], x[1], isDay(x[2]) ? x[2] : ""]), go: ok(r[10]) ? [r[8] || r[1], r[9] || r[8] || r[1], r[10]] : null, seen: isDay(r[12]) ? r[12] : "" };
  }
  let D = DEF, loaded = false;
  async function load(force) { if (loaded && !force) return; const s = await Store.getSetting("demarches", null).catch(() => null); D = Array.isArray(s) && s.length ? s.filter((r) => Array.isArray(r) && r[1]).map(fromRow) : DEF; loaded = true; }
  function html(c) {
    const e = c.esc, fr = isFr(c), k = fr ? 0 : 1, t = (a, b) => (fr ? a : b), who = get(WHO, ""), done = get(KEY, []);
    const day = (d) => new Date(`${d}T12:00`).toLocaleDateString(c.locale(), { day: "numeric", month: "short", year: "numeric" });
    const W = [["", t("Tout voir", "Show all")], ["fr", t("Je suis de nationalité française", "I'm French")], ["ue", t("Union européenne, EEE, Suisse", "EU, EEA, Switzerland")], ["ext", t("Un autre pays", "Another country")]];
    const L = D.filter((x) => !who || x.q.split(" ").includes(who));
    return `<div class="panel" id="demBox"><h2>📑 ${e(t("Tes démarches en France", "Your paperwork in France"))}</h2>
      <p class="card-meta">${e(t("L'essentiel, dans l'ordre. Ton choix et tes coches restent sur ton téléphone. En cas de doute, la page officielle a toujours raison.", "The essentials, in order. Your choice and ticks stay on your phone. If in doubt, the official page is always right."))}</p>
      <div class="filters">${W.map((w) => `<button type="button" class="chip ${w[0] === who ? "is-active" : ""}" aria-pressed="${w[0] === who}" data-demwho="${w[0]}">${e(w[1])}</button>`).join("")}</div>
      ${L.map((x) => `<details class="q-walk" data-dem="${x.id}"><summary>${done.includes(x.id) ? "✅" : e(x.i)} ${e(x.n[k])}</summary>${x.when[k] ? `<p><b>⏱️ ${e(x.when[k])}</b></p>` : ""}<ol>${x.s.map((s) => `<li>${e(s[k])}</li>`).join("")}</ol>
        <div class="btn-row">${x.go ? `<a class="btn btn-primary btn-sm" href="${e(x.go[2])}" target="_blank" rel="noopener noreferrer">${e(x.go[k])} ↗</a>` : ""}<button type="button" class="btn btn-sm" data-demok="${x.id}">${e(done.includes(x.id) ? t("À refaire", "Not done yet") : t("C'est fait", "Done"))}</button></div>
        <p class="q-src card-meta">${x.src.map((s) => `<a href="${e(s[1])}" target="_blank" rel="noopener noreferrer">${e(s[0])} ↗</a>${s[2] ? ` (${e(t("page du", "page dated"))} ${e(day(s[2]))})` : ""}`).concat(x.seen === "" ? [] : `${e(t("contrôlé le", "checked on"))} ${e(day(x.seen || SEEN))}`).join(" · ")}</p></details>`).join("")}
      <p><a href="#/langues/lexique">📖 ${e(t("Un mot que tu ne connais pas ? Le lexique de la résidence", "A word you don't know? The residence word list"))}</a></p></div>`;
  }
  // appelé par le clic de la page Bienvenue ; renvoie vrai si le clic était pour ce guide
  function click(c, ev) {
    const w = ev.target.closest("[data-demwho]"), d = ev.target.closest("[data-demok]");
    if (!w && !d) return false;
    if (w) set(WHO, w.dataset.demwho);
    if (d) { const L = get(KEY, []), id = d.dataset.demok; set(KEY, L.includes(id) ? L.filter((x) => x !== id) : [...L, id]); }
    const tmp = document.createElement("div"); tmp.innerHTML = html(c); c.$("#demBox").replaceWith(tmp.firstElementChild);
    const f = c.$(w ? `[data-demwho="${w.dataset.demwho}"]` : `[data-dem="${d.dataset.demok}"] summary`); if (f) f.focus();
    return true;
  }
  window.LEONE_DEMARCHES = { html, click, load, rows: () => D.map(toRow) };
})();
