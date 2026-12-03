/* LEONE — Cinéma : onglet public (programme des séances), bandeau d'accueil et Organiser → Cinéma. */
(function () {
  "use strict";
  const C = () => window.LEONE_CINE;
  const fr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const siteBase = () => location.origin + location.pathname.replace(/[^/]*$/, "");
  const syn = (c, s) => (fr(c) ? s.synopsis : s.synopsis_en || s.synopsis);
  const ageLabel = (c, a) => (C().AGES[a] || C().AGES.tp)[fr(c) ? "fr" : "en"];

  function dayLabel(c, d) {
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const d0 = new Date(d); d0.setHours(0, 0, 0, 0);
    const diff = Math.round((d0 - t0) / 864e5);
    if (diff === 0) return c.t("cine.today");
    if (diff === 1) return c.t("cine.tomorrow");
    const s = d.toLocaleDateString(c.locale(), { weekday: "long", day: "numeric", month: "long" });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  const hhmm = (c, d) => d.toLocaleTimeString(c.locale(), { hour: "2-digit", minute: "2-digit" });

  function trailerDialog(c, id, title) {
    let dlg = document.getElementById("cineTrailer");
    if (!dlg) {
      dlg = document.createElement("dialog");
      dlg.id = "cineTrailer"; dlg.className = "cine-dialog";
      document.body.appendChild(dlg);
      dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-close]")) dlg.close(); });
      dlg.addEventListener("close", () => { dlg.innerHTML = ""; });
    }
    dlg.innerHTML = `<div class="cine-dialog-box"><button class="icon-btn cine-dialog-close" data-close aria-label="${c.esc(c.t("cine.close"))}">✕</button>
      <h2>${c.esc(title)}</h2><div class="cine-frame"><iframe src="${c.esc(C().ytEmbed(id, { autoplay: true, controls: true }))}" title="${c.esc(title)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div></div>`;
    dlg.showModal();
  }

  /* ---------------- Onglet public ---------------- */
  let tab = "prog";
  async function render(c, sub) {
    if (sub && ["prog", "propose", "votes", "room"].includes(sub)) tab = sub;
    const root = c.$("#cinemaRoot");
    const CC = window.LEONE_CINECOM, L = CC.T(c);
    root.innerHTML = `<nav class="cine-tabs" role="tablist">${Object.keys(L.tabs).map((k) => `<button type="button" role="tab" class="cine-tab ${tab === k ? "is-on" : ""}" aria-selected="${tab === k}" data-ctab="${k}">${c.esc(L.tabs[k])}</button>`).join("")}</nav><p class="cine-guide"><a href="#/guide">${c.esc(L.guide)}</a></p><div id="cineBody"></div>`;
    root.querySelector(".cine-tabs").onclick = (e) => { const b = e.target.closest("[data-ctab]"); if (b && b.dataset.ctab !== tab) { tab = b.dataset.ctab; history.replaceState(null, "", tab === "prog" ? "#/cinema" : "#/cinema/" + tab); render(c); } };
    const body = c.$("#cineBody");
    if (tab === "propose") return CC.renderPropose(c, body);
    if (tab === "votes") return CC.renderVotes(c, body);
    if (tab === "room") return CC.renderRoom(c, body);
    return renderProg(c, body);
  }
  async function renderProg(c, root) {
    const CC = window.LEONE_CINECOM, L = CC.T(c);
    let list;
    try { list = await Store.cinemaList(); } catch (err) { root.innerHTML = `<div class="empty">${c.esc(c.errMsg(err))}</div>`; return; }
    const [books, room] = await Promise.all([Store.cinemaBookings().catch(() => ({})), Store.cinemaRoom().catch(() => ({ busy: [] }))]);
    const now = Date.now();
    list = list.filter((s) => C().endOf(s).getTime() > now);
    const priv = (room.busy || []).filter((b) => new Date(b.end).getTime() > now).map((b) => ({ private: true, startsAt: b.start, end: b.end }));
    if (!list.length && !priv.length) { root.innerHTML = `<div class="empty">🎬 ${c.esc(c.t("cine.none"))}</div>`; return; }
    const groups = [];
    [...list, ...priv].sort((a, b) => a.startsAt.localeCompare(b.startsAt)).forEach((s) => {
      const d = new Date(s.startsAt), key = d.toDateString();
      let g = groups.find((x) => x.key === key);
      if (!g) { g = { key, d, items: [] }; groups.push(g); }
      g.items.push(s);
    });
    root.innerHTML = groups.map((g) => `
      <section class="cine-day"><h2 class="cine-day-title">${c.esc(dayLabel(c, g.d))}</h2>
        ${g.items.map((s) => {
          const d = new Date(s.startsAt);
          if (s.private) return `<article class="cine-card cine-private"><div class="cine-card-body"><div class="cine-card-head"><h3>${c.esc(L.private)}</h3><span class="cine-time">${c.esc(hhmm(c, d))} – ${c.esc(hhmm(c, new Date(s.end)))}</span></div></div></article>`;
          const live = d.getTime() <= now && C().endOf(s).getTime() > now;
          const info = [s.audio && s.audio !== "vf" ? L[s.audio] : (s.audio === "vf" ? L.vf : ""), s.edition].filter(Boolean);
          return `<article class="cine-card ${live ? "is-live" : ""}">
            ${C().posterHTML(s, "cine-card-poster")}
            <div class="cine-card-body">
              <div class="cine-card-head">
                <h3>${s.kind !== "film" ? `<span class="cine-kind cine-kind-${c.esc(s.kind)}">${C().KINDS[s.kind].emoji} ${c.esc(c.t(s.kind === "serie" ? "cine.serie" : "cine.marathon"))}</span> ` : ""}${c.esc(s.title)}${s.year ? ` <span class="cine-year">(${c.esc(s.year)})</span>` : ""}${s.episode ? ` <span class="cine-year">· ${c.esc(s.episode)}</span>` : ""}</h3>
                <span class="cine-time">${live ? `<span class="cine-live">● ${c.esc(c.t("cine.now"))}</span>` : ""}${c.esc(hhmm(c, d))}</span>
              </div>
              <div class="cine-chips">
                <span class="cine-chip">⏱ ${c.esc(C().fmtDuration(s.durationMin))}</span>
                ${s.genre ? `<span class="cine-chip">${c.esc(s.genre)}</span>` : ""}
                <span class="cine-chip cine-age-${c.esc(s.age)}">${c.esc(ageLabel(c, s.age))}</span>
                ${C().platformBadge(s.platform)}
                ${info.map((x) => `<span class="cine-chip cine-chip-info">🔊 ${c.esc(x)}</span>`).join("")}
              </div>
              ${s.message ? `<p class="cine-msg">✨ ${c.esc(s.message)}</p>` : ""}
              ${syn(c, s) ? `<p class="cine-syn">${c.esc(syn(c, s))}</p>` : ""}
              ${s.kind !== "film" && s.parts && s.parts.length > 1 ? `<ol class="cine-parts">${C().planOf(s).map((p, i, a) => `<li><strong>${c.esc(hhmm(c, p.start))}</strong> ${c.esc(p.title)} <span class="card-meta">· ${c.esc(C().fmtDuration(p.duration))}</span></li>${i < a.length - 1 && s.breakMin ? `<li class="cine-break">☕ ${c.esc(c.t("cine.break", { n: s.breakMin }))}</li>` : ""}`).join("")}</ol>` : ""}
              <p class="card-meta">🎬 ${c.esc(c.t("cine.room"))} · ${c.esc(c.t("cine.ends", { x: hhmm(c, C().endOf(s)) }))}</p>
              ${s.trailer ? `<button type="button" class="btn btn-sm btn-primary" data-trailer="${c.esc(s.trailer)}" data-title="${c.esc(s.title)}">▶ ${c.esc(c.t("cine.trailer"))}</button>` : ""}
              ${Store.remote && !live ? CC.bookHTML(c, s, books[s.id]) : ""}
            </div>
          </article>`;
        }).join("")}
      </section>`).join("");
    C().bindPosters(root);
    root.onclick = (e) => { const b = e.target.closest("[data-trailer]"); if (b) trailerDialog(c, b.dataset.trailer, b.dataset.title); };
    CC.bindBooking(c, root, () => renderProg(c, root));
  }

  /* ---------------- Bandeau d'accueil ---------------- */
  async function renderHome(c, sel) {
    const box = c.$(sel);
    if (!box) return;
    let list = [];
    try { list = await Store.cinemaList(); } catch (e) { box.innerHTML = ""; return; }
    const now = Date.now();
    const s = list.find((x) => C().endOf(x).getTime() > now);
    if (!s) { box.innerHTML = ""; return; }
    const d = new Date(s.startsAt), live = d.getTime() <= now;
    box.innerHTML = `<a class="santa-banner cine-banner" href="#/cinema">
      <span class="santa-banner-ico" aria-hidden="true">🎬</span>
      <span><strong>${c.esc(live ? c.t("cine.now") : c.t("cine.next"))} : ${c.esc(s.title)}</strong>
      <small>${c.esc(dayLabel(c, d))} · ${c.esc(hhmm(c, d))} · ${c.esc(C().PLATFORMS[s.platform].name)}</small></span>
      <span aria-hidden="true">→</span></a>`;
  }

  /* ---------------- Organiser → Cinéma ---------------- */
  const A = {
    fr: {
      tmdbFind: "Remplir automatiquement depuis TMDB (titre du film ou de la série)", tmdbAdd: "Ajouter un film au marathon depuis TMDB", tmdbPh: "ex. Le Seigneur des anneaux", tmdbGo: "Chercher",
      tmdbCredit: "Fiches : TMDB (affiche, résumé, durée, âge, genres, bande-annonce, plateforme en France). Le lien vers le film reste à coller.",
      tmdbNone: "Aucun résultat.", tmdbErr: "TMDB ne répond pas. Réessaie.", tmdbKeyErr: "Clé TMDB absente ou refusée : vérifie-la plus bas (🔑 Clé TMDB).",
      tmdbFilled: "Fiche remplie ✓ Colle le lien du film puis enregistre.", tmdbFilledOn: "Fiche remplie ✓ Disponible sur {x} : colle le lien du film puis enregistre.", tmdbFilledProv: "Fiche remplie ✓ (disponible sur {x})",
      tmdbAdded: "« {x} » ajouté au marathon ✓", season: "Saison", epFrom: "de l'épisode", epTo: "à l'épisode", epAdd: "Ajouter ces épisodes", epAdded: "{n} épisode(s) ajouté(s) ✓ Colle les liens si tu les as.",
      audio: "Langue", edition: "Version", editionPh: "ex. version longue", edLong: "Version longue", edCine: "Version cinéma", capacity: "Places (0 = illimité)", capHelp: "Les résidents réservent avec « Je viens ».", message: "Message spécial (facultatif)", messagePh: "ex. Joyeux anniversaire Léa ! 🎂",
      tmdbKeyT: "Clé TMDB", tmdbKeyHelp: "Clé gratuite de themoviedb.org (compte → Paramètres → API). Elle sert à remplir les fiches automatiquement et permet aux résidents de proposer des films. Laisse vide pour garder la clé actuelle.", tmdbKeyPh: "Clé API ou jeton de lecture",
      kind: "Type de séance", kinds: { film: ["Film", "Un film"], serie: ["Série", "Un ou plusieurs épisodes à la suite"], marathon: ["Marathon", "Plusieurs films enchaînés, avec entracte"] },
      episode: "Saison / épisodes", episodePh: "ex. Saison 1 · épisodes 1 à 3", breakMin: "Entracte entre deux parties (minutes)",
      partsSerie: "Épisodes, dans l'ordre", partsMarathon: "Films du marathon, dans l'ordre",
      partsSerieHelp: "Un lien par épisode : la régie lance chacun à son heure. (Avec un seul lien, la plateforme enchaîne elle-même les épisodes.)",
      partsMarathonHelp: "Un lien par film : la régie lance chaque film à son heure, avec un entracte (pubs + bandes-annonces + « Bonne séance ») entre deux.",
      epTitlePh: "Titre de l'épisode (ex. S1E1 · Le début)", partTitlePh: "Titre du film", partTitle: "Titre", addEp: "Ajouter un épisode", addPart: "Ajouter un film",
      lotr: "Modèle : Le Seigneur des anneaux", lotrDone: "Modèle rempli : colle le lien de chaque film (durées = versions cinéma, à ajuster pour les versions longues).",
      total: "{n} partie(s) · durée totale {d} · fin vers {e}", needParts: "Indique au moins un titre et une durée pour chaque partie.",
      sessions: "Séances", add: "＋ Nouvelle séance", edit: "Modifier", del: "Supprimer", delConfirm: "Supprimer la séance « {x} » ?", cancelled: "annulée", past: "passée",
      formNew: "Nouvelle séance", formEdit: "Modifier la séance", title: "Titre du film *", year: "Année", start: "Date et heure de la séance *", duration: "Durée (minutes)",
      genre: "Genre", age: "Âge conseillé", platform: "Plateforme", watch: "Lien du film sur la plateforme",
      watchHelp: { disney: "Sur disneyplus.com, ouvre la fiche du film et copie l'adresse (ex. https://www.disneyplus.com/browse/entity-…).", netflix: "Lien de lecture : https://www.netflix.com/watch/NUMÉRO (le numéro est dans l'adresse de la fiche du film).", prime: "Sur primevideo.com, ouvre la fiche du film et copie l'adresse.", youtube: "Lien de la vidéo YouTube (le film démarre tout seul).", other: "Lien https vers le film." },
      poster: "Affiche (lien https d'une image, facultatif)", posterHelp: "Sans affiche, une affiche est générée automatiquement.", trailer: "Bande-annonce (lien YouTube)",
      syn: "Résumé", synEn: "Résumé en anglais (facultatif)", preshow: "Avant-séance (minutes avant le film)", save: "Enregistrer", cancel: "Annuler", saved: "Séance enregistrée ✓", status: "Statut", scheduled: "Programmée", cancelledOpt: "Annulée",
      need: "Indique au moins le titre et la date.",
      showT: "Avant-séance : bandes-annonces et pubs", showHelp: "Pendant l'avant-séance passent : les bandes-annonces des prochaines séances, puis celles-ci, et vos pubs entre deux. Pour terminer : « Merci d'éteindre vos téléphones », puis « Bonne séance » avec le logo LEONE.",
      trailers: "Bandes-annonces en plus (un lien YouTube par ligne, « | titre » facultatif)", ads: "Pubs maison (une par ligne : emoji | titre | texte)", adsPh: "🍿 | Pop-corn | Pensez à ramener vos déchets après la séance\n🎂 | Anniversaire ? | Réservez la salle ciné sur le groupe WhatsApp",
      media: "Pubs en image ou vidéo (depuis ton téléphone)", mediaHelp: "Photo (JPEG/PNG) ou vidéo MP4 de 50 Mo max. Elles passent en plein écran pendant l'avant-séance.", mediaAdd: "＋ Ajouter une photo ou une vidéo", mediaTitle: "Titre (facultatif)", mediaSec: "s", mediaUp: "Envoi en cours…", mediaDel: "Retirer",
      jingle: "Jingle LEONE au début (logo animé + son)", order: "Ordre du programme", orderMix: "Alterné : bandes-annonces et pubs", orderAds: "Pubs d'abord, puis bandes-annonces", orderTr: "Bandes-annonces d'abord, puis pubs",
      trailerMax: "Durée max d'une bande-annonce (secondes)", saveShow: "Enregistrer l'avant-séance", savedShow: "Avant-séance enregistrée ✓",
      regieT: "Régie du projecteur & télécommande", regieOn: "Régie connectée", regieOff: "Régie non connectée", regieNever: "La régie ne s'est jamais connectée.", lastSeen: "dernier signal il y a {x}",
      regieHelp: "Installation en 4 étapes : ① crée un dossier « Regie LEONE » sur ton PC ; ② télécharge dedans les 2 fichiers ci-dessous ; ③ clique « Générer une clé de régie » et télécharge aussi regie.config.json dans ce dossier ; ④ double-clique sur lancer-regie.bat et choisis dans le menu. La régie est un petit programme qui tourne sur un PC (ou un mini-PC) branché au même réseau que le projecteur. Aux bonnes heures, il ouvre l'avant-séance sur le projecteur puis lance le film sur la plateforme. Il exécute aussi les boutons ci-dessous.",
      newKey: "Générer une clé de régie", newKeyConfirm: "Générer une nouvelle clé ? L'ancienne régie devra être reconfigurée.", keyT: "Clé créée ! Télécharge le fichier de configuration et range-le dans le dossier de la régie, avec les 2 autres fichiers.", keyOnce: "Ce bouton disparaît si tu quittes la page : télécharge le fichier maintenant.",
      download: "Mode d'emploi de la régie", remoteT: "Télécommande", rPreshow: "🎞️ Lancer l'avant-séance", rTest: "⚡ Test rapide (90 s) puis film", rFilm: "🎬 Lancer le film", rPlay: "⏯ Lecture / pause", rHome: "⏹ Accueil",
      rVolUp: "🔊 Volume +", rVolDown: "🔉 Volume −", rMute: "🔇 Muet", rWake: "💡 Allumer", rSleep: "🌙 Veille", rLobby: "🖥️ Écran « Prochaine séance »", sent: "Commande envoyée à la régie ✓", which: "Séance :",
      screens: "Écrans", lobby: "Ouvrir l'écran « Prochaine séance »", preview: "Voir l'avant-séance ici (test 90 s)", demo: "La régie et la télécommande demandent la base partagée du site."
    },
    en: {
      tmdbFind: "Auto-fill from TMDB (film or series title)", tmdbAdd: "Add a film to the marathon from TMDB", tmdbPh: "e.g. The Lord of the Rings", tmdbGo: "Search",
      tmdbCredit: "Data: TMDB (poster, synopsis, length, rating, genres, trailer, platform in France). Paste the film link yourself.",
      tmdbNone: "No results.", tmdbErr: "TMDB isn't responding. Try again.", tmdbKeyErr: "TMDB key missing or refused: check it below (🔑 TMDB key).",
      tmdbFilled: "Filled in ✓ Paste the film link and save.", tmdbFilledOn: "Filled in ✓ Available on {x}: paste the film link and save.", tmdbFilledProv: "Filled in ✓ (available on {x})",
      tmdbAdded: "“{x}” added to the marathon ✓", season: "Season", epFrom: "from episode", epTo: "to episode", epAdd: "Add these episodes", epAdded: "{n} episode(s) added ✓ Paste the links if you have them.",
      audio: "Language", edition: "Edition", editionPh: "e.g. extended edition", edLong: "Extended edition", edCine: "Theatrical cut", capacity: "Seats (0 = unlimited)", capHelp: "Residents book with “I'm coming”.", message: "Special message (optional)", messagePh: "e.g. Happy birthday Lea! 🎂",
      tmdbKeyT: "TMDB key", tmdbKeyHelp: "Free key from themoviedb.org (account → Settings → API). Used to fill in films automatically and lets residents suggest films. Leave empty to keep the current key.", tmdbKeyPh: "API key or read access token",
      kind: "Screening type", kinds: { film: ["Film", "One film"], serie: ["Series", "One or more episodes in a row"], marathon: ["Marathon", "Several films back to back, with an intermission"] },
      episode: "Season / episodes", episodePh: "e.g. Season 1 · episodes 1 to 3", breakMin: "Intermission between parts (minutes)",
      partsSerie: "Episodes, in order", partsMarathon: "Marathon films, in order",
      partsSerieHelp: "One link per episode: the controller starts each one on time. (With a single link, the platform plays the next episodes itself.)",
      partsMarathonHelp: "One link per film: the controller starts each film on time, with an intermission (ads + trailers + “Enjoy the film”) in between.",
      epTitlePh: "Episode title (e.g. S1E1 · Pilot)", partTitlePh: "Film title", partTitle: "Title", addEp: "Add an episode", addPart: "Add a film",
      lotr: "Template: The Lord of the Rings", lotrDone: "Template filled: paste each film's link (theatrical lengths, adjust for extended editions).",
      total: "{n} part(s) · total {d} · ends around {e}", needParts: "Enter at least a title and a length for each part.",
      sessions: "Screenings", add: "＋ New screening", edit: "Edit", del: "Delete", delConfirm: "Delete the screening “{x}”?", cancelled: "cancelled", past: "past",
      formNew: "New screening", formEdit: "Edit screening", title: "Film title *", year: "Year", start: "Screening date and time *", duration: "Length (minutes)",
      genre: "Genre", age: "Age rating", platform: "Platform", watch: "Film link on the platform",
      watchHelp: { disney: "On disneyplus.com, open the film's page and copy the address (e.g. https://www.disneyplus.com/browse/entity-…).", netflix: "Playback link: https://www.netflix.com/watch/NUMBER (the number is in the film page's address).", prime: "On primevideo.com, open the film's page and copy the address.", youtube: "YouTube video link (the film starts by itself).", other: "https link to the film." },
      poster: "Poster (https image link, optional)", posterHelp: "Without a poster, one is generated automatically.", trailer: "Trailer (YouTube link)",
      syn: "Synopsis", synEn: "English synopsis (optional)", preshow: "Pre-show (minutes before the film)", save: "Save", cancel: "Cancel", saved: "Screening saved ✓", status: "Status", scheduled: "Scheduled", cancelledOpt: "Cancelled",
      need: "Enter at least the title and the date.",
      showT: "Pre-show: trailers and ads", showHelp: "During the pre-show: trailers of upcoming screenings, then these ones, with your ads in between. To finish: “Please switch off your phones”, then “Enjoy the film” with the LEONE logo.",
      trailers: "Extra trailers (one YouTube link per line, optional “| title”)", ads: "House ads (one per line: emoji | title | text)", adsPh: "🍿 | Popcorn | Please take your rubbish with you\n🎂 | Birthday? | Book the cinema room on the WhatsApp group",
      media: "Image or video ads (from your phone)", mediaHelp: "Photo (JPEG/PNG) or MP4 video up to 50 MB. They play full screen during the pre-show.", mediaAdd: "＋ Add a photo or video", mediaTitle: "Title (optional)", mediaSec: "s", mediaUp: "Uploading…", mediaDel: "Remove",
      jingle: "LEONE jingle at the start (animated logo + sound)", order: "Programme order", orderMix: "Mixed: trailers and ads", orderAds: "Ads first, then trailers", orderTr: "Trailers first, then ads",
      trailerMax: "Max length of a trailer (seconds)", saveShow: "Save the pre-show", savedShow: "Pre-show saved ✓",
      regieT: "Projector control & remote", regieOn: "Controller connected", regieOff: "Controller not connected", regieNever: "The controller has never connected.", lastSeen: "last signal {x} ago",
      regieHelp: "Set-up in 4 steps: ① create a “LEONE controller” folder on your PC; ② download the 2 files below into it; ③ click “Generate a controller key” and download regie.config.json into the same folder; ④ double-click lancer-regie.bat and pick from the menu. The controller is a small program running on a PC (or mini-PC) on the same network as the projector. At the right times it opens the pre-show on the projector, then starts the film on the platform. It also runs the buttons below.",
      newKey: "Generate a controller key", newKeyConfirm: "Generate a new key? The current controller will need to be reconfigured.", keyT: "Key created! Download the configuration file and put it in the controller folder, with the 2 other files.", keyOnce: "This button disappears if you leave the page: download the file now.",
      download: "Controller set-up guide", remoteT: "Remote control", rPreshow: "🎞️ Start the pre-show", rTest: "⚡ Quick test (90 s) then film", rFilm: "🎬 Start the film", rPlay: "⏯ Play / pause", rHome: "⏹ Home",
      rVolUp: "🔊 Volume +", rVolDown: "🔉 Volume −", rMute: "🔇 Mute", rWake: "💡 Wake", rSleep: "🌙 Sleep", rLobby: "🖥️ “Next screening” screen", sent: "Command sent to the controller ✓", which: "Screening:",
      screens: "Screens", lobby: "Open the “Next screening” screen", preview: "Preview the pre-show here (90 s test)", demo: "The controller and remote need the site's shared database."
    }
  };
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  let editing = null, newKey = "";

  const toLocalInput = (iso) => { const d = new Date(iso); const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
  const ago = (ms) => { const s = Math.round(ms / 1000); return s < 90 ? `${s} s` : s < 5400 ? `${Math.round(s / 60)} min` : `${Math.round(s / 3600)} h`; };

  async function renderAdmin(c, tabs) {
    const T = A[fr(c) ? "fr" : "en"];
    const root = c.$("#adminRoot");
    const [list, set, reg, tmdbKey, bookings, comHTML] = await Promise.all([Store.cinemaList({ all: true }), Store.cinemaSettings(), Store.regieStatus().catch(() => null), Store.tmdbKey().catch(() => ""),
      Store.cinemaAdminBookings().catch(() => []), window.LEONE_CINECOM.adminHTML(c).catch(() => "")]);
    const bySession = {};
    (bookings || []).forEach((b) => { (bySession[b.session_id] = bySession[b.session_id] || []).push(b); });
    const now = Date.now();
    const upcoming = list.filter((s) => s.status === "scheduled" && C().endOf(s).getTime() > now).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    const next = upcoming[0];
    const remote = Store.remote;
    const lastMs = reg && reg.lastSeen ? new Date(reg.now).getTime() - new Date(reg.lastSeen).getTime() : null;
    const online = lastMs != null && lastMs < 90e3;
    const info = Store.supabaseInfo();
    const cfgJson = newKey && info ? JSON.stringify({ projectorIp: "192.168.1.52", siteUrl: siteBase(), supabaseUrl: info.url, anonKey: info.anonKey, regieKey: newKey }, null, 2) : "";
    const e = editing;
    root.innerHTML = `${tabs}
      <div class="cine-admin">
        <section class="panel">
          <div class="list-head"><h2>🎬 ${c.esc(T.sessions)}</h2><button class="btn btn-primary btn-sm" id="cnAdd">${c.esc(T.add)}</button></div>
          ${e ? formHTML(c, T, e) : ""}
          <div class="admin-list">${list.length ? list.map((s) => {
            const d = new Date(s.startsAt), past = C().endOf(s).getTime() < now;
            return `<div class="admin-row ${past || s.status === "cancelled" ? "is-dim" : ""}">${C().posterHTML(s, "cine-mini")}
              <div><h3>${s.kind !== "film" ? C().KINDS[s.kind].emoji + " " : ""}${c.esc(s.title)}${s.parts && s.parts.length > 1 ? ` <small>(${s.parts.length})</small>` : ""} ${C().platformBadge(s.platform)}</h3>
                <div class="meta">${c.esc(d.toLocaleString(c.locale(), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))} · ${c.esc(C().fmtDuration(s.durationMin))}${s.status === "cancelled" ? ` · ${c.esc(T.cancelled)}` : past ? ` · ${c.esc(T.past)}` : ""}</div>
                ${remote && !past ? bookList(c, s, bySession[s.id] || []) : ""}</div>
              <div class="admin-actions"><button class="btn btn-sm" data-cnedit="${c.esc(s.id)}">${c.esc(T.edit)}</button><button class="btn btn-sm btn-danger" data-cndel="${c.esc(s.id)}" data-title="${c.esc(s.title)}">${c.esc(T.del)}</button></div></div>`;
          }).join("") : `<div class="empty">${c.esc(c.t("cine.none"))}</div>`}</div>
        </section>

        ${comHTML}

        <section class="panel">
          <h2>🔑 ${c.esc(T.tmdbKeyT)}</h2>
          <p class="card-meta">${c.esc(T.tmdbKeyHelp)}</p>
          <form class="rg-open" id="cnTmdb" novalidate><input id="cn_tmdb" type="text" spellcheck="false" autocomplete="off" placeholder="${c.esc(tmdbKey ? "••••" + tmdbKey.slice(-4) : T.tmdbKeyPh)}"><button class="btn" type="submit">${c.esc(T.save)}</button></form>
        </section>

        <section class="panel">
          <h2>🎞️ ${c.esc(T.showT)}</h2>
          <p class="card-meta">${c.esc(T.showHelp)}</p>
          <form class="form" id="cnShow" novalidate>
            <div class="field"><label for="cn_tr">${c.esc(T.trailers)}</label><textarea id="cn_tr" rows="4" placeholder="https://www.youtube.com/watch?v=… | Titre">${c.esc((set.trailers || []).map((t) => `https://www.youtube.com/watch?v=${t.yt}${t.title ? " | " + t.title : ""}`).join("\n"))}</textarea></div>
            <div class="field"><label for="cn_ads">${c.esc(T.ads)}</label><textarea id="cn_ads" rows="4" placeholder="${c.esc(T.adsPh)}">${c.esc((set.ads || []).map((a) => [a.emoji, a.title, a.text].join(" | ")).join("\n"))}</textarea></div>
            <div class="field"><label>${c.esc(T.media)}</label><small>${c.esc(T.mediaHelp)}</small>
              <div class="cn-media" id="cnMedia">${mediaRows(c, T, set.media || [])}</div>
              <label class="btn btn-sm cn-upload"><input type="file" id="cn_file" accept="image/jpeg,image/png,video/mp4" hidden>${c.esc(T.mediaAdd)}</label></div>
            <div class="row"><div class="field"><label for="cn_order">${c.esc(T.order)}</label><select id="cn_order">${[["mix", T.orderMix], ["ads", T.orderAds], ["trailers", T.orderTr]].map(([v, l]) => `<option value="${v}" ${(set.order || "mix") === v ? "selected" : ""}>${c.esc(l)}</option>`).join("")}</select></div>
              <label class="check"><input type="checkbox" id="cn_jingle" ${set.jingle !== false ? "checked" : ""}><span>${c.esc(T.jingle)}</span></label></div>
            <div class="field"><label for="cn_max">${c.esc(T.trailerMax)}</label><input type="number" id="cn_max" min="20" max="600" value="${Number(set.trailerMax) || 150}"></div>
            <div class="btn-row"><button class="btn" type="submit">${c.esc(T.saveShow)}</button></div>
          </form>
        </section>

        <section class="panel">
          <h2>🛰️ ${c.esc(T.regieT)}</h2>
          ${remote ? `<p class="cine-regie ${online ? "is-on" : "is-off"}">${online ? "🟢 " + c.esc(T.regieOn) : "🔴 " + c.esc(T.regieOff)}${lastMs != null ? ` · ${c.esc(fill(T.lastSeen, { x: ago(lastMs) }))}` : ` · ${c.esc(T.regieNever)}`}${reg && reg.status ? `<small>${c.esc(reg.status)}</small>` : ""}</p>` : `<p class="notice">${c.esc(T.demo)}</p>`}
          <div class="btn-row"><a class="btn btn-primary" href="#/admin/regie">🛰️ ${c.esc(fr(c) ? "Ouvrir la régie (télécommande, son, applis, installation)" : "Open the control room (remote, sound, apps, set-up)")}</a></div>
          <h3>${c.esc(T.screens)}</h3>
          <div class="btn-row"><a class="btn btn-sm" href="cinema.html" target="_blank" rel="noopener">🖥️ ${c.esc(T.lobby)}</a>
            ${next ? `<a class="btn btn-sm" href="cinema.html#preshow/${c.esc(next.id)}/test" target="_blank" rel="noopener">🎞️ ${c.esc(T.preview)}</a>` : ""}</div>
        </section>
      </div>`;
    C().bindPosters(root);
    bindAdmin(c, T, tabs, upcoming);
  }

  function mediaRows(c, T, list) {
    return list.map((m, i) => `<div class="cn-media-row" data-murl="${c.esc(m.url)}" data-mtype="${c.esc(m.type)}">
      ${m.type === "video" ? `<span class="cn-media-thumb">🎞️</span>` : `<img class="cn-media-thumb" src="${c.esc(m.url)}" alt="">`}
      <input class="cn-mtitle" maxlength="80" value="${c.esc(m.title || "")}" placeholder="${c.esc(T.mediaTitle)}">
      ${m.type === "video" ? "" : `<input class="cn-msec" type="number" min="3" max="120" value="${m.sec || 8}" aria-label="secondes"><span>${c.esc(T.mediaSec)}</span>`}
      <button type="button" class="btn btn-sm btn-danger" data-mdel="${i}">${c.esc(T.mediaDel)}</button></div>`).join("");
  }
  function bookList(c, s, bs) {
    const L = window.LEONE_CINECOM.T(c);
    const n = bs.reduce((a, b) => a + (b.seats || 1), 0);
    return `<details class="cine-booklist"><summary>👥 ${c.esc(L.aBook)} : ${n}${s.capacity ? " / " + s.capacity : ""}</summary>
      ${bs.length ? `<ul>${bs.map((b) => `<li>${c.esc(b.name)} × ${b.seats}${b.snack ? ` · 🍿 ${c.esc(b.snack)}` : ""}</li>`).join("")}</ul>` : `<p class="card-meta">${c.esc(L.aBookNone)}</p>`}</details>`;
  }

  function formHTML(c, T, s) {
    const opt = (v, l, cur) => `<option value="${c.esc(v)}" ${v === cur ? "selected" : ""}>${c.esc(l)}</option>`;
    return `<form class="form panel cine-form" id="cnForm" novalidate autocomplete="off">
      <h3>${c.esc(s.id ? T.formEdit : T.formNew)}</h3>
      <div class="cf-tmdb">
        <label for="cf_q">🔎 ${c.esc(s.kind === "marathon" ? T.tmdbAdd : T.tmdbFind)}</label>
        <div class="rg-open"><input id="cf_q" type="search" placeholder="${c.esc(T.tmdbPh)}" autocomplete="off"><button type="button" class="btn" id="cfQ">${c.esc(T.tmdbGo)}</button></div>
        <div id="cf_results" class="cf-results"></div>
        <div id="cf_season"></div>
        <small class="card-meta">${c.esc(T.tmdbCredit)}</small>
      </div>
      <div class="cf-kinds" role="radiogroup" aria-label="${c.esc(T.kind)}">${["film", "serie", "marathon"].map((k) => `<label class="ww-opt ${(s.kind || "film") === k ? "is-on" : ""}"><input type="radio" name="cf_kind" value="${k}" ${(s.kind || "film") === k ? "checked" : ""}><span><strong>${C().KINDS[k].emoji} ${c.esc(T.kinds[k][0])}</strong><small>${c.esc(T.kinds[k][1])}</small></span></label>`).join("")}</div>
      <div class="row"><div class="field"><label for="cf_title">${c.esc(T.title)}</label><input id="cf_title" maxlength="120" value="${c.esc(s.title || "")}"></div>
        <div class="field"><label for="cf_start">${c.esc(T.start)}</label><input type="datetime-local" id="cf_start" value="${s.startsAt ? toLocalInput(s.startsAt) : ""}"></div></div>
      ${(s.kind || "film") === "serie" ? `<div class="field"><label for="cf_ep">${c.esc(T.episode)}</label><input id="cf_ep" maxlength="80" value="${c.esc(s.episode || "")}" placeholder="${c.esc(T.episodePh)}"></div>` : ""}
      <div class="row-3">${(s.kind || "film") === "film" ? `<div class="field"><label for="cf_dur">${c.esc(T.duration)}</label><input type="number" id="cf_dur" min="1" max="400" value="${s.durationMin || 120}"></div>` : `<div class="field"><label for="cf_break">${c.esc(T.breakMin)}</label><input type="number" id="cf_break" min="0" max="60" value="${s.breakMin != null ? s.breakMin : (s.kind === "serie" ? 0 : 15)}"></div>`}
        <div class="field"><label for="cf_year">${c.esc(T.year)}</label><input type="number" id="cf_year" min="1890" max="2100" value="${s.year || ""}"></div>
        <div class="field"><label for="cf_age">${c.esc(T.age)}</label><select id="cf_age">${Object.keys(C().AGES).map((k) => opt(k, C().AGES[k][fr(c) ? "fr" : "en"], s.age || "tp")).join("")}</select></div></div>
      <div class="row"><div class="field"><label for="cf_genre">${c.esc(T.genre)}</label><input id="cf_genre" maxlength="60" value="${c.esc(s.genre || "")}"></div>
        <div class="field"><label for="cf_pre">${c.esc(T.preshow)}</label><input type="number" id="cf_pre" min="0" max="30" value="${s.preshowMin != null ? s.preshowMin : 15}"></div></div>
      <div class="row"><div class="field"><label for="cf_plat">${c.esc(T.platform)}</label><select id="cf_plat">${Object.keys(C().PLATFORMS).map((k) => opt(k, C().PLATFORMS[k].name, s.platform || "disney")).join("")}</select></div>
        <div class="field"><label for="cf_status">${c.esc(T.status)}</label><select id="cf_status">${opt("scheduled", T.scheduled, s.status || "scheduled")}${opt("cancelled", T.cancelledOpt, s.status)}</select></div></div>
      ${(s.kind || "film") === "film" ? `<div class="field"><label for="cf_watch">${c.esc(T.watch)}</label><input id="cf_watch" type="url" maxlength="500" value="${c.esc(s.watchUrl || "")}" placeholder="https://"><small id="cf_watchHelp">${c.esc(T.watchHelp[s.platform || "disney"])}</small></div>` : `
      <fieldset class="cf-parts"><legend>${c.esc(s.kind === "serie" ? T.partsSerie : T.partsMarathon)}</legend>
        <p class="card-meta">${c.esc(s.kind === "serie" ? T.partsSerieHelp : T.partsMarathonHelp)} <span id="cf_watchHelp">${c.esc(T.watchHelp[s.platform || "disney"])}</span></p>
        ${(s.parts && s.parts.length ? s.parts : [{ title: "", url: "", duration: s.kind === "serie" ? 45 : 120 }]).map((p, i) => `
          <div class="cf-part"><span class="cf-part-n">${i + 1}</span>
            <input class="cfp-title" maxlength="120" placeholder="${c.esc(s.kind === "serie" ? T.epTitlePh : T.partTitlePh)}" value="${c.esc(p.title || "")}" aria-label="${c.esc(T.partTitle)}">
            <input class="cfp-url" type="url" maxlength="500" placeholder="https://… (${c.esc(T.watch)})" value="${c.esc(p.url || "")}" aria-label="${c.esc(T.watch)}">
            <input class="cfp-dur" type="number" min="1" max="400" value="${p.duration || 120}" aria-label="${c.esc(T.duration)}"><span class="card-meta">min</span>
            <button type="button" class="btn btn-sm btn-danger" data-cfdel="${i}" aria-label="${c.esc(T.del)}">✕</button></div>`).join("")}
        <div class="btn-row"><button type="button" class="btn btn-sm" id="cfAddPart">＋ ${c.esc(s.kind === "serie" ? T.addEp : T.addPart)}</button>
          ${s.kind === "marathon" ? `<button type="button" class="btn btn-sm" id="cfLotr">💍 ${c.esc(T.lotr)}</button>` : ""}</div>
        <p class="card-meta" id="cf_total"></p>
      </fieldset>`}
      <div class="row-3"><div class="field"><label for="cf_audio">${c.esc(T.audio)}</label><select id="cf_audio">${opt("vf", "VF", s.audio || "vf")}${opt("vostfr", "VOSTFR", s.audio)}${opt("vo", "VO", s.audio)}</select></div>
        <div class="field"><label for="cf_edition">${c.esc(T.edition)}</label><input id="cf_edition" maxlength="40" list="cf_editions" value="${c.esc(s.edition || "")}" placeholder="${c.esc(T.editionPh)}"><datalist id="cf_editions"><option value="${c.esc(T.edLong)}"><option value="${c.esc(T.edCine)}"><option value="4K HDR"></datalist></div>
        <div class="field"><label for="cf_cap">${c.esc(T.capacity)}</label><input type="number" id="cf_cap" min="0" max="200" value="${s.capacity != null ? s.capacity : 12}"><small>${c.esc(T.capHelp)}</small></div></div>
      <div class="field"><label for="cf_msg">${c.esc(T.message)}</label><input id="cf_msg" maxlength="140" value="${c.esc(s.message || "")}" placeholder="${c.esc(T.messagePh)}"></div>
      <div class="field"><label for="cf_trailer">${c.esc(T.trailer)}</label><input id="cf_trailer" maxlength="200" value="${s.trailer ? `https://www.youtube.com/watch?v=${c.esc(s.trailer)}` : ""}" placeholder="https://www.youtube.com/watch?v=…"></div>
      <div class="field"><label for="cf_poster">${c.esc(T.poster)}</label><input id="cf_poster" type="url" maxlength="500" value="${c.esc(s.posterUrl || "")}" placeholder="https://"><small>${c.esc(T.posterHelp)}</small></div>
      <div class="field"><label for="cf_syn">${c.esc(T.syn)}</label><textarea id="cf_syn" maxlength="1200" rows="3">${c.esc(s.synopsis || "")}</textarea></div>
      <div class="field"><label for="cf_synen">${c.esc(T.synEn)}</label><textarea id="cf_synen" maxlength="1200" rows="2">${c.esc(s.synopsis_en || "")}</textarea></div>
      <div class="btn-row"><button class="btn btn-primary" type="submit">${c.esc(T.save)}</button><button class="btn" type="button" id="cfCancel">${c.esc(T.cancel)}</button></div>
    </form>`;
  }

  function bindAdmin(c, T, tabs, upcoming) {
    const again = () => renderAdmin(c, tabs);
    c.$("#cnAdd").onclick = () => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(20, 30, 0, 0); editing = { startsAt: d.toISOString(), platform: "disney", preshowMin: 15, durationMin: 120, age: "tp" }; again(); };
    const root = c.$("#adminRoot");
    root.onclick = async (ev) => {
      const ed = ev.target.closest("[data-cnedit]"), del = ev.target.closest("[data-cndel]"), cmd = ev.target.closest("[data-cncmd]");
      try {
        if (ed) { editing = await Store.cinemaGet(ed.dataset.cnedit) || (await Store.cinemaList({ all: true })).find((s) => s.id === ed.dataset.cnedit); again(); window.scrollTo(0, 0); }
        else if (del) { if (!confirm(fill(T.delConfirm, { x: del.dataset.title }))) return; await Store.cinemaDelete(del.dataset.cndel); if (editing && editing.id === del.dataset.cndel) editing = null; again(); }
        else if (cmd) { const k = cmd.dataset.cncmd; await Store.cinemaCommand(k, cmd.hasAttribute("data-needs") ? c.$("#cn_which").value : ""); c.toast(T.sent); setTimeout(again, 4000); }
      } catch (err) { c.toast(c.errMsg(err)); }
    };
    const form = c.$("#cnForm");
    const readParts = () => [...document.querySelectorAll(".cf-part")].map((r) => ({ title: r.querySelector(".cfp-title").value.trim(), url: r.querySelector(".cfp-url").value.trim(), duration: Number(r.querySelector(".cfp-dur").value) || 0 }));
    const val = (id) => { const el = c.$("#" + id); return el ? el.value : undefined; };
    const readForm = () => {
      const k = (form.querySelector("input[name=cf_kind]:checked") || {}).value || "film";
      const start = val("cf_start");
      const o = { id: editing.id, kind: k, title: val("cf_title").trim(), startsAt: start ? new Date(start).toISOString() : editing.startsAt, year: val("cf_year") || null,
        age: val("cf_age"), genre: val("cf_genre").trim(), preshowMin: val("cf_pre"), platform: val("cf_plat"), status: val("cf_status"),
        trailer: C().ytId(val("cf_trailer")), posterUrl: val("cf_poster").trim(), synopsis: val("cf_syn").trim(), synopsis_en: val("cf_synen").trim(),
        audio: val("cf_audio"), edition: val("cf_edition").trim(), capacity: val("cf_cap"), message: val("cf_msg").trim() };
      if (val("cf_dur") !== undefined) o.durationMin = val("cf_dur");
      if (val("cf_watch") !== undefined) o.watchUrl = val("cf_watch").trim();
      if (val("cf_break") !== undefined) o.breakMin = val("cf_break");
      if (val("cf_ep") !== undefined) o.episode = val("cf_ep").trim();
      if (document.querySelector(".cf-part")) o.parts = readParts();
      return { ...editing, ...o };
    };
    const showTotal = () => {
      const t = c.$("#cf_total"); if (!t) return;
      const ps = readParts().filter((p) => p.duration > 0), br = Number(val("cf_break")) || 0;
      const total = ps.reduce((n, p) => n + p.duration, 0) + br * Math.max(0, ps.length - 1);
      const st = val("cf_start") ? new Date(val("cf_start")) : null;
      t.textContent = fill(T.total, { n: ps.length, d: C().fmtDuration(total), e: st ? new Date(st.getTime() + total * 60e3).toLocaleTimeString(c.locale(), { weekday: "short", hour: "2-digit", minute: "2-digit" }) : "—" });
    };
    if (form) {
      form.querySelectorAll("input[name=cf_kind]").forEach((r) => { r.onchange = () => { editing = readForm(); if (editing.kind !== "film" && (!editing.parts || !editing.parts.length)) editing.parts = [{ title: editing.title || "", url: editing.watchUrl || "", duration: Number(editing.durationMin) || (editing.kind === "serie" ? 45 : 120) }]; if (editing.kind === "serie" && editing.breakMin == null) editing.breakMin = 0; again(); }; });
      form.addEventListener("input", showTotal); showTotal();
      const addP = c.$("#cfAddPart");
      if (addP) addP.onclick = () => { editing = readForm(); const last = editing.parts[editing.parts.length - 1] || {}; editing.parts.push({ title: "", url: "", duration: last.duration || 120 }); again(); };
      form.querySelectorAll("[data-cfdel]").forEach((b) => { b.onclick = () => { editing = readForm(); editing.parts.splice(Number(b.dataset.cfdel), 1); if (!editing.parts.length) editing.parts.push({ title: "", url: "", duration: 120 }); again(); }; });
      // ---- recherche TMDB
      const results = c.$("#cf_results"), seasonBox = c.$("#cf_season");
      const doSearch = async () => {
        const q = c.$("#cf_q").value.trim(); if (q.length < 2) return;
        results.innerHTML = `<p class="card-meta">⏳</p>`;
        try {
          const list = await LEONE_TMDB.search(q, fr(c) ? "fr-FR" : "en-US");
          results.innerHTML = list.length ? list.map((r) => `<button type="button" class="cf-res" data-tm="${r.type}:${r.id}">
              ${r.poster ? `<img src="${c.esc(r.poster)}" alt="" loading="lazy">` : `<span class="cf-res-noimg">🎬</span>`}
              <span><strong>${c.esc(r.title)}</strong> ${r.year ? `<small>(${r.year})</small>` : ""}<small>${r.type === "tv" ? "📺 " + c.esc(T.kinds.serie[0]) : "🎬 " + c.esc(T.kinds.film[0])}</small></span></button>`).join("")
            : `<p class="card-meta">${c.esc(T.tmdbNone)}</p>`;
        } catch (err) { results.innerHTML = `<p class="notice">${c.esc(err.code === "TMDB_KEY" ? T.tmdbKeyErr : T.tmdbErr)}</p>`; }
      };
      c.$("#cfQ").onclick = doSearch;
      c.$("#cf_q").onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); doSearch(); } };
      results.onclick = async (e) => {
        const b = e.target.closest("[data-tm]"); if (!b) return;
        const [type, id] = b.dataset.tm.split(":");
        results.innerHTML = `<p class="card-meta">⏳</p>`;
        try {
          const d = await LEONE_TMDB.details(type, id);
          const cur = readForm();
          if (cur.kind === "marathon") {
            // marathon : le film choisi s'ajoute comme partie suivante
            cur.parts = (cur.parts || []).filter((p) => p.title || p.url);
            cur.parts.push({ title: d.title, url: "", duration: d.durationMin });
            if (!cur.posterUrl) cur.posterUrl = d.posterUrl;
            if (!cur.genre) cur.genre = d.genre;
            if (d.platform && !cur.parts.some((p) => p.url)) cur.platform = d.platform;
            editing = cur; again(); c.toast(fill(T.tmdbAdded, { x: d.title }));
            return;
          }
          editing = { ...cur, title: d.title, year: d.year, genre: d.genre, age: d.age, synopsis: d.synopsis, synopsis_en: d.synopsis_en,
            posterUrl: d.posterUrl || cur.posterUrl, trailer: d.trailer || cur.trailer, platform: d.platform || cur.platform, tmdb: d };
          if (d.kind === "serie") { editing.kind = "serie"; if (!editing.parts || !editing.parts.length || !editing.parts[0].title) editing.parts = [{ title: "", url: "", duration: d.durationMin }]; if (editing.breakMin == null) editing.breakMin = 0; }
          else { editing.kind = "film"; editing.durationMin = d.durationMin; }
          again();
          c.toast(d.platform ? fill(T.tmdbFilledOn, { x: C().PLATFORMS[d.platform].name }) : d.providers.length ? fill(T.tmdbFilledProv, { x: d.providers.slice(0, 3).join(", ") }) : T.tmdbFilled);
        } catch (err) { results.innerHTML = `<p class="notice">${c.esc(err.code === "TMDB_KEY" ? T.tmdbKeyErr : T.tmdbErr)}</p>`; }
      };
      // série : choisir la saison et les épisodes
      if (editing.tmdb && editing.tmdb.kind === "serie" && editing.tmdb.seasons.length) {
        const d = editing.tmdb;
        seasonBox.innerHTML = `<div class="cf-season"><label>${c.esc(T.season)} <select id="cf_sn">${d.seasons.map((x) => `<option value="${x.n}">${c.esc(x.name)} (${x.count})</option>`).join("")}</select></label>
          <label>${c.esc(T.epFrom)} <input type="number" id="cf_e1" min="1" value="1"></label><label>${c.esc(T.epTo)} <input type="number" id="cf_e2" min="1" value="3"></label>
          <button type="button" class="btn btn-sm btn-primary" id="cfEps">${c.esc(T.epAdd)}</button></div>`;
        c.$("#cfEps").onclick = async () => {
          const n = Number(c.$("#cf_sn").value), a = Number(c.$("#cf_e1").value) || 1, z = Math.max(a, Number(c.$("#cf_e2").value) || a);
          try {
            const eps = (await LEONE_TMDB.season(d.tmdbId, n)).filter((e) => e.n >= a && e.n <= z);
            if (!eps.length) { c.toast(T.tmdbNone); return; }
            const cur = readForm();
            cur.parts = eps.map((e) => ({ title: `S${n}E${e.n} · ${e.title}`.slice(0, 120), url: "", duration: e.duration || d.durationMin || 45 }));
            cur.episode = fr(c) ? `Saison ${n} · épisode${eps.length > 1 ? "s" : ""} ${a}${eps.length > 1 ? " à " + z : ""}` : `Season ${n} · episode${eps.length > 1 ? "s" : ""} ${a}${eps.length > 1 ? "–" + z : ""}`;
            editing = cur; again(); c.toast(fill(T.epAdded, { n: eps.length }));
          } catch (err) { c.toast(err.code === "TMDB_KEY" ? T.tmdbKeyErr : T.tmdbErr); }
        };
      }
      const lotr = c.$("#cfLotr");
      if (lotr) lotr.onclick = () => {
        editing = readForm();
        editing.title = editing.title || (fr(c) ? "Marathon Le Seigneur des anneaux" : "The Lord of the Rings marathon");
        editing.genre = editing.genre || "Fantasy · Aventure"; editing.age = editing.age === "tp" ? "12" : editing.age; editing.breakMin = 15;
        editing.parts = fr(c)
          ? [{ title: "La Communauté de l'anneau", url: "", duration: 178 }, { title: "Les Deux Tours", url: "", duration: 179 }, { title: "Le Retour du roi", url: "", duration: 201 }]
          : [{ title: "The Fellowship of the Ring", url: "", duration: 178 }, { title: "The Two Towers", url: "", duration: 179 }, { title: "The Return of the King", url: "", duration: 201 }];
        again(); c.toast(T.lotrDone);
      };
      c.$("#cf_plat").onchange = (e) => { const h = c.$("#cf_watchHelp"); if (h) h.textContent = T.watchHelp[e.target.value] || ""; };
      c.$("#cfCancel").onclick = () => { editing = null; again(); };
      form.onsubmit = async (ev) => {
        ev.preventDefault();
        const s = readForm();
        if (!s.title || !val("cf_start")) { c.toast(T.need); return; }
        if (s.kind !== "film") {
          s.parts = (s.parts || []).filter((p) => p.title || p.url);
          if (!s.parts.length || s.parts.some((p) => !p.title || !(p.duration > 0))) { c.toast(T.needParts); return; }
        }
        try { await Store.cinemaSave(s); if (s.fromSuggestion) await Store.cinemaSetSuggestion(s.fromSuggestion, "scheduled").catch(() => {}); editing = null; c.toast(T.saved); again(); } catch (err) { c.toast(c.errMsg(err)); }
      };
    }
    c.$("#cnTmdb").onsubmit = async (ev) => {
      ev.preventDefault();
      const k = c.$("#cn_tmdb").value.trim(); if (!k) return;
      try { await Store.saveTmdbKey(k); LEONE_TMDB.setKey(k); c.toast(T.saved); c.$("#cn_tmdb").value = ""; } catch (err) { c.toast(c.errMsg(err)); }
    };
    c.$("#cnShow").onsubmit = async (ev) => {
      ev.preventDefault();
      const trailers = c.$("#cn_tr").value.split("\n").map((l) => { const [u, ...t] = l.split("|"); return { yt: C().ytId(u), title: t.join("|").trim() }; }).filter((t) => t.yt);
      const ads = c.$("#cn_ads").value.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => { const p = l.split("|").map((x) => x.trim()); return p.length >= 3 ? { emoji: p[0], title: p[1], text: p.slice(2).join(" | ") } : p.length === 2 ? { emoji: "", title: p[0], text: p[1] } : { emoji: "", title: p[0], text: "" }; });
      try { await Store.cinemaSaveSettings({ trailers, ads, trailerMax: c.$("#cn_max").value, media: readMedia(), jingle: c.$("#cn_jingle").checked, order: c.$("#cn_order").value }); c.toast(T.savedShow); } catch (err) { c.toast(c.errMsg(err)); }
    };
    const readMedia = () => [...document.querySelectorAll(".cn-media-row")].map((r) => ({ url: r.dataset.murl, type: r.dataset.mtype, title: r.querySelector(".cn-mtitle").value.trim(), sec: (r.querySelector(".cn-msec") || {}).value }));
    const mediaBox = c.$("#cnMedia");
    mediaBox.onclick = async (ev) => {
      const d = ev.target.closest("[data-mdel]"); if (!d) return;
      const row = d.closest(".cn-media-row"), url = row.dataset.murl;
      const list = readMedia().filter((m) => m.url !== url);
      mediaBox.innerHTML = mediaRows(c, T, list);
      // enregistré tout de suite, puis le fichier est supprimé du stockage
      try { const cur = await Store.cinemaSettings(); await Store.cinemaSaveSettings({ ...cur, media: list }); Store.cinemaRemoveMedia(url); } catch (err) { c.toast(c.errMsg(err)); }
    };
    c.$("#cn_file").onchange = async (ev) => {
      const f = ev.target.files[0]; ev.target.value = ""; if (!f) return;
      c.toast(T.mediaUp);
      try {
        const m = await Store.cinemaUploadMedia(f);
        const list = [...readMedia(), { ...m, title: "", sec: 8 }];
        mediaBox.innerHTML = mediaRows(c, T, list);
        const cur = await Store.cinemaSettings(); await Store.cinemaSaveSettings({ ...cur, media: list }); c.toast(T.savedShow);
      } catch (err) { c.toast(c.errMsg(err)); }
    };
    const cfgBtn = c.$("#cnCfg");
    if (cfgBtn) cfgBtn.onclick = () => {
      const info = Store.supabaseInfo();
      const json = JSON.stringify({ projectorIp: "192.168.1.52", siteUrl: siteBase(), supabaseUrl: info.url, anonKey: info.anonKey, regieKey: newKey }, null, 2);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
      a.download = "regie.config.json"; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    };
    const com = c.$("#ccAdmin");
    if (com) window.LEONE_CINECOM.bindAdmin(c, com, again, async (sg) => {
      // « Programmer » une proposition : fiche TMDB complète + date souhaitée à 20 h 30
      const d = new Date(sg.date ? sg.date + "T20:30:00" : Date.now() + 864e5); if (!sg.date) d.setHours(20, 30, 0, 0);
      let x = null; try { x = await LEONE_TMDB.details(sg.media, sg.tmdb); } catch (err) { x = null; }
      editing = { startsAt: d.toISOString(), kind: "film", platform: (x && x.platform) || "other", preshowMin: 15, durationMin: (x && x.durationMin) || sg.runtime || 120, age: (x && x.age) || "tp",
        title: (x && x.title) || sg.title, year: (x && x.year) || sg.year, genre: (x && x.genre) || "", trailer: (x && x.trailer) || "", posterUrl: (x && x.posterUrl) || sg.poster || "",
        synopsis: (x && x.synopsis) || sg.overview || "", synopsis_en: (x && x.synopsis_en) || "", fromSuggestion: sg.id };
      again(); window.scrollTo(0, 0);
    });
    const key = c.$("#cnKey");
    if (key) key.onclick = async () => { if (!confirm(T.newKeyConfirm)) return; try { newKey = await Store.regieNewKey(); again(); } catch (err) { c.toast(c.errMsg(err)); } };
  }

  // changement de page : on ferme la bande-annonce (sinon le son continue)
  window.addEventListener("hashchange", () => { const d = document.getElementById("cineTrailer"); if (d && d.open) d.close(); });
  window.LEONE_CINEMA = { render, renderHome, renderAdmin };
})();
