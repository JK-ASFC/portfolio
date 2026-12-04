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
      errs: { TEAM_LOGIN: "Invalid login: 3 to 40 characters (letters, digits, dot, dash).", TEAM_PASSWORD: "Password too short (at least 8 characters).", TEAM_TAKEN: "This login already exists.", FORBIDDEN: "Owner only.", DB_OUTDATED: "Re-run supabase.sql in Supabase to enable the team." }
    }
  };
  const T = (c) => (c.lang() === "fr" || String(c.lang()).startsWith("gcf") ? TX.fr : TX.en);
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  const errTxt = (c, err) => {
    const L = T(c), code = err && err.code;
    if (code && L.errs[code]) return L.errs[code];
    if (/team_|is_owner/.test(String(err && err.message))) return L.errs.DB_OUTDATED;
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
      </div>`;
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
