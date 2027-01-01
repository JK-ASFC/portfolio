/* LEONE — 🎉 Événements, en plus : modèles de soirées à thème, événements récurrents, playlist collaborative,
   discussion de l'événement, tirage au sort (tombola) et affiche A4 bilingue avec QR code.
   Branché dans js/app.js (éditeur, page de l'événement, page des réponses). */
(function () {
  "use strict";
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const TX = {
    fr: {
      plT: "🎵 Playlist collaborative", plHint: "Chaque inscrit peut proposer une chanson ; la liste s'affiche sur la page (sans dire qui l'a proposée).",
      plQ: "🎵 Une chanson à passer ? (titre – artiste)", plNone: "Pas encore de chanson : propose la tienne en t'inscrivant !",
      plListen: "Écouter", plCopy: "📋 Copier la liste", plCopied: "Liste copiée ✓",
      rpT: "🔁 Répéter cet événement", rpNone: "Une seule fois", rpW: "Chaque semaine", rp2W: "Toutes les 2 semaines", rpM: "Chaque mois",
      rpN: "Nombre de fois (en tout)", rpDone: "{n} dates créées ✓",
      chT: "💬 Questions & messages", chLead: "Une question pour les organisateurs ou un petit mot avant la soirée ? (pas de numéro de téléphone ni d'appartement)",
      chName: "Pseudo (facultatif)", chBody: "Ton message", chSend: "Envoyer", chNone: "Pas encore de message.", chDel: "Retirer", chAnon: "Un voisin",
      chSent: "Message envoyé ✓",
      tbT: "🎟️ Tirage au sort (tombola)", tbLead: "Tire au sort parmi les inscrits « oui » (prénoms visibles seulement ici).",
      tbLots: "Lots (un par ligne, facultatif)", tbN: "Nombre de gagnants", tbGo: "🎲 Tirer au sort", tbNone: "Aucun inscrit « oui » pour l'instant.",
      tbWin: "🏆 Gagnant·e", tbCopy: "📋 Copier les résultats",
      poT: "🖨️ Affiche A4", poBtn: "🖨️ Affiche A4 (FR + EN)", poScan: "Scanne pour t'inscrire", poScanEn: "Scan to sign up",
      poBring: "À ramener", poBringEn: "To bring"
    },
    en: {
      plT: "🎵 Shared playlist", plHint: "Everyone who signs up can suggest a song; the list shows on the page (without saying who suggested it).",
      plQ: "🎵 A song to play? (title – artist)", plNone: "No songs yet: suggest yours when you sign up!",
      plListen: "Listen", plCopy: "📋 Copy the list", plCopied: "List copied ✓",
      rpT: "🔁 Repeat this event", rpNone: "Just once", rpW: "Every week", rp2W: "Every 2 weeks", rpM: "Every month",
      rpN: "Number of times (in total)", rpDone: "{n} dates created ✓",
      chT: "💬 Questions & messages", chLead: "A question for the organisers or a quick word before the party? (no phone or flat numbers)",
      chName: "Nickname (optional)", chBody: "Your message", chSend: "Send", chNone: "No messages yet.", chDel: "Remove", chAnon: "A neighbour",
      chSent: "Message sent ✓",
      tbT: "🎟️ Prize draw (raffle)", tbLead: "Draw among people who said “yes” (names are only visible here).",
      tbLots: "Prizes (one per line, optional)", tbN: "Number of winners", tbGo: "🎲 Draw", tbNone: "Nobody has said “yes” yet.",
      tbWin: "🏆 Winner", tbCopy: "📋 Copy the results",
      poT: "🖨️ A4 poster", poBtn: "🖨️ A4 poster (FR + EN)", poScan: "Scanne pour t'inscrire", poScanEn: "Scan to sign up",
      poBring: "À ramener", poBringEn: "To bring"
    }
  };
  const T = (c) => TX[isFr(c) ? "fr" : "en"];

  /* ---------- 🎭 modèles de soirées à thème (s'ajoutent aux modèles intégrés) ---------- */
  const it = (rows) => rows.map(([emoji, label, label_en, needed]) => ({ emoji, label, label_en, needed }));
  function templates(c) {
    const fr = isFr(c), n = (a, b) => (fr ? a : b);
    return [
      { name: n("🎲 Soirée jeux de société", "🎲 Board game night"), data: { emoji: "🎲", title: "Soirée jeux de société", title_en: "Board game night", theme: "forest", allowGuests: true,
        category: "Jeux", category_en: "Games", playlist: true,
        description: "Apporte tes jeux préférés (Uno, Dixit, Codenames, Loup-Garou…) et viens jouer dans la salle commune ! Débutants bienvenus : on explique les règles.",
        description_en: "Bring your favourite games (Uno, Dixit, Codenames, Werewolf…) and come and play in the common room! Beginners welcome: we explain the rules.",
        items: it([["🎲", "Jeu de société", "Board game", 5], ["🥨", "Chips & biscuits", "Chips & snacks", 4], ["🥤", "Boissons", "Drinks", 4]]),
        questions: [{ label: "Quel jeu tu apportes ?", label_en: "Which game are you bringing?", type: "text", options: [], options_en: [] }] } },
      { name: n("🐺 Soirée Loup Garou", "🐺 Werewolf night"), data: { emoji: "🐺", title: "Soirée Loup Garou", title_en: "Werewolf night", theme: "neon", allowGuests: true,
        category: "Jeux", category_en: "Games",
        description: "Loups contre villageois, une partie par téléphone et par la voix ! Viens avec un téléphone chargé. Débutants bienvenus : on explique tout.",
        description_en: "Wolves against villagers, played with phones and out loud! Bring a charged phone. Beginners welcome: we explain everything.",
        items: it([["🥨", "Chips & biscuits", "Chips & snacks", 4], ["🥤", "Boissons", "Drinks", 4]]), questions: [] } },
      { name: n("🥞 Soirée crêpes", "🥞 Crêpe night"), data: { emoji: "🥞", title: "Soirée crêpes", title_en: "Crêpe night", theme: "sunset", allowGuests: true,
        category: "Repas", category_en: "Food", playlist: true,
        description: "Crêpes sucrées et salées à volonté ! Recettes dans l'onglet 🍳 Cuisine (Fêtes → Chandeleur).",
        description_en: "Sweet and savoury crêpes galore! Recipes in the 🍳 Kitchen tab (Holidays → Candlemas).",
        items: it([["🥚", "Œufs (boîte de 6)", "Eggs (box of 6)", 3], ["🥛", "Lait (1 L)", "Milk (1 L)", 3], ["🌾", "Farine (1 kg)", "Flour (1 kg)", 2], ["🍫", "Pâte à tartiner", "Chocolate spread", 2], ["🧀", "Jambon / fromage", "Ham / cheese", 2], ["🍳", "Poêle à crêpes", "Crêpe pan", 2]]), questions: [] } },
      { name: n("🎤 Soirée karaoké", "🎤 Karaoke night"), data: { emoji: "🎤", title: "Soirée karaoké", title_en: "Karaoke night", theme: "neon", allowGuests: true,
        category: "Soirée", category_en: "Party", playlist: true,
        description: "Karaoké sur le grand écran ! Choisis ta chanson depuis l'onglet 🎉 Soirée et viens chanter (même faux).",
        description_en: "Karaoke on the big screen! Pick your song in the 🎉 Party tab and come and sing (even off-key).",
        items: it([["🥤", "Boissons", "Drinks", 5], ["🥨", "Snacks", "Snacks", 4]]), questions: [] } },
      { name: n("🎧 Blind test", "🎧 Music quiz"), data: { emoji: "🎧", title: "Blind test géant", title_en: "Giant music quiz", theme: "neon", allowGuests: true,
        category: "Jeux", category_en: "Games", playlist: true,
        description: "Par équipes ou en solo, buzz depuis ton téléphone (onglet 🎉 Soirée) ! Propose une chanson en t'inscrivant : elle passera peut-être.",
        description_en: "In teams or solo, buzz from your phone (🎉 Party tab)! Suggest a song when you sign up: it might get played.",
        items: it([["🥤", "Boissons", "Drinks", 4], ["🍿", "Pop-corn / snacks", "Popcorn / snacks", 4]]), questions: [] } },
      { name: n("🌍 Soirée internationale", "🌍 International night"), data: { emoji: "🌍", title: "Soirée internationale", title_en: "International night", theme: "ocean", allowGuests: true,
        category: "Repas", category_en: "Food", playlist: true,
        description: "Chacun apporte un plat ou une boisson de son pays (ou d'un pays qu'il aime) et une chanson de chez lui. On fait le tour du monde sans quitter la résidence !",
        description_en: "Everyone brings a dish or drink from their country (or one they love) and a song from home. A world tour without leaving the residence!",
        items: it([["🍲", "Plat de ton pays", "A dish from your country", 8], ["🥤", "Boisson", "Drink", 4], ["🍰", "Dessert", "Dessert", 3]]),
        questions: [{ label: "Ton pays / ton plat", label_en: "Your country / your dish", type: "text", options: [], options_en: [] }] } },
      { name: n("🥐 Brunch", "🥐 Brunch"), data: { emoji: "🥐", title: "Brunch du dimanche", title_en: "Sunday brunch", theme: "sunset", allowGuests: true,
        category: "Repas", category_en: "Food", description: "Viennoiseries, œufs, pancakes et jus frais pour bien commencer le dimanche.",
        description_en: "Pastries, eggs, pancakes and fresh juice to start Sunday right.",
        items: it([["🥐", "Viennoiseries", "Pastries", 4], ["🥚", "Œufs", "Eggs", 2], ["🧃", "Jus de fruits", "Fruit juice", 3], ["☕", "Café / thé", "Coffee / tea", 2], ["🍓", "Fruits", "Fruit", 2]]), questions: [] } },
      { name: n("🧺 Pique-nique", "🧺 Picnic"), data: { emoji: "🧺", title: "Pique-nique au parc", title_en: "Picnic in the park", theme: "forest", allowGuests: true,
        category: "Sortie", category_en: "Outing", description: "Rendez-vous devant la résidence, puis direction le parc pour un pique-nique tous ensemble (annulé s'il pleut).",
        description_en: "Meet in front of the residence, then off to the park for a picnic together (cancelled if it rains).",
        items: it([["🥪", "Sandwichs / salades", "Sandwiches / salads", 5], ["🍉", "Fruits", "Fruit", 3], ["🥤", "Boissons", "Drinks", 4], ["🧺", "Nappe / plaid", "Blanket", 2], ["⚽", "Ballon / frisbee", "Ball / frisbee", 1]]), questions: [] } },
      { name: n("🎃 Soirée Halloween", "🎃 Halloween party"), data: { emoji: "🎃", title: "Soirée Halloween", title_en: "Halloween party", theme: "neon", allowGuests: true,
        category: "Soirée à thème", category_en: "Theme party", playlist: true,
        description: "Déguisement conseillé ! Déco : citrouilles, toiles d'araignée, bougies. Musique : Thriller, Ghostbusters… Recettes effrayantes dans 🍳 Cuisine (Fêtes → Halloween). Prix du meilleur costume !",
        description_en: "Costumes encouraged! Decor: pumpkins, cobwebs, candles. Music: Thriller, Ghostbusters… Spooky recipes in 🍳 Kitchen (Holidays → Halloween). Prize for the best costume!",
        items: it([["🎃", "Déco Halloween", "Halloween decorations", 3], ["🍬", "Bonbons", "Sweets", 4], ["🥤", "Boissons", "Drinks", 4], ["🧁", "Gâteau effrayant", "Spooky cake", 2]]), questions: [] } },
      { name: n("🕺 Soirée années 80", "🕺 80s party"), data: { emoji: "🕺", title: "Soirée années 80", title_en: "80s party", theme: "neon", allowGuests: true,
        category: "Soirée à thème", category_en: "Theme party", playlist: true,
        description: "Fluo, paillettes et tubes des années 80 ! Déco : boule à facettes, vinyles. Viens habillé·e comme en 1985.",
        description_en: "Neon, glitter and 80s hits! Decor: disco ball, vinyl records. Dress like it's 1985.",
        items: it([["🪩", "Déco fluo / boule à facettes", "Neon decor / disco ball", 2], ["🥤", "Boissons", "Drinks", 5], ["🥨", "Snacks", "Snacks", 4], ["🔊", "Enceinte", "Speaker", 1]]), questions: [] } },
      { name: n("🛌 Soirée pyjama ciné", "🛌 Pyjama movie night"), data: { emoji: "🛌", title: "Soirée pyjama ciné", title_en: "Pyjama movie night", theme: "ocean", allowGuests: true,
        category: "Soirée à thème", category_en: "Theme party", description: "En pyjama, avec plaid et coussins, devant un film dans la salle ciné. Chocolat chaud offert !",
        description_en: "In pyjamas, with blankets and cushions, watching a film in the cinema room. Free hot chocolate!",
        items: it([["🛋️", "Coussins / plaids", "Cushions / blankets", 4], ["🍿", "Pop-corn", "Popcorn", 3], ["🍫", "Chocolat", "Chocolate", 2]]), questions: [] } },
      { name: n("🎰 Soirée casino (pour du faux)", "🎰 Casino night (just for fun)"), data: { emoji: "🎰", title: "Soirée casino", title_en: "Casino night", theme: "forest", allowGuests: true,
        category: "Soirée à thème", category_en: "Theme party", playlist: true,
        description: "Poker, blackjack et roulette avec des jetons pour du faux (aucun argent réel). Tenue chic conseillée, lots pour les meilleurs !",
        description_en: "Poker, blackjack and roulette with pretend chips (no real money). Smart dress encouraged, prizes for the best players!",
        items: it([["🃏", "Jeu de cartes / jetons", "Cards / chips", 3], ["🥤", "Boissons", "Drinks", 4], ["🥨", "Snacks", "Snacks", 3]]), questions: [] } },
      { name: n("👑 Galette des rois", "👑 Kings' cake"), data: { emoji: "👑", title: "Galette des rois", title_en: "Kings' cake party", theme: "sunset", allowGuests: true,
        category: "Repas", category_en: "Food", description: "On tire les rois ! Qui trouvera la fève ? Recettes dans 🍳 Cuisine (Fêtes → Épiphanie).",
        description_en: "Let's find the king! Who will get the charm? Recipes in 🍳 Kitchen (Holidays → Epiphany).",
        items: it([["👑", "Galette des rois", "Kings' cake", 4], ["🥤", "Cidre / jus", "Cider / juice", 3]]), questions: [] } }
    ];
  }

  /* ---------- ✏️ éditeur : playlist + répétition ---------- */
  function editorHTML(c, ev, isNew) {
    const t = T(c), e = c.esc;
    return `<fieldset class="fieldset"><legend>${e(t.plT)}</legend>
        <label class="check"><input type="checkbox" name="playlist" ${ev.playlist ? "checked" : ""}> <span>${e(t.plT)}<br><small class="card-meta">${e(t.plHint)}</small></span></label>
      </fieldset>
      ${isNew ? `<fieldset class="fieldset"><legend>${e(t.rpT)}</legend><div class="row">
        <div class="field"><select name="repeat" aria-label="${e(t.rpT)}"><option value="">${e(t.rpNone)}</option><option value="w">${e(t.rpW)}</option><option value="2w">${e(t.rp2W)}</option><option value="m">${e(t.rpM)}</option></select></div>
        <div class="field"><label for="e_repn">${e(t.rpN)}</label><input type="number" id="e_repn" name="repeatN" min="2" max="12" value="4"></div></div></fieldset>` : ""}`;
  }
  function collect(c, form, data) {
    const on = Boolean(form.playlist && form.playlist.checked);
    data.playlist = on;
    const qs = (data.questions || []).filter((q) => q.id !== "song" && q.label !== TX.fr.plQ);
    if (on) qs.push({ id: "song", label: TX.fr.plQ, label_en: TX.en.plQ, type: "text", options: [], options_en: [] });
    data.questions = qs;
    return data;
  }
  const pad = (n) => String(n).padStart(2, "0");
  const toLocal = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  function shift(iso, mode, k) {
    if (!iso) return iso;
    const d = new Date(iso);
    if (mode === "m") d.setMonth(d.getMonth() + k); else d.setDate(d.getDate() + k * (mode === "2w" ? 14 : 7));
    return toLocal(d);
  }
  async function afterSave(c, form, saved) {
    const mode = form.repeat ? form.repeat.value : "";
    if (!mode) return [];
    const n = Math.max(2, Math.min(12, parseInt(form.repeatN.value, 10) || 2));
    const ids = [], base = { ...saved }; delete base.id; delete base.createdAt;
    for (let k = 1; k < n; k++) ids.push((await Store.saveEvent({ ...base, start: shift(saved.start, mode, k), end: shift(saved.end, mode, k) })).id);
    c.toast(T(c).rpDone.replace("{n}", n));
    return ids; // les dates ajoutées, pour pouvoir tout annuler depuis le planning
  }

  /* ---------- 📄 page de l'événement : playlist + discussion ---------- */
  const yt = (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
  function eventHTML(c, ev, st) {
    const t = T(c), e = c.esc;
    let html = window.LEONE_KITS ? LEONE_KITS.nightHTML(c, ev) : ""; // 🐺 js/soiree-kits.js
    if (ev.playlist) {
      const seen = new Set(), songs = [];
      (st.attendees || []).forEach((a) => { const s = String(a.song || "").trim(); const k = s.toLowerCase(); if (s && !seen.has(k)) { seen.add(k); songs.push(s); } });
      html += `<div class="panel reveal ep-pl"><h2>${e(t.plT)}</h2>${songs.length ? `<ol class="ep-songs">${songs.map((s) => `<li><span>${e(s)}</span><a class="btn btn-sm" href="${e(yt(s))}" target="_blank" rel="noopener noreferrer">▶️ ${e(t.plListen)}</a></li>`).join("")}</ol>
        <button type="button" class="btn btn-sm" data-plcopy>${e(t.plCopy)}</button>` : `<p class="card-meta">${e(t.plNone)}</p>`}</div>`;
    }
    html += `<div class="panel reveal" id="epChat"><h2>${e(t.chT)}</h2><p class="card-meta">${e(t.chLead)}</p><div id="epChatList"></div>
      <form class="form" id="epChatForm" autocomplete="off" novalidate>
        <div class="field"><label for="ep_body">${e(t.chBody)}</label><textarea id="ep_body" name="body" maxlength="300" rows="2" required></textarea></div>
        <div class="row"><div class="field"><label for="ep_name">${e(t.chName)}</label><input id="ep_name" name="name" maxlength="30"></div>
        <div class="field" style="align-self:end"><button class="btn btn-primary" type="submit">${e(t.chSend)}</button></div></div>
        <div class="hp" aria-hidden="true"><label>Website <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
      </form></div>`;
    return html;
  }
  async function drawChat(c, ev, box) {
    const t = T(c), e = c.esc;
    let list = [];
    try { list = await Store.listEventComments(ev.id); } catch (err) { box.innerHTML = `<p class="card-meta">${e(c.errMsg(err))}</p>`; return; }
    box.innerHTML = list.length ? `<ul class="ep-chat">${list.map((m) => `<li><p><strong>${e(m.name || t.chAnon)}</strong> <span class="card-meta">${e(new Date(m.createdAt).toLocaleString(c.locale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}</span></p>
      <p>${e(m.body)} ${window.LEONE_APPX ? LEONE_APPX.tr(c, m.body) : ""}</p>${m.isMine ? `<button type="button" class="btn btn-sm btn-danger" data-chdel="${e(m.id)}">${e(t.chDel)}</button>` : ""}</li>`).join("")}</ul>` : `<p class="card-meta">${e(t.chNone)}</p>`;
  }
  function bindEvent(c, ev, root, st) {
    const t = T(c), box = root.querySelector("#epChatList"), form = root.querySelector("#epChatForm");
    if (box) drawChat(c, ev, box);
    const shownAt = Date.now();
    if (form) form.onsubmit = async (e) => {
      e.preventDefault();
      if (form.website.value) return;
      const body = form.body.value.trim();
      if (!body) { form.body.focus(); return; }
      if (Date.now() - shownAt < 2000) { c.toast(c.t("form.tooFast")); return; }
      if (!c.sensitiveOk(body, form.name.value)) return;
      const b = form.querySelector("button[type=submit]"); b.disabled = true;
      try { await Store.postEventComment(ev.id, form.name.value, body); form.body.value = ""; c.toast(t.chSent); drawChat(c, ev, box); }
      catch (err) { c.toast(c.errMsg(err)); }
      b.disabled = false;
    };
    root.addEventListener("click", async (e) => {
      const d = e.target.closest("[data-chdel]"), cp = e.target.closest("[data-plcopy]");
      if (d) { try { await Store.removeEventComment(ev.id, d.dataset.chdel); drawChat(c, ev, box); } catch (err) { c.toast(c.errMsg(err)); } }
      if (cp) {
        const txt = [...root.querySelectorAll(".ep-songs li span")].map((s, i) => `${i + 1}. ${s.textContent}`).join("\n");
        try { await navigator.clipboard.writeText(txt); c.toast(t.plCopied); } catch (err) { /* ignore */ }
      }
    });
  }

  /* ---------- 🔐 page des réponses (organisateurs) : tombola + affiche A4 ---------- */
  function adminHTML(c, ev) {
    const t = T(c), e = c.esc;
    return `<div class="panel" style="margin-bottom:24px"><h2>${e(t.tbT)}</h2><p class="card-meta">${e(t.tbLead)}</p>
        <div class="row"><div class="field"><label for="tb_n">${e(t.tbN)}</label><input type="number" id="tb_n" min="1" max="50" value="1"></div>
        <div class="field"><label for="tb_lots">${e(t.tbLots)}</label><textarea id="tb_lots" rows="3"></textarea></div></div>
        <div class="btn-row"><button type="button" class="btn btn-primary" id="tbGo">${e(t.tbGo)}</button></div><div id="tbOut" aria-live="polite"></div></div>
      <div class="panel" style="margin-bottom:24px"><h2>${e(t.poT)}</h2><button type="button" class="btn" id="poGo">${e(t.poBtn)}</button></div>`;
  }
  function bindAdmin(c, ev, rs) {
    const t = T(c), e = c.esc;
    const go = document.getElementById("tbGo");
    if (go) go.onclick = () => {
      const pool = rs.filter((r) => r.status === "yes").map((r) => r.name);
      const out = document.getElementById("tbOut");
      if (!pool.length) { out.innerHTML = `<p class="card-meta">${e(t.tbNone)}</p>`; return; }
      const lots = document.getElementById("tb_lots").value.split("\n").map((x) => x.trim()).filter(Boolean);
      const n = Math.min(pool.length, Math.max(1, parseInt(document.getElementById("tb_n").value, 10) || 1, lots.length));
      // mélange équitable (Fisher-Yates) avec l'aléa cryptographique du navigateur
      const a = pool.slice(), rnd = new Uint32Array(a.length);
      crypto.getRandomValues(rnd);
      for (let i = a.length - 1; i > 0; i--) { const j = rnd[i] % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
      const winners = a.slice(0, n);
      let k = 0; const spin = setInterval(() => { out.innerHTML = `<p class="ep-spin">🎲 ${e(pool[k++ % pool.length])}</p>`; }, 70);
      setTimeout(() => {
        clearInterval(spin);
        out.innerHTML = `<ol class="ep-win">${winners.map((w, i) => `<li>${e(t.tbWin)} : <strong>${e(w)}</strong>${lots[i] ? ` → ${e(lots[i])}` : ""}</li>`).join("")}</ol>
          <button type="button" class="btn btn-sm" id="tbCopy">${e(t.tbCopy)}</button>`;
        document.getElementById("tbCopy").onclick = () => navigator.clipboard && navigator.clipboard.writeText(winners.map((w, i) => `${i + 1}. ${w}${lots[i] ? ` → ${lots[i]}` : ""}`).join("\n")).then(() => c.toast("✓"));
      }, 2200);
    };
    const po = document.getElementById("poGo");
    if (po) po.onclick = () => poster(c, ev);
  }

  /* ---------- 🖨️ affiche A4 bilingue ---------- */
  function poster(c, ev) {
    const t = T(c);
    const url = location.href.split("#")[0].split("?")[0] + "#/event/" + encodeURIComponent(ev.id);
    const d = ev.start ? new Date(ev.start) : null;
    const dayFr = d ? d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) : "";
    const dayEn = d ? d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) : "";
    const time = d ? d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : "";
    const h = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));
    const qr = window.LEONE_QR ? LEONE_QR.svg(url, { dark: "#14123a", light: "#ffffff" }) : "";
    const items = (ev.items || []).slice(0, 8);
    const w = window.open("", "_blank");
    if (!w) { c.toast("Pop-up ?"); return; }
    w.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${h(ev.title)} · LEONE</title>
<link rel="stylesheet" href="${location.origin}${location.pathname.replace(/[^/]*$/, "")}css/fonts.css">
<style>@page{size:A4;margin:0}*{box-sizing:border-box;margin:0;padding:0}body{font-family:"Space Grotesk",sans-serif;color:#14123a;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pg{width:210mm;height:297mm;padding:14mm;background:#fffaf0;display:flex;flex-direction:column;gap:6mm;overflow:hidden}
.top{display:flex;justify-content:space-between;align-items:center}.logo{font-family:Audiowide;font-size:20pt;letter-spacing:.06em}
.kick{font-family:"Space Mono";font-weight:700;font-size:10pt;background:#14123a;color:#fffaf0;padding:2mm 4mm;border-radius:99px}
.emo{font-size:60pt;line-height:1}h1{font-family:Audiowide;font-size:34pt;line-height:1.05}h2{font-family:Audiowide;font-size:18pt;color:#ff5a1f}
.when{display:flex;gap:4mm}.when div{flex:1;border:2px solid #14123a;border-radius:5mm;padding:4mm}.when b{display:block;font-size:17pt}.when span{opacity:.7}
.desc{font-size:12pt;line-height:1.4}.desc em{display:block;opacity:.7;margin-top:2mm}
ul{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:2mm}li{background:#f6eedc;border-radius:3mm;padding:2mm 3mm;font-size:11pt}
footer{margin-top:auto;display:flex;align-items:center;gap:6mm;background:#14123a;color:#fffaf0;border-radius:6mm;padding:5mm}
.qr{width:38mm;height:38mm;background:#fff;padding:2mm;border-radius:2mm}.qr svg{width:100%;height:100%}footer strong{font-family:Audiowide;font-size:18pt;display:block}
footer span{font-family:"Space Mono";color:#ffc93c;font-size:9pt}</style></head><body><section class="pg">
<div class="top"><div class="logo">☀️ LEONE</div><div class="kick">${h(ev.category || "ÉVÉNEMENT")}</div></div>
<div class="emo">${h(ev.emoji || "🎉")}</div><div><h1>${h(ev.title)}</h1>${ev.title_en ? `<h2>${h(ev.title_en)}</h2>` : ""}</div>
<div class="when"><div><b>${h(dayFr)}</b><span>${h(dayEn)}</span></div><div><b>${h(time)}</b><span>${h(ev.location || "")}${ev.location_en ? ` · ${h(ev.location_en)}` : ""}</span></div></div>
<p class="desc">${h(String(ev.description || "").slice(0, 420))}${ev.description_en ? `<em>${h(String(ev.description_en).slice(0, 320))}</em>` : ""}</p>
${items.length ? `<div><h2 style="font-size:13pt;margin-bottom:2mm">${h(t.poBring)} · ${h(t.poBringEn)}</h2><ul>${items.map((x) => `<li>${h(x.emoji || "•")} ${h(x.label)}${x.label_en ? ` · <i>${h(x.label_en)}</i>` : ""}</li>`).join("")}</ul></div>` : ""}
<footer><div class="qr">${qr}</div><div><strong>${h(t.poScan)} · ${h(t.poScanEn)}</strong><span>${h(url)}</span></div></footer>
</section><script>document.fonts.ready.then(()=>setTimeout(()=>print(),300))<\/script></body></html>`);
    w.document.close();
  }

  window.LEONE_EVPLUS = { templates, editorHTML, collect, afterSave, eventHTML, bindEvent, adminHTML, bindAdmin, poster };
})();
