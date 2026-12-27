/* LEONE — Organiser → Régie : le poste de commande du projecteur.
   État en direct (régie, projecteur, appli à l'écran, volume, prochaine séance), télécommande complète,
   son, applis, séances, ouverture d'une vidéo, journal des commandes, installation de la régie. */
(function () {
  "use strict";
  const C = () => window.LEONE_CINE;
  const fr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const siteBase = () => location.origin + location.pathname.replace(/[^/]*$/, "");
  const APPS = {
    "com.disney.disneyplus": "Disney+", "com.netflix.ninja": "Netflix", "com.netflix.mediaclient": "Netflix",
    "com.amazon.amazonvideo.livingroom": "Prime Video", "com.google.android.youtube.tv": "YouTube", "com.google.android.youtube": "YouTube",
    "de.ozerov.fully": "Écran LEONE (Fully)", "com.google.android.apps.tv.launcherx": "Accueil", "com.google.android.tvlauncher": "Accueil"
  };
  const T = {
    fr: {
      title: "Régie du cinéma", on: "Régie connectée", off: "Régie arrêtée", never: "jamais connectée", ago: "il y a {x}",
      offHelp: "Les boutons ne fonctionnent que lorsque la régie tourne. Vérifie que le hub (le portable de la résidence) est allumé et relié au réseau, puis tape « leone etat » dessus. Si tu utilises la régie Windows : double-clique sur lancer-regie.bat et tape 3. Jamais les deux en même temps.",
      oldHelp: "Ta régie est une ancienne version : retélécharge regie.ps1 (Installation, en bas) pour avoir l'état en direct, le volume et le journal.",
      proj: "Projecteur", projOn: "allumé", projOff: "en veille", projNo: "éteint ? → 💡 Allumer", muted: "muet", app: "À l'écran", vol: "Volume", next: "Prochaine séance", testAt: "film du test à {x}",
      show: "Séance", preshow: "🎞️ Avant-séance", test: "⚡ Test 90 s", film: "🎬 Lancer le film", nextPart: "⏭ Partie / épisode suivant", partNow: "Partie en cours", playing: "Lecture", sleepAt: "Veille automatique à {x}", endBtn: "🎉 Écran de fin + veille", shotT: "Ce qu'affiche le projecteur", shotBtn: "📸 Prendre une capture", shotWait: "Capture en cours…", shotNone: "Pas encore de capture.", shotDrm: "Netflix, Disney+ et Prime bloquent les captures pendant la lecture d'un film : l'image peut être noire.", shotOld: "Pas de réponse : la régie est-elle à jour et en marche ?", lobby: "🖥️ Écran « Prochaine séance »", none: "Aucune séance à venir.",
      remote: "Télécommande", back: "Retour", home: "Accueil", menu: "Menu", kb: "⌨️ Piloter avec le clavier de l'ordinateur (flèches, Entrée, Échap, Espace, +, −)",
      sound: "Son", mute: "🔇 Couper le son", unmute: "🔊 Remettre le son", volSet: "Régler", apps: "Applications", browser: "Écran LEONE",
      power: "Projecteur", wake: "💡 Allumer", sleep: "🌙 Mettre en veille",
      open: "Ouvrir sur le projecteur", openPh: "Lien YouTube ou page https://…", openBtn: "▶ Ouvrir", bad: "Lien https uniquement.",
      log: "Journal", logEmpty: "Aucune commande pour l'instant.", sent: "envoyée…", taken: "reçue…", lost: "non reçue (régie arrêtée ?)",
      install: "Installation de la régie", newKey: "🔑 Générer une clé de régie", newKeyConfirm: "Générer une nouvelle clé ? La régie actuelle devra recevoir le nouveau fichier regie.config.json.",
      keyT: "Clé créée ! Télécharge le fichier et range-le dans le dossier de la régie (avec regie.ps1 et lancer-regie.bat).", keyOnce: "Ce bouton disparaît si tu quittes la page.",
      steps: ["Crée un dossier « Regie LEONE » sur le PC branché au même réseau que le projecteur.", "Télécharge dedans regie.ps1 et lancer-regie.bat (boutons ci-dessous).", "Génère une clé, puis télécharge regie.config.json dans le même dossier.", "Double-clique sur lancer-regie.bat : 5 = associer le projecteur (1re fois), 1 = vérifier, 2 = tester, 3 = démarrer, 4 = démarrage automatique avec Windows, 6 = allumer, 7 = veille.", "Pour allumer d'un double-clic depuis ton PC portable (sur le même réseau), mets allumer-projecteur.bat dans le même dossier et crée un raccourci sur le Bureau. De n'importe où, utilise 💡 Allumer ci-dessus (la régie doit tourner à la résidence)."],
      guide: "📖 Mode d'emploi complet", demo: "La régie demande la base partagée du site.",
      labels: { maintdone: "Entretien fait", screenshot: "Capture", endscreen: "Écran de fin", next: "Partie suivante", preshow: "Avant-séance", test: "Test 90 s", film: "Film", lobby: "Écran prochaine séance", playpause: "Lecture / pause", stop: "Stop", rewind: "Retour rapide", forward: "Avance rapide", up: "▲", down: "▼", left: "◀", right: "▶", ok: "OK", back: "Retour", home: "Accueil", menu: "Menu", volup: "Volume +", voldown: "Volume −", volset: "Volume", mute: "Muet", unmute: "Son", wake: "Allumer", sleep: "Veille", app: "Appli", openurl: "Ouvrir" }
    },
    en: {
      title: "Cinema control room", on: "Controller connected", off: "Controller stopped", never: "never connected", ago: "{x} ago",
      offHelp: "The buttons only work while the controller is running. Check that the hub (the residence laptop) is on and connected, then type “leone etat” on it. If you use the Windows controller: double-click lancer-regie.bat and type 3. Never both at once.",
      oldHelp: "Your controller is an old version: download regie.ps1 again (Set-up, below) to get live status, volume and the log.",
      proj: "Projector", projOn: "on", projOff: "asleep", projNo: "off? → 💡 Wake", muted: "muted", app: "On screen", vol: "Volume", next: "Next screening", testAt: "test film at {x}",
      show: "Screening", preshow: "🎞️ Pre-show", test: "⚡ 90 s test", film: "🎬 Start the film", nextPart: "⏭ Next part / episode", partNow: "Now playing", playing: "Playback", sleepAt: "Auto sleep at {x}", endBtn: "🎉 End screen + sleep", shotT: "What the projector shows", shotBtn: "📸 Take a screenshot", shotWait: "Taking screenshot…", shotNone: "No screenshot yet.", shotDrm: "Netflix, Disney+ and Prime block screenshots during playback: the image may be black.", shotOld: "No answer: is the controller up to date and running?", lobby: "🖥️ “Next screening” screen", none: "No upcoming screening.",
      remote: "Remote", back: "Back", home: "Home", menu: "Menu", kb: "⌨️ Control with the computer keyboard (arrows, Enter, Esc, Space, +, −)",
      sound: "Sound", mute: "🔇 Mute", unmute: "🔊 Unmute", volSet: "Set", apps: "Apps", browser: "LEONE screen",
      power: "Projector", wake: "💡 Wake", sleep: "🌙 Sleep",
      open: "Open on the projector", openPh: "YouTube link or https://… page", openBtn: "▶ Open", bad: "https links only.",
      log: "Log", logEmpty: "No commands yet.", sent: "sent…", taken: "received…", lost: "not received (controller stopped?)",
      install: "Controller set-up", newKey: "🔑 Generate a controller key", newKeyConfirm: "Generate a new key? The current controller will need the new regie.config.json file.",
      keyT: "Key created! Download the file and put it in the controller folder (with regie.ps1 and lancer-regie.bat).", keyOnce: "This button disappears if you leave the page.",
      steps: ["Create a “Regie LEONE” folder on a PC on the same network as the projector.", "Download regie.ps1 and lancer-regie.bat into it (buttons below).", "Generate a key, then download regie.config.json into the same folder.", "Double-click lancer-regie.bat: 5 = pair the projector (first time), 1 = check, 2 = test, 3 = start, 4 = start with Windows, 6 = wake, 7 = sleep.", "To wake it with a double-click from your laptop (same network), put allumer-projecteur.bat in the same folder and make a desktop shortcut. From anywhere, use 💡 Wake above (the controller must be running at the residence)."],
      guide: "📖 Full guide", demo: "The controller needs the site's shared database.",
      labels: { maintdone: "Maintenance done", screenshot: "Screenshot", endscreen: "End screen", next: "Next part", preshow: "Pre-show", test: "90 s test", film: "Film", lobby: "Next screening screen", playpause: "Play / pause", stop: "Stop", rewind: "Rewind", forward: "Fast forward", up: "▲", down: "▼", left: "◀", right: "▶", ok: "OK", back: "Back", home: "Home", menu: "Menu", volup: "Volume +", voldown: "Volume −", volset: "Volume", mute: "Mute", unmute: "Unmute", wake: "Wake", sleep: "Sleep", app: "App", openurl: "Open" }
    }
  };
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  // ✅ checklist d'avant-séance (cochée sur cet appareil, remise à zéro chaque jour)
  const CHECK = {
    fr: { t: "✅ Checklist d'avant-séance", done: "Tout est prêt, bonne séance ! 🍿", reset: "Tout décocher",
      items: ["💡 Projecteur allumé, image nette", "🔊 Son testé (volume correct)", "📺 Compte de la plateforme connecté, film trouvé", "🌙 Lumières tamisées, rideaux fermés", "🎶 Ambiance : musique douce d'accueil, plaids et coussins sortis", "🍿 Buvette prête (gobelets, serviettes, poubelle)", "🪑 Chaises en place", "🧯 Sortie dégagée, rien sur les câbles", "🧹 Après la séance : rangement + projecteur en veille"] },
    en: { t: "✅ Pre-screening checklist", done: "All set, enjoy the screening! 🍿", reset: "Untick all",
      items: ["💡 Projector on, picture sharp", "🔊 Sound tested (right volume)", "📺 Streaming account signed in, film found", "🌙 Lights dimmed, curtains closed", "🎶 Mood: soft welcome music, blankets and cushions out", "🍿 Snack bar ready (cups, napkins, bin)", "🪑 Chairs in place", "🧯 Exit clear, nothing on the cables", "🧹 After the screening: tidy up + projector to sleep"] }
  };
  const ckKey = () => "leone.rgCheck." + new Date().toLocaleDateString("sv-SE");
  const ckGet = () => { try { return JSON.parse(localStorage.getItem(ckKey()) || "[]"); } catch (e) { return []; } };
  const ckSet = (v) => { try { localStorage.setItem(ckKey(), JSON.stringify(v)); } catch (e) { /* ignore */ } };
  function checkHTML(c) {
    const K = CHECK[fr(c) ? "fr" : "en"], on = ckGet();
    return `<section class="panel rg-check" id="rgCheck"><h3>${c.esc(K.t)}</h3>
      <ul>${K.items.map((x, i) => `<li><label class="check"><input type="checkbox" data-ck="${i}" ${on.includes(i) ? "checked" : ""}><span>${c.esc(x)}</span></label></li>`).join("")}</ul>
      ${on.length >= K.items.length - 1 ? `<p class="rg-check-ok">${c.esc(K.done)}</p>` : ""}
      <button type="button" class="btn btn-sm" data-ckreset>${c.esc(K.reset)}</button></section>`;
  }
  const ago = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return s < 90 ? `${s} s` : s < 5400 ? `${Math.round(s / 60)} min` : `${Math.round(s / 3600)} h`; };
  let timer = 0, newKey = "", kbOn = false, kbBound = false, ctxRef = null, lastVol = null;
  /* ---------- 🍿 buvette en direct + 🌍 langues des spectateurs + 🤖 déroulé automatique ---------- */
  const LV = {
    fr: { buvT: "🍿 Buvette en direct", none: "Aucune commande pour l'instant. Les spectateurs commandent depuis la carte de la séance (30 min avant → fin).", served: "✓ Servie", undo: "↩", come: "{n} spectateur(s)",
      langs: "Langues des spectateurs", tipVost: "Conseil : VOSTFR (plus d'1 spectateur sur 4 ne parle pas français)", tipVf: "Conseil : VF", noLang: "Langues inconnues pour l'instant.", brought: "Ils apportent", autoT: "🤖 Déroulé automatique",
      steps: ["💡 Projecteur allumé + avant-séance", "🎬 Lancement du film", "🎉 Écran de fin", "🌙 Veille du projecteur"], noPre: "pas d'avant-séance", newOrder: "Nouvelle commande à la buvette" },
    en: { buvT: "🍿 Live snack bar", none: "No order yet. Viewers order from the screening card (30 min before → end).", served: "✓ Served", undo: "↩", come: "{n} viewer(s)",
      langs: "Viewers' languages", tipVost: "Tip: VOSTFR (more than 1 viewer in 4 doesn't speak French)", tipVf: "Tip: VF (French)", noLang: "Languages unknown for now.", brought: "They bring", autoT: "🤖 Automatic run",
      steps: ["💡 Projector on + pre-show", "🎬 Film starts", "🎉 End screen", "🌙 Projector to sleep"], noPre: "no pre-show", newOrder: "New snack bar order" }
  };
  const FLAG = { fr: "🇫🇷", en: "🇬🇧", es: "🇪🇸", pt: "🇵🇹", it: "🇮🇹", de: "🇩🇪", pl: "🇵🇱", ru: "🇷🇺", uk: "🇺🇦", tr: "🇹🇷", ar: "🇸🇦", hi: "🇮🇳", vi: "🇻🇳", ms: "🇲🇾", zh: "🇨🇳", ja: "🇯🇵", ko: "🇰🇷", ln: "🇨🇩", gcf: "🇬🇵" };
  let seenOrders = null, buvTick = 0;
  function ding() {
    try {
      const a = new (window.AudioContext || window.webkitAudioContext)(), t = a.currentTime;
      [880, 1320].forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + i * 0.15); g.gain.exponentialRampToValueAtTime(0.2, t + i * 0.15 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.15 + 0.4); o.connect(g).connect(a.destination); o.start(t + i * 0.15); o.stop(t + i * 0.15 + 0.5); });
      setTimeout(() => a.close(), 1500);
    } catch (e) { /* pas de son */ }
  }
  const hm = (c, d) => new Date(d).toLocaleTimeString(c.locale(), { hour: "2-digit", minute: "2-digit" });
  function autoHTML(c, s) {
    const L = LV[fr(c) ? "fr" : "en"];
    if (!s) return "";
    const st = new Date(s.startsAt).getTime(), end = C().endOf(s).getTime(), pre = Number(s.preshowMin) || 0;
    const rows = [[pre ? st - pre * 60e3 : null, L.steps[0] + (pre ? "" : ` (${L.noPre})`)], [st, L.steps[1]], [end, L.steps[2]], [end + 10 * 60e3, L.steps[3]]];
    return `<div class="rg-auto"><strong>${c.esc(L.autoT)}</strong><ol>${rows.map(([t, x]) => `<li class="${t && t < Date.now() ? "is-past" : ""}"><b>${t ? c.esc(hm(c, t)) : "—"}</b> ${c.esc(x)}</li>`).join("")}</ol></div>`;
  }
  async function refreshBuv(c, list) {
    const box = document.getElementById("rgBuv"); if (!box) return;
    const L = LV[fr(c) ? "fr" : "en"];
    const w = document.getElementById("rgWhich"), sid = w ? w.value : "";
    const autoBox = document.getElementById("rgAuto");
    if (autoBox) autoBox.innerHTML = autoHTML(c, (list || []).find((x) => x.id === sid));
    if (!sid) { box.innerHTML = `<p class="card-meta">${c.esc(L.none)}</p>`; return; }
    const [orders, books] = await Promise.all([Store.cinemaOrdersAdmin(sid).catch(() => []), Store.cinemaBookings().catch(() => ({}))]);
    const b = books[sid] || {}, langs = Object.entries(b.langs || {}).sort((x, y) => y[1] - x[1]);
    const tot = langs.reduce((n, x) => n + x[1], 0), other = langs.filter(([k]) => !["fr", "gcf"].includes(k)).reduce((n, x) => n + x[1], 0);
    const fresh = orders.filter((o) => o.status === "new").map((o) => o.id);
    if (seenOrders && fresh.some((id) => !seenOrders.has(id))) { ding(); c.toast("🍿 " + L.newOrder); }
    seenOrders = new Set(fresh);
    box.innerHTML = `<p class="card-meta">👥 ${c.esc(L.come.replace("{n}", b.taken || 0))}${(b.snacks || []).length ? ` · ${c.esc(L.brought)} : ${c.esc(b.snacks.join(", "))}` : ""}</p>
      <p class="rg-langs"><strong>🌍 ${c.esc(L.langs)}</strong> ${tot ? langs.map(([k, n]) => `<span class="chip">${FLAG[k] || "🏳️"} ${c.esc(k)} · ${n}</span>`).join(" ") + `<br><em>${c.esc(other * 4 >= tot ? L.tipVost : L.tipVf)}</em>` : c.esc(L.noLang)}</p>
      ${orders.length ? `<ul class="rg-orders">${orders.map((o) => `<li class="is-${c.esc(o.status)}"><span class="rg-o-t">${c.esc(hm(c, o.at))}</span><span class="rg-o-i"><strong>${c.esc(o.items)}</strong>${o.name ? ` <small>· ${c.esc(o.name)}</small>` : ""}</span>
        <button type="button" class="btn btn-sm ${o.status === "new" ? "btn-primary" : ""}" data-rgorder="${c.esc(o.id)}" data-st="${o.status === "new" ? "done" : "new"}">${c.esc(o.status === "new" ? L.served : L.undo)}</button></li>`).join("")}</ul>`
        : `<p class="card-meta">${c.esc(L.none)}</p>`}`;
  }

  function parseStatus(reg) {
    if (!reg || !reg.status) return null;
    try { const j = JSON.parse(reg.status); return j && typeof j === "object" ? j : null; } catch (e) { return { legacy: reg.status }; }
  }

  async function send(c, cmd, arg) {
    try { await Store.cinemaCommand(cmd, arg || ""); refresh(c); }
    catch (err) { c.toast(c.errMsg(err)); }
  }

  // contrôle fait par la régie dès la veille de la séance (place libre, film, appli)
  function eveHTML(c, v) {
    const F = fr(c), P = Array.isArray(v.p) ? v.p : [], S = Array.isArray(v.s) ? v.s : [], n = c.esc(v.t || "");
    return `<div class="notice ${v.ok ? "" : "rg-warn"}">${v.ok ? "✅" : "⚠️"} <strong>${F ? `Contrôle avant « ${n} »` : `Check before “${n}”`}</strong> (${c.esc(v.at || "")}) : ${v.ok ? (F ? "tout est prêt." : "all set.") : `${F ? "à régler avant la séance" : "to fix before the screening"}<ul>${P.map((x) => `<li>${c.esc(x)}</li>`).join("")}</ul>`}${S.length ? ` <small>${F ? "Pas encore vérifié" : "Not checked yet"} : ${c.esc(S.join(", "))}.</small>` : ""}</div>`;
  }

  /* ---------- parties qui se rafraîchissent toutes les 2 secondes ---------- */
  function statusHTML(c, L, reg) {
    const lastMs = reg && reg.lastSeen ? new Date(reg.now) - new Date(reg.lastSeen) : null;
    const online = lastMs != null && lastMs < 20e3;
    const st = parseStatus(reg) || {};
    const pill = (cls, ico, label, value) => `<div class="rg-pill ${cls}"><span class="rg-pill-ico">${ico}</span><span><small>${c.esc(label)}</small><strong>${c.esc(value)}</strong></span></div>`;
    const projVal = !online ? "—" : st.adb === false ? L.projNo : st.screen ? (/awake/i.test(st.screen) ? L.projOn : L.projOff) : st.legacy ? "?" : L.projOn;
    const app = st.app ? (APPS[st.app] || st.app) : "—";
    const vol = st.vol != null ? `${st.muted ? L.muted + " · " : ""}${st.vol} / ${st.max || "?"}` : "—";
    lastVol = st.vol != null ? { vol: st.vol, max: st.max || 15 } : null;
    return `
      <div class="rg-pills">
        ${pill(online ? "is-ok" : "is-bad", online ? "🟢" : "🔴", online ? L.on : L.off, lastMs != null ? fill(L.ago, { x: ago(lastMs) }) : L.never)}
        ${pill(online && st.adb !== false ? "is-ok" : "is-bad", "📽️", L.proj, projVal)}
        ${pill("", "📺", L.app, online ? app : "—")}
        ${pill(st.muted || st.vol === 0 ? "is-bad" : "", st.muted || st.vol === 0 ? "🔇" : "🔊", L.vol, online ? vol : "—")}
        ${pill("", "🎬", L.next, st.next || "—")}
        ${online && st.play ? pill(st.play === "lecture" ? "is-ok" : "", st.play === "lecture" ? "▶️" : st.play === "pause" ? "⏸️" : "⏹️", L.playing, st.play) : ""}
        ${st.live || st.part ? pill("is-ok", "🍿", L.partNow, st.live || st.part) : ""}
      </div>
      ${online && st.alert ? `<p class="notice rg-alert">🚨 <strong>${c.esc(st.alertAt || "")}</strong> ${c.esc(st.alert)}</p>` : ""}
      ${online && st.eve ? eveHTML(c, st.eve) : ""}
      ${online && st.sleepAt ? `<p class="card-meta">🌙 ${c.esc(fill(L.sleepAt, { x: st.sleepAt }))}</p>` : ""}
      ${online && st.t ? `<p class="card-meta">🎞️ ${c.esc(st.t)}${st.pos != null ? ` · ${c.esc(Math.floor(st.pos / 3600) + " h " + String(Math.floor(st.pos % 3600 / 60)).padStart(2, "0"))}` : ""}${st.pt === 0 ? (fr(c) ? " (titre masqué sur le site)" : " (title hidden on the site)") : ""}</p>` : ""}
      ${online && st.idle != null ? `<p class="card-meta">💤 ${c.esc(fr(c) ? `Projecteur inutilisé depuis ${st.idle} min (écran d'accueil à 10 min, veille à 30 min)` : `Projector idle for ${st.idle} min (welcome screen at 10 min, sleep at 30 min)`)}</p>` : ""}
      ${online && st.rc ? `<details class="rg-remote"><summary>📱 ${c.esc(fr(c) ? "Télécommande des résidents : code" : "Residents' remote: code")} <strong>${c.esc(String(st.rc).replace(/(\d{3})(\d{3})/, "$1 $2"))}</strong></summary><div class="rg-remote-qr">${window.LEONE_QR ? LEONE_QR.svg(siteBase() + "#/telecommande/" + st.rc, { dark: "#000", light: "#fff" }) : ""}<p class="card-meta">${c.esc(fr(c) ? "Affiché aussi sur l'écran d'accueil du projecteur. Il change à chaque allumage et s'efface à la mise en veille. Pendant une séance du programme, seuls le son et la pause répondent." : "Also shown on the projector's welcome screen. It changes every time the projector wakes and is cleared when it sleeps. During a scheduled screening, only sound and pause respond.")}</p></div></details>` : ""}
      ${st.hrs != null ? `<p class="card-meta">⏱️ ${c.esc(fr(c) ? `${st.hrs} h d'allumage au total` : `${st.hrs} h switched on in total`)}${st.maint ? ` — <strong>🧽 ${c.esc(fr(c) ? `entretien conseillé (${st.maint} h depuis le dernier) : dépoussiérer la grille d'aération, le filtre et l'objectif` : `maintenance due (${st.maint} h since the last one): dust the vents, filter and lens`)}</strong> <button type="button" class="btn btn-sm" data-rg="maintdone">${c.esc(fr(c) ? "✓ Entretien fait" : "✓ Done")}</button>` : ""}</p>` : ""}
      ${!online ? `<p class="notice rg-warn">⚠️ ${c.esc(L.offHelp)}</p>` : st.legacy ? `<p class="notice rg-warn">ℹ️ ${c.esc(L.oldHelp)}</p>` : ""}
      ${st.test ? `<p class="card-meta">⚡ ${c.esc(fill(L.testAt, { x: st.test }))}</p>` : ""}`;
  }
  function logHTML(c, L, reg) {
    const log = (reg && reg.log) || [];
    if (!log.length) return `<p class="card-meta">${c.esc(L.logEmpty)}</p>`;
    const now = reg ? new Date(reg.now).getTime() : Date.now();
    return `<ul class="rg-log">${log.map((l) => {
      const t = new Date(l.created_at).toLocaleTimeString(c.locale(), { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      let state, cls;
      if (l.done_at) { state = `${l.ok === false ? "✗" : "✓"} ${l.result || ""}`; cls = l.ok === false ? "is-bad" : "is-ok"; }
      else if (l.taken_at) { state = "📡 " + L.taken; cls = ""; }
      else if (now - new Date(l.created_at).getTime() > 120e3) { state = "✗ " + L.lost; cls = "is-bad"; }
      else { state = "⏳ " + L.sent; cls = ""; }
      const arg = l.cmd === "app" ? l.arg : l.cmd === "volset" ? l.arg : l.cmd === "openurl" ? l.arg.replace(/^https:\/\//, "").slice(0, 40) : "";
      return `<li class="${cls}"><span class="rg-t">${c.esc(t)}</span><strong>${c.esc(L.labels[l.cmd] || l.cmd)}${arg ? ` · ${c.esc(arg)}` : ""}</strong><span class="rg-s">${c.esc(state)}</span></li>`;
    }).join("")}</ul>`;
  }

  async function refresh(c) {
    const L = T[fr(c) ? "fr" : "en"];
    let reg = null;
    try { reg = await Store.regieStatus(); } catch (e) { return; }
    const a = document.getElementById("rgStatus"), b = document.getElementById("rgLog");
    if (a) {
      const open = !!a.querySelector(".rg-remote[open]");
      a.innerHTML = statusHTML(c, L, reg);
      const d = a.querySelector(".rg-remote"); if (d && open) d.open = true;
    }
    if (b) b.innerHTML = logHTML(c, L, reg);
    const v = document.getElementById("rgVol"), out = document.getElementById("rgVolOut");
    if (v && lastVol && document.activeElement !== v) { v.max = lastVol.max; v.value = lastVol.vol; if (out) out.textContent = `${lastVol.vol} / ${lastVol.max}`; }
  }

  /* ---------- page ---------- */
  async function renderAdmin(c, tabs) {
    ctxRef = c;
    const L = T[fr(c) ? "fr" : "en"];
    const root = c.$("#adminRoot");
    if (!Store.remote) { root.innerHTML = `${tabs}<p class="notice">${c.esc(L.demo)}</p>`; return; }
    const [reg, list] = await Promise.all([Store.regieStatus().catch(() => null), Store.cinemaList().catch(() => [])]);
    const now = Date.now();
    const upcoming = list.filter((s) => C().endOf(s).getTime() > now);
    const key = (cmd, label, cls = "", arg = "") => `<button type="button" class="btn rg-key ${cls}" data-rg="${cmd}" ${arg ? `data-arg="${c.esc(arg)}"` : ""} aria-label="${c.esc(L.labels[cmd] || label)}">${c.esc(label)}</button>`;
    const P = C().PLATFORMS;
    root.innerHTML = `${tabs}
      <div class="rg">
        <section class="panel rg-head"><h2>🛰️ ${c.esc(L.title)}</h2><div id="rgStatus">${statusHTML(c, L, reg)}</div></section>

        <div class="rg-grid">
          ${checkHTML(c)}
          <section class="panel"><h3>${c.esc(LV[fr(c) ? "fr" : "en"].buvT)}</h3><div id="rgBuv"></div></section>
          <section class="panel">
            <h3>🎬 ${c.esc(L.show)}</h3>
            ${upcoming.length ? `<select id="rgWhich" class="rg-select">${upcoming.map((s) => `<option value="${c.esc(s.id)}">${c.esc(s.title)} · ${c.esc(new Date(s.startsAt).toLocaleString(c.locale(), { weekday: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }))}</option>`).join("")}</select>
            <div class="rg-row">${key("preshow", L.preshow)}${key("test", L.test)}${key("film", L.film, "btn-primary")}${key("next", L.nextPart)}</div>` : `<p class="card-meta">${c.esc(L.none)}</p>`}
            <div class="rg-row">${key("lobby", L.lobby)}${key("endscreen", L.endBtn)}</div>
            <div id="rgAuto"></div>
          </section>

          <section class="panel">
            <h3>🎮 ${c.esc(L.remote)}</h3>
            <div class="rg-pad">
              <span></span>${key("up", "▲", "rg-arrow")}<span></span>
              ${key("left", "◀", "rg-arrow")}${key("ok", "OK", "rg-ok btn-primary")}${key("right", "▶", "rg-arrow")}
              <span></span>${key("down", "▼", "rg-arrow")}<span></span>
            </div>
            <div class="rg-row rg-center">${key("back", "↩ " + L.back)}${key("home", "⌂ " + L.home)}${key("menu", "☰ " + L.menu)}</div>
            <div class="rg-row rg-center rg-media">${key("rewind", "⏪")}${key("playpause", "⏯", "btn-primary")}${key("forward", "⏩")}${key("stop", "⏹")}</div>
            <label class="check rg-kb"><input type="checkbox" id="rgKb" ${kbOn ? "checked" : ""}><span>${c.esc(L.kb)}</span></label>
          </section>

          <section class="panel">
            <h3>🔊 ${c.esc(L.sound)}</h3>
            <div class="rg-vol"><output id="rgVolOut">${lastVol ? `${lastVol.vol} / ${lastVol.max}` : "—"}</output>
              <input type="range" id="rgVol" min="0" max="${lastVol ? lastVol.max : 15}" value="${lastVol ? lastVol.vol : 7}" aria-label="${c.esc(L.vol)}"></div>
            <div class="rg-row rg-center">${key("voldown", "🔉 −")}${key("volup", "🔊 +")}</div>
            <div class="rg-row rg-center">${key("mute", L.mute, "btn-danger")}${key("unmute", L.unmute)}</div>
          </section>

          <section class="panel">
            <h3>📺 ${c.esc(L.apps)}</h3>
            <div class="rg-apps">
              ${["disney", "netflix", "prime", "youtube"].map((k) => `<button type="button" class="rg-app" data-rg="app" data-arg="${k}" style="background:${P[k].color};color:${P[k].ink}">${c.esc(P[k].name)}</button>`).join("")}
              <button type="button" class="rg-app rg-app-leone" data-rg="app" data-arg="browser">🌅 ${c.esc(L.browser)}</button>
            </div>
            <h3>⚡ ${c.esc(L.power)}</h3>
            <div class="rg-row">${key("wake", L.wake)}${key("sleep", L.sleep)}</div>
          </section>

          <section class="panel">
            <h3>🔗 ${c.esc(L.open)}</h3>
            <form id="rgOpen" class="rg-open" novalidate><input type="url" id="rgUrl" placeholder="${c.esc(L.openPh)}" maxlength="500"><button class="btn" type="submit">${c.esc(L.openBtn)}</button></form>
          </section>

          <section class="panel">
            <h3>🖼️ ${c.esc(L.shotT)}</h3>
            <div class="rg-shot" id="rgShot"><p class="card-meta">${c.esc(L.shotNone)}</p></div>
            <div class="rg-row"><button type="button" class="btn" id="rgShotBtn">${c.esc(L.shotBtn)}</button></div>
            <small class="card-meta">${c.esc(L.shotDrm)}</small>
          </section>

          <section class="panel">
            <h3>📜 ${c.esc(L.log)}</h3>
            <div id="rgLog">${logHTML(c, L, reg)}</div>
          </section>
        </div>

        <details class="panel rg-install" ${reg && reg.hasKey ? "" : "open"}>
          <summary>🧰 ${c.esc(L.install)}</summary>
          <ol>${L.steps.map((x) => `<li>${c.esc(x)}</li>`).join("")}</ol>
          <div class="btn-row">
            <a class="btn btn-sm" href="tools/cinema-regie/regie.ps1" download>⬇️ regie.ps1</a>
            <a class="btn btn-sm" href="tools/cinema-regie/lancer-regie.bat" download>⬇️ lancer-regie.bat</a>
            <a class="btn btn-sm" href="tools/cinema-regie/allumer-projecteur.bat" download>⬇️ allumer-projecteur.bat</a>
            <button class="btn btn-sm" id="rgKey" type="button">${c.esc(L.newKey)}</button>
            <a class="btn btn-sm" href="tools/cinema-regie/LISEZMOI.md" target="_blank" rel="noopener">${c.esc(L.guide)}</a>
          </div>
          ${newKey ? `<div class="cine-key"><strong>${c.esc(L.keyT)}</strong><div class="btn-row"><button class="btn btn-primary btn-sm" id="rgCfg" type="button">⬇️ regie.config.json</button></div><small>⚠️ ${c.esc(L.keyOnce)}</small></div>` : ""}
        </details>
      </div>`;

    // boutons (délégation)
    root.onclick = async (e) => {
      const o = e.target.closest("[data-rgorder]");
      if (o) { try { await Store.cinemaOrderSet(o.dataset.rgorder, o.dataset.st); refreshBuv(c, upcoming); } catch (err) { c.toast(c.errMsg(err)); } return; }
      const b = e.target.closest("[data-rg]");
      if (!b) return;
      const cmd = b.dataset.rg;
      let arg = b.dataset.arg || "";
      if (["preshow", "test", "film", "next", "endscreen"].includes(cmd)) { const w = document.getElementById("rgWhich"); arg = w ? w.value : ""; }
      b.classList.add("is-sent"); setTimeout(() => b.classList.remove("is-sent"), 400);
      send(c, cmd, arg);
    };
    seenOrders = null; refreshBuv(c, upcoming);
    const which = c.$("#rgWhich"); if (which) which.onchange = () => { seenOrders = null; refreshBuv(c, upcoming); };
    const vol = c.$("#rgVol");
    vol.oninput = () => { c.$("#rgVolOut").textContent = `${vol.value} / ${vol.max}`; };
    vol.onchange = () => send(c, "volset", String(vol.value));
    c.$("#rgOpen").onsubmit = (e) => {
      e.preventDefault();
      const u = c.$("#rgUrl").value.trim();
      if (!/^https:\/\/[^\s"'<>]+$/.test(u)) { c.toast(L.bad); return; }
      send(c, "openurl", u); c.$("#rgUrl").value = "";
    };
    c.$("#rgKb").onchange = (e) => { kbOn = e.target.checked; };
    const bindCheck = () => {
      const box = c.$("#rgCheck"); if (!box) return;
      const redraw = () => { box.outerHTML = checkHTML(c); bindCheck(); };
      box.onchange = (e) => {
        const i = Number(e.target.dataset.ck); if (Number.isNaN(i)) return;
        const on = ckGet().filter((x) => x !== i); if (e.target.checked) on.push(i); ckSet(on); redraw();
      };
      box.querySelector("[data-ckreset]").onclick = (e) => { e.stopPropagation(); ckSet([]); redraw(); };
    };
    bindCheck();
    const showShot = (r) => {
      const box = c.$("#rgShot"); if (!box) return;
      if (r && r.img) box.innerHTML = `<img src="${c.esc(r.img)}" alt="${c.esc(L.shotT)}"><small class="card-meta">${c.esc(new Date(r.at).toLocaleTimeString(c.locale()))}</small>`;
    };
    Store.regieShot().then(showShot).catch(() => {});
    c.$("#rgShotBtn").onclick = async () => {
      const box = c.$("#rgShot"), before = Date.now();
      box.innerHTML = `<p class="card-meta">⏳ ${c.esc(L.shotWait)}</p>`;
      try { await Store.cinemaCommand("screenshot", ""); } catch (err) { c.toast(c.errMsg(err)); return; }
      for (let i = 0; i < 15; i++) {
        await new Promise((r) => setTimeout(r, 2000));
        const r = await Store.regieShot().catch(() => null);
        if (r && r.at && new Date(r.at).getTime() > before - 5000) { showShot(r); return; }
      }
      box.innerHTML = `<p class="card-meta">${c.esc(L.shotOld)}</p>`;
    };
    c.$("#rgKey").onclick = async () => { if (!confirm(L.newKeyConfirm)) return; try { newKey = await Store.regieNewKey(); renderAdmin(c, tabs); } catch (err) { c.toast(c.errMsg(err)); } };
    const cfg = c.$("#rgCfg");
    if (cfg) cfg.onclick = () => {
      const info = Store.supabaseInfo();
      const json = JSON.stringify({ projectorIp: "192.168.1.52", siteUrl: siteBase(), supabaseUrl: info.url, anonKey: info.anonKey, regieKey: newKey }, null, 2);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
      a.download = "regie.config.json"; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    };
    if (!kbBound) {
      kbBound = true;
      document.addEventListener("keydown", (e) => {
        if (!kbOn || !/^#\/admin\/regie/.test(location.hash) || e.target.closest("textarea, select, input:not([type=checkbox])")) return;
        const map = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", Enter: "ok", Escape: "back", Backspace: "back", " ": "playpause", "+": "volup", "-": "voldown", h: "home", m: "mute" };
        const cmd = map[e.key];
        if (cmd) { e.preventDefault(); send(ctxRef, cmd, ""); }
      });
    }
    clearInterval(timer);
    timer = setInterval(() => {
      if (!/^#\/admin\/regie/.test(location.hash)) { clearInterval(timer); return; }
      if (!document.hidden) refresh(c);
      if (!document.hidden && ++buvTick % 5 === 0) refreshBuv(c, upcoming); // buvette : toutes les 10 s
    }, 2000);
  }

  window.LEONE_REGIE = { renderAdmin };
})();
