/* LEONE — 📲 Appli en plus : lien « 🌐 Traduire » sur les textes des résidents, export de tous mes événements
   dans mon agenda (.ics) et bandeau « hors ligne » quand le site affiche les dernières données enregistrées. */
(function () {
  "use strict";
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  /** Lien vers Google Traduction (ouvert seulement si la personne clique : rien n'est envoyé sinon). */
  function tr(c, text) {
    const t = String(text || "").trim();
    if (t.length < 4) return "";
    const tl = String(c.lang() || "fr").split("-")[0].replace("gcf", "fr");
    const url = `https://translate.google.com/?sl=auto&tl=${encodeURIComponent(tl)}&text=${encodeURIComponent(t.slice(0, 1500))}&op=translate`;
    return `<a class="tr-link" href="${c.esc(url)}" target="_blank" rel="noopener noreferrer">🌐 ${c.esc(isFr(c) ? "Traduire" : "Translate")}</a>`;
  }
  /** 📅 Tous mes événements à venir (réponse oui / peut-être) dans un seul fichier .ics */
  async function exportMine(c) {
    const fr = isFr(c);
    const evs = (await Store.listEvents()).filter((e) => e.start && new Date(e.end || e.start) > Date.now()).slice(0, 40);
    const mine = await Promise.all(evs.map((e) => Store.myResponse(e.id).then((r) => (r && r.status !== "no" ? e : null)).catch(() => null)));
    const list = mine.filter(Boolean);
    if (!list.length) { c.toast(fr ? "Tu n'as répondu à aucun événement à venir." : "You haven't replied to any upcoming event."); return; }
    const vevents = list.map((e) => { const ics = LEONE_COMM.buildIcs(c, e); return ics.slice(ics.indexOf("BEGIN:VEVENT"), ics.lastIndexOf("END:VCALENDAR")); }).join("");
    const first = LEONE_COMM.buildIcs(c, list[0]);
    const all = first.slice(0, first.indexOf("BEGIN:VEVENT")) + vevents + "END:VCALENDAR\r\n";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([all], { type: "text/calendar;charset=utf-8" }));
    a.download = "leone-mes-evenements.ics"; document.body.appendChild(a); a.click(); a.remove();
    c.toast(fr ? `📅 ${list.length} événement(s) prêts pour ton agenda ✓` : `📅 ${list.length} event(s) ready for your calendar ✓`);
  }
  function appPanel(c) {
    const fr = isFr(c), root = c.$("#appRoot"); if (!root || root.querySelector("#appCal")) return;
    const box = document.createElement("div");
    box.className = "panel"; box.id = "appCal"; box.style.marginTop = "24px";
    box.innerHTML = `<h2>📅 ${c.esc(fr ? "Mon agenda" : "My calendar")}</h2>
      <p class="card-meta">${c.esc(fr ? "Ajoute d'un coup tous les événements où tu as répondu « Oui » ou « Peut-être » (Google Agenda, iPhone, Outlook), avec un rappel 2 h avant. Refais-le quand tu t'inscris à de nouveaux événements."
        : "Add every event you said “Yes” or “Maybe” to in one go (Google Calendar, iPhone, Outlook), with a reminder 2 h before. Do it again when you sign up for new events.")}</p>
      <button type="button" class="btn btn-primary" id="appCalBtn">📅 ${c.esc(fr ? "Ajouter mes événements à mon agenda" : "Add my events to my calendar")}</button>
      <p class="card-meta">💡 ${c.esc(fr ? "Astuce : appui long sur l'icône LEONE (appli installée) pour aller directement aux événements, à la laverie ou à la cuisine."
        : "Tip: long-press the LEONE icon (installed app) to jump straight to events, laundry or the kitchen.")}</p>`;
    root.appendChild(box);
    box.querySelector("#appCalBtn").onclick = () => exportMine(c).catch((e) => c.toast(c.errMsg(e)));
  }
  /** 📴 Hors ligne : bandeau discret tant que le réseau manque */
  function offlineBar(c) {
    const show = () => {
      let b = document.getElementById("offlineBar");
      if (navigator.onLine === false || window.LEONE_FROM_CACHE) {
        if (!b) { b = document.createElement("div"); b.id = "offlineBar"; b.className = "offline-bar"; b.setAttribute("role", "status"); document.body.appendChild(b); }
        b.textContent = isFr(c) ? "📴 Hors ligne : dernières infos enregistrées" : "📴 Offline: showing the last saved info";
      } else if (b) b.remove();
    };
    addEventListener("online", () => { window.LEONE_FROM_CACHE = false; show(); });
    addEventListener("offline", show);
    addEventListener("leone:cache", show);
    show();
  }
  window.LEONE_APPX = { tr, exportMine, appPanel, offlineBar };
})();
