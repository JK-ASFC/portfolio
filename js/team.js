/* Organiser → 👥 Équipe : le propriétaire crée des comptes délégués (identifiant + mot de passe). */
(function () {
  "use strict";
  const TX = {
    fr: {
      title: "👥 Équipe",
      lead: "Donne un accès à Organiser à quelqu'un de confiance : choisis un identifiant et un mot de passe, puis transmets-les-lui (de vive voix ou en message privé). Il se connecte dans Organiser avec ces identifiants.",
      ownerOnly: "Seul le propriétaire du site peut gérer l'équipe.",
      online: "Disponible quand le site est connecté à sa base partagée.",
      newT: "➕ Nouveau compte",
      login: "Identifiant", loginHint: "ex. julie.admin (lettres, chiffres, point, tiret). Un email marche aussi.",
      pw: "Mot de passe", pwHint: "8 caractères minimum. Évite le mot de passe d'un autre site.",
      gen: "🎲 Générer", show: "👁️ Afficher",
      role: "Rôle",
      roleAdmin: "🛡️ Admin délégué", roleAdminHint: "Tout Organiser (événements, cinéma, sondages, pot…), sauf l'onglet Équipe.",
      roleGames: "🎮 Maître du jeu", roleGamesHint: "Seulement Paris & pronos (ligues Loup Garou et LEONE).",
      create: "Créer le compte",
      created: "Compte créé ✓",
      share: "À transmettre : identifiant « {l} », mot de passe « {p} ». Il ne sera plus affiché ensuite.",
      copy: "📋 Copier", copied: "Copié ✓",
      list: "Membres", none: "Aucun compte délégué pour l'instant.",
      owner: "👑 Propriétaire", lastSeen: "dernière connexion {x}", never: "jamais connecté",
      changePw: "🔑 Nouveau mot de passe", newPwAsk: "Nouveau mot de passe (8 caractères minimum) :", pwDone: "Mot de passe changé ✓",
      setRole: "Changer de rôle", roleDone: "Rôle changé ✓",
      remove: "🗑️ Retirer", removeConfirm: "Retirer l'accès de « {l} » ? Son compte sera supprimé.", removed: "Accès retiré ✓",
      logT: "📜 Journal des actions", logLead: "Qui a ajouté, modifié ou supprimé quoi dans Organiser, ces 180 derniers jours.", logNone: "Rien pour l'instant.", logMore: "Voir plus",
      ops: { insert: "➕ ajout", update: "✏️ modif.", delete: "🗑️ suppr." },
      tbls: { events: "Événement", announcements: "Info", guide_articles: "Mode d'emploi", pot_entries: "Cagnotte", inventory_groups: "Inventaire (groupe)", inventory_items: "Inventaire", polls: "Sondage", settings: "Réglage", cinema_sessions: "Séance ciné", bets: "Prono", quizzes: "Quiz", tournaments: "Tournoi", challenges: "Défi", event_photos: "Photo", admins: "Équipe (admin)", game_masters: "Équipe (maître du jeu)" },
      bkT: "💾 Sauvegarde complète", bkLead: "Télécharge un fichier avec tout le contenu du site (événements, réponses, infos, mode d'emploi, cagnotte, inventaire, sondages, idées, séances, pronos, quiz, tournois, défis). Les clés secrètes et les abonnements aux notifications n'y sont jamais. Garde ce fichier en lieu sûr : il contient les prénoms des réponses.",
      bkDl: "⬇️ Télécharger la sauvegarde", bkDone: "Sauvegarde téléchargée ✓", bkRestT: "Restaurer", bkRestLead: "Remet ce qui manque (par exemple après une suppression par erreur), sans rien écraser ni dupliquer.",
      bkPick: "📂 Choisir un fichier de sauvegarde", bkBad: "Ce fichier n'est pas une sauvegarde LEONE.", bkAsk: "Restaurer la sauvegarde du {d} ? Tape RESTAURER pour confirmer.", bkWord: "RESTAURER", bkRestored: "Restauration terminée : {n} élément(s) remis.",
      errs: { TEAM_LOGIN: "Identifiant invalide : 3 à 40 caractères (lettres, chiffres, point, tiret).", TEAM_PASSWORD: "Mot de passe trop court (8 caractères minimum).", TEAM_TAKEN: "Cet identifiant existe déjà.", FORBIDDEN: "Réservé au propriétaire du site.", DB_OUTDATED: "Relance supabase.sql dans Supabase pour activer l'équipe." }
    },
    en: {
      title: "👥 Team",
      lead: "Give someone you trust access to Organiser: pick a login and a password, then pass them on (in person or by private message). They sign in to Organiser with them.",
      ownerOnly: "Only the site owner can manage the team.",
      online: "Available when the site is connected to its shared database.",
      newT: "➕ New account",
      login: "Login", loginHint: "e.g. julie.admin (letters, digits, dot, dash). An email works too.",
      pw: "Password", pwHint: "At least 8 characters. Don't reuse another site's password.",
      gen: "🎲 Generate", show: "👁️ Show",
      role: "Role",
      roleAdmin: "🛡️ Delegated admin", roleAdminHint: "All of Organiser (events, cinema, polls, pot…), except the Team tab.",
      roleGames: "🎮 Game master", roleGamesHint: "Bets & predictions only (Werewolf and LEONE leagues).",
      create: "Create the account",
      created: "Account created ✓",
      share: "To pass on: login “{l}”, password “{p}”. It won't be shown again.",
      copy: "📋 Copy", copied: "Copied ✓",
      list: "Members", none: "No delegated account yet.",
      owner: "👑 Owner", lastSeen: "last sign-in {x}", never: "never signed in",
      changePw: "🔑 New password", newPwAsk: "New password (at least 8 characters):", pwDone: "Password changed ✓",
      setRole: "Change role", roleDone: "Role changed ✓",
      remove: "🗑️ Remove", removeConfirm: "Remove access for “{l}”? Their account will be deleted.", removed: "Access removed ✓",
      logT: "📜 Activity log", logLead: "Who added, changed or deleted what in Organiser, over the last 180 days.", logNone: "Nothing yet.", logMore: "Show more",
      ops: { insert: "➕ added", update: "✏️ edited", delete: "🗑️ deleted" },
      tbls: { events: "Event", announcements: "News", guide_articles: "Guide", pot_entries: "Kitty", inventory_groups: "Inventory (group)", inventory_items: "Inventory", polls: "Poll", settings: "Setting", cinema_sessions: "Screening", bets: "Prediction", quizzes: "Quiz", tournaments: "Tournament", challenges: "Challenge", event_photos: "Photo", admins: "Team (admin)", game_masters: "Team (game master)" },
      bkT: "💾 Full backup", bkLead: "Download one file with all the site's content (events, replies, news, guide, kitty, inventory, polls, ideas, screenings, predictions, quizzes, tournaments, challenges). Secret keys and notification subscriptions are never included. Keep this file safe: it contains the first names from replies.",
      bkDl: "⬇️ Download the backup", bkDone: "Backup downloaded ✓", bkRestT: "Restore", bkRestLead: "Puts back what's missing (e.g. after a mistaken deletion), without overwriting or duplicating anything.",
      bkPick: "📂 Choose a backup file", bkBad: "This file isn't a LEONE backup.", bkAsk: "Restore the backup from {d}? Type RESTORE to confirm.", bkWord: "RESTORE", bkRestored: "Restore finished: {n} item(s) put back.",
      errs: { TEAM_LOGIN: "Invalid login: 3 to 40 characters (letters, digits, dot, dash).", TEAM_PASSWORD: "Password too short (at least 8 characters).", TEAM_TAKEN: "This login already exists.", FORBIDDEN: "Owner only.", DB_OUTDATED: "Re-run supabase.sql in Supabase to enable the team." }
    }
  };
  const T = (c) => (c.lang() === "fr" || String(c.lang()).startsWith("gcf") ? TX.fr : TX.en);
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  const errTxt = (c, err) => {
    const L = T(c), code = err && err.code;
    if (code && L.errs[code]) return L.errs[code];
    if (/team_|is_owner|admin_log|admin_backup|admin_restore/.test(String(err && err.message))) return L.errs.DB_OUTDATED;
    return c.errMsg(err);
  };
  // mot de passe lisible : 3 mots courts + 2 chiffres (sans caractères ambigus)
  function genPw() {
    const W = ["soleil", "piano", "tigre", "nuage", "citron", "fusee", "olive", "rubis", "cactus", "galet", "kiwi", "orage", "plume", "zebre", "menthe", "comete"];
    const r = (n) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
    return `${W[r(W.length)]}-${W[r(W.length)]}-${W[r(W.length)]}${10 + r(90)}`;
  }

  async function renderAdmin(c, tabs) {
    const root = c.$("#adminRoot"), L = T(c);
    if (!Store.isOwner) { root.innerHTML = `${tabs}<div class="empty">${c.esc(L.ownerOnly)}</div>`; return; }
    if (!Store.remote) { root.innerHTML = `${tabs}<p class="notice">${c.esc(L.online)}</p>`; return; }
    let list = [], loadErr = null;
    try { list = await Store.teamList(); } catch (err) { loadErr = err; }
    const when = (d) => new Date(d).toLocaleString(c.locale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    root.innerHTML = `${tabs}
      <div class="panel team-admin">
        <h2>${c.esc(L.title)}</h2>
        <p class="lead-sm">${c.esc(L.lead)}</p>
        ${loadErr ? `<p class="notice">${c.esc(errTxt(c, loadErr))}</p>` : ""}
        <form class="form team-form" id="tmForm" novalidate autocomplete="off">
          <h3>${c.esc(L.newT)}</h3>
          <div class="field"><label for="tm_login">${c.esc(L.login)}</label>
            <input id="tm_login" name="login" maxlength="60" autocapitalize="off" autocomplete="off" spellcheck="false" required>
            <small class="hint">${c.esc(L.loginHint)}</small></div>
          <div class="field"><label for="tm_pw">${c.esc(L.pw)}</label>
            <div class="rg-open"><input id="tm_pw" name="pw" type="password" minlength="8" maxlength="72" autocomplete="new-password" required>
              <button class="btn btn-sm" type="button" id="tmGen">${c.esc(L.gen)}</button><button class="btn btn-sm" type="button" id="tmShow">${c.esc(L.show)}</button></div>
            <small class="hint">${c.esc(L.pwHint)}</small></div>
          <fieldset class="field team-roles"><legend>${c.esc(L.role)}</legend>
            <label class="team-role"><input type="radio" name="role" value="admin" checked><span><strong>${c.esc(L.roleAdmin)}</strong><small>${c.esc(L.roleAdminHint)}</small></span></label>
            <label class="team-role"><input type="radio" name="role" value="games"><span><strong>${c.esc(L.roleGames)}</strong><small>${c.esc(L.roleGamesHint)}</small></span></label>
          </fieldset>
          <button class="btn btn-primary" type="submit">${c.esc(L.create)}</button>
          <div id="tmShare"></div>
        </form>
        <h3>${c.esc(L.list)}</h3>
        <ul class="team-list">${list.map((m) => `
          <li class="team-member">
            <div><strong>${c.esc(m.login)}</strong> <span class="chip">${c.esc(m.owner ? L.owner : m.role === "admin" ? L.roleAdmin : L.roleGames)}</span>
              <div class="card-meta">${c.esc(m.last_sign_in_at ? fill(L.lastSeen, { x: when(m.last_sign_in_at) }) : L.never)}</div></div>
            ${m.owner ? "" : `<div class="btn-row">
              <button class="btn btn-sm" type="button" data-tpw="${c.esc(m.user_id)}">${c.esc(L.changePw)}</button>
              <button class="btn btn-sm" type="button" data-trole="${c.esc(m.user_id)}" data-to="${m.role === "admin" ? "games" : "admin"}">${c.esc(L.setRole)} → ${c.esc(m.role === "admin" ? L.roleGames : L.roleAdmin)}</button>
              <button class="btn btn-sm btn-danger" type="button" data-tdel="${c.esc(m.user_id)}" data-login="${c.esc(m.login)}">${c.esc(L.remove)}</button></div>`}
          </li>`).join("")}</ul>
        ${list.filter((m) => !m.owner).length ? "" : `<p class="card-meta">${c.esc(L.none)}</p>`}
      </div>
      <div class="panel team-admin">
        <h2>${c.esc(L.logT)}</h2><p class="lead-sm">${c.esc(L.logLead)}</p>
        <div id="tmLog"><p class="card-meta">…</p></div>
      </div>
      <div class="panel team-admin">
        <p>${LEONE_PASSATION.link(c)}</p>
        <h2>${c.esc(L.bkT)}</h2><p class="lead-sm">${c.esc(L.bkLead)}</p>
        <div class="btn-row"><button class="btn btn-primary" type="button" id="bkDl">${c.esc(L.bkDl)}</button></div>
        <h3>${c.esc(L.bkRestT)}</h3><p class="card-meta">${c.esc(L.bkRestLead)}</p>
        <label class="btn btn-sm" for="bkFile">${c.esc(L.bkPick)}</label><input type="file" id="bkFile" accept="application/json,.json" hidden>
      </div>`;
    // journal
    let logN = 50;
    const paintLog = async () => {
      const box = c.$("#tmLog"); if (!box) return;
      let rows = [];
      try { rows = await Store.adminLog(logN + 1); } catch (err) { box.innerHTML = `<p class="notice">${c.esc(errTxt(c, err))}</p>`; return; }
      const more = rows.length > logN; rows = rows.slice(0, logN);
      box.innerHTML = rows.length ? `<ul class="admin-log">${rows.map((r) => `<li><span class="card-meta">${c.esc(when(r.at))}</span> <strong>${c.esc(r.actor || "?")}</strong> ${c.esc(L.ops[r.op] || r.op)} · ${c.esc(L.tbls[r.tbl] || r.tbl)}${r.label ? ` « ${c.esc(r.label)} »` : ""}</li>`).join("")}</ul>
        ${more ? `<button class="btn btn-sm" type="button" id="logMore">${c.esc(L.logMore)}</button>` : ""}` : `<p class="card-meta">${c.esc(L.logNone)}</p>`;
      const m = c.$("#logMore"); if (m) m.onclick = () => { logN += 100; paintLog(); };
    };
    paintLog();
    // sauvegarde / restauration
    c.$("#bkDl").onclick = async (e) => {
      const b = e.currentTarget; b.disabled = true;
      try {
        const data = await Store.adminBackup();
        const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }));
        const a = document.createElement("a"); a.href = url; a.download = `leone-sauvegarde-${new Date().toLocaleDateString("sv-SE")}.json`;
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
        c.toast(L.bkDone);
      } catch (err) { c.toast(errTxt(c, err)); } finally { b.disabled = false; }
    };
    c.$("#bkFile").onchange = async (e) => {
      const file = e.target.files[0]; e.target.value = ""; if (!file) return;
      let data;
      try { data = JSON.parse(await file.text()); } catch (err) { data = null; }
      if (!data || data.app !== "leone") { c.toast(L.bkBad); return; }
      const d = data.at ? new Date(data.at).toLocaleString(c.locale(), { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "?";
      const typed = prompt(fill(L.bkAsk, { d }));
      if (!typed || typed.trim().toUpperCase() !== L.bkWord) return;
      try {
        const r = await Store.adminRestore(data);
        c.toast(fill(L.bkRestored, { n: Object.values(r || {}).reduce((n, x) => n + (Number(x) || 0), 0) }));
        paintLog();
      } catch (err) { c.toast(errTxt(c, err)); }
    };
    const f = c.$("#tmForm");
    c.$("#tmGen").onclick = () => { f.pw.value = genPw(); f.pw.type = "text"; };
    c.$("#tmShow").onclick = () => { f.pw.type = f.pw.type === "password" ? "text" : "password"; };
    f.onsubmit = async (e) => {
      e.preventDefault();
      const login = f.login.value.trim(), pw = f.pw.value, role = f.role.value;
      if (login.length < 3) { c.toast(L.errs.TEAM_LOGIN); f.login.focus(); return; }
      if (pw.length < 8) { c.toast(L.errs.TEAM_PASSWORD); f.pw.focus(); return; }
      const btn = f.querySelector("button[type=submit]"); btn.disabled = true;
      try {
        await Store.teamCreate(login, pw, role);
        c.toast(L.created);
        await renderAdmin(c, tabs);
        const msg = fill(L.share, { l: login.toLowerCase(), p: pw });
        const box = c.$("#tmShare");
        box.innerHTML = `<div class="notice team-share" role="status"><p>✅ ${c.esc(msg)}</p><button class="btn btn-sm" type="button" id="tmCopy">${c.esc(L.copy)}</button></div>`;
        c.$("#tmCopy").onclick = async () => { try { await navigator.clipboard.writeText(msg); c.toast(L.copied); } catch (err) { /* copie impossible : le texte reste affiché */ } };
      } catch (err) { c.toast(errTxt(c, err)); btn.disabled = false; }
    };
    root.querySelector(".team-list").onclick = async (e) => {
      const pwB = e.target.closest("[data-tpw]"), roB = e.target.closest("[data-trole]"), delB = e.target.closest("[data-tdel]");
      try {
        if (pwB) {
          const pw = prompt(L.newPwAsk, genPw()); if (pw == null) return;
          if (pw.length < 8) { c.toast(L.errs.TEAM_PASSWORD); return; }
          await Store.teamSetPassword(pwB.dataset.tpw, pw); c.toast(L.pwDone);
        } else if (roB) {
          await Store.teamSetRole(roB.dataset.trole, roB.dataset.to); c.toast(L.roleDone); renderAdmin(c, tabs);
        } else if (delB) {
          if (!confirm(fill(L.removeConfirm, { l: delB.dataset.login }))) return;
          await Store.teamRemove(delB.dataset.tdel); c.toast(L.removed); renderAdmin(c, tabs);
        }
      } catch (err) { c.toast(errTxt(c, err)); }
    };
  }

  window.LEONE_TEAM = { renderAdmin };
})();
