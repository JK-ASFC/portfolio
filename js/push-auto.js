/* Notifications automatiques : réglages Organiser + choix des catégories pour chaque abonné. */
(function () {
  "use strict";
  // types de notifications (clé = réglage Organiser) et catégorie (= choix de l'abonné)
  const KINDS = [
    ["events_new", "events", "📅 Nouvel événement publié", "📅 New event published"],
    ["events_start", "events", "⏰ Événement qui commence dans 1 h", "⏰ Event starting within 1 hour"],
    ["santa", "events", "🎅 Tirage du Secret Santa", "🎅 Secret Santa draw"],
    ["infos", "infos", "📢 Info / message important (à sa date de début)", "📢 Announcement (when it starts)"],
    ["guide", "guide", "📖 Mode d'emploi : fiche ajoutée ou modifiée", "📖 How-to guide page added or changed"],
    ["cinema_new", "cinema", "🎬 Film programmé", "🎬 Film scheduled"],
    ["cinema_start", "cinema", "🍿 Séance qui commence dans 15 min", "🍿 Screening starting within 15 min"],
    ["cinema_votes", "cinema", "🗳️ Vote de film ouvert / terminé", "🗳️ Film vote opened / closed"],
    ["bets_open", "games", "🎯 Début des paris", "🎯 Bets open"],
    ["bets_close", "games", "⏳ Dernière heure pour parier", "⏳ Last hour to bet"],
    ["bets_result", "games", "🏆 Résultat d'un pari", "🏆 Bet result"],
    ["quiz", "games", "🧠 Début d'un quiz", "🧠 Quiz starting"],
    ["tournament", "games", "🥊 Tournoi : inscriptions et début", "🥊 Tournament: sign-up and start"],
    ["polls", "polls", "📊 Sondage ouvert / terminé", "📊 Poll opened / closed"],
    ["ads", "ads", "🤝 Nouvelle petite annonce", "🤝 New classified ad"]
  ];
  const CATS = [
    ["events", "📅 Événements & Secret Santa", "📅 Events & Secret Santa"],
    ["infos", "📢 Infos importantes", "📢 Important news"],
    ["cinema", "🎬 Cinéma", "🎬 Cinema"],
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
      prefsT: "Je veux être prévenu pour :", prefsSaved: "Préférences enregistrées ✓"
    },
    en: {
      autoT: "⚡ Automatic notifications",
      autoLead: "Subscribers get a notification by themselves as soon as something is published, starts or ends. Several new things at once = one grouped notification. Nothing is sent twice.",
      on: "Turn on automatic notifications", kinds: "What triggers a notification:",
      save: "Save", saved: "Saved ✓",
      modeCron: "✅ Sent automatically every minute (database scheduler on).",
      modeSite: "ℹ️ The database scheduler isn't available: notifications go out as soon as someone opens the site or the cinema control room runs. For sending every minute, enable “pg_cron” and “pg_net” in Supabase → Database → Extensions, then click Save again.",
      modeDemo: "Demo mode: nothing is sent.",
      prefsT: "Notify me about:", prefsSaved: "Preferences saved ✓"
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
  function prefsHTML(c) {
    const L = T(c), fr = isFr(c), prefs = Store.pushPrefs();
    return `<fieldset class="pa-prefs" id="pushPrefs"><legend>${c.esc(L.prefsT)}</legend>
      ${CATS.map(([k, f, e]) => `<label><input type="checkbox" data-pcat="${k}" ${prefs[k] === false ? "" : "checked"}> ${c.esc(fr ? f : e)}</label>`).join("")}
    </fieldset>`;
  }
  function bindPrefs(c, endpoint) {
    const box = c.$("#pushPrefs"); if (!box) return;
    box.onchange = async () => {
      const prefs = {};
      box.querySelectorAll("[data-pcat]").forEach((i) => { if (!i.checked) prefs[i.dataset.pcat] = false; });
      try { await Store.pushSetPrefs(endpoint, prefs); c.toast(T(c).prefsSaved); } catch (err) { c.toast(c.errMsg(err)); }
    };
  }

  window.LEONE_PUSHAUTO = { KINDS, CATS, adminHTML, bindAdmin, prefsHTML, bindPrefs };
})();
