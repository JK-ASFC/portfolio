/* LEONE — imprimante de la résidence : Canon PIXMA TS4150i (192.168.1.115, Wi-Fi « Leone R+1 »).
   Page #/printer : modèle 3D animé, état en direct (envoyé par le hub de la résidence), installation en un clic
   pour chaque appareil (Windows .exe sans Microsoft Store, profil Apple pour iPhone / iPad / Mac, Android Mopria),
   scanner depuis le navigateur (hub), page web de l'imprimante, réglages Organiser et affiche A4 avec QR code.
   Jamais de mot de passe Wi-Fi ici : le site est public. */
(function () {
  "use strict";
  const MOPRIA = "https://play.google.com/store/apps/details?id=org.mopria.printplugin";
  const CANON_PRINT_IOS = "https://apps.apple.com/fr/app/canon-print/id664425773";
  const CANON_PRINT_ANDROID = "https://play.google.com/store/apps/details?id=jp.co.canon.bsd.ad.pixmaprint";
  const CANON_SUPPORT = "https://www.canon.fr/support/consumer/products/printers/pixma/ts-series/pixma-ts4150i.html";
  const CANON_INK = "https://www.canon.fr/store/pixma-ts-4150i-cartridges/";
  const EXE = "printer/Installer-Imprimante-LEONE.exe";
  const PROFILE = "printer/LEONE-Imprimante.mobileconfig";
  const DEF = { name: "Imprimante LEONE", model: "Canon PIXMA TS4150i", ip: "192.168.1.115", wifi: "Leone R+1" };
  const TX = {
    fr: {
      lead: "Imprimer et scanner depuis ton ordinateur ou ton téléphone.",
      live: "État en direct", ready: "Prête", busy: "Impression en cours", stopped: "En pause / problème", offline: "Hors ligne", unknown: "État inconnu",
      seen: "mis à jour {x}", now: "à l'instant", min: "il y a {n} min", hour: "il y a {n} h", day: "il y a {n} j",
      noHub: "L'état en direct (encre, papier) s'affichera ici dès que le hub de la résidence sera branché.",
      inkT: "Encre", inkUnknown: "niveau inconnu", inkLow: "bientôt vide", buyInk: "🛒 Cartouches PG-595 / CL-586", pages: "{n} pages imprimées", fw: "Version {x}",
      al: { paper: "📄 Plus de papier : remets des feuilles A4 dans le bac arrière.", jam: "⚠️ Bourrage papier : ouvre le capot et retire la feuille doucement.", cover: "⚠️ Capot ouvert : referme-le.", "ink-empty": "🖍️ Une cartouche est vide.", offline: "📴 L'imprimante ne répond pas (éteinte ou Wi-Fi coupé)." },
      inkAl: "🖍️ Encre bientôt vide : {x}",
      yours: "Installer sur ton appareil", detected: "Ton appareil : {x}", other: "Autres appareils",
      win: "Windows (PC)", mac: "Mac", ios: "iPhone / iPad", android: "Android",
      wifiFirst: "Connecte-toi d'abord au Wi-Fi « {w} ».",
      exeBtn: "⬇️ Installer l'imprimante (Windows)", exeSub: "Programme LEONE · sans Microsoft Store · 90 Ko",
      exeSteps: ["Télécharge et ouvre « Installer-Imprimante-LEONE.exe ».", "Si Windows affiche « Windows a protégé votre ordinateur » : clique « Informations complémentaires » puis « Exécuter quand même » (le programme LEONE n'est pas signé, c'est normal).", "Accepte la demande d'autorisation, puis « Oui » : c'est installé, avec une page de test si tu veux.", "Pour imprimer : Fichier → Imprimer (Ctrl + P) → « Imprimante LEONE »."],
      winManual: "Sans le programme : Paramètres → Bluetooth et appareils → Imprimantes et scanners → « Ajouter un appareil » → « Canon TS4100i series ». Si elle n'apparaît pas : « Ajouter manuellement » → « Ajouter une imprimante à l'aide d'une adresse IP » → {ip}.",
      canonFull: "🧰 Pilotes complets Canon (facultatif)",
      profBtnMac: "⬇️ Profil d'installation (Mac)", profBtnIos: "⬇️ Installer l'imprimante (iPhone / iPad)", profSub: "Profil LEONE · ajoute l'imprimante AirPrint",
      macSteps: ["Télécharge le profil et ouvre-le.", "Réglages Système → Confidentialité et sécurité → Profils (ou « Profil téléchargé ») → « Installer ».", "Réglages Système → Imprimantes et scanners → « Ajouter une imprimante » (+) → « Imprimante LEONE » ou « Canon TS4100i series » (AirPrint, rien d'autre à installer).", "Sans le profil : « + » → onglet IP → adresse {ip}, protocole IPP → Utiliser : AirPrint.", "Pour scanner sur Mac : app « Transfert d'images » → Canon TS4100i series."],
      iosSteps: ["Ouvre ce lien dans Safari et touche « Autoriser ».", "Réglages → « Profil téléchargé » (tout en haut) → « Installer ».", "Ouvre un document ou une photo → Partager → « Imprimer » → « Imprimante LEONE ».", "Pour scanner depuis le téléphone : app Canon PRINT, ou la page « Scanner » ci-dessous."],
      andBtn: "⬇️ Service d'impression Mopria", andSteps: ["Installe « Mopria Print Service » (ou utilise le « Service d'impression par défaut » déjà présent).", "Ouvre un document → menu ⋮ ou Partager → « Imprimer » → choisis « Canon TS4100i series ».", "Si elle n'apparaît pas : Paramètres → Appareils connectés → Impression → Service d'impression par défaut → ⋮ → « Ajouter une imprimante » → adresse IP {ip}.", "Pour scanner depuis le téléphone : app Canon PRINT, ou la page « Scanner » ci-dessous."],
      canonApp: "📲 App Canon PRINT (scan et encre)", adminLink: "🔗 Lien ajouté par les organisateurs",
      scanT: "📠 Scanner", scanLead: "Pose ton document face vers la vitre, puis scanne depuis ton téléphone ou ton ordinateur : PDF ou JPEG à télécharger, ou envoyé par mail.",
      scanBtn: "📠 Ouvrir le scanner LEONE", scanNote: "Fonctionne seulement sur le Wi-Fi « {w} ».", scanNoHub: "Le scanner dans le navigateur arrive bientôt (hub de la résidence). En attendant : app Canon PRINT (téléphone), « Transfert d'images » (Mac) ou « Fax et numérisation Windows » (PC).",
      scanFrom: "Les scans envoyés par mail viennent de :", scanSpam: "Pas reçu ? Regarde dans tes spams et ajoute cette adresse à tes contacts.",
      copy: "📋 Copier", copied: "Copié ✓",
      remoteT: "🛠️ Page de l'imprimante", remoteP: "Niveaux d'encre, réglages et mise à jour du logiciel de l'imprimante, directement chez elle (sur le Wi-Fi « {w} »).", remoteBtn: "🌐 Ouvrir {ip}",
      specsT: "📋 Fiche de l'imprimante", specs: [["🖨️", "Impression couleur jet d'encre, A4"], ["📠", "Scanner à plat A4, jusqu'à 1200 dpi"], ["📶", "Wi-Fi 2,4 / 5 GHz · AirPrint · Mopria"], ["🖍️", "Cartouches PG-595 (noir) et CL-586 (couleur), XL possibles"], ["📄", "Papier : bac arrière, A4 / photo 10×15"]],
      notesT: "ℹ️ Bon à savoir", help: "Un souci (papier, encre, bourrage) ?", helpBtn: "🛠️ Le signaler",
      edit: "✏️ Réglages", poster: "🖨️ Affiche à imprimer", drag: "Fais-la tourner avec le doigt",
      // organiser
      admT: "🖨️ Imprimante", admLead: "Ce qui s'affiche sur la page Imprimante et sur l'affiche. Déjà prérempli pour la Canon PIXMA TS4150i.",
      fName: "Nom affiché", fModel: "Marque et modèle", fIp: "Adresse IP de l'imprimante", fPlace: "Emplacement", fPlacePh: "ex. Salle commune, à côté de la TV",
      fWifi: "Nom du réseau Wi-Fi (jamais le mot de passe)", fHub: "Adresse de la page de scan (hub)", fHubPh: "ex. http://192.168.1.50:8080",
      fLinks: "Liens supplémentaires (facultatif, https://)", fWin: "Windows", fMac: "Mac", fIos: "iPhone", fAndroid: "Android",
      fScan: "Adresse mail générique des scans", fScanPh: "ex. scan.leone@gmail.com",
      fNotes: "Bon à savoir (FR)", fNotesEn: "Bon à savoir (EN)", fNotesPh: "ex. Papier dans le placard du bas, 20 pages max par jour.",
      save: "Enregistrer", saved: "Enregistré ✓", badUrl: "Les liens doivent commencer par https://", badHub: "Adresse du hub : http://adresse:port", badIp: "Adresse IP invalide.", badMail: "Adresse mail invalide.",
      view: "👀 Voir la page", hubT: "🔌 Hub de la résidence (état en direct + scanner)",
      hubP: "Le hub est un petit programme (dossier printer/hub du site, mode d'emploi dans son README) qui tourne sur un appareil toujours allumé du Wi-Fi « Leone R+1 ». Il a besoin d'une clé secrète :",
      hubBtn: "🔑 Créer la clé du hub", hubWarn: "Créer une nouvelle clé désactive l'ancienne. Continuer ?", hubKey: "Clé du hub (affichée une seule fois, à coller dans config.json) :",
      hubSeen: "Dernier contact du hub : {x}", hubNever: "Le hub n'a encore rien envoyé.",
      printNow: "🖨️ Imprimer l'affiche", close: "Fermer", posterLead: "Affiche A4 en français et en anglais. Choisis « Imprimer » ou « Enregistrer en PDF ».",
      pTitle: "Imprimer & scanner", pTitleEn: "Print & scan", pScan: "Scanne ce QR code avec ton téléphone", pScanEn: "Scan this QR code with your phone",
      pScanSub: "Il installe l'imprimante en un clic.", pScanSubEn: "It sets up the printer in one tap.",
      pPc: "Sur ordinateur, va sur", pPcEn: "On a computer, go to", pMail: "Scans envoyés par mail depuis", pMailEn: "Scans are emailed from", pWifi: "Wi-Fi", pWhere: "Emplacement", pWhereEn: "Location"
    },
    en: {
      lead: "Print and scan from your computer or your phone.",
      live: "Live status", ready: "Ready", busy: "Printing", stopped: "Paused / problem", offline: "Offline", unknown: "Unknown status",
      seen: "updated {x}", now: "just now", min: "{n} min ago", hour: "{n} h ago", day: "{n} d ago",
      noHub: "Live status (ink, paper) will show here as soon as the residence hub is plugged in.",
      inkT: "Ink", inkUnknown: "level unknown", inkLow: "running low", buyInk: "🛒 PG-595 / CL-586 cartridges", pages: "{n} pages printed", fw: "Version {x}",
      al: { paper: "📄 Out of paper: put A4 sheets back in the rear tray.", jam: "⚠️ Paper jam: open the cover and gently pull the sheet out.", cover: "⚠️ Cover open: close it.", "ink-empty": "🖍️ A cartridge is empty.", offline: "📴 The printer isn't answering (off or Wi-Fi down)." },
      inkAl: "🖍️ Ink running low: {x}",
      yours: "Set it up on your device", detected: "Your device: {x}", other: "Other devices",
      win: "Windows (PC)", mac: "Mac", ios: "iPhone / iPad", android: "Android",
      wifiFirst: "Connect to the “{w}” Wi-Fi first.",
      exeBtn: "⬇️ Install the printer (Windows)", exeSub: "LEONE program · no Microsoft Store · 90 KB",
      exeSteps: ["Download and open “Installer-Imprimante-LEONE.exe”.", "If Windows says “Windows protected your PC”: click “More info” then “Run anyway” (the LEONE program isn't signed, that's expected).", "Accept the permission prompt, then “Yes”: it's installed, with a test page if you like.", "To print: File → Print (Ctrl + P) → “Imprimante LEONE”."],
      winManual: "Without the program: Settings → Bluetooth & devices → Printers & scanners → “Add device” → “Canon TS4100i series”. If it doesn't show up: “Add manually” → “Add a printer using an IP address” → {ip}.",
      canonFull: "🧰 Full Canon drivers (optional)",
      profBtnMac: "⬇️ Setup profile (Mac)", profBtnIos: "⬇️ Install the printer (iPhone / iPad)", profSub: "LEONE profile · adds the AirPrint printer",
      macSteps: ["Download the profile and open it.", "System Settings → Privacy & Security → Profiles (or “Profile Downloaded”) → “Install”.", "System Settings → Printers & Scanners → “Add Printer” (+) → “Imprimante LEONE” or “Canon TS4100i series” (AirPrint, nothing else to install).", "Without the profile: “+” → IP tab → address {ip}, protocol IPP → Use: AirPrint.", "To scan on a Mac: “Image Capture” app → Canon TS4100i series."],
      iosSteps: ["Open this link in Safari and tap “Allow”.", "Settings → “Profile Downloaded” (at the top) → “Install”.", "Open a document or photo → Share → “Print” → “Imprimante LEONE”.", "To scan from your phone: Canon PRINT app, or the “Scan” page below."],
      andBtn: "⬇️ Mopria Print Service", andSteps: ["Install “Mopria Print Service” (or use the built-in “Default Print Service”).", "Open a document → ⋮ menu or Share → “Print” → pick “Canon TS4100i series”.", "If it doesn't show up: Settings → Connected devices → Printing → Default Print Service → ⋮ → “Add printer” → IP address {ip}.", "To scan from your phone: Canon PRINT app, or the “Scan” page below."],
      canonApp: "📲 Canon PRINT app (scan and ink)", adminLink: "🔗 Link added by the organisers",
      scanT: "📠 Scan", scanLead: "Place your document face down on the glass, then scan from your phone or computer: PDF or JPEG to download, or sent by email.",
      scanBtn: "📠 Open the LEONE scanner", scanNote: "Only works on the “{w}” Wi-Fi.", scanNoHub: "Scanning from the browser is coming soon (residence hub). Meanwhile: Canon PRINT app (phone), “Image Capture” (Mac) or “Windows Fax and Scan” (PC).",
      scanFrom: "Emailed scans come from:", scanSpam: "Can't see it? Check your spam folder and add this address to your contacts.",
      copy: "📋 Copy", copied: "Copied ✓",
      remoteT: "🛠️ Printer's own page", remoteP: "Ink levels, settings and printer software updates, straight from the printer (on the “{w}” Wi-Fi).", remoteBtn: "🌐 Open {ip}",
      specsT: "📋 Printer facts", specs: [["🖨️", "Colour inkjet printing, A4"], ["📠", "A4 flatbed scanner, up to 1200 dpi"], ["📶", "Wi-Fi 2.4 / 5 GHz · AirPrint · Mopria"], ["🖍️", "PG-595 (black) and CL-586 (colour) cartridges, XL available"], ["📄", "Paper: rear tray, A4 / 4×6 photo"]],
      notesT: "ℹ️ Good to know", help: "A problem (paper, ink, jam)?", helpBtn: "🛠️ Report it",
      edit: "✏️ Settings", poster: "🖨️ Poster to print", drag: "Spin it with your finger",
      admT: "🖨️ Printer", admLead: "What the Printer page and the poster show. Already filled in for the Canon PIXMA TS4150i.",
      fName: "Display name", fModel: "Brand and model", fIp: "Printer IP address", fPlace: "Location", fPlacePh: "e.g. Common room, next to the TV",
      fWifi: "Wi-Fi network name (never the password)", fHub: "Scan page address (hub)", fHubPh: "e.g. http://192.168.1.50:8080",
      fLinks: "Extra links (optional, https://)", fWin: "Windows", fMac: "Mac", fIos: "iPhone", fAndroid: "Android",
      fScan: "Shared email address for scans", fScanPh: "e.g. scan.leone@gmail.com",
      fNotes: "Good to know (FR)", fNotesEn: "Good to know (EN)", fNotesPh: "e.g. Paper in the bottom cupboard, 20 pages max per day.",
      save: "Save", saved: "Saved ✓", badUrl: "Links must start with https://", badHub: "Hub address: http://address:port", badIp: "Invalid IP address.", badMail: "Invalid email address.",
      view: "👀 View the page", hubT: "🔌 Residence hub (live status + scanner)",
      hubP: "The hub is a small program (the site's printer/hub folder, instructions in its README) running on an always-on device on the “Leone R+1” Wi-Fi. It needs a secret key:",
      hubBtn: "🔑 Create the hub key", hubWarn: "Creating a new key disables the old one. Continue?", hubKey: "Hub key (shown only once, paste it into config.json):",
      hubSeen: "Last contact from the hub: {x}", hubNever: "The hub hasn't sent anything yet.",
      printNow: "🖨️ Print the poster", close: "Close", posterLead: "A4 poster in French and English. Choose “Print” or “Save as PDF”.",
      pTitle: "Imprimer & scanner", pTitleEn: "Print & scan", pScan: "Scanne ce QR code avec ton téléphone", pScanEn: "Scan this QR code with your phone",
      pScanSub: "Il installe l'imprimante en un clic.", pScanSubEn: "It sets up the printer in one tap.",
      pPc: "Sur ordinateur, va sur", pPcEn: "On a computer, go to", pMail: "Scans envoyés par mail depuis", pMailEn: "Scans are emailed from", pWifi: "Wi-Fi", pWhere: "Emplacement", pWhereEn: "Location"
    }
  };
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const T = (c) => (isFr(c) ? TX.fr : TX.en);
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  const site = () => location.origin + location.pathname.replace(/[^/]*$/, "");
  const pageUrl = () => site() + "#/printer";
  const okUrl = (u) => /^https:\/\/[^\s"<>]+$/.test(String(u || ""));
  const okHub = (u) => /^https?:\/\/[A-Za-z0-9.-]+(:\d{2,5})?\/?$/.test(String(u || ""));
  const withDef = (p) => { const o = { ...p }; Object.keys(DEF).forEach((k) => { if (!o[k]) o[k] = DEF[k]; }); return o; };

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

  function ago(L, d) {
    const s = Math.max(0, (Date.now() - new Date(d).getTime()) / 1000);
    if (s < 90) return L.now;
    if (s < 3600) return fill(L.min, { n: Math.round(s / 60) });
    if (s < 86400) return fill(L.hour, { n: Math.round(s / 3600) });
    return fill(L.day, { n: Math.round(s / 86400) });
  }

  /* ---------- modèle 3D (CSS, sans bibliothèque) ---------- */
  function cuboid(cls, w, h, d, x, y, z, front = "", extra = "") {
    const face = (n, fw, fh, tf, inner = "") => `<div class="p3-f p3-${n}" style="width:${fw}px;height:${fh}px;margin:${-fh / 2}px 0 0 ${-fw / 2}px;transform:${tf}">${inner}</div>`;
    return `<div class="p3-box ${cls}" style="transform:translate3d(${x}px,${y}px,${z}px) ${extra}">
      ${face("front", w, h, `translateZ(${d / 2}px)`, front)}${face("back", w, h, `rotateY(180deg) translateZ(${d / 2}px)`)}
      ${face("right", d, h, `rotateY(90deg) translateZ(${w / 2}px)`)}${face("left", d, h, `rotateY(-90deg) translateZ(${w / 2}px)`)}
      ${face("top", w, d, `rotateX(90deg) translateZ(${h / 2}px)`)}${face("bottom", w, d, `rotateX(-90deg) translateZ(${h / 2}px)`)}</div>`;
  }
  function model3D(L, state) {
    const panel = `<div class="p3-panel"><span class="p3-screen"><i></i><i></i><i></i></span><span class="p3-brand">LEONE</span><span class="p3-led"></span></div>`;
    return `<div class="p3-stage" data-state="${state}" role="img" aria-label="Canon PIXMA TS4150i 3D">
      <div class="p3-floor"></div>
      <div class="p3-rot" id="p3rot">
        ${cuboid("p3-body", 230, 74, 160, 0, 0, 0, panel)}
        ${cuboid("p3-lid", 236, 12, 166, 0, -43, -2)}
        ${cuboid("p3-tray", 150, 5, 70, 0, 22, 112)}
        <div class="p3-sheet p3-in" style="transform:translate3d(-65px,-150px,-70px) rotateX(-18deg)"></div>
        <div class="p3-sheet p3-out"></div>
      </div>
      <p class="p3-hint">↻ ${L.drag}</p></div>`;
  }
  function bind3D(root) {
    const rot = root.querySelector("#p3rot"); if (!rot) return;
    const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    let a = -28, tilt = -16, drag = null, last = performance.now();
    const paint = () => { rot.style.transform = `rotateX(${tilt}deg) rotateY(${a}deg)`; };
    const tick = (t) => { if (!rot.isConnected) return; if (!drag && !reduce) a += (t - last) * 0.012; last = t; paint(); requestAnimationFrame(tick); };
    paint(); requestAnimationFrame(tick);
    const st = root.querySelector(".p3-stage");
    st.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, a, tilt }; st.setPointerCapture(e.pointerId); });
    st.addEventListener("pointermove", (e) => { if (!drag) return; a = drag.a + (e.clientX - drag.x) * 0.5; tilt = Math.max(-40, Math.min(10, drag.tilt - (e.clientY - drag.y) * 0.3)); paint(); });
    const end = () => { drag = null; };
    st.addEventListener("pointerup", end); st.addEventListener("pointercancel", end);
  }

  /* ---------- état en direct ---------- */
  function statusHTML(c, s) {
    const L = T(c), e = c.esc;
    if (!s || !s.seen_at) return { state: "unknown", html: `<p class="card-meta">${e(L.noHub)}</p>` };
    const d = s.data || {}, stale = Date.now() - new Date(s.seen_at).getTime() > 20 * 60000;
    const state = stale || d.state === "offline" ? "off" : (s.alerts || []).length || d.state === "stopped" ? "warn" : "ok";
    const label = stale || d.state === "offline" ? L.offline : d.state === "processing" ? L.busy : d.state === "stopped" ? L.stopped : L.ready;
    const bars = (d.markers || []).map((m) => {
      const cols = String(m.color || "#888888").match(/#[0-9A-Fa-f]{6}/g) || ["#888888"];
      const bg = cols.length > 1 ? `linear-gradient(90deg,${cols.join(",")})` : cols[0];
      const known = m.level >= 0, low = known && m.level <= (m.low || 15);
      return `<li class="pr-ink ${low ? "is-low" : ""}"><span class="pr-ink-n">${e(m.name)}</span>
        <span class="pr-ink-bar"><i style="width:${known ? Math.max(3, m.level) : 0}%;background:${bg}"></i></span>
        <span class="pr-ink-v">${known ? m.level + " %" : e(L.inkUnknown)}${low ? " · " + e(L.inkLow) : ""}</span></li>`;
    }).join("");
    const alerts = (s.alerts || []).map((a) => a.startsWith("ink:") ? fill(L.inkAl, { x: a.slice(4) }) : L.al[a] || "").filter(Boolean);
    return { state, html: `<p class="pr-state pr-state-${state}"><span class="pr-dot"></span><strong>${e(label)}</strong> <small>· ${e(fill(L.seen, { x: ago(L, s.seen_at) }))}</small></p>
      ${alerts.length ? `<ul class="pr-alerts">${alerts.map((a) => `<li>${e(a)}</li>`).join("")}</ul>` : ""}
      ${bars ? `<h3>${e(L.inkT)}</h3><ul class="pr-inks">${bars}</ul>` : ""}
      <p class="card-meta">${d.pages != null ? e(fill(L.pages, { n: Number(d.pages).toLocaleString(c.locale ? c.locale() : undefined) })) + " · " : ""}${d.firmware ? e(fill(L.fw, { x: d.firmware })) + " · " : ""}<a href="${CANON_INK}" target="_blank" rel="noopener">${e(L.buyInk)} ↗</a></p>` };
  }

  /* ---------- 📉 prévision : encre à commander (historique envoyé par le hub, un point par jour) ---------- */
  async function forecast(c) {
    const box = c.$("#prForecast"); if (!box) return;
    const fr = isFr(c), e = c.esc, f = await Store.printerForecast().catch(() => []);
    const list = (f || []).filter((m) => m.level >= 0);
    if (!list.length) return;
    const spark = (h) => {
      if (!h || h.length < 2) return "";
      const pts = h.map(([, v], i) => `${(i / (h.length - 1)) * 100},${30 - (v / 100) * 28}`).join(" ");
      return `<svg class="pr-spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}"/></svg>`;
    };
    const when = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString(c.locale(), { day: "numeric", month: "long" });
    box.innerHTML = `<h3>📉 ${e(fr ? "Prévision : encre à commander" : "Forecast: ink to order")}</h3><ul class="pr-fc">${list.map((m) => {
      const txt = m.daysLeft == null ? (fr ? "pas encore assez de mesures" : "not enough data yet")
        : m.daysLeft <= 0 ? (fr ? "à commander maintenant" : "order now")
        : fr ? `≈ ${m.daysLeft} jours avant le seuil bas (vers le ${when(m.daysLeft)})` : `≈ ${m.daysLeft} days until low (around ${when(m.daysLeft)})`;
      return `<li class="${m.daysLeft != null && m.daysLeft <= 14 ? "is-soon" : ""}"><strong>${e(m.name)}</strong>${spark(m.history)}<span>${e(txt)}${m.perDay ? ` · ${e(String(m.perDay).replace(".", fr ? "," : "."))} %/${fr ? "jour" : "day"}` : ""}</span></li>`;
    }).join("")}</ul>`;
  }

  /* ---------- installation par appareil ---------- */
  function osHTML(c, p, key, open) {
    const L = T(c), e = c.esc, ip = p.ip, steps = (arr) => `<ol class="pr-steps">${arr.map((s) => `<li>${e(fill(s, { ip, w: p.wifi }))}</li>`).join("")}</ol>`;
    const big = (href, label, sub, dl) => `<a class="pr-cta ${open ? "is-main" : ""}" href="${e(href)}" ${dl ? `download` : `target="_blank" rel="noopener"`}><strong>${e(label)}</strong><small>${e(sub)}</small></a>`;
    const extra = okUrl(p[key]) ? `<p><a class="btn btn-sm" href="${e(p[key])}" target="_blank" rel="noopener">${e(L.adminLink)} ↗</a></p>` : "";
    let body = "";
    if (key === "win") body = big(EXE, L.exeBtn, L.exeSub, true) + steps(L.exeSteps) + `<p class="card-meta">${e(fill(L.winManual, { ip }))}</p><p><a class="btn btn-sm" href="${CANON_SUPPORT}" target="_blank" rel="noopener">${e(L.canonFull)} ↗</a></p>`;
    if (key === "mac") body = big(PROFILE, L.profBtnMac, L.profSub, true) + steps(L.macSteps) + `<p><a class="btn btn-sm" href="${CANON_SUPPORT}" target="_blank" rel="noopener">${e(L.canonFull)} ↗</a></p>`;
    if (key === "ios") body = big(PROFILE, L.profBtnIos, L.profSub, true) + steps(L.iosSteps) + `<p><a class="btn btn-sm" href="${CANON_PRINT_IOS}" target="_blank" rel="noopener">${e(L.canonApp)} ↗</a></p>`;
    if (key === "android") body = big(MOPRIA, L.andBtn, "Google Play", false) + steps(L.andSteps) + `<p><a class="btn btn-sm" href="${CANON_PRINT_ANDROID}" target="_blank" rel="noopener">${e(L.canonApp)} ↗</a></p>`;
    return `<details class="panel pr-os" data-os="${key}" ${open ? "open" : ""}>
      <summary><span aria-hidden="true">${ICON[key]}</span> ${e(L[key])}</summary>
      <p class="pr-wifi">📶 ${e(fill(L.wifiFirst, { w: p.wifi }))}</p>${body}${extra}</details>`;
  }

  async function render(c) {
    const root = c.$("#printerRoot"), L = T(c), e = c.esc, fr = isFr(c);
    const [raw, admin, live] = await Promise.all([Store.printerGet(), Store.isAdmin().catch(() => false), Store.printerStatus().catch(() => null)]);
    const p = withDef(raw);
    const dev = device(), order = ["win", "mac", "ios", "android"];
    if (order.includes(dev)) order.sort((a, b) => (a === dev ? -1 : b === dev ? 1 : 0));
    const notes = fr ? p.notes : p.notes_en || p.notes, place = fr ? p.place : p.place_en || p.place;
    const st = statusHTML(c, live);
    root.innerHTML = `
      <section class="pr-hero">
        ${model3D(L, st.state)}
        <div class="pr-hero-t">
          <p class="pr-kicker">${e(p.model)}</p>
          <h2>${e(p.name)}</h2>
          <p class="pr-chips"><span>📶 ${e(p.wifi)}</span><span>🌐 ${e(p.ip)}</span>${place ? `<span>📍 ${e(place)}</span>` : ""}</p>
          ${admin ? `<div class="btn-row"><a class="btn btn-sm" href="#/admin/printer">${e(L.edit)}</a><button class="btn btn-sm" type="button" data-prposter>${e(L.poster)}</button></div>` : ""}
        </div>
      </section>
      <div class="panel pr-live"><h2>📡 ${e(L.live)}</h2>${st.html}<div id="prForecast"></div></div>
      <h2 class="pr-h">${e(L.yours)}</h2>
      ${dev !== "other" ? `<p class="card-meta">${e(fill(L.detected, { x: ICON[dev] + " " + L[dev] }))}</p>` : ""}
      ${order.map((k) => osHTML(c, p, k, k === dev)).join("")}
      <div class="panel pr-scan">
        <h2>${e(L.scanT)}</h2><p>${e(L.scanLead)}</p>
        ${okHub(p.hubUrl) ? `<a class="pr-cta is-main" href="${e(p.hubUrl)}" target="_blank" rel="noopener"><strong>${e(L.scanBtn)}</strong><small>${e(fill(L.scanNote, { w: p.wifi }))}</small></a>` : `<p class="card-meta">${e(L.scanNoHub)}</p>`}
        ${p.scanEmail ? `<p>${e(L.scanFrom)}</p><div class="pr-mail"><code>${e(p.scanEmail)}</code><button type="button" class="btn btn-sm" data-prcopy>${e(L.copy)}</button></div><p class="card-meta">${e(L.scanSpam)}</p>` : ""}
      </div>
      <div class="panel"><h2>${e(L.remoteT)}</h2><p>${e(fill(L.remoteP, { w: p.wifi }))}</p>
        <a class="btn" href="http://${e(p.ip)}/" target="_blank" rel="noopener">${e(fill(L.remoteBtn, { ip: p.ip }))}</a></div>
      <div class="panel"><h2>${e(L.specsT)}</h2><ul class="pr-specs">${L.specs.map(([i, t]) => `<li><span aria-hidden="true">${i}</span>${e(t)}</li>`).join("")}</ul></div>
      ${notes ? `<div class="panel"><h2>${e(L.notesT)}</h2><p class="pr-notes">${e(notes)}</p></div>` : ""}
      <p class="card-meta pr-help">${e(L.help)} <a href="#/report">${e(L.helpBtn)}</a></p>`;
    bind3D(root);
    forecast(c);
    const cp = root.querySelector("[data-prcopy]");
    if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(p.scanEmail); c.toast(L.copied); } catch (err) { /* sélection manuelle */ } };
    const pb = root.querySelector("[data-prposter]");
    if (pb) pb.onclick = () => openPoster(c, p);
  }

  /* ---------- Affiche A4 (bilingue) ---------- */
  function posterHTML(c, raw) {
    const p = withDef(raw), L = TX.fr, e = c.esc;
    const qr = window.LEONE_QR ? LEONE_QR.svg(pageUrl(), { dark: "#14123a", light: "#ffffff", label: "QR code" }) : "";
    const short = pageUrl().replace(/^https?:\/\//, "");
    const os = (k, fr, en) => `<div class="pp-os"><span aria-hidden="true">${ICON[k]}</span><strong>${e(fr)}</strong><small>${e(en)}</small></div>`;
    return `<div class="pp-sheet">
      <div class="pp-top"><span class="pp-logo" aria-hidden="true"></span><span class="pp-brand">LEONE</span></div>
      <h1 class="pp-title">🖨️ ${e(L.pTitle)}<span>${e(L.pTitleEn)}</span></h1>
      <p class="pp-model">${e([p.name, p.model].filter(Boolean).join(" · "))}</p>
      <div class="pp-qr">${qr}</div>
      <p class="pp-scan">📱 ${e(L.pScan)}<span>${e(L.pScanEn)}</span></p>
      <p class="pp-sub">${e(L.pScanSub)} · <em>${e(L.pScanSubEn)}</em></p>
      <div class="pp-oses">${os("ios", "iPhone / iPad", "AirPrint")}${os("android", "Android", "Mopria")}${os("win", "Windows", "1 clic · 1 click")}${os("mac", "Mac", "AirPrint")}</div>
      <p class="pp-pc">💻 ${e(L.pPc)} / <em>${e(L.pPcEn)}</em><br><strong>${e(short)}</strong></p>
      <div class="pp-info">
        <div><span>📶 ${e(L.pWifi)}</span><strong>${e(p.wifi)}</strong></div>
        <div><span>🌐 IP</span><strong>${e(p.ip)}</strong></div>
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
    const [raw, live] = await Promise.all([Store.printerGet(), Store.printerStatus().catch(() => null)]);
    const p = withDef(raw);
    const f = (name, label, ph, type = "text", max = 120) => `<div class="field"><label for="pr_${name}">${e(label)}</label><input id="pr_${name}" name="${name}" type="${type}" maxlength="${max}" placeholder="${e(ph || "")}" value="${e(p[name] || "")}"></div>`;
    root.innerHTML = `${tabs}
      <form class="panel form" id="prForm" novalidate>
        <h2>${e(L.admT)}</h2><p class="card-meta">${e(L.admLead)}</p>
        <div class="row">${f("name", L.fName, DEF.name, "text", 60)}${f("model", L.fModel, DEF.model, "text", 60)}</div>
        <div class="row">${f("ip", L.fIp, DEF.ip, "text", 15)}${f("wifi", L.fWifi, DEF.wifi, "text", 40)}</div>
        <div class="row">${f("place", L.fPlace + " (FR)", L.fPlacePh, "text", 80)}${f("place_en", L.fPlace + " (EN)", "", "text", 80)}</div>
        ${f("hubUrl", "📠 " + L.fHub, L.fHubPh, "url", 80)}
        ${f("scanEmail", "📧 " + L.fScan, L.fScanPh, "email", 120)}
        <details><summary>${e(L.fLinks)}</summary>
          ${f("win", "💻 " + L.fWin, "https://", "url", 300)}${f("mac", "🍎 " + L.fMac, "https://", "url", 300)}
          ${f("ios", "📱 " + L.fIos, "https://", "url", 300)}${f("android", "🤖 " + L.fAndroid, "https://", "url", 300)}</details>
        <div class="field"><label for="pr_notes">${e(L.fNotes)}</label><textarea id="pr_notes" name="notes" rows="2" maxlength="400" placeholder="${e(L.fNotesPh)}">${e(p.notes || "")}</textarea></div>
        <div class="field"><label for="pr_notes_en">${e(L.fNotesEn)}</label><textarea id="pr_notes_en" name="notes_en" rows="2" maxlength="400">${e(p.notes_en || "")}</textarea></div>
        <div class="btn-row"><button class="btn btn-primary" type="submit">${e(L.save)}</button><a class="btn" href="#/printer">${e(L.view)}</a><button class="btn" type="button" data-prposter>${e(L.poster)}</button></div>
      </form>
      <div class="panel"><h2>${e(L.hubT)}</h2><p>${e(L.hubP)}</p>
        <p class="card-meta">${live && live.seen_at ? e(fill(L.hubSeen, { x: ago(L, live.seen_at) })) : e(L.hubNever)}</p>
        <button class="btn" type="button" id="prKey">${e(L.hubBtn)}</button><div id="prKeyOut"></div></div>`;
    const form = c.$("#prForm");
    const read = () => Object.fromEntries(["name", "model", "ip", "place", "place_en", "wifi", "hubUrl", "win", "mac", "ios", "android", "scanEmail", "notes", "notes_en"].map((k) => [k, form[k].value.trim()]));
    form.querySelector("[data-prposter]").onclick = () => openPoster(c, read());
    form.onsubmit = async (ev) => {
      ev.preventDefault();
      const d = read();
      if (["win", "mac", "ios", "android"].some((k) => d[k] && !okUrl(d[k]))) { c.toast(L.badUrl); return; }
      if (d.hubUrl && !okHub(d.hubUrl)) { c.toast(L.badHub); return; }
      if (d.ip && !/^(\d{1,3}\.){3}\d{1,3}$/.test(d.ip)) { c.toast(L.badIp); return; }
      if (d.scanEmail && !/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(d.scanEmail)) { c.toast(L.badMail); return; }
      try { await Store.printerSave(d); c.toast(L.saved); renderAdmin(c, tabs); } catch (err) { c.toast(c.errMsg(err)); }
    };
    c.$("#prKey").onclick = async () => {
      if (!confirm(L.hubWarn)) return;
      try {
        const k = await Store.printerAgentToken();
        c.$("#prKeyOut").innerHTML = `<p>${e(L.hubKey)}</p><div class="pr-mail"><code>${e(k)}</code><button type="button" class="btn btn-sm" id="prKeyCopy">${e(L.copy)}</button></div>`;
        c.$("#prKeyCopy").onclick = async () => { try { await navigator.clipboard.writeText(k); c.toast(L.copied); } catch (err) { /* manuel */ } };
      } catch (err) { c.toast(c.errMsg(err)); }
    };
  }

  window.LEONE_PRINTER = { render, renderAdmin, device, posterHTML, openPoster };
})();
