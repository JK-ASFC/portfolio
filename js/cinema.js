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
  async function render(c) {
    const root = c.$("#cinemaRoot");
    let list;
    try { list = await Store.cinemaList(); } catch (err) { root.innerHTML = `<div class="empty">${c.esc(c.errMsg(err))}</div>`; return; }
    const now = Date.now();
    list = list.filter((s) => C().endOf(s).getTime() > now);
    if (!list.length) { root.innerHTML = `<div class="empty">🎬 ${c.esc(c.t("cine.none"))}</div>`; return; }
    const groups = [];
    list.forEach((s) => {
      const d = new Date(s.startsAt), key = d.toDateString();
      let g = groups.find((x) => x.key === key);
      if (!g) { g = { key, d, items: [] }; groups.push(g); }
      g.items.push(s);
    });
    root.innerHTML = groups.map((g) => `
      <section class="cine-day"><h2 class="cine-day-title">${c.esc(dayLabel(c, g.d))}</h2>
        ${g.items.map((s) => {
          const d = new Date(s.startsAt), live = d.getTime() <= now && C().endOf(s).getTime() > now;
          return `<article class="cine-card ${live ? "is-live" : ""}">
            ${C().posterHTML(s, "cine-card-poster")}
            <div class="cine-card-body">
              <div class="cine-card-head">
                <h3>${c.esc(s.title)}${s.year ? ` <span class="cine-year">(${c.esc(s.year)})</span>` : ""}</h3>
                <span class="cine-time">${live ? `<span class="cine-live">● ${c.esc(c.t("cine.now"))}</span>` : ""}${c.esc(hhmm(c, d))}</span>
              </div>
              <div class="cine-chips">
                <span class="cine-chip">⏱ ${c.esc(C().fmtDuration(s.durationMin))}</span>
                ${s.genre ? `<span class="cine-chip">${c.esc(s.genre)}</span>` : ""}
                <span class="cine-chip cine-age-${c.esc(s.age)}">${c.esc(ageLabel(c, s.age))}</span>
                ${C().platformBadge(s.platform)}
              </div>
              ${syn(c, s) ? `<p class="cine-syn">${c.esc(syn(c, s))}</p>` : ""}
              <p class="card-meta">🎬 ${c.esc(c.t("cine.room"))} · ${c.esc(c.t("cine.ends", { x: hhmm(c, C().endOf(s)) }))}</p>
              ${s.trailer ? `<button type="button" class="btn btn-sm btn-primary" data-trailer="${c.esc(s.trailer)}" data-title="${c.esc(s.title)}">▶ ${c.esc(c.t("cine.trailer"))}</button>` : ""}
            </div>
          </article>`;
        }).join("")}
      </section>`).join("");
    C().bindPosters(root);
    root.onclick = (e) => { const b = e.target.closest("[data-trailer]"); if (b) trailerDialog(c, b.dataset.trailer, b.dataset.title); };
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
      sessions: "Séances", add: "＋ Nouvelle séance", edit: "Modifier", del: "Supprimer", delConfirm: "Supprimer la séance « {x} » ?", cancelled: "annulée", past: "passée",
      formNew: "Nouvelle séance", formEdit: "Modifier la séance", title: "Titre du film *", year: "Année", start: "Date et heure de la séance *", duration: "Durée (minutes)",
      genre: "Genre", age: "Âge conseillé", platform: "Plateforme", watch: "Lien du film sur la plateforme",
      watchHelp: { disney: "Sur disneyplus.com, ouvre la fiche du film et copie l'adresse (ex. https://www.disneyplus.com/browse/entity-…).", netflix: "Lien de lecture : https://www.netflix.com/watch/NUMÉRO (le numéro est dans l'adresse de la fiche du film).", prime: "Sur primevideo.com, ouvre la fiche du film et copie l'adresse.", youtube: "Lien de la vidéo YouTube (le film démarre tout seul).", other: "Lien https vers le film." },
      poster: "Affiche (lien https d'une image, facultatif)", posterHelp: "Sans affiche, une affiche est générée automatiquement.", trailer: "Bande-annonce (lien YouTube)",
      syn: "Résumé", synEn: "Résumé en anglais (facultatif)", preshow: "Avant-séance (minutes avant le film)", save: "Enregistrer", cancel: "Annuler", saved: "Séance enregistrée ✓", status: "Statut", scheduled: "Programmée", cancelledOpt: "Annulée",
      need: "Indique au moins le titre et la date.",
      showT: "Avant-séance : bandes-annonces et pubs", showHelp: "Pendant l'avant-séance passent : les bandes-annonces des prochaines séances, puis celles-ci, et vos pubs entre deux. Pour terminer : « Merci d'éteindre vos téléphones », puis « Bonne séance » avec le logo LEONE.",
      trailers: "Bandes-annonces en plus (un lien YouTube par ligne, « | titre » facultatif)", ads: "Pubs maison (une par ligne : emoji | titre | texte)", adsPh: "🍿 | Pop-corn | Pensez à ramener vos déchets après la séance\n🎂 | Anniversaire ? | Réservez la salle ciné sur le groupe WhatsApp",
      trailerMax: "Durée max d'une bande-annonce (secondes)", saveShow: "Enregistrer l'avant-séance", savedShow: "Avant-séance enregistrée ✓",
      regieT: "Régie du projecteur & télécommande", regieOn: "Régie connectée", regieOff: "Régie non connectée", regieNever: "La régie ne s'est jamais connectée.", lastSeen: "dernier signal il y a {x}",
      regieHelp: "Installation en 4 étapes : ① crée un dossier « Regie LEONE » sur ton PC ; ② télécharge dedans les 2 fichiers ci-dessous ; ③ clique « Générer une clé de régie » et télécharge aussi regie.config.json dans ce dossier ; ④ double-clique sur lancer-regie.bat et choisis dans le menu. La régie est un petit programme qui tourne sur un PC (ou un mini-PC) branché au même réseau que le projecteur. Aux bonnes heures, il ouvre l'avant-séance sur le projecteur puis lance le film sur la plateforme. Il exécute aussi les boutons ci-dessous.",
      newKey: "Générer une clé de régie", newKeyConfirm: "Générer une nouvelle clé ? L'ancienne régie devra être reconfigurée.", keyT: "Clé créée ! Télécharge le fichier de configuration et range-le dans le dossier de la régie, avec les 2 autres fichiers.", keyOnce: "Ce bouton disparaît si tu quittes la page : télécharge le fichier maintenant.",
      download: "Mode d'emploi de la régie", remoteT: "Télécommande", rPreshow: "🎞️ Lancer l'avant-séance", rTest: "⚡ Test rapide (90 s) puis film", rFilm: "🎬 Lancer le film", rPlay: "⏯ Lecture / pause", rHome: "⏹ Accueil",
      rVolUp: "🔊 Volume +", rVolDown: "🔉 Volume −", rMute: "🔇 Muet", rWake: "💡 Allumer", rSleep: "🌙 Veille", rLobby: "🖥️ Écran « Prochaine séance »", sent: "Commande envoyée à la régie ✓", which: "Séance :",
      screens: "Écrans", lobby: "Ouvrir l'écran « Prochaine séance »", preview: "Voir l'avant-séance ici (test 90 s)", demo: "La régie et la télécommande demandent la base partagée du site."
    },
    en: {
      sessions: "Screenings", add: "＋ New screening", edit: "Edit", del: "Delete", delConfirm: "Delete the screening “{x}”?", cancelled: "cancelled", past: "past",
      formNew: "New screening", formEdit: "Edit screening", title: "Film title *", year: "Year", start: "Screening date and time *", duration: "Length (minutes)",
      genre: "Genre", age: "Age rating", platform: "Platform", watch: "Film link on the platform",
      watchHelp: { disney: "On disneyplus.com, open the film's page and copy the address (e.g. https://www.disneyplus.com/browse/entity-…).", netflix: "Playback link: https://www.netflix.com/watch/NUMBER (the number is in the film page's address).", prime: "On primevideo.com, open the film's page and copy the address.", youtube: "YouTube video link (the film starts by itself).", other: "https link to the film." },
      poster: "Poster (https image link, optional)", posterHelp: "Without a poster, one is generated automatically.", trailer: "Trailer (YouTube link)",
      syn: "Synopsis", synEn: "English synopsis (optional)", preshow: "Pre-show (minutes before the film)", save: "Save", cancel: "Cancel", saved: "Screening saved ✓", status: "Status", scheduled: "Scheduled", cancelledOpt: "Cancelled",
      need: "Enter at least the title and the date.",
      showT: "Pre-show: trailers and ads", showHelp: "During the pre-show: trailers of upcoming screenings, then these ones, with your ads in between. To finish: “Please switch off your phones”, then “Enjoy the film” with the LEONE logo.",
      trailers: "Extra trailers (one YouTube link per line, optional “| title”)", ads: "House ads (one per line: emoji | title | text)", adsPh: "🍿 | Popcorn | Please take your rubbish with you\n🎂 | Birthday? | Book the cinema room on the WhatsApp group",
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
    const [list, set, reg] = await Promise.all([Store.cinemaList({ all: true }), Store.cinemaSettings(), Store.regieStatus().catch(() => null)]);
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
              <div><h3>${c.esc(s.title)} ${C().platformBadge(s.platform)}</h3>
                <div class="meta">${c.esc(d.toLocaleString(c.locale(), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))} · ${c.esc(C().fmtDuration(s.durationMin))}${s.status === "cancelled" ? ` · ${c.esc(T.cancelled)}` : past ? ` · ${c.esc(T.past)}` : ""}</div></div>
              <div class="admin-actions"><button class="btn btn-sm" data-cnedit="${c.esc(s.id)}">${c.esc(T.edit)}</button><button class="btn btn-sm btn-danger" data-cndel="${c.esc(s.id)}" data-title="${c.esc(s.title)}">${c.esc(T.del)}</button></div></div>`;
          }).join("") : `<div class="empty">${c.esc(c.t("cine.none"))}</div>`}</div>
        </section>

        <section class="panel">
          <h2>🎞️ ${c.esc(T.showT)}</h2>
          <p class="card-meta">${c.esc(T.showHelp)}</p>
          <form class="form" id="cnShow" novalidate>
            <div class="field"><label for="cn_tr">${c.esc(T.trailers)}</label><textarea id="cn_tr" rows="4" placeholder="https://www.youtube.com/watch?v=… | Titre">${c.esc((set.trailers || []).map((t) => `https://www.youtube.com/watch?v=${t.yt}${t.title ? " | " + t.title : ""}`).join("\n"))}</textarea></div>
            <div class="field"><label for="cn_ads">${c.esc(T.ads)}</label><textarea id="cn_ads" rows="4" placeholder="${c.esc(T.adsPh)}">${c.esc((set.ads || []).map((a) => [a.emoji, a.title, a.text].join(" | ")).join("\n"))}</textarea></div>
            <div class="field"><label for="cn_max">${c.esc(T.trailerMax)}</label><input type="number" id="cn_max" min="20" max="600" value="${Number(set.trailerMax) || 150}"></div>
            <div class="btn-row"><button class="btn" type="submit">${c.esc(T.saveShow)}</button></div>
          </form>
        </section>

        <section class="panel">
          <h2>🛰️ ${c.esc(T.regieT)}</h2>
          ${remote ? `<p class="cine-regie ${online ? "is-on" : "is-off"}">${online ? "🟢 " + c.esc(T.regieOn) : "🔴 " + c.esc(T.regieOff)}${lastMs != null ? ` · ${c.esc(fill(T.lastSeen, { x: ago(lastMs) }))}` : ` · ${c.esc(T.regieNever)}`}${reg && reg.status ? `<small>${c.esc(reg.status)}</small>` : ""}</p>` : `<p class="notice">${c.esc(T.demo)}</p>`}
          <p class="card-meta">${c.esc(T.regieHelp)}</p>
          <div class="btn-row">
            <a class="btn btn-sm" href="tools/cinema-regie/regie.ps1" download>⬇️ regie.ps1</a>
            <a class="btn btn-sm" href="tools/cinema-regie/lancer-regie.bat" download>⬇️ lancer-regie.bat</a>
            <a class="btn btn-sm" href="tools/cinema-regie/LISEZMOI.md" target="_blank" rel="noopener">📖 ${c.esc(T.download)}</a>
            ${remote ? `<button class="btn btn-sm" id="cnKey">🔑 ${c.esc(T.newKey)}</button>` : ""}
          </div>
          ${cfgJson ? `<div class="cine-key"><strong>${c.esc(T.keyT)}</strong>
            <div class="btn-row"><button class="btn btn-primary btn-sm" id="cnCfg">⬇️ regie.config.json</button></div>
            <small>⚠️ ${c.esc(T.keyOnce)}</small></div>` : ""}
          ${remote ? `<h3>${c.esc(T.remoteT)}</h3>
          <div class="field"><label for="cn_which">${c.esc(T.which)}</label><select id="cn_which">${upcoming.map((s) => `<option value="${c.esc(s.id)}">${c.esc(s.title)} · ${c.esc(new Date(s.startsAt).toLocaleString(c.locale(), { weekday: "short", hour: "2-digit", minute: "2-digit" }))}</option>`).join("")}</select></div>
          <div class="cine-remote">
            ${[["preshow", T.rPreshow, true], ["test", T.rTest, true], ["film", T.rFilm, true], ["playpause", T.rPlay], ["home", T.rHome], ["volup", T.rVolUp], ["voldown", T.rVolDown], ["mute", T.rMute], ["wake", T.rWake], ["sleep", T.rSleep], ["lobby", T.rLobby]]
              .map(([k, l, needS]) => `<button class="btn btn-sm" data-cncmd="${k}" ${needS ? "data-needs" : ""} ${needS && !upcoming.length ? "disabled" : ""}>${c.esc(l)}</button>`).join("")}
          </div>` : ""}
          <h3>${c.esc(T.screens)}</h3>
          <div class="btn-row"><a class="btn btn-sm" href="cinema.html" target="_blank" rel="noopener">🖥️ ${c.esc(T.lobby)}</a>
            ${next ? `<a class="btn btn-sm" href="cinema.html#preshow/${c.esc(next.id)}/test" target="_blank" rel="noopener">🎞️ ${c.esc(T.preview)}</a>` : ""}</div>
        </section>
      </div>`;
    C().bindPosters(root);
    bindAdmin(c, T, tabs, upcoming);
  }

  function formHTML(c, T, s) {
    const opt = (v, l, cur) => `<option value="${c.esc(v)}" ${v === cur ? "selected" : ""}>${c.esc(l)}</option>`;
    return `<form class="form panel cine-form" id="cnForm" novalidate autocomplete="off">
      <h3>${c.esc(s.id ? T.formEdit : T.formNew)}</h3>
      <div class="row"><div class="field"><label for="cf_title">${c.esc(T.title)}</label><input id="cf_title" maxlength="120" value="${c.esc(s.title || "")}"></div>
        <div class="field"><label for="cf_start">${c.esc(T.start)}</label><input type="datetime-local" id="cf_start" value="${s.startsAt ? toLocalInput(s.startsAt) : ""}"></div></div>
      <div class="row-3"><div class="field"><label for="cf_dur">${c.esc(T.duration)}</label><input type="number" id="cf_dur" min="1" max="400" value="${s.durationMin || 120}"></div>
        <div class="field"><label for="cf_year">${c.esc(T.year)}</label><input type="number" id="cf_year" min="1890" max="2100" value="${s.year || ""}"></div>
        <div class="field"><label for="cf_age">${c.esc(T.age)}</label><select id="cf_age">${Object.keys(C().AGES).map((k) => opt(k, C().AGES[k][fr(c) ? "fr" : "en"], s.age || "tp")).join("")}</select></div></div>
      <div class="row"><div class="field"><label for="cf_genre">${c.esc(T.genre)}</label><input id="cf_genre" maxlength="60" value="${c.esc(s.genre || "")}"></div>
        <div class="field"><label for="cf_pre">${c.esc(T.preshow)}</label><input type="number" id="cf_pre" min="0" max="30" value="${s.preshowMin != null ? s.preshowMin : 15}"></div></div>
      <div class="row"><div class="field"><label for="cf_plat">${c.esc(T.platform)}</label><select id="cf_plat">${Object.keys(C().PLATFORMS).map((k) => opt(k, C().PLATFORMS[k].name, s.platform || "disney")).join("")}</select></div>
        <div class="field"><label for="cf_status">${c.esc(T.status)}</label><select id="cf_status">${opt("scheduled", T.scheduled, s.status || "scheduled")}${opt("cancelled", T.cancelledOpt, s.status)}</select></div></div>
      <div class="field"><label for="cf_watch">${c.esc(T.watch)}</label><input id="cf_watch" type="url" maxlength="500" value="${c.esc(s.watchUrl || "")}" placeholder="https://"><small id="cf_watchHelp">${c.esc(T.watchHelp[s.platform || "disney"])}</small></div>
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
    if (form) {
      c.$("#cf_plat").onchange = (e) => { c.$("#cf_watchHelp").textContent = T.watchHelp[e.target.value] || ""; };
      c.$("#cfCancel").onclick = () => { editing = null; again(); };
      form.onsubmit = async (ev) => {
        ev.preventDefault();
        const title = c.$("#cf_title").value.trim(), start = c.$("#cf_start").value;
        if (!title || !start) { c.toast(T.need); return; }
        const s = {
          id: editing.id, title, startsAt: new Date(start).toISOString(), durationMin: c.$("#cf_dur").value, year: c.$("#cf_year").value || null,
          age: c.$("#cf_age").value, genre: c.$("#cf_genre").value.trim(), preshowMin: c.$("#cf_pre").value, platform: c.$("#cf_plat").value,
          status: c.$("#cf_status").value, watchUrl: c.$("#cf_watch").value.trim(), trailer: C().ytId(c.$("#cf_trailer").value),
          posterUrl: c.$("#cf_poster").value.trim(), synopsis: c.$("#cf_syn").value.trim(), synopsis_en: c.$("#cf_synen").value.trim()
        };
        try { await Store.cinemaSave(s); editing = null; c.toast(T.saved); again(); } catch (err) { c.toast(c.errMsg(err)); }
      };
    }
    c.$("#cnShow").onsubmit = async (ev) => {
      ev.preventDefault();
      const trailers = c.$("#cn_tr").value.split("\n").map((l) => { const [u, ...t] = l.split("|"); return { yt: C().ytId(u), title: t.join("|").trim() }; }).filter((t) => t.yt);
      const ads = c.$("#cn_ads").value.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => { const p = l.split("|").map((x) => x.trim()); return p.length >= 3 ? { emoji: p[0], title: p[1], text: p.slice(2).join(" | ") } : p.length === 2 ? { emoji: "", title: p[0], text: p[1] } : { emoji: "", title: p[0], text: "" }; });
      try { await Store.cinemaSaveSettings({ trailers, ads, trailerMax: c.$("#cn_max").value }); c.toast(T.savedShow); } catch (err) { c.toast(c.errMsg(err)); }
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
    const key = c.$("#cnKey");
    if (key) key.onclick = async () => { if (!confirm(T.newKeyConfirm)) return; try { newKey = await Store.regieNewKey(); again(); } catch (err) { c.toast(c.errMsg(err)); } };
  }

  // changement de page : on ferme la bande-annonce (sinon le son continue)
  window.addEventListener("hashchange", () => { const d = document.getElementById("cineTrailer"); if (d && d.open) d.close(); });
  window.LEONE_CINEMA = { render, renderHome, renderAdmin };
})();
