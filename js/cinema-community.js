/* LEONE — Cinéma côté résidents : réserver sa place (+ buvette), proposer un film (fiche TMDB),
   voter pour le film d'une séance, réserver la salle. Et les sections Organiser correspondantes. */
(function () {
  "use strict";
  const C = () => window.LEONE_CINE;
  const fr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  const TX = {
    fr: {
      tabs: { prog: "🎬 Programme", mine: "🍿 Mes films", plan: "📅 Planifier", votes: "🗳️ Votes & thèmes", hist: "⭐ Historique & notes" }, kidsOnly: "👶 Tout public seulement",
      online: "Disponible quand le site est relié à sa base partagée.", guide: "📽️ Pas de télécommande : utilise le projecteur avec ton téléphone (mode d'emploi)",
      seats: "{a} viennent", seatsFree: "{a} viennent", full: "", come: "🙋 Je viens", youCome: "✓ Tu viens · {n} personne(s)", edit: "Modifier", cancel: "Je ne viens plus", cancelConfirm: "Tu ne viens plus ?",
      name: "Prénom ou pseudo", howMany: "On sera", snack: "J'apporte à la buvette (facultatif)", snackPh: "ex. popcorn, chips, boissons", ok: "Valider", booked: "C'est noté, à tout à l'heure ! 🍿", unbooked: "C'est noté",
      buvette: "🍿 Buvette : {x}", remind: "🔔 Rappels à 18 h et 1 h avant si les notifications sont activées (réglables dans 📱 Appli)", vf: "VF", vostfr: "VOSTFR", vo: "VO",
      propLead: "Cherche un film ou une série : la fiche se remplit toute seule. Choisis le jour, l'heure et la version (VF, VOSTFR ou VO) : ta séance apparaît tout de suite au planning si la salle est libre.",
      wishAdd: "❤️ Pas de date ? Ajoute-le à mes envies", wishAdded: "Ajouté aux envies ❤️", wishT: "❤️ Les envies des voisins", wishLead: "Les films que les voisins ont envie de voir. Dès que 3 voisins veulent le même, programme-le !", wishHot: "🔥 {n} voisins veulent le voir", wishPlan: "📅 Le programmer", wAll: "Tout", wShort: "Moins de 1 h 40", wPick: "On regarde quoi ?", wShare: "Partager la liste", wNone: "Rien dans ce filtre.", wCopied: "Copié ✓", wishEmpty: "Aucune envie pour l'instant.",
      progT: "📅 Programmer une séance", progDay: "Jour", progTime: "Heure", progVer: "Version", progEp: "Épisode (facultatif)", progEpPh: "ex. Saison 1 · épisodes 1 à 3", progName: "Ton prénom ou pseudo (affiché au planning, facultatif)", progGo: "📅 Programmer la séance",
      progDone: "Séance programmée ✓ Elle est au planning !", progNeed: "Choisis le jour et l'heure de la séance.", orPropose: "…ou seulement 💡 la proposer", errLimit: "Tu as déjà 3 séances à venir : attends qu'elles passent (ou annule-en une).",
      myProg: "🎟️ Ta séance", unprog: "Annuler ma séance", unprogConfirm: "Annuler cette séance ? Elle disparaît du planning.", unprogDone: "Séance annulée", by: "👤 Programmé par {x}", byYou: "👤 Programmé par toi",
      plan: "📅 Planning", posters: "🎞️ Affiches", addBtn: "➕ Programmer un film", today: "Aujourd'hui", tomorrow: "Demain", noDay: "Aucune séance ce jour-là. La salle est libre : programme ton film !", ends: "fin {x}",
      search: "Titre du film ou de la série", searchPh: "ex. Le Roi lion", go: "Chercher", none: "Aucun résultat.", tmdbErr: "La recherche de films ne répond pas pour l'instant.",
      wish: "Date souhaitée (facultatif)", note: "Un mot (facultatif)", notePh: "ex. en VF, version longue…", yourName: "Ton prénom (facultatif, vu seulement par l'organisateur)", send: "Proposer ce film",
      sent: "Merci ! Film proposé ✓", already: "Déjà proposé : ton 👍 a été ajouté ✓", list: "Films proposés", empty: "Aucune proposition pour l'instant : sois le premier !",
      wished: "souhaité le {x}", scheduled: "📅 Programmé", like: "👍 {n}", serie: "Série", film: "Film",
      votesLead: "Vote pour le film de la prochaine séance : le gagnant est programmé automatiquement à la fin du vote.",
      noPolls: "Aucun vote en cours.", pollSlot: "Séance le {x}", pollEnds: "Vote jusqu'au {x}", pollClosed: "Vote terminé", voted: "A voté ✓", winner: "🏆 Gagnant, programmé !", votes: "{n} vote(s)",
      roomBusy: "Créneaux déjà réservés", roomNone: "Aucun créneau réservé.", day: "Jour", from: "De", to: "à", people: "Nombre de personnes", reason: "Pour quoi ?", reasonPh: "ex. anniversaire, soirée série…",
      request: "Envoyer la demande", requested: "Demande envoyée ✓ L'organisateur va la valider.", mine: "Mes demandes", st: { pending: "⏳ En attente", approved: "✓ Acceptée", rejected: "✗ Refusée" },
      private: "🔒 Séance privée", errBusy: "Ce créneau n'est pas libre (séance ou réservation déjà prévue).",
      // organisateur
      aBook: "Réservations", aBookNone: "Personne pour l'instant.", aSugg: "❤️ Envies des voisins (films à voir)", aSuggNone: "Aucune envie.",
      aProg: "📅 Programmer", aReject: "Refuser", aRestore: "Remettre", aBy: "par {x}",
      aPolls: "🗳️ Votes de film", aPollNew: "＋ Nouveau vote", aPollTitle: "Question", aPollTitlePh: "ex. Quel film samedi soir ?", aPollSlot: "Date et heure de la séance", aPollClose: "Fin du vote",
      aPollCands: "Films en compétition (2 à 4) : coche des propositions ou cherche un film", aPollAdd: "Ajouter", aPollCreate: "Lancer le vote", aPollNeed: "Il faut une question, des dates et 2 à 4 films.",
      aPollCloseNow: "Clore maintenant", aPollDel: "Supprimer", aPollDelConfirm: "Supprimer ce vote ?", aPollDone: "Vote lancé ✓", aPollsNone: "Aucun vote.",
      aNotePh: "Réponse (facultatif)",
      // ⚽ matchs
      modeFilm: "🎬 Film ou série", modeMatch: "⚽ Match de foot",
      mLead: "Cherche les deux équipes : leur logo s'ajoute tout seul. Choisis la compétition, la chaîne, le jour et l'heure du coup d'envoi : le match apparaît au planning avec son affiche.",
      mHome: "Équipe à domicile", mAway: "Équipe à l'extérieur", mTeamPh: "ex. PSG", mHomePh: "ex. Paris Saint-Germain", mAwayPh: "ex. Aston Villa", mFind: "Chercher",
      mNoLogo: "Pas trouvé ? Garde le nom tapé : un écusson avec les initiales sera créé.", mPicked: "✓ {x}", mSearchErr: "La recherche de logos ne répond pas : le nom tapé sera utilisé.",
      mComp: "Compétition", mCompPh: "ex. Ligue des champions", mChannel: "Chaîne (facultatif)", mChannelPh: "ex. Canal+", mKick: "Coup d'envoi", mDur: "Durée prévue (min)",
      mDurHelp: "≈ 2 h avec la mi-temps. Mets 150 s'il peut y avoir prolongations.", mGo: "⚽ Programmer le match", mNeed: "Il faut les deux équipes.", mDone: "Match programmé ✓ Il est au planning !", mPreview: "Aperçu de l'affiche"
    },
    en: {
      tabs: { prog: "🎬 Programme", mine: "🍿 My films", plan: "📅 Schedule", votes: "🗳️ Votes & themes", hist: "⭐ History & ratings" }, kidsOnly: "👶 All audiences only",
      online: "Available when the site is connected to its shared database.", guide: "📽️ No remote: use the projector with your phone (how-to)",
      seats: "{a} coming", seatsFree: "{a} coming", full: "", come: "🙋 I'm coming", youCome: "✓ You're coming · {n} people", edit: "Edit", cancel: "Not coming anymore", cancelConfirm: "Not coming anymore?",
      name: "First name or nickname", howMany: "We'll be", snack: "I'll bring to the snack bar (optional)", snackPh: "e.g. popcorn, crisps, drinks", ok: "Confirm", booked: "Got it, see you there! 🍿", unbooked: "Got it",
      buvette: "🍿 Snack bar: {x}", remind: "🔔 Reminders at 6 pm and 1 hour before if notifications are on (settings in 📱 App)", vf: "French dub", vostfr: "Original + French subs", vo: "Original version",
      propLead: "Search a film or series: its details fill in by themselves. Pick the day, time and version (French dub, subtitled or original): your screening shows up right away if the room is free.",
      wishAdd: "❤️ No date? Add it to my wishlist", wishAdded: "Added to wishes ❤️", wishT: "❤️ Neighbours' wishes", wishLead: "Films neighbours want to watch. As soon as 3 want the same one, schedule it!", wishHot: "🔥 {n} neighbours want it", wishPlan: "📅 Schedule it", wAll: "All", wShort: "Under 1h40", wPick: "What shall we watch?", wShare: "Share the list", wNone: "Nothing in this filter.", wCopied: "Copied ✓", wishEmpty: "No wishes yet.",
      progT: "📅 Schedule a screening", progDay: "Day", progTime: "Time", progVer: "Version", progEp: "Episode (optional)", progEpPh: "e.g. Season 1 · episodes 1 to 3", progName: "Your first name or nickname (shown on the schedule, optional)", progGo: "📅 Schedule the screening",
      progDone: "Screening scheduled ✓ It's on the schedule!", progNeed: "Pick the day and time of the screening.", orPropose: "…or just 💡 suggest it", errLimit: "You already have 3 upcoming screenings: wait until they're over (or cancel one).",
      myProg: "🎟️ Your screening", unprog: "Cancel my screening", unprogConfirm: "Cancel this screening? It disappears from the schedule.", unprogDone: "Screening cancelled", by: "👤 Scheduled by {x}", byYou: "👤 Scheduled by you",
      plan: "📅 Schedule", posters: "🎞️ Posters", addBtn: "➕ Schedule a film", today: "Today", tomorrow: "Tomorrow", noDay: "No screening that day. The room is free: schedule your film!", ends: "ends {x}",
      search: "Film or series title", searchPh: "e.g. The Lion King", go: "Search", none: "No results.", tmdbErr: "Film search isn't responding right now.",
      wish: "Preferred date (optional)", note: "A note (optional)", notePh: "e.g. French dub, extended edition…", yourName: "Your first name (optional, only the organizer sees it)", send: "Suggest this film",
      sent: "Thanks! Film suggested ✓", already: "Already suggested: your 👍 was added ✓", list: "Suggested films", empty: "No suggestions yet: be the first!",
      wished: "wanted on {x}", scheduled: "📅 Scheduled", like: "👍 {n}", serie: "Series", film: "Film",
      votesLead: "Vote for the next screening's film: the winner is scheduled automatically when the vote ends.",
      noPolls: "No vote right now.", pollSlot: "Screening on {x}", pollEnds: "Vote until {x}", pollClosed: "Vote closed", voted: "Voted ✓", winner: "🏆 Winner, scheduled!", votes: "{n} vote(s)",
      roomBusy: "Already booked slots", roomNone: "No booked slots.", day: "Day", from: "From", to: "to", people: "Number of people", reason: "What for?", reasonPh: "e.g. birthday, series night…",
      request: "Send the request", requested: "Request sent ✓ The organizer will approve it.", mine: "My requests", st: { pending: "⏳ Pending", approved: "✓ Approved", rejected: "✗ Declined" },
      private: "🔒 Private screening", errBusy: "This slot isn't free (a screening or booking is already planned).",
      aBook: "Bookings", aBookNone: "Nobody yet.", aSugg: "❤️ Neighbours' wishes (films to watch)", aSuggNone: "No wishes.",
      aProg: "📅 Schedule", aReject: "Decline", aRestore: "Restore", aBy: "by {x}",
      aPolls: "🗳️ Film votes", aPollNew: "＋ New vote", aPollTitle: "Question", aPollTitlePh: "e.g. Which film on Saturday night?", aPollSlot: "Screening date and time", aPollClose: "Vote ends",
      aPollCands: "Films in the running (2 to 4): tick suggestions or search a film", aPollAdd: "Add", aPollCreate: "Start the vote", aPollNeed: "A question, dates and 2 to 4 films are needed.",
      aPollCloseNow: "Close now", aPollDel: "Delete", aPollDelConfirm: "Delete this vote?", aPollDone: "Vote started ✓", aPollsNone: "No votes.",
      aNotePh: "Reply (optional)",
      modeFilm: "🎬 Film or series", modeMatch: "⚽ Football match",
      mLead: "Search both teams: their badges are added automatically. Pick the competition, channel, day and kick-off time: the match shows up on the schedule with its poster.",
      mHome: "Home team", mAway: "Away team", mTeamPh: "e.g. PSG", mHomePh: "e.g. Paris Saint-Germain", mAwayPh: "e.g. Aston Villa", mFind: "Search",
      mNoLogo: "Not found? Keep the typed name: a badge with the initials will be created.", mPicked: "✓ {x}", mSearchErr: "Badge search isn't responding: the typed name will be used.",
      mComp: "Competition", mCompPh: "e.g. Champions League", mChannel: "Channel (optional)", mChannelPh: "e.g. Canal+", mKick: "Kick-off", mDur: "Planned length (min)",
      mDurHelp: "≈ 2 h with half-time. Use 150 if extra time is possible.", mGo: "⚽ Schedule the match", mNeed: "Both teams are needed.", mDone: "Match scheduled ✓ It's on the schedule!", mPreview: "Poster preview"
    }
  };
  const T = (c) => TX[fr(c) ? "fr" : "en"];
  const fmtDT = (c, d) => new Date(d).toLocaleString(c.locale(), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const fmtD = (c, d) => new Date(d).toLocaleDateString(c.locale(), { weekday: "short", day: "numeric", month: "long" });
  const errTxt = (c, err) => (err && err.code === "BUSY" ? T(c).errBusy : err && err.code === "LIMIT" ? T(c).errLimit : c.errMsg(err));

  /* ================= Réserver sa place (dans les cartes du programme) ================= */
  let openBook = null;
  function bookHTML(c, s, b) {
    const L = T(c);
    const taken = (b && b.taken) || 0, mine = b && b.mine;
    const isFull = false; // places illimitées
    const seats = fill(L.seatsFree, { a: taken });
    const snacks = (b && b.snacks) || [];
    let inner;
    if (openBook === s.id) {
      inner = `<form class="cine-bookform" data-bookform="${c.esc(s.id)}" novalidate>
        <label>${c.esc(L.name)} <input name="bname" maxlength="40" required value="${c.esc(mine ? mine.name : "")}" autocomplete="given-name"></label>
        <label>${c.esc(L.howMany)} <select name="bseats">${[1, 2, 3, 4, 5, 6].map((n) => `<option ${mine && mine.seats === n ? "selected" : ""}>${n}</option>`).join("")}</select></label>
        <label class="cine-bookform-wide">${c.esc(L.snack)} <input name="bsnack" maxlength="60" placeholder="${c.esc(L.snackPh)}" value="${c.esc(mine ? mine.snack : "")}"></label>
        <div class="btn-row"><button class="btn btn-primary btn-sm" type="submit">${c.esc(L.ok)}</button><button class="btn btn-sm" type="button" data-bookclose>${c.esc(L.cancel)}</button></div></form>`;
    } else if (mine) {
      inner = `<span class="cine-mine">${c.esc(fill(L.youCome, { n: mine.seats }))}${mine.snack ? ` · 🍿 ${c.esc(mine.snack)}` : ""}</span>
        <span class="cine-acts"><button class="btn btn-sm" type="button" data-bookopen="${c.esc(s.id)}">${c.esc(L.edit)}</button><button class="btn btn-sm btn-danger" type="button" data-unbook="${c.esc(s.id)}">${c.esc(L.cancel)}</button></span>`;
    } else {
      inner = isFull ? `<span class="cine-full">${c.esc(L.full)}</span>` : `<button class="btn btn-sm btn-primary" type="button" data-bookopen="${c.esc(s.id)}">${c.esc(L.come)}</button>`;
    }
    return `<div class="cine-book"><div class="cine-book-row"><span class="cine-seats ${isFull ? "is-full" : ""}">👥 ${c.esc(seats)}</span>${inner}</div>
      ${snacks.length ? `<p class="card-meta">${c.esc(fill(L.buvette, { x: snacks.join(", ") }))}</p>` : ""}
      ${mine && openBook !== s.id ? `<p class="card-meta"><a href="#/app">${c.esc(L.remind)}</a></p>` : ""}</div>`;
  }
  function bindBooking(c, root, rerender) {
    const L = T(c);
    // un seul branchement par conteneur (sinon chaque réaffichage doublait les clics)
    root._bookRerender = rerender;
    if (root._bookBound) return;
    root._bookBound = true;
    rerender = () => root._bookRerender();
    root.addEventListener("click", async (e) => {
      const o = e.target.closest("[data-bookopen]"), x = e.target.closest("[data-bookclose]"), u = e.target.closest("[data-unbook]");
      if (o) { openBook = o.dataset.bookopen; rerender(); }
      else if (x) { openBook = null; rerender(); }
      else if (u) { if (!confirm(L.cancelConfirm)) return; try { await Store.cinemaUnbook(u.dataset.unbook); c.toast(L.unbooked); rerender(); } catch (err) { c.toast(errTxt(c, err)); } }
    });
    root.addEventListener("submit", async (e) => {
      const f = e.target.closest("[data-bookform]"); if (!f) return;
      e.preventDefault();
      const name = f.bname.value.trim();
      if (!name) { c.toast(c.t("form.needName")); return; }
      if (c.sensitiveOk && !c.sensitiveOk(name, f.bsnack.value)) return;
      try { await Store.cinemaBook(f.dataset.bookform, name, f.bseats.value, f.bsnack.value.trim()); openBook = null; c.toast(L.booked); rerender(); }
      catch (err) { c.toast(errTxt(c, err)); }
    });
  }

  /* ================= Proposer un film ================= */
  let picked = null;
  let propMode = "film";
  const modeBar = (c, L) => `<div class="cine-viewsw cine-modesw" role="tablist">${["film", "match"].map((m) => `<button type="button" role="tab" class="cine-tab ${propMode === m ? "is-on" : ""}" aria-selected="${propMode === m}" data-pmode="${m}">${c.esc(m === "film" ? L.modeFilm : L.modeMatch)}</button>`).join("")}</div>`;
  function bindMode(c, box) { box.querySelectorAll("[data-pmode]").forEach((b) => { b.onclick = () => { propMode = b.dataset.pmode; renderPropose(c, box); }; }); }

  /* ================= ⚽ Programmer un match de foot ================= */
  function renderMatch(c, box) {
    const L = T(c), S = window.LEONE_SPORTS, today = new Date().toISOString().slice(0, 10);
    const pick = { home: { name: "", badge: "" }, away: { name: "", badge: "" } };
    const teamBox = (side) => `<fieldset class="cm-team" data-side="${side}"><legend>${c.esc(side === "home" ? L.mHome : L.mAway)}</legend>
        <div class="rg-open"><input name="q_${side}" type="search" maxlength="60" placeholder="${c.esc(side === "home" ? L.mHomePh : L.mAwayPh)}" autocomplete="off" aria-label="${c.esc(side === "home" ? L.mHome : L.mAway)}"><button type="button" class="btn" data-mfind="${side}">${c.esc(L.mFind)}</button></div>
        <div class="cf-results cm-res" data-mres="${side}"></div></fieldset>`;
    box.innerHTML = `${modeBar(c, L)}
      <p class="lead-sm">${c.esc(L.mLead)}</p>
      <form class="form panel cm-form" id="cmForm" novalidate autocomplete="off">
        <div class="cm-teams">${teamBox("home")}${teamBox("away")}</div>
        <p class="card-meta">${c.esc(L.mNoLogo)}</p>
        <div class="cm-preview" aria-label="${c.esc(L.mPreview)}"></div>
        <div class="row"><div class="field"><label for="cm_comp">${c.esc(L.mComp)}</label><input id="cm_comp" name="comp" maxlength="60" list="cm_comps" placeholder="${c.esc(L.mCompPh)}"><datalist id="cm_comps">${S.COMPS.map((x) => `<option value="${c.esc(x)}">`).join("")}</datalist></div>
          <div class="field"><label for="cm_ch">${c.esc(L.mChannel)}</label><input id="cm_ch" name="channel" maxlength="40" list="cm_chs" placeholder="${c.esc(L.mChannelPh)}"><datalist id="cm_chs">${S.CHANNELS.map((x) => `<option value="${c.esc(x)}">`).join("")}</datalist></div></div>
        <fieldset class="cine-progbox"><legend>${c.esc(L.mKick)}</legend>
          <div class="cine-progrow"><label>${c.esc(L.progDay)} <input type="date" name="cdate" min="${today}" value="${today}"></label>
            <label>${c.esc(L.progTime)} <input type="time" name="ctime" value="21:00" step="300"></label>
            <label>${c.esc(L.mDur)} <input type="number" name="cdur" min="60" max="240" value="120"></label></div>
          <small class="card-meta">${c.esc(L.mDurHelp)}</small>
          <label>${c.esc(L.progName)} <input name="cname" maxlength="40" autocomplete="nickname"></label>
          <div class="btn-row"><button class="btn btn-primary" type="submit">${c.esc(L.mGo)}</button></div></fieldset>
      </form>`;
    bindMode(c, box);
    const f = c.$("#cmForm"), prev = box.querySelector(".cm-preview");
    const team = (side) => ({ name: pick[side].name || f["q_" + side].value.trim(), badge: pick[side].name ? pick[side].badge : "" });
    const showPrev = () => {
      const h = team("home"), a = team("away");
      prev.innerHTML = h.name || a.name ? C().matchPosterHTML({ kind: "match", teams: { home: h.name ? h : { name: "?" }, away: a.name ? a : { name: "?" }, comp: f.comp.value.trim(), channel: f.channel.value.trim() } }, "cm-poster") : "";
      C().bindPosters(prev);
    };
    const find = async (side) => {
      const q = f["q_" + side].value.trim(), res = box.querySelector(`[data-mres="${side}"]`);
      if (q.length < 2) return;
      res.innerHTML = `<p class="card-meta">⏳</p>`;
      try {
        const list = await S.searchTeams(q, fr(c) ? "fr" : "en");
        res.innerHTML = list.length ? list.map((t, i) => `<button type="button" class="cf-res cm-pick" data-mside="${side}" data-mi="${i}">${C().crestHTML(t, "crest-md")}<span><strong>${c.esc(t.name)}</strong><small>${c.esc([t.league, t.country].filter(Boolean).join(" · "))}</small></span></button>`).join("") : `<p class="card-meta">${c.esc(L.none)} ${c.esc(L.mNoLogo)}</p>`;
        res._list = list;
        C().bindPosters(res);
      } catch (err) { res.innerHTML = `<p class="notice">${c.esc(L.mSearchErr)}</p>`; }
    };
    f.addEventListener("click", (e) => {
      const fb = e.target.closest("[data-mfind]"); if (fb) { find(fb.dataset.mfind); return; }
      const pb = e.target.closest("[data-mside]");
      if (pb) {
        const side = pb.dataset.mside, res = box.querySelector(`[data-mres="${side}"]`), t = (res._list || [])[Number(pb.dataset.mi)];
        if (!t) return;
        pick[side] = { name: t.name, badge: t.badge };
        f["q_" + side].value = t.name;
        res.innerHTML = `<p class="cm-picked">${C().crestHTML(t, "crest-sm")} ${c.esc(fill(L.mPicked, { x: t.name }))}</p>`;
        C().bindPosters(res);
        showPrev();
      }
    });
    ["home", "away"].forEach((side) => {
      const inp = f["q_" + side];
      inp.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); find(side); } };
      inp.oninput = () => { if (pick[side].name && inp.value.trim() !== pick[side].name) pick[side] = { name: "", badge: "" }; showPrev(); };
    });
    f.comp.oninput = showPrev; f.channel.oninput = showPrev;
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const h = team("home"), a = team("away");
      if (!h.name || !a.name) { c.toast(L.mNeed); (h.name ? f.q_away : f.q_home).focus(); return; }
      if (!f.cdate.value || !f.ctime.value) { c.toast(L.progNeed); (f.cdate.value ? f.ctime : f.cdate).focus(); return; }
      if (c.sensitiveOk && !c.sensitiveOk(f.cname.value, h.name + " " + a.name + " " + f.comp.value + " " + f.channel.value)) return;
      const [y, m, dd] = f.cdate.value.split("-").map(Number), [hh, mm] = f.ctime.value.split(":").map(Number);
      try {
        await Store.cinemaProgramMatch({ home: h, away: a, comp: f.comp.value.trim(), channel: f.channel.value.trim(), start: new Date(y, m - 1, dd, hh, mm).toISOString(), duration: Number(f.cdur.value) || 120, name: f.cname.value.trim() });
        c.toast(L.mDone); location.hash = "#/cinema/prog";
      } catch (err) { c.toast(errTxt(c, err)); }
    };
  }

  async function renderPropose(c, box) {
    const L = T(c);
    if (!Store.remote) { box.innerHTML = `<p class="notice">${c.esc(L.online)}</p>`; return; }
    if (propMode === "match") return renderMatch(c, box);
    const list = (await Store.cinemaSuggestions().catch(() => [])).filter((s) => s.status === "new").sort((a, b) => b.votes - a.votes);
    box.innerHTML = `${modeBar(c, L)}
      <p class="lead-sm">${c.esc(L.propLead)}</p>
      <div class="panel">
        <label for="cp_q"><strong>🔎 ${c.esc(L.search)}</strong></label>
        <div class="rg-open"><input id="cp_q" type="search" placeholder="${c.esc(L.searchPh)}" autocomplete="off"><button class="btn" type="button" id="cpGo">${c.esc(L.go)}</button></div>
        <div id="cp_res" class="cf-results"></div>
        <div id="cp_pick"></div>
      </div>
      <h3>${c.esc(L.wishT)}</h3><p class="card-meta">${c.esc(L.wishLead)}</p>
      ${list.length > 1 ? `<div class="filters" id="cwF">${[["all", L.wAll], ["film", L.film], ["tv", L.serie], ["short", L.wShort]].map(([k, n]) => `<button type="button" class="chip ${k === "all" ? "is-active" : ""}" data-wf="${k}">${c.esc(n)}</button>`).join("")}</div><div class="btn-row"><button type="button" class="btn btn-sm" id="cwR">🎲 ${c.esc(L.wPick)}</button><button type="button" class="btn btn-sm" id="cwS">📤 ${c.esc(L.wShare)}</button></div><p class="sl-say" id="cwO" role="status" hidden></p>` : ""}<div class="cine-sugg">${list.length ? list.map((s) => `
        <div class="cine-sugg-item ${s.votes >= 3 ? "is-hot" : ""}" data-wi="${c.esc(s.id)}">
          ${s.poster ? `<img src="${c.esc(s.poster)}" alt="" loading="lazy">` : `<span class="cf-res-noimg">🎬</span>`}
          <div><strong>${c.esc(s.title)}</strong> ${s.year ? `<small>(${c.esc(s.year)})</small>` : ""}
            <div class="card-meta">${s.media === "tv" ? "📺 " + c.esc(L.serie) : "🎬 " + c.esc(L.film)}${s.runtime ? ` · ${c.esc(C().fmtDuration(s.runtime))}` : ""}</div>
            ${s.votes >= 3 ? `<div class="cine-hot">${c.esc(fill(L.wishHot, { n: s.votes }))}</div>` : ""}</div>
          <div class="cine-wish-acts"><button class="btn btn-sm ${s.mine ? "btn-primary" : ""}" data-like="${c.esc(s.id)}" aria-pressed="${s.mine}">❤️ ${s.votes}</button>
            <button class="btn btn-sm" data-wplan="${c.esc(s.media)}:${c.esc(s.tmdb)}">${c.esc(L.wishPlan)}</button></div>
        </div>`).join("") : `<p class="card-meta">${c.esc(L.wishEmpty)}</p>`}</div>`;
    const res = c.$("#cp_res"), pickBox = c.$("#cp_pick");
    const doSearch = async () => {
      const q = c.$("#cp_q").value.trim(); if (q.length < 2) return;
      res.innerHTML = `<p class="card-meta">⏳</p>`;
      try {
        const r = await LEONE_TMDB.search(q, fr(c) ? "fr-FR" : "en-US");
        res.innerHTML = r.length ? r.map((x) => `<button type="button" class="cf-res" data-pk="${x.type}:${x.id}">${x.poster ? `<img src="${c.esc(x.poster)}" alt="" loading="lazy">` : `<span class="cf-res-noimg">🎬</span>`}<span><strong>${c.esc(x.title)}</strong> ${x.year ? `<small>(${x.year})</small>` : ""}<small>${x.type === "tv" ? "📺 " + c.esc(L.serie) : "🎬 " + c.esc(L.film)}</small></span></button>`).join("") : `<p class="card-meta">${c.esc(L.none)}</p>`;
      } catch (err) { res.innerHTML = `<p class="notice">${c.esc(L.tmdbErr)}</p>`; }
    };
    c.$("#cpGo").onclick = doSearch;
    c.$("#cp_q").onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); doSearch(); } };
    // fiche du film choisi + formulaire de séance
    async function pick(type, id) {
      try {
        const d = await LEONE_TMDB.details(type, id);
        const picked = { media: type, tmdb: Number(id), title: d.title, year: d.year, poster: LEONE_TMDB.poster((d.posterUrl.match(/\/t\/p\/w\d+(\/.+)$/) || [])[1], "w185") || "", overview: d.synopsis, runtime: d.durationMin,
          bigPoster: d.posterUrl || "", genre: d.genre || "", age: d.age || "tp", trailer: d.trailer || "", platform: d.platform || "other" };
        res.innerHTML = "";
        const today = new Date().toISOString().slice(0, 10);
        pickBox.innerHTML = `<form class="cine-pick" id="cpForm" novalidate>
          ${C().posterHTML({ title: d.title, year: d.year, posterUrl: d.posterUrl, platform: d.platform || "other" }, "cine-pick-poster")}
          <div><h3>${c.esc(d.title)} ${d.year ? `<small>(${d.year})</small>` : ""}</h3>
            <p class="card-meta">${c.esc([d.genre, C().fmtDuration(d.durationMin), (d.providers || []).slice(0, 2).join(", ")].filter(Boolean).join(" · "))}</p>
            ${d.synopsis ? `<p class="cine-syn">${c.esc(d.synopsis.slice(0, 260))}${d.synopsis.length > 260 ? "…" : ""}</p>` : ""}
            <fieldset class="cine-progbox"><legend>${c.esc(L.progT)}</legend>
              <div class="cine-progrow"><label>${c.esc(L.progDay)} <input type="date" name="cdate" min="${today}"></label>
                <label>${c.esc(L.progTime)} <input type="time" name="ctime" value="20:30" step="300"></label></div>
              <div class="cine-ver" role="radiogroup" aria-label="${c.esc(L.progVer)}">${["vf", "vostfr", "vo"].map((v, i) => `<label class="cine-verpick"><input type="radio" name="caudio" value="${v}" ${i ? "" : "checked"}><span class="cgr-v is-${v}">${v.toUpperCase()}</span>${L[v] !== v.toUpperCase() ? `<small>${c.esc(L[v])}</small>` : ""}</label>`).join("")}</div>
              ${type === "tv" ? `<label>${c.esc(L.progEp)} <input name="cep" maxlength="80" placeholder="${c.esc(L.progEpPh)}"></label>` : ""}
              <label>${c.esc(L.progName)} <input name="cname" maxlength="40" autocomplete="nickname"></label>
              <div class="btn-row"><button class="btn btn-primary" type="submit">${c.esc(L.progGo)}</button><button class="btn" type="button" id="cpWish">${c.esc(L.wishAdd)}</button></div></fieldset></div></form>`;
        C().bindPosters(pickBox);
        pickBox.scrollIntoView({ behavior: "smooth", block: "start" });
        const f = c.$("#cpForm");
        f.onsubmit = async (ev) => {
          ev.preventDefault();
          if (!f.cdate.value || !f.ctime.value) { c.toast(L.progNeed); (f.cdate.value ? f.ctime : f.cdate).focus(); return; }
          if (c.sensitiveOk && !c.sensitiveOk(f.cname.value, f.cep ? f.cep.value : "")) return;
          const [y, m, dd] = f.cdate.value.split("-").map(Number), [hh, mm] = f.ctime.value.split(":").map(Number);
          const start = new Date(y, m - 1, dd, hh, mm);
          try {
            await Store.cinemaProgram({ ...picked, poster: picked.bigPoster || picked.poster, start: start.toISOString(), audio: f.caudio.value, name: f.cname.value.trim(), episode: f.cep ? f.cep.value.trim() : "" });
            c.toast(L.progDone); location.hash = "#/cinema/prog";
          } catch (err) { c.toast(errTxt(c, err)); }
        };
        c.$("#cpWish").onclick = async () => {
          try { await Store.cinemaSuggest({ ...picked, date: null, note: "", name: "" }); c.toast(L.wishAdded); renderPropose(c, box); } catch (err) { c.toast(errTxt(c, err)); }
        };
      } catch (err) { c.toast(L.tmdbErr); }
    }
    res.onclick = (e) => { const b = e.target.closest("[data-pk]"); if (b) { const [type, id] = b.dataset.pk.split(":"); pick(type, id); } };
    // 🍿 watchlist commune : filtres, tirage au sort (une chance par ❤️), partage
    if (c.$("#cwF")) {
      let wf = "all"; const keep = (s) => wf === "all" || (wf === "tv" ? s.media === "tv" : wf === "film" ? s.media !== "tv" : s.runtime > 0 && s.runtime <= 100), shown = () => list.filter(keep);
      c.$("#cwF").onclick = (e) => { const b = e.target.closest("[data-wf]"); if (!b) return; wf = b.dataset.wf; c.$("#cwF").querySelectorAll("[data-wf]").forEach((x) => x.classList.toggle("is-active", x === b)); box.querySelectorAll("[data-wi]").forEach((el) => { el.hidden = !keep(list.find((s) => String(s.id) === el.dataset.wi)); }); };
      c.$("#cwR").onclick = () => { const A = shown(), out = c.$("#cwO"); if (!A.length) return c.toast(L.wNone); let r = Math.random() * A.reduce((n, s) => n + Math.max(1, s.votes), 0); const w = A.find((s) => (r -= Math.max(1, s.votes)) < 0) || A[0]; out.hidden = false; out.textContent = `🍿 ${w.title}`; box.querySelectorAll("[data-wi]").forEach((el) => el.classList.toggle("is-picked", el.dataset.wi === String(w.id))); };
      c.$("#cwS").onclick = async () => { const text = `${L.wishT}\n${shown().slice(0, 15).map((s) => `• ${s.title}${s.year ? ` (${s.year})` : ""} ❤️ ${s.votes}`).join("\n")}\n${location.href}`; try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); c.toast(L.wCopied); } } catch (e) { /* annulé */ } };
    }
    box.querySelectorAll("[data-wplan]").forEach((b) => { b.onclick = () => { const [type, id] = b.dataset.wplan.split(":"); pick(type, id); }; });
    box.querySelectorAll("[data-like]").forEach((b) => { b.onclick = async () => { try { await Store.cinemaSuggestVote(b.dataset.like); renderPropose(c, box); } catch (err) { c.toast(errTxt(c, err)); } }; });
    bindMode(c, box);
    C().bindPosters(box);
  }

  /* ================= Votes ================= */
  async function renderVotes(c, box) {
    const L = T(c);
    if (!Store.remote) { box.innerHTML = `<p class="notice">${c.esc(L.online)}</p>`; return; }
    const polls = await Store.cinemaPolls().catch(() => []);
    box.innerHTML = `<p class="lead-sm">${c.esc(L.votesLead)}</p>${polls.length ? polls.map((p) => {
      const total = Object.values(p.counts || {}).reduce((n, x) => n + x, 0);
      const open = p.status === "open" && new Date(p.closes_at) > new Date();
      const showRes = !open || p.mine != null;
      return `<section class="panel cine-poll">
        <h3>${c.esc(p.title)}</h3>
        <p class="card-meta">🎬 ${c.esc(fill(L.pollSlot, { x: fmtDT(c, p.slot) }))} · ${open ? "⏳ " + c.esc(fill(L.pollEnds, { x: fmtDT(c, p.closes_at) })) : c.esc(L.pollClosed)} · ${c.esc(fill(L.votes, { n: total }))}</p>
        <div class="cine-cands">${p.candidates.map((x, i) => {
          const n = (p.counts || {})[i] || 0, pct = total ? Math.round((n / total) * 100) : 0;
          const win = p.status === "closed" && p.winner === i;
          return `<button type="button" class="cine-cand ${p.mine === i ? "is-mine" : ""} ${win ? "is-win" : ""}" ${open ? `data-vote="${c.esc(p.id)}" data-choice="${i}"` : "disabled"}>
            ${C().posterHTML({ title: x.title, year: x.year, posterUrl: x.poster || "", platform: x.platform || "none" }, "cine-cand-poster")}
            <strong>${c.esc(x.title)}</strong>${x.year ? `<small>${c.esc(x.year)}</small>` : ""}
            ${showRes ? `<span class="cine-bar"><i style="width:${pct}%"></i></span><small>${pct} % · ${n}</small>` : ""}
            ${p.mine === i ? `<em>${c.esc(L.voted)}</em>` : ""}${win ? `<em>${c.esc(L.winner)}</em>` : ""}</button>`;
        }).join("")}</div></section>`;
    }).join("") : `<p class="card-meta">${c.esc(L.noPolls)}</p>`}`;
    C().bindPosters(box);
    box.onclick = async (e) => {
      const b = e.target.closest("[data-vote]"); if (!b) return;
      try { await Store.cinemaPollVote(b.dataset.vote, Number(b.dataset.choice)); renderVotes(c, box); } catch (err) { c.toast(errTxt(c, err)); }
    };
  }

  /* ================= Organiser : réservations, propositions, votes, salle ================= */
  async function adminHTML(c) {
    const L = T(c);
    if (!Store.remote) return "";
    const [sugg, polls] = await Promise.all([Store.cinemaAdminSuggestions().catch(() => []), Store.cinemaPolls().catch(() => [])]);
    const hm = (d) => new Date(d).toLocaleTimeString(c.locale(), { hour: "2-digit", minute: "2-digit" });
    const fresh = sugg.filter((s) => s.status === "new");
    return `<div id="ccAdmin">
      <section class="panel"><h2>${c.esc(L.aSugg)}</h2>
        ${sugg.length ? `<div class="cine-sugg">${sugg.map((s) => `<div class="cine-sugg-item ${s.status !== "new" ? "is-sched" : ""}">
          ${s.poster ? `<img src="${c.esc(s.poster)}" alt="" loading="lazy">` : `<span class="cf-res-noimg">🎬</span>`}
          <div><strong>${c.esc(s.title)}</strong> ${s.year ? `<small>(${c.esc(s.year)})</small>` : ""} · 👍 ${s.votes}
            <div class="card-meta">${s.media === "tv" ? "📺" : "🎬"}${s.date ? ` · ${c.esc(fill(L.wished, { x: fmtD(c, s.date) }))}` : ""}${s.name ? ` · ${c.esc(fill(L.aBy, { x: s.name }))}` : ""}${s.status !== "new" ? ` · ${c.esc(s.status === "scheduled" ? L.scheduled : L.aReject)}` : ""}</div>
            ${s.note ? `<div class="card-meta">💬 ${c.esc(s.note)}</div>` : ""}</div>
          <div class="admin-actions">${s.status === "new" ? `<button class="btn btn-sm btn-primary" data-sprog="${c.esc(s.id)}">${c.esc(L.aProg)}</button><button class="btn btn-sm" data-sset="${c.esc(s.id)}" data-st="rejected">${c.esc(L.aReject)}</button>` : `<button class="btn btn-sm" data-sset="${c.esc(s.id)}" data-st="new">${c.esc(L.aRestore)}</button>`}</div></div>`).join("")}</div>` : `<p class="card-meta">${c.esc(L.aSuggNone)}</p>`}
      </section>
      <section class="panel"><h2>${c.esc(L.aPolls)}</h2>
        <details class="cine-pollnew"><summary class="btn btn-sm btn-primary">${c.esc(L.aPollNew)}</summary>
          <form class="form" id="apForm" novalidate>
            <div class="field"><label for="ap_title">${c.esc(L.aPollTitle)}</label><input id="ap_title" maxlength="120" placeholder="${c.esc(L.aPollTitlePh)}"></div>
            <div class="row"><div class="field"><label for="ap_slot">${c.esc(L.aPollSlot)}</label><input type="datetime-local" id="ap_slot"></div>
              <div class="field"><label for="ap_close">${c.esc(L.aPollClose)}</label><input type="datetime-local" id="ap_close"></div></div>
            <p><strong>${c.esc(L.aPollCands)}</strong></p>
            <div class="cine-candpick">${fresh.map((s) => `<label class="check"><input type="checkbox" data-candsugg="${c.esc(s.id)}"><span>${c.esc(s.title)}${s.year ? ` (${c.esc(s.year)})` : ""} · 👍 ${s.votes}</span></label>`).join("")}</div>
            <div class="rg-open"><input id="ap_q" type="search" placeholder="${c.esc(T(c).searchPh)}"><button class="btn btn-sm" type="button" id="apGo">${c.esc(T(c).go)}</button></div>
            <div id="ap_res" class="cf-results"></div>
            <ul class="cine-list" id="ap_extra"></ul>
            <div class="btn-row"><button class="btn btn-primary" type="submit">${c.esc(L.aPollCreate)}</button></div>
          </form></details>
        ${polls.length ? polls.map((p) => { const total = Object.values(p.counts || {}).reduce((n, x) => n + x, 0); return `<div class="admin-row"><span class="em">🗳️</span>
          <div><h3>${c.esc(p.title)}</h3><div class="meta">${c.esc(fill(L.pollSlot, { x: fmtDT(c, p.slot) }))} · ${p.status === "open" ? c.esc(fill(L.pollEnds, { x: fmtDT(c, p.closes_at) })) : c.esc(L.pollClosed)} · ${p.candidates.map((x, i) => `${c.esc(x.title)} ${(p.counts || {})[i] || 0}${p.winner === i ? " 🏆" : ""}`).join(" · ")} (${total})</div></div>
          <div class="admin-actions">${p.status === "open" ? `<button class="btn btn-sm" data-pclose="${c.esc(p.id)}">${c.esc(L.aPollCloseNow)}</button>` : ""}<button class="btn btn-sm btn-danger" data-pdel="${c.esc(p.id)}">${c.esc(L.aPollDel)}</button></div></div>`; }).join("") : `<p class="card-meta">${c.esc(L.aPollsNone)}</p>`}
      </section>
</div>`;
  }
  // « programmer » une proposition : renvoyé au formulaire de séance (cinema.js)
  function bindAdmin(c, root, again, onSchedule) {
    const L = T(c);
    let extra = [];
    const drawExtra = () => { const ul = c.$("#ap_extra"); if (ul) ul.innerHTML = extra.map((x, i) => `<li>🎬 ${c.esc(x.title)}${x.year ? ` (${x.year})` : ""} <button type="button" class="btn btn-sm btn-danger" data-exdel="${i}">✕</button></li>`).join(""); };
    root.addEventListener("click", async (e) => {
      const t = e.target;
      const sp = t.closest("[data-sprog]"), ss = t.closest("[data-sset]"), pc = t.closest("[data-pclose]"), pd = t.closest("[data-pdel]"), go = t.closest("#apGo"), ar = t.closest("[data-apadd]"), ex = t.closest("[data-exdel]");
      try {
        if (sp) { const s = (await Store.cinemaAdminSuggestions()).find((x) => x.id === sp.dataset.sprog); if (s) onSchedule(s); }
        else if (ss) { await Store.cinemaSetSuggestion(ss.dataset.sset, ss.dataset.st); again(); }
        else if (pc) { await Store.cinemaClosePoll(pc.dataset.pclose); again(); }
        else if (pd) { if (confirm(L.aPollDelConfirm)) { await Store.cinemaDeletePoll(pd.dataset.pdel); again(); } }
        else if (go) {
          const q = c.$("#ap_q").value.trim(), box = c.$("#ap_res"); if (q.length < 2) return;
          const r = await LEONE_TMDB.search(q, fr(c) ? "fr-FR" : "en-US");
          box.innerHTML = r.map((x) => `<button type="button" class="cf-res" data-apadd="${x.type}:${x.id}">${x.poster ? `<img src="${c.esc(x.poster)}" alt="" loading="lazy" decoding="async">` : `<span class="cf-res-noimg">🎬</span>`}<span><strong>${c.esc(x.title)}</strong> ${x.year ? `<small>(${x.year})</small>` : ""}</span></button>`).join("") || `<p class="card-meta">${c.esc(T(c).none)}</p>`;
        } else if (ar) {
          const [type, id] = ar.dataset.apadd.split(":");
          const d = await LEONE_TMDB.details(type, id);
          extra.push({ tmdb: Number(id), title: d.title, year: d.year, runtime: d.durationMin, poster: d.posterUrl, platform: d.platform, trailer: d.trailer, genre: d.genre, age: d.age, overview: d.synopsis.slice(0, 1200), overview_en: d.synopsis_en.slice(0, 1200) });
          c.$("#ap_res").innerHTML = ""; drawExtra();
        } else if (ex) { extra.splice(Number(ex.dataset.exdel), 1); drawExtra(); }
      } catch (err) { c.toast(err.code === "TMDB_KEY" ? "TMDB ?" : c.errMsg(err)); }
    });
    const f = c.$("#apForm");
    if (f) f.onsubmit = async (e) => {
      e.preventDefault();
      const title = c.$("#ap_title").value.trim(), slot = c.$("#ap_slot").value, close = c.$("#ap_close").value;
      const chosen = [...f.querySelectorAll("[data-candsugg]:checked")].map((x) => x.dataset.candsugg);
      const all = await Store.cinemaAdminSuggestions().catch(() => []);
      const fromSugg = [];
      for (const id of chosen) {
        const s = all.find((x) => x.id === id); if (!s) continue;
        let d = null; try { d = await LEONE_TMDB.details(s.media, s.tmdb); } catch (err) { d = null; }
        fromSugg.push(d ? { tmdb: s.tmdb, title: d.title, year: d.year, runtime: d.durationMin, poster: d.posterUrl, platform: d.platform, trailer: d.trailer, genre: d.genre, age: d.age, overview: d.synopsis.slice(0, 1200), overview_en: d.synopsis_en.slice(0, 1200) }
          : { tmdb: s.tmdb, title: s.title, year: s.year, runtime: s.runtime || 120, poster: s.poster });
      }
      const cands = [...fromSugg, ...extra].slice(0, 4);
      if (!title || !slot || !close || cands.length < 2 || new Date(close) >= new Date(slot)) { c.toast(L.aPollNeed); return; }
      try { await Store.cinemaCreatePoll({ title, slot: new Date(slot).toISOString(), closesAt: new Date(close).toISOString(), candidates: cands }); extra = []; c.toast(L.aPollDone); again(); }
      catch (err) { c.toast(c.errMsg(err)); }
    };
  }

  window.LEONE_CINECOM = { T, errTxt, bookHTML, bindBooking, renderPropose, renderVotes, adminHTML, bindAdmin };
})();
