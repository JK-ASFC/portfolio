/* LEONE — 🎉 Page Soirée, en plus : 👥 le groupe de joueurs (repris par Loup Garou) et 🎁 les soirées clés en main,
   pour quelqu'un qui n'a jamais organisé. Tout reste sur le téléphone ; l'idée de soirée passe par le formulaire du site. */
(function () {
  "use strict";
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const LSG = "leone.soiree.group", LSK = "leone.soiree.kit", WOLF = "https://jk-asfc.github.io/loup-garou/";
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (x) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (x) { /* ignore */ } };
  const key = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  let c, fr, e, t, gBox, party = [];

  /* ---------- 👥 le groupe ---------- */
  const group = () => { const g = get(LSG, []); return Array.isArray(g) ? g.map(String) : []; };
  function add(names) {
    const g = group(), seen = new Set(g.map(key));
    names.forEach((n) => { n = String(n).replace(/[,\s]+/g, " ").trim().slice(0, 20); if (n && !seen.has(key(n)) && g.length < 40) { seen.add(key(n)); g.push(n); } });
    set(LSG, g);
  }
  /** Lien vers Loup Garou avec les mêmes joueurs : ?joueurs=Ana,Bob&retour=leone (format convenu entre les deux sites). */
  const wolfUrl = (g) => `${WOLF}${g.length ? `?joueurs=${g.map(encodeURIComponent).join(",")}&retour=leone` : ""}`;
  /* 🐺 soirée programmée : un seul lien pour tous, avec l'identifiant de l'événement, son titre et son heure (ISO, avec fuseau).
     Le jeu en déduit le même code de partie sur chaque téléphone et l'ouvre à l'heure. Aucun prénom dans ce lien. */
  const evEnd = (ev) => (ev.end ? new Date(ev.end) : new Date(new Date(ev.start).getTime() + 3 * 3600e3));
  const isWolf = (ev) => Boolean(ev) && !ev.infoOnly && /loups?[ -]?garous?|werewol/i.test(`${ev.title || ""} ${ev.title_en || ""}`) && /^[\w-]{1,40}$/.test(ev.id || "") && !isNaN(new Date(ev.start)) && evEnd(ev) > new Date();
  const nightUrl = (ev, title) => `${WOLF}?soiree=${ev.id}&titre=${encodeURIComponent(String(title || ev.title).slice(0, 60))}&heure=${encodeURIComponent(new Date(ev.start).toISOString())}&retour=leone`;
  /** Bloc affiché dans l'événement et sur la page Soirée ; vide si l'événement n'est pas une soirée Loup Garou à venir. */
  function nightHTML(x, ev, onList) {
    if (!isWolf(ev)) return "";
    const f = isFr(x), title = x.loc(ev, "title"), at = new Date(ev.start).toLocaleString(x.locale(), { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
    return `<div class="${onList ? "notice" : "panel reveal"}">${onList ? `<p><strong>🐺 ${x.esc(title)}</strong><br>${x.esc(at)}</p>` : `<h2>🐺 ${x.esc(f ? "La partie de Loup Garou" : "The Werewolf game")}</h2>`}
      <p>${x.esc(f ? "Le même lien pour tout le monde : pas de code à taper. L'organisateur appuie sur « J'organise », les autres sur « Entrer dès l'ouverture ». La partie s'ouvre à l'heure si la page de l'organisateur reste allumée." : "One link for everyone: no code to type. The host taps “I'm organising”, everyone else taps to enter. The game opens on time if the host keeps their page on.")}</p>
      <div class="btn-row"><a class="btn btn-primary btn-sm" href="${x.esc(nightUrl(ev, title))}" target="_blank" rel="noopener">${x.esc(f ? "Ouvrir la partie" : "Open the game")} ↗</a>${onList ? `<a class="btn btn-sm" href="#/event/${encodeURIComponent(ev.id)}">${x.esc(f ? "Voir la soirée" : "See the event")}</a>` : ""}</div></div>`;
  }
  async function drawNight(ctx) {
    const box = gBox, L = await Store.listEvents().catch(() => []), ev = L.filter(isWolf).sort((a, b) => new Date(a.start) - new Date(b.start))[0];
    if (!ev || !box.isConnected || box !== gBox) return;
    const old = document.getElementById("gNight"); if (old) old.remove();
    box.insertAdjacentHTML("beforebegin", `<div id="gNight">${nightHTML(ctx, ev, true)}</div>`);
  }
  function drawGroup(focus) {
    const g = group(), more = party.filter((n) => !g.some((x) => key(x) === key(n)));
    gBox.innerHTML = `<h2>👥 ${e(t("Le groupe de ce soir", "Tonight's group"))}</h2><p class="card-meta">${e(t("Écris les prénoms une fois : ils servent pour les jeux ci-dessous. Ils restent sur ce téléphone, sauf si tu ouvres Loup Garou, qui les reçoit dans le lien.", "Write the names once: they're used for the games below. They stay on this phone, unless you open Werewolf, which gets them in the link."))}</p>
      ${more.length ? `<button type="button" class="btn btn-sm" data-gparty>＋ ${e(t(`Ajouter les joueurs de la partie (${more.length})`, `Add the players from the game (${more.length})`))}</button>` : ""}
      <form class="k-search" id="gForm"><input type="text" id="gName" maxlength="200" placeholder="${e(t("Un prénom, ou plusieurs avec des virgules", "One name, or several with commas"))}" aria-label="${e(t("Prénoms", "Names"))}" autocomplete="off"><button type="submit" class="btn btn-sm">＋</button></form>
      ${g.length ? `<div class="k-chips">${g.map((n, i) => `<button type="button" class="chip" data-gdel="${i}" aria-label="${e(t("Retirer", "Remove"))} ${e(n)}">${e(n)} ✕</button>`).join("")}</div>` : ""}
      <div class="btn-row"><a class="btn btn-primary" href="${e(wolfUrl(g))}" target="_blank" rel="noopener">🐺 ${e(g.length ? t(`Loup Garou à ${g.length}`, `Werewolf with ${g.length}`) : "Loup Garou")} ↗</a>${g.length > 3 ? `<button type="button" class="btn" data-gteams>⚔️ ${e(t("Faire deux équipes", "Make two teams"))}</button>` : ""}${g.length ? `<button type="button" class="btn btn-sm" data-gclear>${e(t("Vider", "Clear"))}</button>` : ""}</div>
      ${g.length && g.length < 4 ? `<p class="card-meta">🐺 ${e(t("Loup Garou est plus drôle à partir de 6 à 8 joueurs.", "Werewolf is more fun with 6 to 8 players or more."))}</p>` : ""}<div id="gOut" aria-live="polite"></div>`;
    if (focus) gBox.querySelector("#gName").focus();
    gBox.querySelector("#gForm").onsubmit = (ev) => { ev.preventDefault(); const v = gBox.querySelector("#gName").value; if (!v.trim() || !c.sensitiveOk(v)) return; add(v.split(",")); drawGroup(true); };
    gBox.onclick = (ev) => {
      const d = ev.target.closest("[data-gdel]");
      if (d) { const x = group(); x.splice(+d.dataset.gdel, 1); set(LSG, x); return drawGroup(); }
      if (ev.target.closest("[data-gparty]")) { add(party); return drawGroup(); }
      if (ev.target.closest("[data-gclear]")) { set(LSG, []); return drawGroup(); }
      if (ev.target.closest("[data-gteams]")) {
        const s = group(); for (let i = s.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [s[i], s[k]] = [s[k], s[i]]; }
        const h = Math.ceil(s.length / 2); gBox.querySelector("#gOut").innerHTML = `<p>🔴 <b>${e(s.slice(0, h).join(", "))}</b></p><p>🔵 <b>${e(s.slice(h).join(", "))}</b></p>`;
      }
    };
  }
  /** Les joueurs de la soirée en cours (blind test, quiz…), proposés d'un geste. */
  function fromParty(names) {
    if (JSON.stringify(names) === JSON.stringify(party)) return; party = names;
    if (gBox && gBox.isConnected && !gBox.contains(document.activeElement)) drawGroup();
  }

  /* ---------- 🎁 soirées clés en main ---------- */
  // moments : semaine (une semaine avant), veille, heure (une heure avant), pendant, apres
  const WHEN = { semaine: ["Une semaine avant", "A week before"], veille: ["La veille", "The day before"], heure: ["Une heure avant", "An hour before"], pendant: ["Pendant", "During"], apres: ["Après", "Afterwards"] };
  const AFTER = [["Aérer, jeter, laver, remettre tables et chaises en place", "Air the room, clear rubbish, wash up, put tables and chairs back"], ["Éteindre le projecteur, le son et les lumières", "Turn off the projector, sound and lights"], ["Ajouter deux photos dans la galerie, avec l'accord des gens", "Add two photos to the gallery, with people's consent"]];
  const ROOM = ["Vérifier que la salle est libre (Résidence → Salles et Agenda)", "Check the room is free (Residence → Rooms, and Calendar)"], CALL = ["Annoncer la soirée sur le site et dans le groupe WhatsApp", "Announce it on the site and in the WhatsApp group"], REM = ["Renvoyer un rappel dans le groupe", "Send a reminder to the group"];
  const K = [
    { id: "cine", e: "🎬", n: ["Soirée ciné", "Movie night"], p: "4-30", b: ["0 à 2 €", "€0 to €2"], prep: 30, d: ["Un film sur le projecteur, du pop-corn, rien d'autre à prévoir.", "A film on the projector, popcorn, nothing else to plan."], link: ["#/cinema/plan", "Choisir et programmer le film", "Pick and schedule the film"],
      s: { semaine: [["Choisir le film ou lancer un vote dans Cinéma", "Pick the film or start a vote in Cinema"], CALL], veille: [["Vérifier que le film est bien sur la plateforme et que le compte est connecté", "Check the film is on the platform and the account is signed in"], ["Acheter pop-corn et boissons", "Buy popcorn and drinks"]], heure: [["Allumer le projecteur, tester l'image et le son", "Turn on the projector, test picture and sound"], ["Choisir les sous-titres", "Pick the subtitles"], ["Installer les sièges, baisser la lumière", "Set out seats, dim the lights"]], pendant: [["Dire un mot d'accueil et lancer à l'heure", "Say a quick welcome and start on time"]], apres: AFTER },
      ko: ["Pas d'image ? Vérifie la source du projecteur, puis branche un ordinateur en HDMI.", "No picture? Check the projector's source, then plug in a laptop with HDMI."] },
    { id: "jeux", e: "🎲", n: ["Soirée jeux de société", "Board game night"], p: "4-20", b: ["0 à 2 €", "€0 to €2"], prep: 20, d: ["La plus simple pour une première fois : chacun apporte un jeu.", "The easiest first event: everyone brings a game."], link: ["#/regles", "Trouver un jeu et sa règle", "Find a game and its rules"],
      s: { semaine: [ROOM, CALL, ["Demander à chacun quel jeu il apporte", "Ask everyone which game they're bringing"]], veille: [["Choisir trois jeux : un rapide, un d'équipe, un long", "Pick three games: a quick one, a team one, a long one"], ["Relire leurs règles", "Read their rules again"], REM], heure: [["Une table par jeu, 4 à 6 chaises", "One table per game, 4 to 6 chairs"], ["Poser à boire et à grignoter loin des cartes", "Keep drinks and snacks away from the cards"]], pendant: [["Commencer par un jeu de 10 minutes pour ceux qui arrivent", "Start with a 10-minute game while people arrive"], ["Changer les groupes toutes les heures", "Mix the groups every hour"]], apres: [["Compter les pièces avant de ranger", "Count the pieces before packing up"], ...AFTER] },
      ko: ["Trop de monde ? Coupe en deux tables, ou lance un jeu de la Boîte à Jeux sur les téléphones.", "Too many people? Split into two tables, or start a phone game from the Game Box."] },
    { id: "blind", e: "🎧", n: ["Blind test", "Music quiz"], p: "6-30", b: ["0 à 2 €", "€0 to €2"], prep: 40, d: ["Les téléphones servent de buzzers, la musique sort sur le projecteur.", "Phones are buzzers, music plays on the projector."], link: ["#/ads/seek", "Chercher un organisateur pour animer", "Find an organiser to host"],
      s: { semaine: [ROOM, ["Trouver un organisateur : lui seul lance le jeu sur le projecteur", "Find an organiser: only they can start the game on the projector"], ["Demander deux chansons à chaque inscrit", "Ask everyone for two songs"], CALL], veille: [["Préparer 30 morceaux de styles et d'années variés", "Prepare 30 songs from varied styles and years"], REM], heure: [["Tester le son au fond de la salle", "Test the sound at the back of the room"], ["Faire un tour d'essai avec deux téléphones", "Do a trial round with two phones"]], pendant: [["Faire des équipes de 3 à 5", "Make teams of 3 to 5"], ["Une pause après 15 morceaux", "Break after 15 songs"], ["Baisser le son après 22 h", "Lower the volume after 10 pm"]], apres: AFTER },
      ko: ["Le jeu ne démarre pas ? Passe les morceaux depuis un téléphone et fais lever la main.", "Game won't start? Play songs from a phone and have people raise their hand."] },
    { id: "quiz", e: "🍔", n: ["Soirée quiz", "Quiz night"], p: "6-40", b: ["0 à 2 €", "€0 to €2"], prep: 30, d: ["Des équipes, un meneur, des questions déjà prêtes.", "Teams, one host, questions already written."], link: ["https://jk-asfc.github.io/burger-quiz/", "Ouvrir Burger Quiz", "Open Burger Quiz (in French)"],
      s: { semaine: [ROOM, ["Choisir le meneur : il lit et donne les points", "Pick the host: they read and give points"], CALL], veille: [["Faire une manche d'essai pour comprendre le jeu", "Play a trial round to learn the game"], ["Prévoir un petit lot", "Get a small prize"], REM], heure: [["Ouvrir le jeu sur le grand écran", "Open the game on the big screen"], ["Faire rejoindre une équipe pour tester", "Have one team join as a test"]], pendant: [["Expliquer la règle en une minute", "Explain the rules in a minute"], ["Une pause à mi-parcours", "Break halfway"]], apres: AFTER },
      ko: ["Internet lâche ? Continue à voix haute avec un papier par équipe.", "Internet down? Carry on out loud with one sheet of paper per team."] },
    { id: "monde", e: "🌍", n: ["Soirée cuisine d'un pays", "A country's cooking night"], p: "6-20", b: ["3 à 5 €", "€3 to €5"], prep: 120, d: ["Un pays, trois plats, sa musique, et on cuisine ensemble.", "One country, three dishes, its music, and you cook together."], link: ["#/cuisine/ensemble", "Choisir le pays et les recettes", "Pick the country and recipes"],
      s: { semaine: [["Réserver la cuisine commune", "Book the shared kitchen"], ["Choisir le pays et trois recettes", "Pick the country and three recipes"], ["Demander les allergies et les régimes à l'inscription", "Ask about allergies and diets at sign-up"], CALL], veille: [["Faire les courses avec la liste du site", "Shop with the site's list"], ["Répartir les tâches (fiche recette → Cuisiner à plusieurs)", "Share out tasks (recipe → Cook as a team)"], REM], heure: [["Laver le plan de travail et les mains", "Clean the worktop and wash hands"], ["Écrire les allergènes sur un papier devant chaque plat", "Write allergens on a card by each dish"]], pendant: [["Une personne surveille les cuissons", "One person watches the cooking"], ["Garder les plats chauds, sortir les froids au dernier moment", "Keep hot dishes hot, take cold ones out at the last minute"]], apres: [["Mettre les restes au frigo dans les 2 heures", "Refrigerate leftovers within 2 hours"], ...AFTER] },
      ko: ["Une plaque en panne ? Fais une salade ou un plat au four à la place.", "A hob broken? Make a salad or an oven dish instead."] },
    { id: "loup", e: "🐺", n: ["Soirée Loup Garou", "Werewolf night"], p: "8-20", b: ["0 €", "€0"], prep: 15, d: ["Aucun matériel : le téléphone distribue les rôles.", "No equipment: the phone deals the roles."], link: ["", "Lancer avec le groupe", "Start with the group"],
      s: { semaine: [ROOM, CALL], veille: [["Choisir le meneur et relire les rôles", "Pick the host and read the roles"], REM], heure: [["Mettre les chaises en cercle, lumière douce", "Chairs in a circle, soft light"], ["Écrire les prénoms dans « Le groupe de ce soir », plus haut", "Write the names in “Tonight's group”, above"]], pendant: [["Première partie avec peu de rôles, pour apprendre", "First game with few roles, to learn"], ["Donner un rôle aux éliminés : bruitages, gardien du temps", "Give eliminated players a job: sound effects, timekeeper"]], apres: AFTER },
      ko: ["Moins de 8 ? Joue à l'Imposteur, il marche dès 3 joueurs.", "Fewer than 8? Play Impostor, it works from 3 players."] },
    { id: "karaoke", e: "🎤", n: ["Karaoké", "Karaoke"], p: "6-25", b: ["0 à 2 €", "€0 to €2"], prep: 30, d: ["Chacun choisit sa chanson depuis son téléphone.", "Everyone picks a song on their phone."], link: ["#/ads/seek", "Chercher un organisateur pour animer", "Find an organiser to host"],
      s: { semaine: [ROOM, ["Trouver un organisateur : lui seul lance le karaoké sur le projecteur", "Find an organiser: only they can start karaoke on the projector"], CALL], veille: [["Prévenir les voisins de l'horaire", "Tell the neighbours the times"], REM], heure: [["Tester le son et une chanson entière", "Test the sound and one whole song"]], pendant: [["Commencer par une chanson que tout le monde connaît", "Start with a song everyone knows"], ["Chanter en groupe pour les timides", "Sing in groups for shy people"], ["Baisser le son après 22 h", "Lower the volume after 10 pm"]], apres: AFTER },
      ko: ["Pas de paroles à l'écran ? Cherche la version karaoké sur YouTube.", "No lyrics on screen? Search YouTube for the karaoke version."] }
  ];
  function drawKits(box) {
    const q = fr ? 0 : 1, S = get(LSK, { id: "", done: {} }), k = K.find((x) => x.id === S.id), all = k ? Object.entries(k.s).flatMap(([w, L]) => L.map((_, i) => `${k.id}.${w}.${i}`)) : [], n = all.filter((x) => S.done[x]).length;
    box.innerHTML = `<h2>🎁 ${e(t("Soirées clés en main", "Ready-made parties"))}</h2><p class="card-meta">${e(t("Tu n'as jamais organisé ? Choisis une soirée et coche les étapes une par une.", "Never organised anything? Pick a party and tick off the steps one by one."))}</p>
      <div class="k-chips">${K.map((x) => `<button type="button" class="chip ${x === k ? "is-active" : ""}" data-kit="${x.id}" aria-pressed="${x === k}">${x.e} ${e(x.n[q])}</button>`).join("")}</div>
      ${k ? `<h3>${k.e} ${e(k.n[q])}</h3><p>${e(k.d[q])}</p><p class="card-meta">👥 ${k.p} · 💶 ${e(k.b[q])} ${e(t("par personne environ", "per person or so"))} · ⏱️ ${k.prep} min ${e(t("d'installation", "to set up"))}</p>
        <div class="vv-prog"><span style="width:${Math.round(100 * n / all.length)}%"></span></div><p class="card-meta">${n} / ${all.length}</p>
        ${Object.entries(k.s).map(([w, L]) => `<h4>${e(WHEN[w][q])}</h4><ul class="k-steps kit-l">${L.map((x, i) => { const id = `${k.id}.${w}.${i}`; return `<li><label><input type="checkbox" data-kdone="${id}" ${S.done[id] ? "checked" : ""}> <span>${e(x[q])}</span></label></li>`; }).join("")}</ul>`).join("")}
        <p class="notice">🛟 ${e(k.ko[q])}</p>
        <div class="btn-row"><button type="button" class="btn btn-primary" data-kitprop>💡 ${e(t("Proposer cette soirée", "Suggest this party"))}</button><button type="button" class="btn" data-kitmsg>📤 ${e(t("Message pour le groupe", "Message for the group"))}</button>
          <a class="btn" href="${e(k.id === "loup" ? wolfUrl(group()) : k.link[0])}" ${k.id === "loup" || /^http/.test(k.link[0]) ? 'target="_blank" rel="noopener"' : ""}>${e(k.link[1 + q])} →</a>${n ? `<button type="button" class="btn btn-sm" data-kitreset>${e(t("Tout décocher", "Untick all"))}</button>` : ""}</div>` : ""}`;
    box.onclick = async (ev) => {
      const b = ev.target.closest("[data-kit]");
      if (b) { set(LSK, { ...S, id: S.id === b.dataset.kit ? "" : b.dataset.kit }); return drawKits(box); }
      if (ev.target.closest("[data-kitreset]")) { all.forEach((x) => delete S.done[x]); set(LSK, S); return drawKits(box); }
      if (ev.target.closest("[data-kitprop]")) { LEONE_DRAFT.set("prop", { title: k.n[q], desc: `${k.d[q]} (${k.p} ${t("personnes", "people")})`, needs: "" }); location.hash = "#/propose"; }
      if (ev.target.closest("[data-kitmsg]")) {
        const text = `${k.e} ${k.n[q]} !\n${k.d[q]}\n🗓️ ${t("Quand : à compléter", "When: to fill in")}\n📍 ${t("Où : salle commune", "Where: common room")}\n${t("Qui vient ? Réponds ici ou sur le site :", "Who's in? Reply here or on the site:")} ${location.href.split("#")[0]}`;
        try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); c.toast(t("Message copié ✓", "Message copied ✓")); } } catch (x) { if (!x || x.name !== "AbortError") prompt("", text); }
      }
    };
    box.onchange = (ev) => { const i = ev.target.closest("[data-kdone]"); if (!i) return; if (i.checked) S.done[i.dataset.kdone] = 1; else delete S.done[i.dataset.kdone]; set(LSK, S); const y = window.scrollY; drawKits(box); window.scrollTo(0, y); };
  }
  function render(ctx, g, k) { c = ctx; fr = isFr(c); e = c.esc; t = (a, b) => (fr ? a : b); gBox = g; drawGroup(); drawKits(k); drawNight(ctx); }
  window.LEONE_KITS = { render, fromParty, wolfUrl, nightUrl, nightHTML, group };
})();
