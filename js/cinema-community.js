/* LEONE — Cinéma côté résidents : réserver sa place (+ buvette), proposer un film (fiche TMDB),
   voter pour le film d'une séance, réserver la salle. Et les sections Organiser correspondantes. */
(function () {
  "use strict";
  const C = () => window.LEONE_CINE;
  const fr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  const TX = {
    fr: {
      tabs: { prog: "🎬 Programme", propose: "🎟️ Programmer / proposer", votes: "🗳️ Votes", room: "🔑 Réserver la salle" },
      online: "Disponible quand le site est relié à sa base partagée.", guide: "📽️ Pas de télécommande : utilise le projecteur avec ton téléphone (mode d'emploi)",
      seats: "{a} / {b} places", seatsFree: "{a} inscrits", full: "Complet", come: "🙋 Je viens", youCome: "✓ Tu viens · {n} place(s)", edit: "Modifier", cancel: "Annuler", cancelConfirm: "Annuler ta réservation ?",
      name: "Prénom", howMany: "Places", snack: "J'apporte à la buvette (facultatif)", snackPh: "ex. popcorn, chips, boissons", ok: "Valider", booked: "Place réservée ✓", unbooked: "Réservation annulée",
      buvette: "🍿 Buvette : {x}", remind: "🔔 Rappel 1 h avant si les notifications sont activées", vf: "VF", vostfr: "VOSTFR", vo: "VO",
      propLead: "Cherche un film ou une série : la fiche se remplit toute seule. Choisis le jour, l'heure et la version (VF, VOSTFR ou VO) pour 📅 programmer ta séance — elle apparaît tout de suite au planning si la salle est libre. Tu peux aussi juste 💡 la proposer : les autres mettent un 👍.",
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
      roomLead: "Réserve la salle ciné pour une séance privée (anniversaire, soirée entre amis…). L'organisateur valide ta demande.",
      roomBusy: "Créneaux déjà réservés", roomNone: "Aucun créneau réservé.", day: "Jour", from: "De", to: "à", people: "Nombre de personnes", reason: "Pour quoi ?", reasonPh: "ex. anniversaire, soirée série…",
      request: "Envoyer la demande", requested: "Demande envoyée ✓ L'organisateur va la valider.", mine: "Mes demandes", st: { pending: "⏳ En attente", approved: "✓ Acceptée", rejected: "✗ Refusée" },
      private: "🔒 Séance privée", errBusy: "Ce créneau n'est pas libre (séance ou réservation déjà prévue).",
      // organisateur
      aBook: "Réservations", aBookNone: "Personne pour l'instant.", aSugg: "💡 Films proposés par les résidents", aSuggNone: "Aucune proposition.",
      aProg: "📅 Programmer", aReject: "Refuser", aRestore: "Remettre", aBy: "par {x}",
      aPolls: "🗳️ Votes de film", aPollNew: "＋ Nouveau vote", aPollTitle: "Question", aPollTitlePh: "ex. Quel film samedi soir ?", aPollSlot: "Date et heure de la séance", aPollClose: "Fin du vote",
      aPollCands: "Films en compétition (2 à 4) : coche des propositions ou cherche un film", aPollAdd: "Ajouter", aPollCreate: "Lancer le vote", aPollNeed: "Il faut une question, des dates et 2 à 4 films.",
      aPollCloseNow: "Clore maintenant", aPollDel: "Supprimer", aPollDelConfirm: "Supprimer ce vote ?", aPollDone: "Vote lancé ✓", aPollsNone: "Aucun vote.",
      aRoom: "🔑 Demandes de réservation de la salle", aRoomNone: "Aucune demande.", aAccept: "Accepter", aRefuse: "Refuser", aNotePh: "Réponse (facultatif)"
    },
    en: {
      tabs: { prog: "🎬 Programme", propose: "🎟️ Schedule / suggest", votes: "🗳️ Votes", room: "🔑 Book the room" },
      online: "Available when the site is connected to its shared database.", guide: "📽️ No remote: use the projector with your phone (how-to)",
      seats: "{a} / {b} seats", seatsFree: "{a} coming", full: "Full", come: "🙋 I'm coming", youCome: "✓ You're coming · {n} seat(s)", edit: "Edit", cancel: "Cancel", cancelConfirm: "Cancel your booking?",
      name: "First name", howMany: "Seats", snack: "I'll bring to the snack bar (optional)", snackPh: "e.g. popcorn, crisps, drinks", ok: "Confirm", booked: "Seat booked ✓", unbooked: "Booking cancelled",
      buvette: "🍿 Snack bar: {x}", remind: "🔔 Reminder 1 hour before if notifications are on", vf: "French dub", vostfr: "Original + French subs", vo: "Original version",
      propLead: "Search a film or series: its details fill in by themselves. Pick the day, time and version (French dub, subtitled or original) to 📅 schedule your screening — it shows up right away if the room is free. Or just 💡 suggest it: others can 👍 it.",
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
      roomLead: "Book the cinema room for a private screening (birthday, evening with friends…). The organizer approves your request.",
      roomBusy: "Already booked slots", roomNone: "No booked slots.", day: "Day", from: "From", to: "to", people: "Number of people", reason: "What for?", reasonPh: "e.g. birthday, series night…",
      request: "Send the request", requested: "Request sent ✓ The organizer will approve it.", mine: "My requests", st: { pending: "⏳ Pending", approved: "✓ Approved", rejected: "✗ Declined" },
      private: "🔒 Private screening", errBusy: "This slot isn't free (a screening or booking is already planned).",
      aBook: "Bookings", aBookNone: "Nobody yet.", aSugg: "💡 Films suggested by residents", aSuggNone: "No suggestions.",
      aProg: "📅 Schedule", aReject: "Decline", aRestore: "Restore", aBy: "by {x}",
      aPolls: "🗳️ Film votes", aPollNew: "＋ New vote", aPollTitle: "Question", aPollTitlePh: "e.g. Which film on Saturday night?", aPollSlot: "Screening date and time", aPollClose: "Vote ends",
      aPollCands: "Films in the running (2 to 4): tick suggestions or search a film", aPollAdd: "Add", aPollCreate: "Start the vote", aPollNeed: "A question, dates and 2 to 4 films are needed.",
      aPollCloseNow: "Close now", aPollDel: "Delete", aPollDelConfirm: "Delete this vote?", aPollDone: "Vote started ✓", aPollsNone: "No votes.",
      aRoom: "🔑 Room booking requests", aRoomNone: "No requests.", aAccept: "Approve", aRefuse: "Decline", aNotePh: "Reply (optional)"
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
    const taken = (b && b.taken) || 0, cap = s.capacity || 0, mine = b && b.mine;
    const isFull = cap > 0 && taken >= cap && !mine;
    const seats = cap ? fill(L.seats, { a: taken, b: cap }) : fill(L.seatsFree, { a: taken });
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
  async function renderPropose(c, box) {
    const L = T(c);
    if (!Store.remote) { box.innerHTML = `<p class="notice">${c.esc(L.online)}</p>`; return; }
    const list = await Store.cinemaSuggestions().catch(() => []);
    box.innerHTML = `
      <p class="lead-sm">${c.esc(L.propLead)}</p>
      <div class="panel">
        <label for="cp_q"><strong>🔎 ${c.esc(L.search)}</strong></label>
        <div class="rg-open"><input id="cp_q" type="search" placeholder="${c.esc(L.searchPh)}" autocomplete="off"><button class="btn" type="button" id="cpGo">${c.esc(L.go)}</button></div>
        <div id="cp_res" class="cf-results"></div>
        <div id="cp_pick"></div>
      </div>
      <h3>${c.esc(L.list)}</h3>
      <div class="cine-sugg">${list.length ? list.map((s) => `
        <div class="cine-sugg-item ${s.status === "scheduled" ? "is-sched" : ""}">
          ${s.poster ? `<img src="${c.esc(s.poster)}" alt="" loading="lazy">` : `<span class="cf-res-noimg">🎬</span>`}
          <div><strong>${c.esc(s.title)}</strong> ${s.year ? `<small>(${c.esc(s.year)})</small>` : ""}
            <div class="card-meta">${s.media === "tv" ? "📺 " + c.esc(L.serie) : "🎬 " + c.esc(L.film)}${s.runtime ? ` · ${c.esc(C().fmtDuration(s.runtime))}` : ""}${s.date ? ` · ${c.esc(fill(L.wished, { x: fmtD(c, s.date) }))}` : ""}</div>
            ${s.note ? `<div class="card-meta">💬 ${c.esc(s.note)}</div>` : ""}</div>
          ${s.status === "scheduled" ? `<span class="cine-tag">${c.esc(L.scheduled)}</span>` : `<button class="btn btn-sm ${s.mine ? "btn-primary" : ""}" data-like="${c.esc(s.id)}" aria-pressed="${s.mine}">${c.esc(fill(L.like, { n: s.votes }))}</button>`}
        </div>`).join("") : `<p class="card-meta">${c.esc(L.empty)}</p>`}</div>`;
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
    res.onclick = async (e) => {
      const b = e.target.closest("[data-pk]"); if (!b) return;
      const [type, id] = b.dataset.pk.split(":");
      try {
        const d = await LEONE_TMDB.details(type, id);
        picked = { media: type, tmdb: Number(id), title: d.title, year: d.year, poster: LEONE_TMDB.poster((d.posterUrl.match(/\/t\/p\/w\d+(\/.+)$/) || [])[1], "w185") || "", overview: d.synopsis, runtime: d.durationMin,
          bigPoster: d.posterUrl || "", genre: d.genre || "", age: d.age || "tp", trailer: d.trailer || "", platform: d.platform || "other" };
        res.innerHTML = "";
        const today = new Date().toISOString().slice(0, 10);
        pickBox.innerHTML = `<form class="cine-pick" id="cpForm" novalidate>
          ${C().posterHTML({ title: d.title, year: d.year, posterUrl: d.posterUrl, platform: d.platform || "other" }, "cine-pick-poster")}
          <div><h3>${c.esc(d.title)} ${d.year ? `<small>(${d.year})</small>` : ""}</h3>
            <p class="card-meta">${c.esc([d.genre, C().fmtDuration(d.durationMin), d.providers.slice(0, 2).join(", ")].filter(Boolean).join(" · "))}</p>
            ${d.synopsis ? `<p class="cine-syn">${c.esc(d.synopsis.slice(0, 260))}${d.synopsis.length > 260 ? "…" : ""}</p>` : ""}
            <fieldset class="cine-progbox"><legend>${c.esc(L.progT)}</legend>
              <div class="cine-progrow"><label>${c.esc(L.progDay)} <input type="date" name="cdate" min="${today}"></label>
                <label>${c.esc(L.progTime)} <input type="time" name="ctime" value="20:30" step="300"></label></div>
              <div class="cine-ver" role="radiogroup" aria-label="${c.esc(L.progVer)}">${["vf", "vostfr", "vo"].map((v, i) => `<label class="cine-verpick"><input type="radio" name="caudio" value="${v}" ${i ? "" : "checked"}><span class="cgr-v is-${v}">${v.toUpperCase()}</span>${L[v] !== v.toUpperCase() ? `<small>${c.esc(L[v])}</small>` : ""}</label>`).join("")}</div>
              ${type === "tv" ? `<label>${c.esc(L.progEp)} <input name="cep" maxlength="80" placeholder="${c.esc(L.progEpPh)}"></label>` : ""}
              <label>${c.esc(L.progName)} <input name="cname" maxlength="40" autocomplete="nickname"></label>
              <div class="btn-row"><button class="btn btn-primary" type="submit">${c.esc(L.progGo)}</button></div></fieldset>
            <details class="cine-orprop"><summary>${c.esc(L.orPropose)}</summary>
              <label>${c.esc(L.note)} <input name="cnote" maxlength="200" placeholder="${c.esc(L.notePh)}"></label>
              <div class="btn-row"><button class="btn" type="button" id="cpSuggest">${c.esc(L.send)}</button></div></details></div></form>`;
        C().bindPosters(pickBox);
        const f = c.$("#cpForm");
        f.onsubmit = async (ev) => {
          ev.preventDefault();
          if (!f.cdate.value || !f.ctime.value) { c.toast(L.progNeed); (f.cdate.value ? f.ctime : f.cdate).focus(); return; }
          if (c.sensitiveOk && !c.sensitiveOk(f.cname.value, f.cep ? f.cep.value : "")) return;
          const [y, m, dd] = f.cdate.value.split("-").map(Number), [hh, mm] = f.ctime.value.split(":").map(Number);
          const start = new Date(y, m - 1, dd, hh, mm);
          try {
            await Store.cinemaProgram({ ...picked, poster: picked.bigPoster || picked.poster, start: start.toISOString(), audio: f.caudio.value, name: f.cname.value.trim(), episode: f.cep ? f.cep.value.trim() : "" });
            c.toast(L.progDone); picked = null; location.hash = "#/cinema/prog";
          } catch (err) { c.toast(errTxt(c, err)); }
        };
        c.$("#cpSuggest").onclick = async () => {
          if (c.sensitiveOk && !c.sensitiveOk(f.cnote.value, f.cname.value)) return;
          try {
            const r = await Store.cinemaSuggest({ ...picked, date: f.cdate.value || null, note: f.cnote.value.trim(), name: f.cname.value.trim() });
            c.toast(r && r.existing ? L.already : L.sent); picked = null; renderPropose(c, box);
          } catch (err) { c.toast(errTxt(c, err)); }
        };
      } catch (err) { c.toast(L.tmdbErr); }
    };
    box.querySelectorAll("[data-like]").forEach((b) => { b.onclick = async () => { try { await Store.cinemaSuggestVote(b.dataset.like); renderPropose(c, box); } catch (err) { c.toast(errTxt(c, err)); } }; });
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

  /* ================= Réserver la salle ================= */
  async function renderRoom(c, box) {
    const L = T(c);
    if (!Store.remote) { box.innerHTML = `<p class="notice">${c.esc(L.online)}</p>`; return; }
    const r = await Store.cinemaRoom().catch(() => ({ busy: [], mine: [] }));
    const sessions = await Store.cinemaList().catch(() => []);
    const today = new Date().toISOString().slice(0, 10);
    const busy = [...sessions.map((s) => ({ start: s.startsAt, end: C().endOf(s).toISOString(), label: "🎬 " + s.title })), ...r.busy.map((b) => ({ ...b, label: L.private }))]
      .filter((b) => new Date(b.end) > new Date()).sort((a, b) => a.start.localeCompare(b.start));
    const hm = (d) => new Date(d).toLocaleTimeString(c.locale(), { hour: "2-digit", minute: "2-digit" });
    box.innerHTML = `<p class="lead-sm">${c.esc(L.roomLead)}</p>
      <form class="panel form cine-room" id="crForm" novalidate>
        <div class="row-3"><div class="field"><label for="cr_day">${c.esc(L.day)}</label><input type="date" id="cr_day" min="${today}" required></div>
          <div class="field"><label for="cr_from">${c.esc(L.from)}</label><input type="time" id="cr_from" value="20:00" required></div>
          <div class="field"><label for="cr_to">${c.esc(L.to)}</label><input type="time" id="cr_to" value="23:00" required></div></div>
        <div class="row"><div class="field"><label for="cr_people">${c.esc(L.people)}</label><input type="number" id="cr_people" min="1" max="50" value="6"></div>
          <div class="field"><label for="cr_name">${c.esc(L.name)}</label><input id="cr_name" maxlength="40" autocomplete="given-name" required></div></div>
        <div class="field"><label for="cr_reason">${c.esc(L.reason)}</label><input id="cr_reason" maxlength="200" placeholder="${c.esc(L.reasonPh)}"></div>
        <div class="btn-row"><button class="btn btn-primary" type="submit">${c.esc(L.request)}</button></div>
      </form>
      ${r.mine.length ? `<h3>${c.esc(L.mine)}</h3><ul class="cine-list">${r.mine.map((m) => `<li><strong>${c.esc(fmtDT(c, m.start))} – ${c.esc(hm(m.end))}</strong> · ${c.esc(L.st[m.status])}${m.note ? ` · 💬 ${c.esc(m.note)}` : ""}</li>`).join("")}</ul>` : ""}
      <h3>${c.esc(L.roomBusy)}</h3>
      ${busy.length ? `<ul class="cine-list">${busy.map((b) => `<li><strong>${c.esc(fmtDT(c, b.start))} – ${c.esc(hm(b.end))}</strong> · ${c.esc(b.label)}</li>`).join("")}</ul>` : `<p class="card-meta">${c.esc(L.roomNone)}</p>`}`;
    c.$("#crForm").onsubmit = async (e) => {
      e.preventDefault();
      const day = c.$("#cr_day").value, a = c.$("#cr_from").value, z = c.$("#cr_to").value, name = c.$("#cr_name").value.trim();
      if (!day || !a || !z || !name) { c.toast(c.t("form.needName")); return; }
      const start = new Date(`${day}T${a}`), end = new Date(`${day}T${z}`);
      if (end <= start) end.setDate(end.getDate() + 1); // fin après minuit
      if (c.sensitiveOk && !c.sensitiveOk(name, c.$("#cr_reason").value)) return;
      try { await Store.cinemaRoomRequest({ start: start.toISOString(), end: end.toISOString(), name, reason: c.$("#cr_reason").value.trim(), people: c.$("#cr_people").value }); c.toast(L.requested); renderRoom(c, box); }
      catch (err) { c.toast(errTxt(c, err)); }
    };
  }

  /* ================= Organiser : réservations, propositions, votes, salle ================= */
  async function adminHTML(c) {
    const L = T(c);
    if (!Store.remote) return "";
    const [sugg, polls, room] = await Promise.all([Store.cinemaAdminSuggestions().catch(() => []), Store.cinemaPolls().catch(() => []), Store.cinemaAdminRoom().catch(() => [])]);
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
      <section class="panel"><h2>${c.esc(L.aRoom)}</h2>
        ${room.length ? room.map((r) => `<div class="admin-row"><span class="em">${r.status === "approved" ? "✅" : r.status === "rejected" ? "✗" : "⏳"}</span>
          <div><h3>${c.esc(fmtDT(c, r.starts_at))} – ${c.esc(hm(r.ends_at))} · ${c.esc(r.name)} (${r.people})</h3><div class="meta">${c.esc(r.reason || "")}${r.admin_note ? ` · 💬 ${c.esc(r.admin_note)}` : ""}</div></div>
          <div class="admin-actions">${r.status === "pending" ? `<input class="cine-note" data-rnote="${c.esc(r.id)}" maxlength="200" placeholder="${c.esc(L.aNotePh)}"><button class="btn btn-sm btn-primary" data-rset="${c.esc(r.id)}" data-st="approved">${c.esc(L.aAccept)}</button><button class="btn btn-sm" data-rset="${c.esc(r.id)}" data-st="rejected">${c.esc(L.aRefuse)}</button>` : c.esc(L.st[r.status])}</div></div>`).join("") : `<p class="card-meta">${c.esc(L.aRoomNone)}</p>`}
      </section></div>`;
  }
  // « programmer » une proposition : renvoyé au formulaire de séance (cinema.js)
  function bindAdmin(c, root, again, onSchedule) {
    const L = T(c);
    let extra = [];
    const drawExtra = () => { const ul = c.$("#ap_extra"); if (ul) ul.innerHTML = extra.map((x, i) => `<li>🎬 ${c.esc(x.title)}${x.year ? ` (${x.year})` : ""} <button type="button" class="btn btn-sm btn-danger" data-exdel="${i}">✕</button></li>`).join(""); };
    root.addEventListener("click", async (e) => {
      const t = e.target;
      const sp = t.closest("[data-sprog]"), ss = t.closest("[data-sset]"), pc = t.closest("[data-pclose]"), pd = t.closest("[data-pdel]"), rs = t.closest("[data-rset]"), go = t.closest("#apGo"), ar = t.closest("[data-apadd]"), ex = t.closest("[data-exdel]");
      try {
        if (sp) { const s = (await Store.cinemaAdminSuggestions()).find((x) => x.id === sp.dataset.sprog); if (s) onSchedule(s); }
        else if (ss) { await Store.cinemaSetSuggestion(ss.dataset.sset, ss.dataset.st); again(); }
        else if (pc) { await Store.cinemaClosePoll(pc.dataset.pclose); again(); }
        else if (pd) { if (confirm(L.aPollDelConfirm)) { await Store.cinemaDeletePoll(pd.dataset.pdel); again(); } }
        else if (rs) { const note = (root.querySelector(`[data-rnote="${rs.dataset.rset}"]`) || {}).value || ""; await Store.cinemaSetRoom(rs.dataset.rset, rs.dataset.st, note); again(); }
        else if (go) {
          const q = c.$("#ap_q").value.trim(), box = c.$("#ap_res"); if (q.length < 2) return;
          const r = await LEONE_TMDB.search(q, fr(c) ? "fr-FR" : "en-US");
          box.innerHTML = r.map((x) => `<button type="button" class="cf-res" data-apadd="${x.type}:${x.id}">${x.poster ? `<img src="${c.esc(x.poster)}" alt="">` : `<span class="cf-res-noimg">🎬</span>`}<span><strong>${c.esc(x.title)}</strong> ${x.year ? `<small>(${x.year})</small>` : ""}</span></button>`).join("") || `<p class="card-meta">${c.esc(T(c).none)}</p>`;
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

  window.LEONE_CINECOM = { T, errTxt, bookHTML, bindBooking, renderPropose, renderVotes, renderRoom, adminHTML, bindAdmin };
})();
