/* LEONE — Pronos sur grand écran, partagé par la TV (tv.html) et l'avant-séance / l'entracte du cinéma (cinema.html) :
   🐺 mur des personnages, ☕ entracte (classement, plus belle remontée), 🏅 trophées de fin de saison.
   Scène 1920×1080. Rien de secret : seulement ce que l'organisateur a déjà révélé. */
(function () {
  "use strict";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clip = (s, n) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
  const medal = (r) => ["🥇", "🥈", "🥉"][r - 1] || r;
  const head = (kicker, title, en) => `<p class="bs-kicker">${kicker}</p><h1 class="bs-title">${esc(title)} <span>${esc(en)}</span></h1>`;

  /** Ligue de pronos d'une séance de cinéma : { id, name } ou null (même règle que bets_league_for dans supabase.sql). */
  function leagueOf(title, set) {
    if (/loups?[ -]*garous?/i.test(title || "")) return { id: "lg", name: "🐺 Loup Garou" };
    const x = ((set && set.leagues) || []).find((l) => String(l.name || "").length >= 3 && String(title || "").toLowerCase().includes(l.name.toLowerCase()));
    return x ? { id: x.id, name: `${x.emoji || "🎯"} ${x.name}` } : null;
  }
  /** 🐺 Mur : en jeu d'abord, éliminés ensuite, avec les rôles connus. */
  function wall(set) {
    const all = (set && set.lgPlayers) || [], alive = all.filter((p) => !p.out), out = all.filter((p) => p.out);
    if (!all.length) return "";
    const cols = all.length <= 8 ? 4 : all.length <= 20 ? 5 : 6;
    const card = (p) => `<li class="bs-p ${p.out ? "is-out" : ""}"><span class="bs-face"><b>${esc(String(p.name || "?").slice(0, 1).toUpperCase())}</b>${/^(https:\/\/|data:image\/)/.test(p.photo || "") ? `<img src="${esc(p.photo)}" alt="" referrerpolicy="no-referrer">` : ""}</span>
      <span class="bs-who"><strong>${esc(clip(p.name, 14))}</strong>${(p.roles || []).length ? `<em>${esc(clip(p.roles.join(" · "), 44))}</em>` : p.out ? "" : `<em class="is-unk">Rôle inconnu</em>`}${p.out ? `<small>${esc(clip(p.fate || "🪦 Éliminé·e", 34))}${p.outRound ? " · " + esc(p.outRound) : ""}</small>` : ""}</span></li>`;
    return `<div class="bs ${all.length > 15 ? "is-dense" : ""}">${head(`🐺 LES PERSONNAGES${set.season ? " · " + esc(set.season.toUpperCase()) : ""}`, `${alive.length} en jeu, ${out.length} éliminé${out.length > 1 ? "s" : ""}`, `${alive.length} still in, ${out.length} out`)}
      <ul class="bs-wall" style="--cols:${cols}">${[...alive, ...out].map(card).join("")}</ul></div>`;
  }
  /** ☕ Entracte : classement, points de la soirée et plus belle remontée. */
  function pause(d, name) {
    const list = (d && d.board) || [];
    if (!list.length) return "";
    const best = Math.max(...list.map((p) => p.gain)), up = Math.max(...list.map((p) => p.up));
    const who = (l) => l.slice(0, 3).map((p) => esc(clip(p.pseudo, 16))).join(", ") + (l.length > 3 ? "…" : "");
    const tiles = [
      up > 0 ? ["🚀", "Plus belle remontée", "Biggest climb", who(list.filter((p) => p.up === up)), `+${up} place${up > 1 ? "s" : ""}`] : null,
      best > 0 ? ["🔥", "Meilleure soirée", "Best night", who(list.filter((p) => p.gain === best)), `+${best} points`] : null,
      list.length > 1 && list[0].points > list[1].points ? ["👑", "En tête", "In the lead", who([list[0]]), `${list[0].points - list[1].points} pts d'avance`] : null
    ].filter(Boolean);
    return `<div class="bs">${head("☕ ENTRACTE · INTERMISSION", name, d.revealed ? "Le point sur la soirée" : "Classement")}
      <div class="bs-break ${tiles.length ? "" : "is-solo"}"><ol class="bs-board">${list.slice(0, 8).map((p) => `<li class="r${p.rank}"><span>${medal(p.rank)}</span><strong>${esc(clip(p.pseudo, 18))}</strong><i class="${p.up > 0 ? "is-up" : p.up < 0 ? "is-down" : ""}">${p.up > 0 ? "▲ " + p.up : p.up < 0 ? "▼ " + -p.up : ""}</i><small>${p.gain ? "+" + p.gain : ""}</small><em>${p.points} pts</em></li>`).join("")}</ol>
      ${tiles.length ? `<div class="bs-tiles">${tiles.map((x) => `<div class="bs-tile"><b>${x[0]}</b><div><p>${x[1]} <span>· ${x[2]}</span></p><strong>${x[3]}</strong><em>${x[4]}</em></div></div>`).join("")}</div>` : ""}</div></div>`;
  }
  /** 🏆 Classement des pronos : les dix premiers, sur deux colonnes. */
  function board(d, name) {
    const l = ((d && d.board) || []).slice(0, 10);
    return `<div class="bs">${head("🏆 CLASSEMENT DES PRONOS · LEADERBOARD", name, "")}
      ${l.length ? `<ol class="bs-board is-top" style="--rows:${Math.max(5, Math.ceil(l.length / 2))}">${l.map((p) => `<li class="r${p.rank}"><span>${medal(p.rank)}</span><strong>${esc(clip(p.pseudo, 18))}</strong><small>${p.good || 0} ✓</small><em>${p.points} pts</em></li>`).join("")}</ol>`
        : `<p class="bs-none">${d && d.private ? "🔒 Partie privée" : "Pas encore de points… à vos pronos !"}</p>`}</div>`;
  }
  // trophées : [emoji, nom FR, nom EN, détail FR, détail EN]
  const TROPHIES = {
    flair: (x) => ["🐕", "Meilleur flair", "Best instinct", `${x.good} bonnes réponses sur ${x.played}`, `${x.good} right out of ${x.played}`],
    big: (x) => ["💎", "Plus gros pari", "Boldest bet", `« ${x.choice} » : ${x.right} sur ${x.total} l'avaient vu venir (${x.title})`, `“${x.choice}”: ${x.right} of ${x.total} saw it coming (${x.title})`],
    worst: (x) => ["🙈", "Pire intuition", "Worst hunch", `« ${x.choice} », alors que ${x.right} sur ${x.total} avaient trouvé (${x.title})`, `“${x.choice}”, when ${x.right} of ${x.total} got it right (${x.title})`],
    early: (x) => ["🔮", "Voyante de la résidence", "House seer", `+${x.n} points d'anticipation`, `+${x.n} early-call points`],
    streak: (x) => ["🔥", "Plus longue série", "Longest streak", `${x.n} bonnes réponses d'affilée`, `${x.n} right answers in a row`]
  };
  const trophyList = (d, fr = true) => ((d && d.list) || []).filter((x) => TROPHIES[x.k]).map((x) => { const y = TROPHIES[x.k](x); return { emoji: y[0], name: fr ? y[1] : y[2], en: y[2], pseudo: x.pseudo, detail: fr ? y[3] : y[4] }; });
  function trophies(d, name) {
    const l = trophyList(d);
    return l.length ? `<div class="bs">${head("🏅 TROPHÉES DE LA SAISON · SEASON AWARDS", name, "")}
      <ul class="bs-tro">${l.map((x) => `<li><b>${x.emoji}</b><div><p>${esc(x.name)} <span>· ${esc(x.en)}</span></p><strong>${esc(clip(x.pseudo, 20))}</strong><small>${esc(clip(x.detail, 110))}</small></div></li>`).join("")}</ul></div>` : "";
  }
  /** Photo qui ne charge pas : l'initiale reste visible. */
  function bind(root) { root.querySelectorAll(".bs-face img").forEach((i) => { if (i.complete && !i.naturalWidth) i.remove(); else i.addEventListener("error", () => i.remove(), { once: true }); }); }
  window.LEONE_BETSCREEN = { leagueOf, wall, pause, board, trophies, trophyList, bind };
})();
