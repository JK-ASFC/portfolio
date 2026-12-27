/* Notifications automatiques : réglages Organiser + choix des catégories pour chaque abonné. */
(function () {
  "use strict";
  // types de notifications (clé = réglage Organiser) et catégorie (= choix de l'abonné)
  const KINDS = [
    ["events_new", "events", "📅 Nouvel événement publié", "📅 New event published"],
    ["events_start", "events", "⏰ Événement qui commence dans 1 h", "⏰ Event starting within 1 hour"],
    ["santa", "events", "🎅 Tirage du Secret Santa", "🎅 Secret Santa draw"],
    ["infos", "infos", "📢 Info / message important (à sa date de début)", "📢 Announcement (when it starts)"],
    ["printer", "infos", "🖨️ Imprimante : encre basse, plus de papier, bourrage, hors ligne, mise à jour", "🖨️ Printer: low ink, out of paper, jam, offline, firmware update"],
    ["guide", "guide", "📖 Mode d'emploi : fiche ajoutée ou modifiée", "📖 How-to guide page added or changed"],
    ["cinema_new", "cinema", "🎬 Film programmé", "🎬 Film scheduled"],
    ["cinema_start", "cinema", "🍿 Séance qui commence dans 15 min", "🍿 Screening starting within 15 min"],
    ["cinema_week", "cinema", "📣 Séance dans une semaine (annonce à J-7)", "📣 Screening in one week (7-day notice)"],
    ["cinema_today", "cinema", "🍿 « Ce soir au cinéma » le jour de la séance (10 h)", "🍿 “Tonight at the cinema” on the day (10 am)"],
    ["cinema_month", "cinema", "🗓️ Programme ciné du mois (le 1er)", "🗓️ Monthly cinema programme (on the 1st)"],
    ["cinema_votes", "cinema", "🗳️ Vote de film ouvert / terminé", "🗳️ Film vote opened / closed"],
    ["bets_open", "games", "🎯 Début des paris", "🎯 Bets open"],
    ["bets_close", "games", "⏳ Dernière heure pour parier", "⏳ Last hour to bet"],
    ["bets_remind", "games", "🐺 Une heure avant la soirée : rappel à ceux qui ont encore des paris à faire", "🐺 One hour before the show: reminder to players with bets left to make"],
    ["bets_result", "games", "🏆 Résultat d'un pari", "🏆 Bet result"],
    ["quiz", "games", "🧠 Début d'un quiz", "🧠 Quiz starting"],
    ["tournament", "games", "🥊 Tournoi : inscriptions et début", "🥊 Tournament: sign-up and start"],
    ["polls", "polls", "📊 Sondage ouvert / terminé", "📊 Poll opened / closed"],
    ["ads", "ads", "🤝 Nouvelle petite annonce", "🤝 New classified ad"]
  ].filter((k) => k[0] !== "santa" || (window.LEONE_CONFIG || {}).secretSanta === true);
  const CATS = [
    ["events", "📅 Événements", "📅 Events"],
    ["infos", "📢 Infos importantes", "📢 Important news"],
    ["cinema", "🎬 Cinéma", "🎬 Cinema"],
    ["cine18", "🕕 Rappel à 18 h le jour d'une séance où je viens", "🕕 6 pm reminder on the day of a screening I'm coming to"],
    ["cinesurvey", "⭐ Le lendemain : « Tu as aimé le film ? »", "⭐ The day after: “Did you like the film?”"],
    ["cine1h", "⏰ Rappel 1 h avant une séance où je viens", "⏰ Reminder 1 hour before a screening I'm coming to"],
    ["games", "🎯 Paris & jeux", "🎯 Bets & games"],
    ["polls", "📊 Sondages", "📊 Polls"],
    ["guide", "📖 Mode d'emploi", "📖 How-to guide"],
    ["ads", "🤝 Petites annonces", "🤝 Classified ads"]
  ];
  const TX = {
    fr: {
      autoT: "⚡ Notifications automatiques",
      autoLead: "Les abonnés reçoivent une notification toute seule dès que quelque chose est publié, commence ou se termine. Plusieurs nouveautés en même temps = une seule notification groupée. Rien n'est envoyé deux fois.",
      on: "Activer les notifications automatiques", kinds: "Ce qui déclenche une notification :",
      save: "Enregistrer", saved: "Enregistré ✓",
      modeCron: "✅ Envoi automatique chaque minute (planificateur de la base actif).",
      modeSite: "ℹ️ Le planificateur de la base n'est pas disponible : les notifications partent dès qu'une personne ouvre le site ou que la régie du cinéma tourne. Pour un envoi chaque minute, active « pg_cron » et « pg_net » dans Supabase → Database → Extensions, puis clique à nouveau sur Enregistrer.",
      modeDemo: "Mode démo : rien n'est envoyé.",
      prefsT: "Je veux être prévenu pour :", prefsSaved: "Préférences enregistrées ✓",
      quietT: "🌙 Heures de silence", quietOff: "Jamais", quietFrom: "de", quietTo: "à",
      quietHelp: "Pendant ces heures, tu ne reçois rien (sauf les alertes urgentes 🚨)."
    },
    en: {
      autoT: "⚡ Automatic notifications",
      autoLead: "Subscribers get a notification by themselves as soon as something is published, starts or ends. Several new things at once = one grouped notification. Nothing is sent twice.",
      on: "Turn on automatic notifications", kinds: "What triggers a notification:",
      save: "Save", saved: "Saved ✓",
      modeCron: "✅ Sent automatically every minute (database scheduler on).",
      modeSite: "ℹ️ The database scheduler isn't available: notifications go out as soon as someone opens the site or the cinema control room runs. For sending every minute, enable “pg_cron” and “pg_net” in Supabase → Database → Extensions, then click Save again.",
      modeDemo: "Demo mode: nothing is sent.",
      prefsT: "Notify me about:", prefsSaved: "Preferences saved ✓",
      quietT: "🌙 Quiet hours", quietOff: "Never", quietFrom: "from", quietTo: "to",
      quietHelp: "During these hours you get nothing (except urgent alerts 🚨)."
    }
  };
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const T = (c) => (isFr(c) ? TX.fr : TX.en);

  /* ---------- Organiser → Tableau de bord ---------- */
  async function adminHTML(c) {
    const L = T(c), fr = isFr(c);
    const st = await Store.pushAutoGet().catch(() => ({ on: false, kinds: {} }));
    const kinds = st.kinds || {};
    return `<section class="panel dash-wide" id="pushAutoPanel">
      <h2>${c.esc(L.autoT)}</h2>
      <p class="card-meta">${c.esc(L.autoLead)}</p>
      <form id="pushAutoForm" class="form">
        <label class="pa-switch"><input type="checkbox" name="on" ${st.on ? "checked" : ""}> <strong>${c.esc(L.on)}</strong></label>
        <fieldset class="pa-kinds" ${st.on ? "" : "disabled"}><legend>${c.esc(L.kinds)}</legend>
          ${KINDS.map(([k, , f, e]) => `<label><input type="checkbox" name="k_${k}" ${kinds[k] === false ? "" : "checked"}> ${c.esc(fr ? f : e)}</label>`).join("")}
        </fieldset>
        <div class="btn-row"><button class="btn btn-primary" type="submit">${c.esc(L.save)}</button></div>
        <p class="card-meta" id="pushAutoMode"></p>
      </form>
    </section>`;
  }
  function bindAdmin(c) {
    const f = c.$("#pushAutoForm"); if (!f) return;
    const L = T(c);
    f.on.onchange = () => { f.querySelector(".pa-kinds").disabled = !f.on.checked; };
    f.onsubmit = async (e) => {
      e.preventDefault();
      const kinds = {};
      KINDS.forEach(([k]) => { kinds[k] = f["k_" + k].checked; });
      try {
        const mode = await Store.pushAutoSave({ on: f.on.checked, kinds });
        c.toast(L.saved);
        c.$("#pushAutoMode").textContent = !f.on.checked ? "" : mode === "cron" ? L.modeCron : mode === "demo" ? L.modeDemo : L.modeSite;
        if (f.on.checked) Store.pushPoke(true);
      } catch (err) { c.toast(c.errMsg(err)); }
    };
  }

  /* ---------- Appli & notifications : choix de l'abonné ---------- */
  const HOURS = Array.from({ length: 24 }, (_, h) => h);
  function quietHTML(c, L, q) {
    const on = Array.isArray(q) && q.length === 2;
    const sel = (id, v) => `<select id="${id}" ${on ? "" : "disabled"}>${HOURS.map((h) => `<option value="${h}" ${h === v ? "selected" : ""}>${String(h).padStart(2, "0")}:00</option>`).join("")}</select>`;
    return `<div class="pa-quiet"><label><input type="checkbox" id="pqOn" ${on ? "checked" : ""}> <strong>${c.esc(L.quietT)}</strong></label>
      ${c.esc(L.quietFrom)} ${sel("pqFrom", on ? q[0] : 22)} ${c.esc(L.quietTo)} ${sel("pqTo", on ? q[1] : 8)}</div>
      <small class="card-meta">${c.esc(L.quietHelp)}</small>`;
  }
  function prefsHTML(c) {
    const L = T(c), fr = isFr(c), prefs = Store.pushPrefs();
    return `<fieldset class="pa-prefs" id="pushPrefs"><legend>${c.esc(L.prefsT)}</legend>
      ${CATS.map(([k, f, e]) => `<label><input type="checkbox" data-pcat="${k}" ${prefs[k] === false ? "" : "checked"}> ${c.esc(fr ? f : e)}</label>`).join("")}
      ${quietHTML(c, L, prefs.quiet)}
    </fieldset>`;
  }
  function bindPrefs(c, endpoint) {
    const box = c.$("#pushPrefs"); if (!box) return;
    box.onchange = async () => {
      const prefs = {};
      box.querySelectorAll("[data-pcat]").forEach((i) => { if (!i.checked) prefs[i.dataset.pcat] = false; });
      const qOn = c.$("#pqOn").checked; c.$("#pqFrom").disabled = c.$("#pqTo").disabled = !qOn;
      if (qOn && c.$("#pqFrom").value !== c.$("#pqTo").value) prefs.quiet = [+c.$("#pqFrom").value, +c.$("#pqTo").value];
      try { await Store.pushSetPrefs(endpoint, prefs); c.toast(T(c).prefsSaved); } catch (err) { c.toast(c.errMsg(err)); }
    };
  }

  window.LEONE_PUSHAUTO = { KINDS, CATS, adminHTML, bindAdmin, prefsHTML, bindPrefs };
})();
