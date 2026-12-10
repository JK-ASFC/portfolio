/* LEONE — imprimante de la résidence : page d'installation (PC, Mac, iPhone, Android),
   envoi des scans par mail, réglages dans Organiser et affiche A4 à imprimer avec QR code.
   Le modèle peut changer : tout se règle dans Organiser → 🖨️ Imprimante (aucune donnée en dur).
   Jamais de mot de passe Wi-Fi ici : le site est public. */
(function () {
  "use strict";
  const MOPRIA = "https://play.google.com/store/apps/details?id=org.mopria.printplugin";
  const TX = {
    fr: {
      title: "🖨️ Imprimante de la résidence", lead: "Imprimer et scanner depuis ton ordinateur ou ton téléphone.",
      soon: "🕒 L'imprimante arrive bientôt : les liens d'installation seront ajoutés ici dès qu'elle sera branchée.",
      model: "Modèle", where: "Où", wifi: "Réseau Wi-Fi", wifiHint: "Ton appareil doit être connecté à ce réseau pour trouver l'imprimante.",
      yours: "Ton appareil", detected: "On a reconnu : {x}", other: "Autre appareil",
      win: "Windows (PC)", mac: "Mac", ios: "iPhone / iPad", android: "Android",
      dlWin: "⬇️ Télécharger le pilote Windows", dlMac: "⬇️ Télécharger le pilote Mac", appIos: "📲 Installer l'application", appAndroid: "📲 Installer le service d'impression",
      stepsWin: ["Connecte ton PC au Wi-Fi de la résidence.", "Télécharge et installe le pilote avec le bouton ci-dessus (double-clic sur le fichier, puis « Suivant »).", "Sinon : Paramètres → Bluetooth et appareils → Imprimantes et scanners → « Ajouter un appareil », puis choisis {p}.", "Pour imprimer : Fichier → Imprimer (Ctrl + P) → choisis {p}."],
      stepsWinNo: ["Connecte ton PC au Wi-Fi de la résidence.", "Paramètres → Bluetooth et appareils → Imprimantes et scanners → « Ajouter un appareil ».", "Choisis {p} dans la liste : Windows installe le pilote tout seul.", "Pour imprimer : Fichier → Imprimer (Ctrl + P) → choisis {p}."],
      stepsMac: ["Connecte ton Mac au Wi-Fi de la résidence.", "Réglages Système → Imprimantes et scanners → « Ajouter une imprimante » (+), puis choisis {p}.", "Si le Mac le demande, installe le pilote avec le bouton ci-dessus.", "Pour imprimer : Fichier → Imprimer (⌘ + P) → choisis {p}."],
      stepsIos: ["Connecte ton iPhone au Wi-Fi de la résidence.", "Rien à installer : l'iPhone trouve l'imprimante tout seul (AirPrint).", "Ouvre ton document ou ta photo → bouton Partager → « Imprimer » → choisis {p}."],
      stepsAndroid: ["Connecte ton téléphone au Wi-Fi de la résidence.", "Souvent rien à installer. Si l'imprimante n'apparaît pas, installe le service d'impression avec le bouton ci-dessus.", "Ouvre ton document → menu ⋮ ou Partager → « Imprimer » → choisis {p}."],
      thePrinter: "l'imprimante de la résidence",
      scanT: "📧 Scanner un document", scanLead: "Les scans sont envoyés par mail depuis une adresse générique de la résidence.",
      scanSteps: ["Pose ton document sur la vitre (ou dans le chargeur).", "Sur l'écran de l'imprimante : « Numériser » → « E-mail ».", "Tape TON adresse mail et valide : le scan arrive dans ta boîte en PDF."],
      scanFrom: "Les scans arrivent depuis :", scanSpam: "Tu ne le vois pas ? Regarde dans tes spams et ajoute cette adresse à tes contacts.",
      scanNo: "L'adresse d'envoi des scans sera indiquée ici.",
      copy: "📋 Copier", copied: "Adresse copiée ✓", notesT: "ℹ️ Bon à savoir",
      help: "Un souci avec l'imprimante (papier, encre, bourrage) ?", helpBtn: "🛠️ Le signaler",
      edit: "✏️ Modifier les réglages", poster: "🖨️ Affiche à imprimer",
      // organiser
      admT: "🖨️ Imprimante", admLead: "Tout ce qui s'affiche sur la page Imprimante et sur l'affiche. Laisse vide ce que tu ne connais pas encore : la page affiche alors des étapes génériques.",
      fName: "Nom affiché", fNamePh: "ex. Imprimante LEONE", fModel: "Marque et modèle", fModelPh: "ex. HP OfficeJet Pro 9010",
      fPlace: "Emplacement", fPlacePh: "ex. Salle commune, à côté de la TV", fWifi: "Nom du réseau Wi-Fi (jamais le mot de passe)", fWifiPh: "ex. LEONE-Residents",
      fLinks: "Liens d'installation (https://, site officiel de la marque)", fWin: "Pilote Windows", fMac: "Pilote Mac (souvent inutile : AirPrint)", fIos: "Appli iPhone (facultatif)", fAndroid: "Appli / service Android (vide = Mopria Print Service)",
      fScan: "Adresse mail générique des scans", fScanPh: "ex. scan.leone@gmail.com",
      fNotes: "Bon à savoir (FR)", fNotesEn: "Bon à savoir (EN)", fNotesPh: "ex. Papier dans le placard du bas, 20 pages max par personne et par jour.",
      save: "Enregistrer", saved: "Enregistré ✓", badUrl: "Les liens doivent commencer par https://", badMail: "Adresse mail invalide.",
      view: "👀 Voir la page", printNow: "🖨️ Imprimer l'affiche", close: "Fermer", posterLead: "Affiche A4 en français et en anglais. Choisis « Imprimer » ou « Enregistrer en PDF ».",
      // affiche (bilingue)
      pTitle: "Imprimer & scanner", pTitleEn: "Print & scan",
      pScan: "Scanne ce QR code avec ton téléphone", pScanEn: "Scan this QR code with your phone",
      pScanSub: "Il t'indique quoi installer selon ton appareil.", pScanSubEn: "It tells you what to install for your device.",
      pPc: "Sur ordinateur, va sur", pPcEn: "On a computer, go to",
      pMail: "Scans envoyés par mail depuis", pMailEn: "Scans are emailed from",
      pWifi: "Wi-Fi", pWhere: "Emplacement", pWhereEn: "Location"
    },
    en: {
      title: "🖨️ Residence printer", lead: "Print and scan from your computer or your phone.",
      soon: "🕒 The printer is coming soon: install links will be added here as soon as it's plugged in.",
      model: "Model", where: "Where", wifi: "Wi-Fi network", wifiHint: "Your device must be on this network to find the printer.",
      yours: "Your device", detected: "We detected: {x}", other: "Other device",
      win: "Windows (PC)", mac: "Mac", ios: "iPhone / iPad", android: "Android",
      dlWin: "⬇️ Download the Windows driver", dlMac: "⬇️ Download the Mac driver", appIos: "📲 Install the app", appAndroid: "📲 Install the print service",
      stepsWin: ["Connect your PC to the residence Wi-Fi.", "Download and install the driver with the button above (double-click the file, then “Next”).", "Otherwise: Settings → Bluetooth & devices → Printers & scanners → “Add device”, then pick {p}.", "To print: File → Print (Ctrl + P) → pick {p}."],
      stepsWinNo: ["Connect your PC to the residence Wi-Fi.", "Settings → Bluetooth & devices → Printers & scanners → “Add device”.", "Pick {p} from the list: Windows installs the driver by itself.", "To print: File → Print (Ctrl + P) → pick {p}."],
      stepsMac: ["Connect your Mac to the residence Wi-Fi.", "System Settings → Printers & Scanners → “Add Printer” (+), then pick {p}.", "If your Mac asks for it, install the driver with the button above.", "To print: File → Print (⌘ + P) → pick {p}."],
      stepsIos: ["Connect your iPhone to the residence Wi-Fi.", "Nothing to install: the iPhone finds the printer by itself (AirPrint).", "Open your document or photo → Share button → “Print” → pick {p}."],
      stepsAndroid: ["Connect your phone to the residence Wi-Fi.", "Usually nothing to install. If the printer doesn't show up, install the print service with the button above.", "Open your document → ⋮ menu or Share → “Print” → pick {p}."],
      thePrinter: "the residence printer",
      scanT: "📧 Scan a document", scanLead: "Scans are emailed from a shared residence address.",
      scanSteps: ["Put your document on the glass (or in the feeder).", "On the printer screen: “Scan” → “Email”.", "Type YOUR email address and confirm: the scan lands in your inbox as a PDF."],
      scanFrom: "Scans come from:", scanSpam: "Can't see it? Check your spam folder and add this address to your contacts.",
      scanNo: "The address scans are sent from will be shown here.",
      copy: "📋 Copy", copied: "Address copied ✓", notesT: "ℹ️ Good to know",
      help: "A problem with the printer (paper, ink, jam)?", helpBtn: "🛠️ Report it",
      edit: "✏️ Edit settings", poster: "🖨️ Poster to print",
      admT: "🖨️ Printer", admLead: "Everything shown on the Printer page and on the poster. Leave blank what you don't know yet: the page then shows generic steps.",
      fName: "Display name", fNamePh: "e.g. LEONE printer", fModel: "Brand and model", fModelPh: "e.g. HP OfficeJet Pro 9010",
      fPlace: "Location", fPlacePh: "e.g. Common room, next to the TV", fWifi: "Wi-Fi network name (never the password)", fWifiPh: "e.g. LEONE-Residents",
      fLinks: "Install links (https://, the brand's official website)", fWin: "Windows driver", fMac: "Mac driver (often unneeded: AirPrint)", fIos: "iPhone app (optional)", fAndroid: "Android app / service (blank = Mopria Print Service)",
      fScan: "Shared email address for scans", fScanPh: "e.g. scan.leone@gmail.com",
      fNotes: "Good to know (FR)", fNotesEn: "Good to know (EN)", fNotesPh: "e.g. Paper in the bottom cupboard, 20 pages max per person per day.",
      save: "Save", saved: "Saved ✓", badUrl: "Links must start with https://", badMail: "Invalid email address.",
      view: "👀 View the page", printNow: "🖨️ Print the poster", close: "Close", posterLead: "A4 poster in French and English. Choose “Print” or “Save as PDF”.",
      pTitle: "Imprimer & scanner", pTitleEn: "Print & scan",
      pScan: "Scanne ce QR code avec ton téléphone", pScanEn: "Scan this QR code with your phone",
      pScanSub: "Il t'indique quoi installer selon ton appareil.", pScanSubEn: "It tells you what to install for your device.",
      pPc: "Sur ordinateur, va sur", pPcEn: "On a computer, go to",
      pMail: "Scans envoyés par mail depuis", pMailEn: "Scans are emailed from",
      pWifi: "Wi-Fi", pWhere: "Emplacement", pWhereEn: "Location"
    }
  };
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const T = (c) => (isFr(c) ? TX.fr : TX.en);
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  const site = () => location.origin + location.pathname.replace(/[^/]*$/, "");
  const pageUrl = () => site() + "#/printer";
  const okUrl = (u) => /^https:\/\/[^\s"<>]+$/.test(String(u || ""));

  /** Appareil de la personne : "ios", "android", "mac", "win" ou "other". */
  function device() {
    const ua = navigator.userAgent || "";
    if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
    if (/Android/.test(ua)) return "android";
    if (/Macintosh|Mac OS X/.test(ua)) return "mac";
    if (/Windows/.test(ua)) return "win";
    return "other";
  }
  const ICON = { win: "💻", mac: "🍎", ios: "📱", android: "🤖" };

  function platformHTML(c, p, key, open) {
    const L = T(c), e = c.esc, name = p.name || L.thePrinter;
    const link = { win: p.win, mac: p.mac, ios: p.ios, android: p.android || MOPRIA }[key];
    const label = { win: L.dlWin, mac: L.dlMac, ios: L.appIos, android: L.appAndroid }[key];
    const steps = key === "win" ? (p.win ? L.stepsWin : L.stepsWinNo) : key === "mac" ? L.stepsMac : key === "ios" ? L.stepsIos : L.stepsAndroid;
    return `<details class="panel pr-os" data-os="${key}" ${open ? "open" : ""}>
      <summary><span aria-hidden="true">${ICON[key]}</span> ${e(L[key])}</summary>
      ${okUrl(link) ? `<p><a class="btn ${open ? "btn-primary" : ""}" href="${e(link)}" target="_blank" rel="noopener">${e(label)} ↗</a></p>` : ""}
      <ol class="pr-steps">${steps.map((s) => `<li>${e(fill(s, { p: "« " + name + " »" }))}</li>`).join("")}</ol>
    </details>`;
  }

  async function render(c) {
    const root = c.$("#printerRoot"), L = T(c), e = c.esc, fr = isFr(c);
    const [p, admin] = await Promise.all([Store.printerGet(), Store.isAdmin().catch(() => false)]);
    const configured = Boolean(p.name || p.model || p.win || p.mac || p.ios || p.android || p.scanEmail);
    const dev = device();
    const order = ["win", "mac", "ios", "android"];
    if (order.includes(dev)) order.sort((a, b) => (a === dev ? -1 : b === dev ? 1 : 0));
    const notes = fr ? p.notes : p.notes_en || p.notes;
    const place = fr ? p.place : p.place_en || p.place;
    root.innerHTML = `
      ${admin ? `<div class="btn-row"><a class="btn btn-sm" href="#/admin/printer">${e(L.edit)}</a><button class="btn btn-sm" type="button" data-prposter>${e(L.poster)}</button></div>` : ""}
      ${configured ? "" : `<p class="notice">${e(L.soon)}</p>`}
      ${p.name || p.model || place || p.wifi ? `<div class="panel pr-facts">
        ${p.name ? `<h2>${e(p.name)}</h2>` : ""}
        <ul class="pr-facts-l">
          ${p.model ? `<li><span>${e(L.model)}</span> <strong>${e(p.model)}</strong></li>` : ""}
          ${place ? `<li><span>📍 ${e(L.where)}</span> <strong>${e(place)}</strong></li>` : ""}
          ${p.wifi ? `<li><span>📶 ${e(L.wifi)}</span> <strong>${e(p.wifi)}</strong><br><small class="card-meta">${e(L.wifiHint)}</small></li>` : ""}
        </ul></div>` : ""}
      <h2 class="pr-h">${e(L.yours)}</h2>
      ${dev !== "other" ? `<p class="card-meta">${e(fill(L.detected, { x: ICON[dev] + " " + L[dev] }))}</p>` : ""}
      ${order.map((k) => platformHTML(c, p, k, k === dev)).join("")}
      <div class="panel pr-scan">
        <h2>${e(L.scanT)}</h2><p class="card-meta">${e(L.scanLead)}</p>
        <ol class="pr-steps">${L.scanSteps.map((s) => `<li>${e(s)}</li>`).join("")}</ol>
        ${p.scanEmail ? `<p>${e(L.scanFrom)}</p><div class="pr-mail"><code>${e(p.scanEmail)}</code><button type="button" class="btn btn-sm" data-prcopy>${e(L.copy)}</button></div><p class="card-meta">${e(L.scanSpam)}</p>` : `<p class="card-meta">${e(L.scanNo)}</p>`}
      </div>
      ${notes ? `<div class="panel"><h2>${e(L.notesT)}</h2><p class="pr-notes">${e(notes)}</p></div>` : ""}
      <p class="card-meta pr-help">${e(L.help)} <a href="#/report">${e(L.helpBtn)}</a></p>`;
    const cp = root.querySelector("[data-prcopy]");
    if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(p.scanEmail); c.toast(L.copied); } catch (err) { /* sélection manuelle */ } };
    const pb = root.querySelector("[data-prposter]");
    if (pb) pb.onclick = () => openPoster(c, p);
  }

  /* ---------- Affiche A4 (bilingue) ---------- */
  function posterHTML(c, p) {
    const L = TX.fr, e = c.esc;
    const qr = window.LEONE_QR ? LEONE_QR.svg(pageUrl(), { dark: "#14123a", light: "#ffffff", label: "QR code" }) : "";
    const short = pageUrl().replace(/^https?:\/\//, "");
    const os = (k, fr, en) => `<div class="pp-os"><span aria-hidden="true">${ICON[k]}</span><strong>${e(fr)}</strong><small>${e(en)}</small></div>`;
    return `<div class="pp-sheet">
      <div class="pp-top"><span class="pp-logo" aria-hidden="true"></span><span class="pp-brand">LEONE</span></div>
      <h1 class="pp-title">🖨️ ${e(L.pTitle)}<span>${e(L.pTitleEn)}</span></h1>
      ${p.name || p.model ? `<p class="pp-model">${e([p.name, p.model].filter(Boolean).join(" · "))}</p>` : ""}
      <div class="pp-qr">${qr}</div>
      <p class="pp-scan">📱 ${e(L.pScan)}<span>${e(L.pScanEn)}</span></p>
      <p class="pp-sub">${e(L.pScanSub)} · <em>${e(L.pScanSubEn)}</em></p>
      <div class="pp-oses">${os("ios", "iPhone / iPad", "AirPrint")}${os("android", "Android", "Mopria")}${os("win", "Windows", "PC")}${os("mac", "Mac", "macOS")}</div>
      <p class="pp-pc">💻 ${e(L.pPc)} / <em>${e(L.pPcEn)}</em><br><strong>${e(short)}</strong></p>
      <div class="pp-info">
        ${p.wifi ? `<div><span>📶 ${e(L.pWifi)}</span><strong>${e(p.wifi)}</strong></div>` : ""}
        ${p.place ? `<div><span>📍 ${e(L.pWhere)} / ${e(L.pWhereEn)}</span><strong>${e(p.place)}${p.place_en && p.place_en !== p.place ? ` <em>· ${e(p.place_en)}</em>` : ""}</strong></div>` : ""}
        ${p.scanEmail ? `<div><span>📧 ${e(L.pMail)} / ${e(L.pMailEn)}</span><strong>${e(p.scanEmail)}</strong></div>` : ""}
      </div>
    </div>`;
  }

  function openPoster(c, p) {
    const L = T(c);
    let dlg = document.getElementById("printPoster");
    if (!dlg) {
      dlg = document.createElement("dialog"); dlg.id = "printPoster"; dlg.className = "cine-dialog pr-dialog";
      document.body.appendChild(dlg);
      dlg.addEventListener("click", (ev) => { if (ev.target === dlg || ev.target.closest("[data-close]")) dlg.close(); });
      dlg.addEventListener("close", () => document.body.classList.remove("print-poster"));
    }
    dlg.innerHTML = `<div class="cine-dialog-box"><button class="icon-btn cine-dialog-close" data-close aria-label="${c.esc(L.close)}">✕</button>
      <h2>${c.esc(L.poster)}</h2><p class="card-meta pp-noprint">${c.esc(L.posterLead)}</p>
      <div class="btn-row pp-noprint"><button class="btn btn-primary" type="button" data-pprint>${c.esc(L.printNow)}</button></div>
      <div class="pp-wrap">${posterHTML(c, p)}</div></div>`;
    dlg.querySelector("[data-pprint]").onclick = () => {
      document.body.classList.add("print-poster");
      const done = () => { document.body.classList.remove("print-poster"); window.removeEventListener("afterprint", done); };
      window.addEventListener("afterprint", done);
      window.print();
    };
    if (!dlg.open) dlg.showModal();
  }

  /* ---------- Organiser ---------- */
  async function renderAdmin(c, tabs) {
    const root = c.$("#adminRoot"), L = T(c), e = c.esc;
    const p = await Store.printerGet();
    const f = (name, label, ph, type = "text", max = 120) => `<div class="field"><label for="pr_${name}">${e(label)}</label><input id="pr_${name}" name="${name}" type="${type}" maxlength="${max}" placeholder="${e(ph || "")}" value="${e(p[name] || "")}"></div>`;
    root.innerHTML = `${tabs}
      <form class="panel form" id="prForm" novalidate>
        <h2>${e(L.admT)}</h2><p class="card-meta">${e(L.admLead)}</p>
        <div class="row">${f("name", L.fName, L.fNamePh, "text", 60)}${f("model", L.fModel, L.fModelPh, "text", 60)}</div>
        <div class="row">${f("place", L.fPlace + " (FR)", L.fPlacePh, "text", 80)}${f("place_en", L.fPlace + " (EN)", "", "text", 80)}</div>
        ${f("wifi", L.fWifi, L.fWifiPh, "text", 40)}
        <h3>${e(L.fLinks)}</h3>
        ${f("win", "💻 " + L.fWin, "https://", "url", 300)}${f("mac", "🍎 " + L.fMac, "https://", "url", 300)}
        ${f("ios", "📱 " + L.fIos, "https://apps.apple.com/…", "url", 300)}${f("android", "🤖 " + L.fAndroid, MOPRIA, "url", 300)}
        ${f("scanEmail", "📧 " + L.fScan, L.fScanPh, "email", 120)}
        <div class="field"><label for="pr_notes">${e(L.fNotes)}</label><textarea id="pr_notes" name="notes" rows="2" maxlength="400" placeholder="${e(L.fNotesPh)}">${e(p.notes || "")}</textarea></div>
        <div class="field"><label for="pr_notes_en">${e(L.fNotesEn)}</label><textarea id="pr_notes_en" name="notes_en" rows="2" maxlength="400">${e(p.notes_en || "")}</textarea></div>
        <div class="btn-row"><button class="btn btn-primary" type="submit">${e(L.save)}</button><a class="btn" href="#/printer">${e(L.view)}</a><button class="btn" type="button" data-prposter>${e(L.poster)}</button></div>
      </form>`;
    const form = c.$("#prForm");
    const read = () => Object.fromEntries(["name", "model", "place", "place_en", "wifi", "win", "mac", "ios", "android", "scanEmail", "notes", "notes_en"].map((k) => [k, form[k].value.trim()]));
    form.querySelector("[data-prposter]").onclick = () => openPoster(c, read());
    form.onsubmit = async (ev) => {
      ev.preventDefault();
      const d = read();
      if (["win", "mac", "ios", "android"].some((k) => d[k] && !okUrl(d[k]))) { c.toast(L.badUrl); return; }
      if (d.scanEmail && !/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(d.scanEmail)) { c.toast(L.badMail); return; }
      try { await Store.printerSave(d); c.toast(L.saved); renderAdmin(c, tabs); } catch (err) { c.toast(c.errMsg(err)); }
    };
  }

  window.LEONE_PRINTER = { render, renderAdmin, device, posterHTML, openPoster };
})();
