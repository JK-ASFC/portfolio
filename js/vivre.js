/* LEONE — 🏡 Vivre ensemble : laverie (WASHiN), livret d'accueil, « où est quoi », urgences,
   et raccourcis vers les annonces d'entraide (talents, mercis, trajets, anti-gaspi, révisions, sorties, bons plans).
   Les lieux et les contacts de la résidence se règlent par les organisateurs (table settings : places, contacts). */
(function () {
  "use strict";
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const LS_WELCOME = "leone.welcome.v1", LS_WASH = "leone.wash.v1";
  const TX = {
    fr: {
      title: "Vivre ensemble", lead: "Tout ce qui facilite la vie à la résidence : laverie, entraide, plan, numéros utiles.",
      back: "← Vivre ensemble",
      t: { laverie: "Laverie", bienvenue: "Bienvenue !", plan: "Où est quoi ?", urgences: "Urgences", talent: "Talents", thanks: "Mercis",
        ride: "Trajets & courses", food: "Anti-gaspi", study: "Révisions", outing: "Sorties", deal: "Bons plans" },
      d: { laverie: "Machines, appli WASHiN et minuteur", bienvenue: "Le livret des nouveaux arrivants", plan: "Les salles et les locaux",
        urgences: "Numéros et bons réflexes", talent: "Qui peut aider en quoi", thanks: "Le mur des remerciements",
        ride: "Covoiturage et courses groupées", food: "Nourriture à partager", study: "Sessions de travail", outing: "Concerts, expos, marchés…",
        deal: "Réductions et sorties pas chères" },
      wTitle: "🧺 Laverie", wLead: "Les machines se paient avec l'appli WASHiN (résidence « Colonies Saint Ouen Village Olympique »).",
      wOpen: "Ouvrir WASHiN", wGuide: "📖 Mode d'emploi pas à pas", wWash: "Lave-linge", wDry: "Sèche-linge",
      wTimer: "⏱️ Ma lessive", wTimerLead: "Lance un minuteur : ton téléphone te prévient quand c'est fini (garde la page ouverte, ou active les notifications).",
      wStart: "Lancer {x} min", wLeft: "Fin dans {x}", wDone: "🧺 Ta lessive est finie ! Pense à libérer la machine.", wStop: "Arrêter", wRunning: "En cours",
      bTitle: "👋 Bienvenue à LEONE !", bLead: "Les premiers pas à la résidence. Coche au fur et à mesure : c'est gardé sur ton téléphone.",
      bProg: "{x} étapes sur {n}", bDone: "🎉 Tout est fait : bienvenue chez toi !",
      steps: [
        ["💬", "Rejoindre le groupe WhatsApp de la résidence", "wa"],
        ["📲", "Installer l'appli LEONE sur ton téléphone", "#/app"],
        ["🔔", "Activer les notifications (soirées, ciné, infos)", "#/app"],
        ["📖", "Lire le mode d'emploi de la résidence", "#/guide"],
        ["🧺", "Découvrir la laverie et l'appli WASHiN", "#/vivre/laverie"],
        ["🖨️", "Installer l'imprimante de la résidence", "#/printer"],
        ["🗺️", "Repérer les salles communes", "#/vivre/plan"],
        ["🆘", "Garder les numéros d'urgence sous la main", "#/vivre/urgences"],
        ["📅", "Répondre à ta première soirée", "#/"],
        ["🙌", "Dire ce que tu sais faire (talents)", "#/ads/talent"]
      ],
      pTitle: "🗺️ Où est quoi ?", pLead: "Les salles et les locaux de la résidence.", pNone: "Les organisateurs n'ont pas encore rempli la liste.",
      uTitle: "🆘 Urgences", uLead: "En cas de danger, appelle d'abord les secours. Ces numéros sont gratuits, 24 h/24, même sans crédit.",
      uCall: "Appeler", uResidence: "📞 Contacts de la résidence", uProblem: "🛠️ Un problème dans le logement (fuite, chauffage, serrure…) : passe par le support Colonies.",
      uReport: "Signaler un problème", uReflex: "✅ Les bons réflexes",
      admT: "⚙️ Organisateurs : modifier cette liste", admHint: "Une ligne par élément : emoji | nom | détail en français | détail en anglais", admSave: "Enregistrer", admSaved: "Enregistré ✓",
      admHintC: "Une ligne par contact : emoji | nom | numéro ou lien | note (facultatif). Jamais de numéro d'appartement.",
      chooseMin: "Durée"
    },
    en: {
      title: "Living together", lead: "Everything that makes residence life easier: laundry, mutual help, map, useful numbers.",
      back: "← Living together",
      t: { laverie: "Laundry", bienvenue: "Welcome!", plan: "Where is what?", urgences: "Emergencies", talent: "Talents", thanks: "Thank-yous",
        ride: "Rides & shopping", food: "Food to share", study: "Study sessions", outing: "Outings", deal: "Good deals" },
      d: { laverie: "Machines, WASHiN app and timer", bienvenue: "The newcomers' guide", plan: "Rooms and shared spaces",
        urgences: "Numbers and what to do", talent: "Who can help with what", thanks: "The thank-you wall",
        ride: "Car-sharing and group shopping", food: "Food to share", study: "Work together", outing: "Concerts, exhibitions, markets…",
        deal: "Discounts and cheap outings" },
      wTitle: "🧺 Laundry", wLead: "The machines are paid with the WASHiN app (residence “Colonies Saint Ouen Village Olympique”).",
      wOpen: "Open WASHiN", wGuide: "📖 Step-by-step guide", wWash: "Washing machines", wDry: "Dryers",
      wTimer: "⏱️ My laundry", wTimerLead: "Start a timer: your phone tells you when it's done (keep the page open, or turn on notifications).",
      wStart: "Start {x} min", wLeft: "Done in {x}", wDone: "🧺 Your laundry is done! Please free the machine.", wStop: "Stop", wRunning: "Running",
      bTitle: "👋 Welcome to LEONE!", bLead: "Your first steps at the residence. Tick them off as you go: it's saved on your phone.",
      bProg: "{x} of {n} steps", bDone: "🎉 All done: welcome home!",
      steps: [
        ["💬", "Join the residence WhatsApp group", "wa"],
        ["📲", "Install the LEONE app on your phone", "#/app"],
        ["🔔", "Turn on notifications (parties, cinema, news)", "#/app"],
        ["📖", "Read the residence guide", "#/guide"],
        ["🧺", "Discover the laundry and the WASHiN app", "#/vivre/laverie"],
        ["🖨️", "Set up the residence printer", "#/printer"],
        ["🗺️", "Find the shared rooms", "#/vivre/plan"],
        ["🆘", "Keep the emergency numbers handy", "#/vivre/urgences"],
        ["📅", "Reply to your first party", "#/"],
        ["🙌", "Say what you're good at (talents)", "#/ads/talent"]
      ],
      pTitle: "🗺️ Where is what?", pLead: "The residence's rooms and shared spaces.", pNone: "The organisers haven't filled in the list yet.",
      uTitle: "🆘 Emergencies", uLead: "If there's danger, call the emergency services first. These numbers are free, 24/7, even with no credit.",
      uCall: "Call", uResidence: "📞 Residence contacts", uProblem: "🛠️ A problem in your flat (leak, heating, lock…): go through Colonies support.",
      uReport: "Report a problem", uReflex: "✅ What to do",
      admT: "⚙️ Organisers: edit this list", admHint: "One line per item: emoji | name | detail in French | detail in English", admSave: "Save", admSaved: "Saved ✓",
      admHintC: "One line per contact: emoji | name | number or link | note (optional). Never a flat number.",
      chooseMin: "Duration"
    }
  };
  const T = (c) => TX[isFr(c) ? "fr" : "en"];

  // Numéros d'urgence en France (gratuits, 24 h/24)
  const SOS = [
    ["112", "🆘", "Urgence européenne (tous les secours)", "European emergency number (all services)"],
    ["15", "🚑", "SAMU : urgence médicale", "SAMU: medical emergency"],
    ["18", "🚒", "Pompiers : incendie, accident, fuite de gaz", "Fire brigade: fire, accident, gas leak"],
    ["17", "🚓", "Police secours", "Police"],
    ["114", "✉️", "Urgence par SMS (sourds, malentendants, ou si tu ne peux pas parler)", "Emergency by text (deaf, hard of hearing, or if you can't speak)"],
    ["3114", "💙", "Prévention du suicide : écoute 24 h/24", "Suicide prevention: 24/7 listening line"],
    ["3919", "💜", "Violences femmes info", "Violence against women helpline"],
    ["115", "🏠", "Samu social : sans-abri", "Samu social: homelessness"],
    ["0140054848", "☠️", "Centre antipoison de Paris", "Paris poison control centre"]
  ];
  const REFLEX = {
    fr: [
      ["🔥", "Incendie", "Sors sans prendre l'ascenseur, ferme la porte derrière toi, appelle le 18. S'il y a de la fumée dans le couloir, reste chez toi, porte fermée, et signale-toi à la fenêtre."],
      ["💧", "Fuite d'eau", "Coupe l'arrivée d'eau (robinet sous l'évier ou au compteur), éponge, prends des photos, puis signale-la au support Colonies."],
      ["⚡", "Coupure d'électricité", "Regarde le tableau électrique de ton logement (disjoncteur). Si tout le bâtiment est coupé, préviens le groupe et le support."],
      ["🛗", "Ascenseur bloqué", "Appuie sur le bouton d'alarme de la cabine et attends : n'essaie pas de sortir seul."],
      ["🤒", "Malaise d'un voisin", "Appelle le 15 (ou le 112), reste avec la personne, ne lui donne rien à boire ni à manger."],
      ["🔑", "Porte claquée", "Évite les serruriers trouvés au hasard sur internet. Demande d'abord au support de la résidence."]
    ],
    en: [
      ["🔥", "Fire", "Get out without using the lift, close the door behind you, call 18. If there's smoke in the corridor, stay inside with the door shut and signal from the window."],
      ["💧", "Water leak", "Turn off the water (tap under the sink or at the meter), mop up, take photos, then report it to Colonies support."],
      ["⚡", "Power cut", "Check your flat's fuse box (circuit breaker). If the whole building is out, tell the group and support."],
      ["🛗", "Stuck in the lift", "Press the alarm button in the lift and wait: don't try to get out on your own."],
      ["🤒", "A neighbour feels unwell", "Call 15 (or 112), stay with them, don't give them anything to eat or drink."],
      ["🔑", "Locked out", "Avoid random locksmiths found online. Ask the residence support first."]
    ]
  };
  const DEF_PLACES = [
    ["🛋️", "Salle commune", "", ""], ["🎬", "Salle cinéma", "", ""], ["🧺", "Laverie", "", ""],
    ["🖨️", "Imprimante", "", ""], ["🗑️", "Local poubelles", "", ""], ["🚲", "Local vélos", "", ""], ["📦", "Boîtes aux lettres / colis", "", ""]
  ];
  const TILES = [
    ["bienvenue", "👋", "#/vivre/bienvenue"], ["laverie", "🧺", "#/vivre/laverie"], ["urgences", "🆘", "#/vivre/urgences"], ["plan", "🗺️", "#/vivre/plan"],
    ["talent", "🙌", "#/ads/talent"], ["thanks", "💛", "#/ads/thanks"], ["ride", "🚗", "#/ads/ride"], ["food", "🥕", "#/ads/food"],
    ["study", "📚", "#/ads/study"], ["outing", "🎟️", "#/ads/outing"], ["deal", "💸", "#/ads/deal"]
  ];

  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } };
  const cfg = () => window.LEONE_CONFIG || {};
  const parseLines = (txt) => String(txt || "").split("\n").map((l) => l.split("|").map((x) => x.trim())).filter((r) => r[1]);

  /* ---------- minuteur de lessive (garde la fin même si on recharge) ---------- */
  let washTick = 0;
  function washState() { const w = lsGet(LS_WASH, null); return w && w.end > Date.now() - 60e3 ? w : null; }
  function fmtLeft(ms) { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; }
  function washDone(c) {
    lsSet(LS_WASH, null);
    const msg = T(c).wDone;
    c.toast(msg);
    try { if (navigator.vibrate) navigator.vibrate([300, 150, 300]); } catch (e) { /* ignore */ }
    try {
      if ("Notification" in window && Notification.permission === "granted") {
        if (navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then((r) => r.showNotification("LEONE", { body: msg, icon: "icons/icon-192.png", tag: "leone-wash" })).catch(() => new Notification("LEONE", { body: msg }));
        else new Notification("LEONE", { body: msg });
      }
    } catch (e) { /* ignore */ }
  }
  function startWashWatch(c) {
    clearInterval(washTick);
    washTick = setInterval(() => {
      const w = washState();
      const el = document.getElementById("vvWashLeft");
      if (!w) { clearInterval(washTick); return; }
      if (Date.now() >= w.end) { clearInterval(washTick); washDone(c); if (el) render(c, "laverie"); return; }
      if (el) el.textContent = T(c).wLeft.replace("{x}", fmtLeft(w.end - Date.now()));
    }, 1000);
  }

  /* ---------- pages ---------- */
  function head(c, html) { return `<p><a class="btn btn-sm" href="#/vivre">${c.esc(T(c).back)}</a></p>${html}`; }

  function home(c) {
    const t = T(c);
    return `<div class="vv-grid">${TILES.map(([k, e, href]) => `<a class="vv-tile" href="${href}"><span class="vv-ico" aria-hidden="true">${e}</span><strong>${c.esc(t.t[k])}</strong><small>${c.esc(t.d[k])}</small></a>`).join("")}</div>`;
  }

  function laverie(c) {
    const t = T(c), url = cfg().laundryUrl || "", w = washState();
    return head(c, `<div class="panel"><h2>${t.wTitle}</h2><p>${c.esc(t.wLead)}</p>
      <div class="btn-row">${url ? `<a class="btn btn-primary" href="${c.esc(url)}" target="_blank" rel="noopener noreferrer">🧺 ${c.esc(t.wOpen)} ↗</a>` : ""}
        <a class="btn" href="#/guide">${c.esc(t.wGuide)}</a></div>
      <div class="vv-machines"><div><strong>🫧 ${c.esc(t.wWash)}</strong><p>2 · 4 · 6</p></div><div><strong>🔥 ${c.esc(t.wDry)}</strong><p>1 · 3 · 5</p></div></div></div>
      <div class="panel"><h2>${t.wTimer}</h2><p class="card-meta">${c.esc(t.wTimerLead)}</p>
      ${w ? `<p class="vv-big" id="vvWashLeft" aria-live="polite">${c.esc(t.wLeft.replace("{x}", fmtLeft(w.end - Date.now())))}</p><button type="button" class="btn btn-danger" data-wash="stop">${c.esc(t.wStop)}</button>`
        : `<div class="btn-row">${[30, 45, 60, 90, 120].map((m) => `<button type="button" class="btn" data-wash="${m}">⏱️ ${c.esc(t.wStart.replace("{x}", m))}</button>`).join("")}</div>`}</div>`);
  }

  function bienvenue(c) {
    const t = T(c), done = lsGet(LS_WELCOME, []), n = t.steps.length, x = t.steps.filter((_, i) => done.includes(i)).length;
    const wa = cfg().whatsappUrl || "";
    return head(c, `<div class="panel"><h2>${t.bTitle}</h2><p>${c.esc(t.bLead)}</p>
      <div class="vv-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${x}"><span style="width:${Math.round((x / n) * 100)}%"></span></div>
      <p class="card-meta">${c.esc(x === n ? t.bDone : t.bProg.replace("{x}", x).replace("{n}", n))}</p>
      <ol class="vv-steps">${t.steps.map(([e, label, href], i) => {
        const link = href === "wa" ? wa : href;
        return `<li class="${done.includes(i) ? "is-done" : ""}"><label><input type="checkbox" data-step="${i}" ${done.includes(i) ? "checked" : ""}> <span aria-hidden="true">${e}</span> ${c.esc(label)}</label>
          ${link ? `<a class="btn btn-sm" href="${c.esc(link)}" ${href === "wa" ? 'target="_blank" rel="noopener noreferrer"' : ""}>→</a>` : ""}</li>`;
      }).join("")}</ol></div>`);
  }

  function adminBox(c, key, rows, hint) {
    const t = T(c);
    return `<details class="panel vv-adm"><summary>${c.esc(t.admT)}</summary><p class="card-meta">${c.esc(hint)}</p>
      <textarea id="vvAdmTxt" rows="8">${c.esc(rows.map((r) => r.join(" | ")).join("\n"))}</textarea>
      <div class="btn-row"><button type="button" class="btn btn-primary" data-admsave="${key}">${c.esc(t.admSave)}</button></div></details>`;
  }

  async function plan(c, admin) {
    const t = T(c), fr = isFr(c);
    const rows = (await Store.getSetting("places", null)) || DEF_PLACES;
    const shown = rows.filter((r) => r[2] || r[3]);
    return head(c, `<div class="panel"><h2>${t.pTitle}</h2><p>${c.esc(t.pLead)}</p>
      ${shown.length ? `<ul class="vv-list">${shown.map((r) => `<li><span aria-hidden="true">${c.esc(r[0])}</span><div><strong>${c.esc(r[1])}</strong><p>${c.esc((fr ? r[2] : r[3]) || r[2] || r[3])}</p></div></li>`).join("")}</ul>`
        : `<div class="empty">${c.esc(t.pNone)}</div>`}</div>
      ${admin ? adminBox(c, "places", rows, t.admHint) : ""}`);
  }

  async function urgences(c, admin) {
    const t = T(c), fr = isFr(c);
    const contacts = (await Store.getSetting("contacts", null)) || [];
    const tel = (n) => `tel:${String(n).replace(/[^0-9+]/g, "")}`;
    const fmtNum = (n) => (n.length === 10 ? n.replace(/(\d{2})(?=\d)/g, "$1 ") : n);
    const target = (v) => (/^https:\/\//.test(v) ? v : /^[0-9+ .]{3,}$/.test(v) ? tel(v) : "");
    return head(c, `<div class="panel"><h2>${t.uTitle}</h2><p>${c.esc(t.uLead)}</p>
      <ul class="vv-sos">${SOS.map(([n, e, f, en]) => `<li><a href="${tel(n)}"><span class="vv-num">${e} ${c.esc(fmtNum(n))}</span><span>${c.esc(fr ? f : en)}</span></a></li>`).join("")}</ul></div>
      ${contacts.length ? `<div class="panel"><h2>${t.uResidence}</h2><ul class="vv-list">${contacts.map((r) => {
        const href = target(r[2] || "");
        return `<li><span aria-hidden="true">${c.esc(r[0])}</span><div><strong>${c.esc(r[1])}</strong>${r[3] ? `<p>${c.esc(r[3])}</p>` : ""}</div>${href ? `<a class="btn btn-sm" href="${c.esc(href)}" ${href.startsWith("https") ? 'target="_blank" rel="noopener noreferrer"' : ""}>${c.esc(r[2])}</a>` : r[2] ? `<span class="card-meta">${c.esc(r[2])}</span>` : ""}</li>`;
      }).join("")}</ul></div>` : ""}
      <div class="panel"><p>${c.esc(t.uProblem)}</p><a class="btn" href="#/report">🛠️ ${c.esc(t.uReport)}</a></div>
      <div class="panel"><h2>${t.uReflex}</h2><ul class="vv-list">${REFLEX[fr ? "fr" : "en"].map(([e, h, p]) => `<li><span aria-hidden="true">${e}</span><div><strong>${c.esc(h)}</strong><p>${c.esc(p)}</p></div></li>`).join("")}</ul></div>
      ${admin ? adminBox(c, "contacts", contacts, t.admHintC) : ""}`);
  }

  async function render(c, sub) {
    const t = T(c), root = c.$("#vvRoot");
    c.$("#vvTitle").textContent = sub && t.t[sub] ? t.t[sub] : t.title;
    c.$("#vvLead").textContent = sub ? "" : t.lead;
    const admin = ["plan", "urgences"].includes(sub) ? await Store.isAdmin().catch(() => false) : false;
    root.innerHTML = sub === "laverie" ? laverie(c) : sub === "bienvenue" ? bienvenue(c) : sub === "plan" ? await plan(c, admin)
      : sub === "urgences" ? await urgences(c, admin) : home(c);
    if (sub === "laverie" && washState()) startWashWatch(c);
    root.onclick = async (e) => {
      const wb = e.target.closest("[data-wash]"), sv = e.target.closest("[data-admsave]");
      if (wb) {
        if (wb.dataset.wash === "stop") { lsSet(LS_WASH, null); clearInterval(washTick); }
        else {
          lsSet(LS_WASH, { end: Date.now() + Number(wb.dataset.wash) * 60e3 });
          try { if ("Notification" in window && Notification.permission === "default") Notification.requestPermission(); } catch (er) { /* ignore */ }
        }
        return render(c, "laverie");
      }
      if (sv) {
        const rows = parseLines(c.$("#vvAdmTxt").value).slice(0, 40).map((r) => [r[0] || "📍", r[1].slice(0, 60), (r[2] || "").slice(0, 200), (r[3] || "").slice(0, 200)]);
        if (!c.sensitiveOk(rows.map((r) => r.join(" ")).join("\n"))) return;
        try { await Store.saveSetting(sv.dataset.admsave, rows); c.toast(t.admSaved); render(c, sub); } catch (err) { c.toast(c.errMsg(err)); }
      }
    };
    root.onchange = (e) => {
      const cb = e.target.closest("[data-step]");
      if (!cb) return;
      const i = Number(cb.dataset.step), done = lsGet(LS_WELCOME, []).filter((x) => x !== i);
      if (cb.checked) done.push(i);
      lsSet(LS_WELCOME, done);
      render(c, "bienvenue");
    };
  }
  // le minuteur continue de surveiller même si on change de page
  function boot(c) { if (washState()) startWashWatch(c); }
  window.LEONE_VIVRE = { render, boot };
})();
