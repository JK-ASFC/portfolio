/* Organiser : 🧠 Quiz (préparation + télécommande du direct) et 🥊 Tournois. Ouvert aux maîtres du jeu. */
(function () {
  "use strict";
  const TX = {
    fr: {
      qT: "🧠 Quiz du vendredi", qLead: "Prépare tes questions, puis lance le quiz le jour J : les voisins répondent sur leur téléphone, l'écran TV affiche les questions et le classement en direct. Réponse rapide = plus de points.",
      qNew: "＋ Nouveau quiz", qTitle: "Titre", qTitlePh: "ex. Quiz du vendredi · spécial Noël", qSec: "Secondes par question", qQuestions: "Questions",
      qQ: "Question", qOpt: "Réponse {l}", qRight: "bonne réponse", qAdd: "＋ Question", qDel: "Supprimer", qSave: "Enregistrer", qSaved: "Quiz enregistré ✓",
      qNeed: "Il faut un titre et, pour chaque question, un texte et au moins 2 réponses.", qList: "Mes quiz", qNone: "Aucun quiz.", qEdit: "Modifier", qDelConfirm: "Supprimer ce quiz ?",
      st: { draft: "Brouillon", live: "🔴 En direct", done: "Terminé" }, qN: "{n} questions · {s} s",
      qStart: "▶️ Lancer le quiz", qStartConfirm: "Lancer le quiz maintenant ? Les réponses d'une partie précédente seront effacées.",
      qReveal: "👁️ Montrer la réponse", qNext: "⏭️ Question suivante", qLast: "🏁 Terminer", qReset: "↺ Remettre à zéro", qTv: "📺 Ouvrir l'écran TV",
      qLive: "En direct : question {i} / {n} · {a} réponse(s) · {p} joueur(s)", qPhase: { question: "⏱️ chrono en cours", reveal: "✅ réponse affichée", lobby: "", done: "terminé" },
      qTeams: "👥 Équipes (facultatif)", qTeamsPh: "ex. Étage 1, Étage 2, Étage 3", qTeamsHint: "Sépare les noms par des virgules (8 max). Chaque joueur choisit son équipe à sa première réponse ; classement des équipes à la moyenne par joueur.",
      qYt: "🎵 Blind-test : lien YouTube (facultatif)", qYtPh: "https://youtu.be/…", qYtT: "début (s)", qYtBad: "Lien YouTube non reconnu à la question {i}.",
      dT: "📆 Défi de la semaine", dLead: "Une question par semaine (lundi → dimanche). Les joueurs répondent quand ils veulent ; la bonne réponse et les points sont donnés le lundi suivant.",
      dWeek: "Semaine du lundi", dQ: "Question", dQen: "Question en anglais (facultatif)", dPts: "Points", dSave: "Enregistrer le défi", dSaved: "Défi enregistré ✓", dNeed: "Il faut une question et au moins 2 réponses avec la bonne cochée.",
      dDel: "Supprimer", dDelConfirm: "Supprimer ce défi et ses réponses ?", dNone: "Aucun défi programmé.", dTaken: "Il y a déjà un défi cette semaine-là.",
      tvT: "📺 Mode soirée (écran TV)", tvLead: "Affiche en grand sur l'écran TV, pendant la durée choisie, le classement des pronos d'une ligue (pendant l'émission) ou le podium. Le quiz en direct passe toujours en priorité.",
      tvBets: "🎯 Classement des pronos", tvPod: "🥇 Podium de l'année", tvPodM: "🥇 Podium du mois", tvOff: "⏹️ Arrêter", tvHours: "Pendant (heures)", tvOn: "📺 En cours sur la TV : {x} jusqu'à {h}", tvSaved: "Écran TV mis à jour ✓", tvNone: "Rien de spécial sur la TV.",
      tT: "🥊 Tournois", tLead: "Baby-foot, ping-pong, Mario Kart, belote… Ouvre les inscriptions, ajoute aussi des joueurs à la main, puis tire au sort le tableau. Les joueurs saisissent leurs scores depuis leur téléphone (toi aussi, tu peux corriger).",
      tNew: "＋ Nouveau tournoi", tTitle: "Nom du tournoi", tTitlePh: "ex. Tournoi de baby-foot", tGame: "Jeu", tGamePh: "ex. Baby-foot 2 contre 2", tEmoji: "Emoji", tMax: "Joueurs max.",
      tCreate: "Créer (inscriptions ouvertes)", tCreated: "Tournoi créé ✓", tGuest: "Ajouter un joueur (nom ou pseudo)", tAdd: "Ajouter", tRemove: "Retirer",
      tStart: "🎲 Tirer au sort et lancer", tStartConfirm: "Lancer le tournoi ? Les inscriptions seront fermées et le tableau tiré au sort.", tDel: "Supprimer", tDelConfirm: "Supprimer ce tournoi ?",
      tFew: "Il faut au moins 2 joueurs.", tNone: "Aucun tournoi."
    },
    en: {
      qT: "🧠 Friday quiz", qLead: "Prepare your questions, then start the quiz on the day: neighbours answer on their phones, the TV screen shows the questions and the live leaderboard. Faster answer = more points.",
      qNew: "＋ New quiz", qTitle: "Title", qTitlePh: "e.g. Friday quiz · Christmas special", qSec: "Seconds per question", qQuestions: "Questions",
      qQ: "Question", qOpt: "Answer {l}", qRight: "right answer", qAdd: "＋ Question", qDel: "Delete", qSave: "Save", qSaved: "Quiz saved ✓",
      qNeed: "A title is needed and, for each question, a text and at least 2 answers.", qList: "My quizzes", qNone: "No quiz.", qEdit: "Edit", qDelConfirm: "Delete this quiz?",
      st: { draft: "Draft", live: "🔴 Live", done: "Finished" }, qN: "{n} questions · {s} s",
      qStart: "▶️ Start the quiz", qStartConfirm: "Start the quiz now? Answers from a previous game will be erased.",
      qReveal: "👁️ Show the answer", qNext: "⏭️ Next question", qLast: "🏁 Finish", qReset: "↺ Reset", qTv: "📺 Open the TV screen",
      qLive: "Live: question {i} / {n} · {a} answer(s) · {p} player(s)", qPhase: { question: "⏱️ timer running", reveal: "✅ answer shown", lobby: "", done: "finished" },
      qTeams: "👥 Teams (optional)", qTeamsPh: "e.g. Floor 1, Floor 2, Floor 3", qTeamsHint: "Separate names with commas (8 max). Each player picks a team with their first answer; teams are ranked by average per player.",
      qYt: "🎵 Blind test: YouTube link (optional)", qYtPh: "https://youtu.be/…", qYtT: "start (s)", qYtBad: "YouTube link not recognised in question {i}.",
      dT: "📆 Weekly challenge", dLead: "One question per week (Monday → Sunday). Players answer whenever they like; the answer and points are given the following Monday.",
      dWeek: "Week starting Monday", dQ: "Question", dQen: "Question in English (optional)", dPts: "Points", dSave: "Save the challenge", dSaved: "Challenge saved ✓", dNeed: "A question and at least 2 answers with the right one ticked are needed.",
      dDel: "Delete", dDelConfirm: "Delete this challenge and its answers?", dNone: "No challenge scheduled.", dTaken: "There is already a challenge that week.",
      tvT: "📺 Party mode (TV screen)", tvLead: "Shows on the TV, for the chosen time, a league's prediction ranking (during the show) or the podium. A live quiz always comes first.",
      tvBets: "🎯 Prediction ranking", tvPod: "🥇 Yearly podium", tvPodM: "🥇 Monthly podium", tvOff: "⏹️ Stop", tvHours: "For (hours)", tvOn: "📺 Now on the TV: {x} until {h}", tvSaved: "TV screen updated ✓", tvNone: "Nothing special on the TV.",
      tT: "🥊 Tournaments", tLead: "Table football, ping-pong, Mario Kart, cards… Open sign-up, add players by hand too, then draw the bracket. Players enter their scores from their phones (you can correct them).",
      tNew: "＋ New tournament", tTitle: "Tournament name", tTitlePh: "e.g. Table football tournament", tGame: "Game", tGamePh: "e.g. Table football 2 vs 2", tEmoji: "Emoji", tMax: "Max players",
      tCreate: "Create (sign-up open)", tCreated: "Tournament created ✓", tGuest: "Add a player (name or nickname)", tAdd: "Add", tRemove: "Remove",
      tStart: "🎲 Draw and start", tStartConfirm: "Start the tournament? Sign-up will close and the bracket will be drawn.", tDel: "Delete", tDelConfirm: "Delete this tournament?",
      tFew: "At least 2 players are needed.", tNone: "No tournament."
    }
  };
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const T = (c) => (isFr(c) ? TX.fr : TX.en);
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  const LET = ["A", "B", "C", "D"];
  let editing = null, liveTimer = 0;

  /* ---------- Quiz ---------- */
  const ytId = (s) => (window.LEONE_CINE ? LEONE_CINE.ytId(s) : (/^[A-Za-z0-9_-]{11}$/.test(s) ? s : ""));
  const nextMonday = () => { const d = new Date(); d.setHours(12, 0, 0, 0); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return d; };
  const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  function qRow(c, L, q, i) {
    q = q || { q: "", opts: ["", "", "", ""], a: 0 };
    const opts = [0, 1, 2, 3].map((k) => q.opts[k] || "");
    return `<fieldset class="qz-q" data-qi="${i}"><legend>${c.esc(L.qQ)} ${i + 1}</legend>
      <input class="qz-text" maxlength="200" value="${c.esc(q.q)}" aria-label="${c.esc(L.qQ)} ${i + 1}">
      <div class="qz-opts">${opts.map((o, k) => `<label class="qz-opt"><input type="radio" name="qa${i}" value="${k}" ${q.a === k ? "checked" : ""} aria-label="${c.esc(L.qRight)} ${LET[k]}"><b>${LET[k]}</b><input class="qz-o" maxlength="80" value="${c.esc(o)}" placeholder="${c.esc(fill(L.qOpt, { l: LET[k] }))}"></label>`).join("")}</div>
      <div class="qz-yt"><label>${c.esc(L.qYt)}<input class="qz-ytu" maxlength="200" placeholder="${c.esc(L.qYtPh)}" value="${q.yt ? "https://youtu.be/" + c.esc(q.yt) : ""}"></label><label>${c.esc(L.qYtT)}<input class="qz-ytt" type="number" min="0" max="3600" value="${q.t || 0}"></label></div>
      <button type="button" class="linkish" data-qdel>${c.esc(L.qDel)}</button></fieldset>`;
  }
  async function renderQuiz(c, tabs) {
    const root = c.$("#adminRoot"), L = T(c);
    clearInterval(liveTimer);
    const list = await Store.quizAdminList().catch(() => []);
    const live = list.find((z) => z.status === "live");
    const e = editing;
    root.innerHTML = `${tabs}
      <section class="panel"><h2>${c.esc(L.qT)}</h2><p class="card-meta">${c.esc(L.qLead)}</p>
        ${live ? `<div class="qz-live" id="qzLive"><h3>🔴 ${c.esc(live.title)}</h3><p id="qzLiveTxt">…</p>
          <div class="btn-row"><button class="btn" data-qc="reveal" data-id="${live.id}">${c.esc(L.qReveal)}</button><button class="btn btn-primary" data-qc="next" data-id="${live.id}">${c.esc(live.current + 1 >= live.questions.length ? L.qLast : L.qNext)}</button>
            <a class="btn" href="tv.html" target="_blank" rel="noopener">${c.esc(L.qTv)}</a></div></div>` : ""}
        <form class="form qz-form" id="qzForm" novalidate>
          <h3>${c.esc(e && e.id ? L.qEdit : L.qNew)}</h3>
          <div class="row"><div class="field"><label for="qz_t">${c.esc(L.qTitle)}</label><input id="qz_t" maxlength="80" placeholder="${c.esc(L.qTitlePh)}" value="${c.esc(e ? e.title : "")}"></div>
            <div class="field"><label for="qz_s">${c.esc(L.qSec)}</label><input id="qz_s" type="number" min="5" max="120" value="${e ? e.per_q : 20}"></div></div>
          <div class="field"><label for="qz_tm">${c.esc(L.qTeams)}</label><input id="qz_tm" maxlength="250" placeholder="${c.esc(L.qTeamsPh)}" value="${c.esc(e && e.teams ? e.teams.join(", ") : "")}"><small>${c.esc(L.qTeamsHint)}</small></div>
          <div id="qzQs">${(e ? e.questions : [null]).map((q, i) => qRow(c, L, q, i)).join("")}</div>
          <div class="btn-row"><button type="button" class="btn btn-sm" id="qzAdd">${c.esc(L.qAdd)}</button><button class="btn btn-primary" type="submit">${c.esc(L.qSave)}</button>${e ? `<button type="button" class="btn" id="qzCancel">✕</button>` : ""}</div>
        </form>
        <h3>${c.esc(L.qList)}</h3>
        ${list.length ? `<ul class="ann-list">${list.map((z) => `<li class="ann-row"><div><div class="ann-title">${c.esc(z.title)}</div><div class="ann-sub"><span class="tag">${c.esc(L.st[z.status])}</span> ${c.esc(fill(L.qN, { n: z.questions.length, s: z.per_q }))}</div></div>
          <div class="admin-actions">${z.status !== "live" ? `<button class="btn btn-sm btn-primary" data-qc="start" data-id="${z.id}">${c.esc(L.qStart)}</button>` : ""}
            <button class="btn btn-sm" data-qedit="${z.id}">${c.esc(L.qEdit)}</button>
            ${z.status !== "draft" ? `<button class="btn btn-sm" data-qc="reset" data-id="${z.id}">${c.esc(L.qReset)}</button>` : ""}
            <button class="btn btn-sm btn-danger" data-qdelz="${z.id}">${c.esc(L.qDel)}</button></div></li>`).join("")}</ul>` : `<p class="card-meta">${c.esc(L.qNone)}</p>`}
      </section>
      <section class="panel" id="dfPanel"></section>
      <section class="panel" id="tvPanel"></section>`;
    renderDefiAdmin(c, L);
    renderTvAdmin(c, L);
    const again = () => renderQuiz(c, tabs);
    const qs = c.$("#qzQs");
    const renumber = () => qs.querySelectorAll(".qz-q").forEach((f, i) => { f.dataset.qi = i; f.querySelector("legend").textContent = `${L.qQ} ${i + 1}`; f.querySelectorAll("[type=radio]").forEach((r) => { r.name = "qa" + i; }); });
    c.$("#qzAdd").onclick = () => { qs.insertAdjacentHTML("beforeend", qRow(c, L, null, qs.children.length)); renumber(); };
    qs.onclick = (ev) => { const d = ev.target.closest("[data-qdel]"); if (d && qs.children.length > 1) { d.closest(".qz-q").remove(); renumber(); } };
    if (c.$("#qzCancel")) c.$("#qzCancel").onclick = () => { editing = null; again(); };
    c.$("#qzForm").onsubmit = async (ev) => {
      ev.preventDefault();
      const questions = [...qs.querySelectorAll(".qz-q")].map((f) => {
        const raw = [...f.querySelectorAll(".qz-o")].map((x) => x.value.trim());
        const a = Number((f.querySelector("[type=radio]:checked") || {}).value || 0);
        const keep = raw.map((o, k) => ({ o, k })).filter((x) => x.o);
        const yu = f.querySelector(".qz-ytu").value.trim(), yt = yu ? ytId(yu) : "";
        return { q: f.querySelector(".qz-text").value.trim(), opts: keep.map((x) => x.o), a: Math.max(0, keep.findIndex((x) => x.k === a)), ok: keep.some((x) => x.k === a),
          yt, t: Math.max(0, Math.min(3600, Number(f.querySelector(".qz-ytt").value) || 0)), ytBad: Boolean(yu && !yt) };
      });
      const title = c.$("#qz_t").value.trim();
      if (title.length < 2 || questions.some((q) => !q.q || q.opts.length < 2 || !q.ok)) { c.toast(L.qNeed); return; }
      const bad = questions.findIndex((q) => q.ytBad); if (bad >= 0) { c.toast(fill(L.qYtBad, { i: bad + 1 })); return; }
      const teams = c.$("#qz_tm").value.split(",").map((x) => x.trim()).filter(Boolean);
      try { await Store.quizSave({ id: e && e.id, title, per_q: c.$("#qz_s").value, teams, questions: questions.map(({ q, opts, a, yt, t }) => (yt ? { q, opts, a, yt, t } : { q, opts, a })) }); editing = null; c.toast(L.qSaved); again(); }
      catch (err) { c.toast(c.errMsg(err)); }
    };
    root.onclick = async (ev) => {
      const b = ev.target.closest("[data-qc]"), ed = ev.target.closest("[data-qedit]"), dz = ev.target.closest("[data-qdelz]");
      try {
        if (b) {
          if (b.dataset.qc === "start" && !confirm(L.qStartConfirm)) return;
          await Store.quizControl(b.dataset.id, b.dataset.qc); if (b.dataset.qc === "start") Store.pushPoke(true); again();
        } else if (ed) { editing = list.find((z) => z.id === ed.dataset.qedit); again(); window.scrollTo(0, 0); }
        else if (dz && confirm(L.qDelConfirm)) { await Store.quizDelete(dz.dataset.qdelz); again(); }
      } catch (err) { c.toast(c.errMsg(err)); }
    };
    if (live) {
      const tick = async () => {
        const txt = c.$("#qzLiveTxt"); if (!txt) { clearInterval(liveTimer); return; }
        try {
          const d = await Store.quizLive(), z = d.quiz;
          if (!z || z.id !== live.id || z.status !== "live") { clearInterval(liveTimer); return again(); }
          txt.textContent = `${fill(L.qLive, { i: z.current + 1, n: z.n, a: z.answered || 0, p: d.players || 0 })} · ${L.qPhase[z.phase] || ""}${z.phase === "question" ? ` (${Math.ceil(z.remaining_ms / 1000)} s)` : ""}`;
          const nx = root.querySelector('[data-qc="next"]'); if (nx) nx.textContent = z.current + 1 >= z.n ? L.qLast : L.qNext;
        } catch (err) { /* réseau : on réessaie */ }
      };
      tick(); liveTimer = setInterval(tick, 1500);
    }
  }

  /* ---------- 📆 Défi de la semaine ---------- */
  async function renderDefiAdmin(c, L) {
    const box = c.$("#dfPanel"); if (!box) return;
    const list = await Store.challengeAdminList().catch(() => []);
    const mon = nextMonday(), taken = new Set(list.map((x) => x.week_start));
    while (taken.has(isoDay(mon))) mon.setDate(mon.getDate() + 7);
    box.innerHTML = `<h2>${c.esc(L.dT)}</h2><p class="card-meta">${c.esc(L.dLead)}</p>
      <form class="form" id="dfForm" novalidate>
        <div class="row"><div class="field"><label for="df_w">${c.esc(L.dWeek)}</label><input id="df_w" type="date" step="7" value="${isoDay(mon)}"></div>
          <div class="field"><label for="df_p">${c.esc(L.dPts)}</label><input id="df_p" type="number" min="1" max="50" value="10"></div></div>
        <div class="field"><label for="df_q">${c.esc(L.dQ)}</label><input id="df_q" maxlength="200"></div>
        <div class="field"><label for="df_qe">${c.esc(L.dQen)}</label><input id="df_qe" maxlength="200"></div>
        <div class="qz-opts">${[0, 1, 2, 3].map((k) => `<label class="qz-opt"><input type="radio" name="dfa" value="${k}" ${k === 0 ? "checked" : ""} aria-label="${c.esc(L.qRight)} ${LET[k]}"><b>${LET[k]}</b><input class="df-o" maxlength="80" placeholder="${c.esc(fill(L.qOpt, { l: LET[k] }))}"></label>`).join("")}</div>
        <button class="btn btn-primary" type="submit">${c.esc(L.dSave)}</button>
      </form>
      ${list.length ? `<ul class="ann-list">${list.map((x) => `<li class="ann-row"><div><div class="ann-title">${c.esc(x.question)}</div>
        <div class="ann-sub">${c.esc(new Date(x.week_start + "T12:00:00").toLocaleDateString(c.locale(), { day: "numeric", month: "long" }))} · ✅ ${c.esc(LET[x.answer])}. ${c.esc(x.options[x.answer] || "")} · ${x.points} pts</div></div>
        <div class="admin-actions"><button class="btn btn-sm btn-danger" data-dfdel="${x.id}">${c.esc(L.dDel)}</button></div></li>`).join("")}</ul>` : `<p class="card-meta">${c.esc(L.dNone)}</p>`}`;
    c.$("#dfForm").onsubmit = async (ev) => {
      ev.preventDefault();
      const raw = [...box.querySelectorAll(".df-o")].map((x) => x.value.trim()), a = Number((box.querySelector("[name=dfa]:checked") || {}).value || 0);
      const keep = raw.map((o, k) => ({ o, k })).filter((x) => x.o);
      const q = c.$("#df_q").value.trim();
      if (q.length < 3 || keep.length < 2 || !keep.some((x) => x.k === a)) { c.toast(L.dNeed); return; }
      const d = new Date(c.$("#df_w").value + "T12:00:00"); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      if (taken.has(isoDay(d))) { c.toast(L.dTaken); return; }
      try { await Store.challengeSave({ week_start: isoDay(d), question: q, question_en: c.$("#df_qe").value.trim(), options: keep.map((x) => x.o), answer: keep.findIndex((x) => x.k === a), points: Number(c.$("#df_p").value) || 10 }); c.toast(L.dSaved); renderDefiAdmin(c, L); }
      catch (err) { c.toast(c.errMsg(err)); }
    };
    box.onclick = async (ev) => { const d = ev.target.closest("[data-dfdel]"); if (d && confirm(L.dDelConfirm)) { try { await Store.challengeDelete(d.dataset.dfdel); renderDefiAdmin(c, L); } catch (err) { c.toast(c.errMsg(err)); } } };
  }

  /* ---------- 📺 Mode soirée (écran TV) ---------- */
  async function renderTvAdmin(c, L) {
    const box = c.$("#tvPanel"); if (!box) return;
    const [cur, set] = await Promise.all([Store.tvLive().catch(() => ({})), Store.betsSettings().catch(() => ({}))]);
    const leagues = [["lg", "🐺 Loup Garou"], ["leone", "🎯 LEONE"], ...((set && set.leagues) || []).map((x) => [x.id, `${x.emoji || "🎯"} ${x.name || x.id}`])];
    const on = cur.mode && cur.until && new Date(cur.until) > new Date();
    const what = !on ? "" : cur.mode === "bets" ? `${L.tvBets} (${(leagues.find((x) => x[0] === cur.league) || [0, cur.league])[1]})` : cur.mode === "podium" ? L.tvPod : cur.mode === "podium_month" ? L.tvPodM : (LEONE_BETS.TV_MODES.find((x) => x[0] === cur.mode) || [0, "", ""])[isFr(c) ? 1 : 2];
    box.innerHTML = `<h2>${c.esc(L.tvT)}</h2><p class="card-meta">${c.esc(L.tvLead)}</p>
      <p class="${on ? "app-ok" : "card-meta"}">${c.esc(on ? fill(L.tvOn, { x: what, h: new Date(cur.until).toLocaleTimeString(c.locale(), { hour: "2-digit", minute: "2-digit" }) }) : L.tvNone)}</p>
      <div class="row"><div class="field"><label for="tv_lg">🎯</label><select id="tv_lg">${leagues.map(([id, n]) => `<option value="${c.esc(id)}" ${cur.league === id ? "selected" : ""}>${c.esc(n)}</option>`).join("")}</select></div>
        <div class="field"><label for="tv_h">${c.esc(L.tvHours)}</label><input id="tv_h" type="number" min="1" max="12" value="3"></div></div>
      <div class="btn-row"><button class="btn btn-primary" data-tvm="bets">${c.esc(L.tvBets)}</button>${LEONE_BETS.TV_MODES.slice(1).map(([k, fr, en]) => `<button class="btn" data-tvm="${k}">${c.esc(isFr(c) ? fr : en)}</button>`).join("")}<button class="btn" data-tvm="podium">${c.esc(L.tvPod)}</button><button class="btn" data-tvm="podium_month">${c.esc(L.tvPodM)}</button>
        ${on ? `<button class="btn btn-danger" data-tvm="">${c.esc(L.tvOff)}</button>` : ""}<a class="btn" href="tv.html" target="_blank" rel="noopener">${c.esc(L.qTv)}</a></div>`;
    box.onclick = async (ev) => {
      const b = ev.target.closest("[data-tvm]"); if (!b) return;
      try { await Store.tvLiveSet({ mode: b.dataset.tvm, league: c.$("#tv_lg").value, hours: c.$("#tv_h").value }); c.toast(L.tvSaved); renderTvAdmin(c, L); } catch (err) { c.toast(c.errMsg(err)); }
    };
  }

  /* ---------- Tournois ---------- */
  async function renderTourn(c, tabs) {
    const root = c.$("#adminRoot"), L = T(c), G = window.LEONE_GAMES, GL = G.T(c);
    const list = await Store.tournAdminList().catch(() => []);
    root.innerHTML = `${tabs}
      <section class="panel"><h2>${c.esc(L.tT)}</h2><p class="card-meta">${c.esc(L.tLead)}</p>
        <details class="fieldset" ${list.length ? "" : "open"}><summary>${c.esc(L.tNew)}</summary>
          <form class="form" id="tnForm" novalidate><div class="row"><div class="field"><label for="tn_e">${c.esc(L.tEmoji)}</label><input id="tn_e" maxlength="4" value="🏆"></div>
            <div class="field"><label for="tn_t">${c.esc(L.tTitle)}</label><input id="tn_t" maxlength="80" placeholder="${c.esc(L.tTitlePh)}"></div></div>
            <div class="row"><div class="field"><label for="tn_g">${c.esc(L.tGame)}</label><input id="tn_g" maxlength="60" placeholder="${c.esc(L.tGamePh)}"></div>
            <div class="field"><label for="tn_m">${c.esc(L.tMax)}</label><input id="tn_m" type="number" min="2" max="64" value="16"></div></div>
            <button class="btn btn-primary" type="submit">${c.esc(L.tCreate)}</button></form></details>
      </section>
      ${list.length ? list.map((t) => {
        const players = (t.tournament_players || []).map((p) => ({ id: p.id, pseudo: p.pseudo, me: false }));
        return `<section class="panel gm-tourn"><h2>${c.esc(t.emoji)} ${c.esc(t.title)} <span class="tag">${c.esc(t.status)}</span></h2>
          ${t.status === "signup" ? `<p class="gm-plist">${players.map((p) => `<span class="chip">${c.esc(p.pseudo)} <button type="button" class="linkish" data-tprm="${p.id}" aria-label="${c.esc(L.tRemove)}">✕</button></span>`).join("") || "—"}</p>
            <form class="rg-open tn-guest" data-tid="${t.id}"><input maxlength="30" placeholder="${c.esc(L.tGuest)}" aria-label="${c.esc(L.tGuest)}"><button class="btn btn-sm" type="submit">${c.esc(L.tAdd)}</button></form>
            <div class="btn-row"><button class="btn btn-primary" data-tstart="${t.id}" data-n="${players.length}">${c.esc(L.tStart)}</button><button class="btn btn-danger btn-sm" data-tdel="${t.id}">${c.esc(L.tDel)}</button></div>`
          : `${G.bracketHTML(c, GL, { ...t, players }, true)}<div class="btn-row"><button class="btn btn-danger btn-sm" data-tdel="${t.id}">${c.esc(L.tDel)}</button></div>`}
        </section>`;
      }).join("") : `<p class="card-meta">${c.esc(L.tNone)}</p>`}`;
    const again = () => renderTourn(c, tabs);
    c.$("#tnForm").onsubmit = async (ev) => {
      ev.preventDefault();
      const title = c.$("#tn_t").value.trim(); if (title.length < 2) { c.$("#tn_t").focus(); return; }
      try { await Store.tournSave({ title, game: c.$("#tn_g").value, emoji: c.$("#tn_e").value, max: c.$("#tn_m").value }); c.toast(L.tCreated); Store.pushPoke(true); again(); } catch (err) { c.toast(c.errMsg(err)); }
    };
    root.querySelectorAll(".tn-guest").forEach((f) => { f.onsubmit = async (ev) => {
      ev.preventDefault(); const v = f.querySelector("input").value.trim(); if (!v) return;
      if (c.sensitiveOk && !c.sensitiveOk(v)) return;
      try { await Store.tournAddGuest(f.dataset.tid, v); again(); } catch (err) { c.toast(c.errMsg(err)); }
    }; });
    root.onclick = async (ev) => {
      const st = ev.target.closest("[data-tstart]"), del = ev.target.closest("[data-tdel]"), rm = ev.target.closest("[data-tprm]");
      try {
        if (st) { if (Number(st.dataset.n) < 2) return c.toast(L.tFew); if (!confirm(L.tStartConfirm)) return; await Store.tournStart(st.dataset.tstart); Store.pushPoke(true); again(); }
        else if (del && confirm(L.tDelConfirm)) { await Store.tournDelete(del.dataset.tdel); again(); }
        else if (rm) { await Store.tournRemovePlayer(rm.dataset.tprm); again(); }
      } catch (err) { c.toast(G.errTxt(c, err)); }
    };
    if (!root._tnScore) { root._tnScore = true; G.bindScores(c, GL, root, () => { if (location.hash.startsWith("#/admin/tournois")) renderTourn(c, tabs); }, true); }
  }

  window.LEONE_GAMES_ADMIN = { renderQuiz, renderTourn };
})();
