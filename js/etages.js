/* LEONE — 🏢 Organiser → Voisins par étage (#/admin/etages, #/admin/etages/<niveau>) : qui habite où, sur le plan de chaque étage.
   Propriétaire seulement. Rien de tout cela n'est dans le code (dépôt public) : ni nom, ni numéro de logement, ni image de plan.
   Tout est dans la table « floor_plans », lisible par le seul compte qui l'a écrit, et jamais gardé dans le navigateur (sauf mode démo).
   Logement = { id, no, who, x, y } ; x et y sont des fractions du plan (0 à 1), null si pas encore placé.
   Dessiné à la main, un logement a aussi w et h (x, y = coin haut gauche). Salle ou couloir dessiné = { id, k: "salle" | "couloir", name, x, y, w, h },
   rangé dans la même liste « flats » : d'où isFlat(). */
(function () {
  "use strict";
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const IMG = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/, MAX = 60, TOP = 30;
  const name = (c, n) => (isFr(c) ? (n === 0 ? "Rez-de-chaussée" : n < 0 ? `Sous-sol ${-n}` : `Étage ${n}`) : n === 0 ? "Ground floor" : n < 0 ? `Basement ${-n}` : `Floor ${n}`);
  const short = (n) => (n === 0 ? "RDC" : String(n));
  const byNo = (a, b) => String(a.no || "~").localeCompare(String(b.no || "~"), "fr", { numeric: true });
  const isFlat = (x) => !x.k;
  const GX = 40, GY = 25; // quadrillage du dessin (le plan sans image est au format 8:5, donc en carrés)
  const r4 = (v) => Math.round(v * 1e4) / 1e4;
  const here = () => location.hash.startsWith("#/admin/etages");
  const newId = () => [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const toData = (blob) => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(blob); });

  /* ---------- schéma dessiné d'après ce que l'organisateur écrit, un champ par côté du couloir ----------
     « 201:5 » = appartement 201 de 5 chambres (2011 à 2015, comme sur les annonces de Colonies) ; « 903:1 » ou « 903 » = un seul logement ;
     « Laverie » = une salle. Rien n'est deviné : seuls l'ordre, les numéros et le nombre de chambres sont écrits. */
  function parseSide(s) {
    return String(s || "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 20).map((x) => {
      const m = x.match(/^(\d{1,5})\s*(?::\s*(\d{1,2}))?$/);
      return m ? { no: m[1], rooms: Math.min(9, Math.max(1, Number(m[2] || 1))) } : { text: x.slice(0, 30) };
    });
  }
  function sketch(c, sides) {
    const out = [], M = 0.02, B = 0.4, K = 0.16, box = (o, x, y, w, h) => out.push({ ...o, x: r4(x), y: r4(y), w: r4(w), h: r4(h) });
    sides.forEach((L, side) => {
      const y = side ? M + B + K : M, unit = (1 - 2 * M) / L.reduce((a, z) => a + (z.rooms || 2) + 0.6, 0); let x = M;
      L.forEach((z) => {
        const w = unit * ((z.rooms || 2) + 0.6), R = B * 0.7; // chambres côté façade, pièce commune côté couloir
        if (z.text) box({ k: "salle", name: z.text }, x, y, w, B);
        else if (z.rooms === 1) box({ no: z.no }, x, y, w, B);
        else {
          box({ k: "salle", name: (isFr(c) ? "Appt " : "Flat ") + z.no }, x, side ? y : y + R, w, B - R);
          for (let i = 0; i < z.rooms; i++) box({ no: z.no + (i + 1) }, x + (i * w) / z.rooms, side ? y + B - R : y, w / z.rooms, R);
        }
        x += w;
      });
    });
    box({ k: "couloir", name: isFr(c) ? "Couloir" : "Corridor" }, M, M + B, 1 - 2 * M, K);
    return out;
  }
  /** « 3-8 » ou « 3, 5 » : étages visés */
  const range = (s) => [...new Set(String(s).split(",").flatMap((p) => { const m = p.trim().match(/^(\d{1,2})(?:\s*-\s*(\d{1,2}))?$/); if (!m) return []; const a = Number(m[1]), b = Number(m[2] || m[1]); return Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i); }))].filter((n) => n <= TOP);

  let waiting = 0; // enregistrements pas encore confirmés par la base
  window.addEventListener("beforeunload", (e) => { if (waiting) e.preventDefault(); });

  async function render(c, tabs, id) {
    if (!Store.isOwner) { location.replace("#/admin"); return; }
    const root = c.$("#adminRoot"), e = c.esc, t = (a, b) => (isFr(c) ? a : b), floors = await Store.floors();
    if (!here()) return;
    const head = `<div class="admin-bar"><h2>🏢 ${e(t("Voisins par étage", "Neighbours by floor"))}</h2></div>
      <p class="card-meta">🔒 ${e(t("Seul ton compte peut lire cette page : ni les autres organisateurs, ni les résidents. Un prénom suffit. Efface-le quand la personne déménage ou te le demande.", "Only your account can read this page: not other organisers, not residents. A first name is enough. Erase it when the person moves out or asks you to."))}</p>`;
    if (!floors) { root.innerHTML = `${tabs}<section class="panel">${head}<p class="notice">⚙️ ${e(t("Pour activer cette page, il faut d'abord relancer supabase.sql dans Supabase.", "To turn this page on, supabase.sql must first be run again in Supabase."))}</p></section>`; return; }
    floors.sort((a, b) => b.n - a.n);
    const cur = /^-?\d+$/.test(id || "") ? floors.find((f) => f.n === Number(id)) : null;
    if (id && !cur) { location.replace("#/admin/etages"); return; }
    const chip = (on, href, txt, label) => `<a class="chip ${on ? "is-active" : ""}" href="${href}" ${on ? 'aria-current="page"' : ""} ${label ? `aria-label="${e(label)}"` : ""}>${e(txt)}</a>`;
    const menu = floors.length ? `<nav class="k-tabs et-tabs" aria-label="${e(t("Étages", "Floors"))}">${chip(!cur, "#/admin/etages", t("Tous", "All"))}${floors.slice().reverse().map((f) => chip(f === cur, `#/admin/etages/${f.n}`, short(f.n), name(c, f.n))).join("")}</nav>` : "";
    if (cur) return renderFloor(c, root, tabs, head + menu, cur, floors);

    const free = []; for (let n = -3; n <= TOP; n++) if (!floors.some((f) => f.n === n)) free.push(n);
    const next = floors.length ? Math.min(TOP, floors[0].n + 1) : 0;
    root.innerHTML = `${tabs}<section class="panel">${head}${menu}
      ${floors.length ? `<div class="field"><label class="sr-only" for="etQ">${e(t("Chercher", "Search"))}</label><input type="text" id="etQ" autocomplete="off" placeholder="🔍 ${e(t("Chercher un voisin ou un logement", "Find a neighbour or a flat"))}"></div>` : `<p class="empty">${e(t("Aucun étage pour l'instant. Ajoute le premier ci-dessous.", "No floor yet. Add the first one below."))}</p>`}
      <div id="etAll"></div>
      <form class="et-add" id="etAdd"><label class="field"><span>${e(t("Ajouter un étage", "Add a floor"))}</span><select name="n">${free.map((n) => `<option value="${n}" ${n === next ? "selected" : ""}>${e(name(c, n))}</option>`).join("")}</select></label><button class="btn btn-primary" type="submit">＋ ${e(t("Ajouter", "Add"))}</button></form></section>`;
    const draw = (q) => {
      const w = norm(q).split(/\s+/).filter(Boolean);
      const out = floors.map((f) => {
        const L = f.flats.filter(isFlat).sort(byNo).filter((x) => w.every((k) => norm(`${x.no} ${x.who}`).includes(k)));
        if (w.length && !L.length) return "";
        return `<section class="et-floor"><h3><a href="#/admin/etages/${f.n}">${e(name(c, f.n))}</a></h3>${L.length ? `<ul>${L.map((x) => `<li><a href="#/admin/etages/${f.n}"><b>${e(x.no || "?")}</b> ${x.who ? e(x.who) : `<i>${e(t("personne noté", "nobody noted"))}</i>`}</a></li>`).join("")}</ul>` : `<p class="card-meta">${e(t("Aucun logement noté.", "No flat noted."))}</p>`}</section>`;
      }).join("");
      c.$("#etAll").innerHTML = out || (floors.length ? `<p class="empty">${e(t("Personne à ce nom.", "Nobody by that name."))}</p>` : "");
    };
    draw("");
    if (c.$("#etQ")) c.$("#etQ").oninput = (ev) => draw(ev.target.value);
    c.$("#etAdd").onsubmit = async (ev) => {
      ev.preventDefault(); const n = Number(ev.target.n.value), b = ev.target.querySelector("button"); b.disabled = true;
      try { await Store.saveFloor(n, []); location.hash = `#/admin/etages/${n}`; } catch (x) { b.disabled = false; c.toast(c.errMsg(x)); }
    };
  }

  async function renderFloor(c, root, tabs, head, f, floors) {
    const e = c.esc, t = (a, b) => (isFr(c) ? a : b), flats = f.flats; // logements et formes dessinées
    let img = f.img ? await Store.floorImg(f.n) : "", moving = null, timer = 0, queue = Promise.resolve();
    let draw = false, tool = "logement", cur = null, drag = null; const undo = [];
    if (!here()) return;
    if (!IMG.test(img || "")) img = "";
    const ex = f.n > 0 ? f.n : "";
    root.innerHTML = `${tabs}<section class="panel">${head}
      <h3>${e(name(c, f.n))}</h3><div class="et-tools" id="etTools"></div><p class="card-meta" id="etHint" role="status"></p><div id="etPlan"></div><div class="et-tools et-sel" id="etSel" hidden></div>
      <details class="oa-row"><summary>📑 ${e(t("Copier cet étage vers d'autres", "Copy this floor to others"))}</summary>
        <p class="card-meta">${e(t("Le plan et les numéros sont copiés (201 devient 301), jamais les prénoms. Un étage déjà rempli n'est pas touché.", "The plan and numbers are copied (201 becomes 301), never the names. A floor already filled in is left alone."))}</p>
        <form id="etCp" class="et-add"><label class="field"><span>${e(t("Étages (ex. 3-8)", "Floors (e.g. 3-8)"))}</span><input type="text" name="to" maxlength="40" autocomplete="off" placeholder="3-8"></label><button class="btn" type="submit">${e(t("Copier", "Copy"))}</button></form></details>
      <details class="oa-row" id="etSk"><summary>⚡ ${e(t("Dessiner tout seul d'après une liste", "Draw automatically from a list"))}</summary>
        <p class="card-meta">${e(t("Écris les appartements dans l'ordre du couloir, séparés par des virgules, avec leur nombre de chambres après « : ». Une salle s'écrit par son nom. Tu peux ensuite tout corriger à la main.", "Write the flats in corridor order, separated by commas, with their number of bedrooms after “:”. A room is written by its name. You can then fix everything by hand."))}</p>
        <form id="etSkF"><label class="field"><span>${e(t("D'un côté du couloir", "One side of the corridor"))}</span><input type="text" name="a" maxlength="300" autocomplete="off" placeholder="${ex}01:5, ${ex}03:4"></label><label class="field"><span>${e(t("De l'autre côté", "The other side"))}</span><input type="text" name="b" maxlength="300" autocomplete="off" placeholder="${ex}02:3, ${e(t("Laverie", "Laundry"))}"></label><button class="btn btn-primary" type="submit">${e(t("Dessiner", "Draw"))}</button></form></details>
      <details class="oa-row"><summary>🖼️ ${e(t("Utiliser une image comme fond", "Use a picture as background"))}</summary><p class="card-meta">${e(t("Une photo ou une capture du plan. Tu peux dessiner par-dessus.", "A photo or screenshot of the plan. You can draw on top of it."))}</p>
        <div class="btn-row"><label class="btn btn-sm et-file"><span id="etImgT"></span><input type="file" accept="image/*" class="sr-only" id="etImg"></label><button type="button" class="btn btn-sm" id="etNoImg">${e(t("Retirer l'image", "Remove the picture"))}</button></div></details>
      <h3>${e(t("Logements", "Flats"))}</h3><div id="etList"></div>
      <div class="btn-row"><button type="button" class="btn" id="etNew">＋ ${e(t("Ajouter un logement", "Add a flat"))}</button><button type="button" class="btn btn-sm btn-danger" id="etDel">${e(t("Supprimer l'étage", "Delete this floor"))}</button><span id="etSt" role="status"></span></div></section>`;
    const $ = c.$, st = (s) => { const x = $("#etSt"); if (x) x.textContent = s; };

    // un seul envoi à la fois, toujours avec le dernier état
    const push = () => {
      clearTimeout(timer); if (timer) { timer = 0; waiting--; }
      waiting++; st(t("Enregistrement…", "Saving…"));
      const data = JSON.parse(JSON.stringify(flats));
      queue = queue.then(() => Store.saveFloor(f.n, data)).then(() => { waiting--; st(t("Enregistré ✓", "Saved ✓")); }, (x) => { waiting--; st(t("Pas enregistré", "Not saved")); c.toast(c.errMsg(x)); });
      return queue;
    };
    const later = () => { if (timer) clearTimeout(timer); else waiting++; timer = setTimeout(push, 700); st(t("Enregistrement…", "Saving…")); };

    /* ---------- affichage ---------- */
    const TOOLS = [["logement", "🏠", t("Logement", "Flat")], ["salle", "🛋️", t("Salle", "Room")], ["couloir", "🚶", t("Couloir", "Corridor")]];
    const label = (x) => (isFlat(x) ? `${x.no || "?"}${x.who ? ` ${x.who}` : ""}` : x.name || TOOLS.find((z) => z[0] === x.k)[2]);
    const pct = (v) => `${(v * 100).toFixed(2)}%`;
    const inside = (x) => (isFlat(x) ? `<b>${e(x.no || "?")}</b>${x.who ? `<small>${e(x.who)}</small>` : ""}` : `<span>${e(x.name)}</span>`);
    const shape = (x) => {
      const at = `data-id="${e(x.id)}" aria-label="${e(label(x))}"`, on = x.who ? "is-on" : "", sel = x === cur || x === moving ? "is-cur" : "";
      if (!x.w) return `<button type="button" class="et-pin ${on} ${sel}" ${at} style="left:${pct(x.x)};top:${pct(x.y)}">${inside(x)}</button>`;
      const css = `style="left:${pct(x.x)};top:${pct(x.y)};width:${pct(x.w)};height:${pct(x.h)}"`;
      return isFlat(x) || draw ? `<button type="button" class="et-box ${on} ${sel} ${x.k ? `k-${x.k}` : ""}" ${at} ${css}>${inside(x)}${draw && x === cur ? '<i class="et-grip" aria-hidden="true"></i>' : ""}</button>` : `<div class="et-box k-${x.k}" ${css}>${inside(x)}</div>`;
    };
    const plan = () => {
      const S = flats.filter((x) => x.x != null), drawn = S.some((x) => x.w), show = draw || img || S.length > 0;
      $("#etImgT").textContent = img ? t("Changer l'image", "Change the picture") : t("Choisir l'image", "Choose the picture"); $("#etNoImg").hidden = !img;
      $("#etHint").textContent = moving ? t(`Touche le plan pour placer le logement ${moving.no || "?"}.`, `Tap the plan to place flat ${moving.no || "?"}.`)
        : draw ? t("Choisis une forme, puis glisse sur le quadrillage pour la tracer. Touche une forme pour la déplacer ; tire son coin orange pour l'agrandir.", "Pick a shape, then drag on the grid to draw it. Touch a shape to move it; pull its orange corner to resize it.")
          : img && !drawn ? t("Touche le plan à l'endroit d'un logement pour l'ajouter.", "Tap the plan where a flat is to add it.")
            : show ? t("Touche un logement pour noter qui y habite.", "Tap a flat to note who lives there.") : t("Pas encore de plan pour cet étage : dessine-le, même si les tailles ne sont pas justes.", "No plan for this floor yet: draw it, even if the sizes are off.");
      // les éléments sont dessinés du plus grand au plus petit : une petite pièce reste visible sur une grande
      $("#etPlan").innerHTML = show ? `<div class="et-plan ${img ? "has-img" : "is-drawn"} ${draw ? "is-draw" : ""} ${moving ? "is-moving" : ""}">${img ? `<img src="${img}" draggable="false" alt="${e(t("Plan", "Plan"))} ${e(name(c, f.n))}">` : ""}${S.sort((a, b) => (b.w || 0) * (b.h || 0) - (a.w || 0) * (a.h || 0)).map(shape).join("")}</div>` : "";
    };
    const tools = () => {
      $("#etTools").innerHTML = draw ? `${TOOLS.map(([k, i, l]) => `<button type="button" class="chip ${k === tool ? "is-active" : ""}" data-tool="${k}" aria-pressed="${k === tool}">${i} ${e(l)}</button>`).join("")}<button type="button" class="btn btn-sm" data-undo ${undo.length ? "" : "disabled"}>↩️ ${e(t("Annuler", "Undo"))}</button><button type="button" class="btn btn-sm btn-primary" data-draw>✓ ${e(t("Terminer", "Done"))}</button>`
        : `<button type="button" class="btn btn-primary" data-draw>✏️ ${e(flats.some((x) => x.w) ? t("Modifier le dessin", "Edit the drawing") : t("Dessiner le plan à la main", "Draw the plan by hand"))}</button>`;
    };
    const selBar = () => {
      const b = $("#etSel"); b.hidden = !draw;
      b.innerHTML = draw && cur ? `<input type="text" maxlength="${isFlat(cur) ? 12 : 30}" value="${e(isFlat(cur) ? cur.no : cur.name)}" autocomplete="off" aria-label="${e(isFlat(cur) ? t("Numéro du logement", "Flat number") : t("Nom de la salle", "Room name"))}" placeholder="${e(isFlat(cur) ? "N°" : t("Nom", "Name"))}"><button type="button" class="btn btn-sm" data-dup>⧉ ${e(t("Dupliquer", "Duplicate"))}</button><button type="button" class="btn btn-sm btn-danger" data-rm>${e(t("Effacer", "Erase"))}</button>`
        : draw ? `<span class="card-meta">${e(t("Touche une forme pour changer son numéro ou son nom.", "Tap a shape to change its number or name."))}</span>` : "";
    };
    const list = () => {
      const L = flats.filter(isFlat), can = img || flats.some((x) => x.w);
      $("#etList").innerHTML = L.length ? L.sort(byNo).map((x) => { const mv = x.x == null ? t("Placer", "Place") : t("Déplacer", "Move"); return `<div class="et-row" data-id="${e(x.id)}"><input type="text" data-k="no" maxlength="12" value="${e(x.no)}" placeholder="N°" aria-label="${e(t("Numéro du logement", "Flat number"))}"><input type="text" data-k="who" maxlength="80" value="${e(x.who)}" autocomplete="off" placeholder="${e(t("Prénom", "First name"))}" aria-label="${e(t("Qui habite là", "Who lives there"))}">${can && !x.w ? `<button type="button" class="btn btn-sm" data-mv aria-label="${e(mv)} ${e(x.no)}">📍<span> ${e(mv)}</span></button>` : ""}<button type="button" class="btn btn-sm btn-danger" data-rm aria-label="${e(t("Retirer le logement", "Remove flat"))} ${e(x.no)}">✕</button></div>`; }).join("") : `<p class="empty">${e(t("Aucun logement noté.", "No flat noted."))}</p>`;
    };
    const all = () => { tools(); plan(); selBar(); list(); };
    const focus = (id, k) => { const r = [...c.$$("#etList .et-row")].find((z) => z.dataset.id === id), i = r && r.querySelector(`[data-k=${k}]`); if (i) { i.focus(); i.scrollIntoView({ block: "center" }); } };
    const byId = (el) => { const r = el.closest("[data-id]"); return r && flats.find((x) => x.id === r.dataset.id); };
    const room = (x) => { // place restante ?
      if (flats.filter((z) => isFlat(z) === isFlat(x)).length < MAX) return true;
      c.toast(t(`${MAX} au maximum par étage.`, `${MAX} at most per floor.`)); return false;
    };
    const add = (x, y) => { const n = { id: newId(), no: "", who: "", x, y }; if (!room(n)) return; flats.push(n); plan(); list(); push(); focus(n.id, "no"); };
    const remove = (x) => {
      if (x.who && !confirm(t("Retirer ce logement et le nom noté ?", "Remove this flat and the name?"))) return false;
      flats.splice(flats.indexOf(x), 1); if (moving === x) moving = null; if (cur === x) cur = null; return true;
    };

    /* ---------- dessin à la main ---------- */
    const keep = () => { undo.push(JSON.stringify(flats)); if (undo.length > 40) undo.shift(); };
    const back = () => { // annuler ne touche jamais aux prénoms
      const who = new Map(flats.filter(isFlat).map((x) => [x.id, x.who])), old = JSON.parse(undo.pop());
      old.forEach((x) => { if (who.has(x.id)) x.who = who.get(x.id); }); flats.splice(0, flats.length, ...old); cur = null; all(); push();
    };
    // numéro suivant, proposé seulement : on peut le remplacer tout de suite
    const nextNo = (no) => { const m = String(no || "").match(/^(.*?)(\d+)$/); return m ? m[1] + String(Number(m[2]) + 1).padStart(m[2].length, "0") : ""; };
    const freeNo = (from) => { let n = from; for (let i = 0; n && i < 99 && flats.some((x) => x.no === n); i++) n = nextNo(n); return n; };
    const make = (k, x, y, w, h) => (k === "logement" ? { id: newId(), no: freeNo(nextNo((flats.filter((z) => isFlat(z) && z.w).pop() || {}).no) || `${ex}01`), who: "", x, y, w, h } : { id: newId(), k, name: TOOLS.find((z) => z[0] === k)[2], x, y, w, h });
    const lim = (v, a, b) => Math.min(b, Math.max(a, v));
    const nameIt = () => { const i = $("#etSel input"); if (i) { i.focus({ preventScroll: true }); i.select(); } };
    const grid = (v, G) => Math.round(v * G) / G;
    const pos = (ev, r) => [lim((ev.clientX - r.left) / r.width, 0, 1), lim((ev.clientY - r.top) / r.height, 0, 1)];
    const P = $("#etPlan");
    // pendant le geste, on ne refait pas le plan : sur téléphone, retirer l'élément touché couperait le geste
    const paint = () => {
      const box = P.querySelector(".et-plan"), els = [...box.querySelectorAll("[data-id]")]; let el = cur && els.find((z) => z.dataset.id === cur.id);
      els.forEach((z) => z.classList.toggle("is-cur", z === el)); if (!cur) return;
      if (!el) { box.insertAdjacentHTML("beforeend", shape(cur)); el = box.lastElementChild; }
      el.style.left = pct(cur.x); el.style.top = pct(cur.y); if (cur.w) { el.style.width = pct(cur.w); el.style.height = pct(cur.h); }
    };
    P.onpointerdown = (ev) => {
      const box = ev.target.closest(".et-plan"); if (!draw || !box || moving || drag || ev.button) return;
      ev.preventDefault(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      const r = box.getBoundingClientRect(), [x, y] = pos(ev, r), hit = byId(ev.target);
      try { P.setPointerCapture(ev.pointerId); } catch (x2) { /* pointeur déjà relâché */ }
      drag = { id: ev.pointerId, r, x, y, before: JSON.stringify(flats), moved: false, mouse: ev.pointerType === "mouse" };
      if (hit) { cur = hit; drag.how = ev.target.closest(".et-grip") ? "size" : "move"; drag.o = { x: hit.x, y: hit.y, w: hit.w, h: hit.h }; } else { cur = null; drag.how = "new"; }
      paint(); selBar();
    };
    P.onpointermove = (ev) => {
      if (!drag || ev.pointerId !== drag.id) return;
      const [x, y] = pos(ev, drag.r);
      if (!drag.moved && Math.hypot((x - drag.x) * drag.r.width, (y - drag.y) * drag.r.height) < 6) return;
      if (drag.how === "new" && !cur) { const n = make(tool, 0, 0, 1 / GX, 1 / GY); if (!room(n)) { drag = null; return; } flats.push(n); cur = n; }
      drag.moved = true; const o = drag.o;
      if (drag.how === "new") {
        const x0 = Math.floor(Math.min(x, drag.x) * GX) / GX, y0 = Math.floor(Math.min(y, drag.y) * GY) / GY, x1 = Math.ceil(Math.max(x, drag.x) * GX) / GX, y1 = Math.ceil(Math.max(y, drag.y) * GY) / GY;
        Object.assign(cur, { x: r4(x0), y: r4(y0), w: r4(Math.max(1 / GX, x1 - x0)), h: r4(Math.max(1 / GY, y1 - y0)) });
      } else if (drag.how === "size") { cur.w = r4(lim(grid(o.x + o.w + x - drag.x, GX) - o.x, 1 / GX, 1 - o.x)); cur.h = r4(lim(grid(o.y + o.h + y - drag.y, GY) - o.y, 1 / GY, 1 - o.y)); }
      else { cur.x = r4(lim(grid(o.x + x - drag.x, GX), 0, 1 - (o.w || 0))); cur.y = r4(lim(grid(o.y + y - drag.y, GY), 0, 1 - (o.h || 0))); }
      paint();
    };
    P.onpointerup = P.onpointercancel = (ev) => {
      if (!drag || ev.pointerId !== drag.id) return;
      const d = drag; drag = null;
      if (ev.type === "pointercancel" && d.moved) { flats.splice(0, flats.length, ...JSON.parse(d.before)); cur = null; all(); return; }
      if (d.how === "new" && !d.moved && ev.type === "pointerup") { // simple touche : une forme de taille moyenne
        const w = 6 / GX, h = 6 / GY, n = make(tool, r4(lim(Math.floor(d.x * GX) / GX, 0, 1 - w)), r4(lim(Math.floor(d.y * GY) / GY, 0, 1 - h)), w, r4(h));
        if (room(n)) { flats.push(n); cur = n; d.moved = true; }
      }
      if (d.moved) { undo.push(d.before); if (undo.length > 40) undo.shift(); push(); }
      all(); if (d.how === "new" && cur && d.mouse) nameIt();
    };
    P.onkeydown = (ev) => { // flèches : déplacer la forme ; Maj + flèches : l'agrandir ; Suppr : l'effacer
      const x = draw && byId(ev.target); if (!x) return;
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
      if (d) {
        ev.preventDefault(); keep(); cur = x;
        if (ev.shiftKey && x.w) { x.w = r4(lim(x.w + d[0] / GX, 1 / GX, 1 - x.x)); x.h = r4(lim(x.h + d[1] / GY, 1 / GY, 1 - x.y)); } else { x.x = r4(lim(x.x + d[0] / GX, 0, 1 - (x.w || 0))); x.y = r4(lim(x.y + d[1] / GY, 0, 1 - (x.h || 0))); }
        later();
      } else if (ev.key === "Delete" || ev.key === "Backspace") { ev.preventDefault(); keep(); if (!remove(x)) { undo.pop(); return; } push(); } else if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); cur = x; } else return;
      all(); const z = [...c.$$("#etPlan [data-id]")].find((q) => q.dataset.id === x.id); if (ev.key === "Enter" || ev.key === " ") nameIt(); else if (z) z.focus();
    };
    P.onclick = (ev) => {
      const box = ev.target.closest(".et-plan"); if (!box) return;
      if (draw && !moving) return;
      const hit = byId(ev.target); if (hit && !moving) { focus(hit.id, "who"); return; }
      const [x, y] = pos(ev, box.getBoundingClientRect());
      if (moving) {
        if (img) { moving.x = r4(x); moving.y = r4(y); } else { const w = 6 / GX, h = 6 / GY; Object.assign(moving, { w, h: r4(h), x: r4(lim(Math.floor(x * GX) / GX, 0, 1 - w)), y: r4(lim(Math.floor(y * GY) / GY, 0, 1 - h)) }); }
        moving = null; all(); push();
      } else if (img && !flats.some((z) => z.w)) add(r4(x), r4(y));
    };
    $("#etTools").onclick = (ev) => {
      const b = ev.target.closest("button"); if (!b) return;
      if (b.dataset.tool) { tool = b.dataset.tool; cur = null; plan(); selBar(); tools(); } else if ("undo" in b.dataset) { if (undo.length) back(); } else { draw = !draw; cur = moving = null; all(); if (draw) P.scrollIntoView({ block: "center" }); }
    };
    $("#etSel").oninput = (ev) => { if (!cur) return; cur[isFlat(cur) ? "no" : "name"] = ev.target.value.trim(); plan(); later(); };
    $("#etSel").onchange = list;
    $("#etSel").onclick = (ev) => {
      if (!cur) return;
      if (ev.target.closest("[data-rm]")) { keep(); if (!remove(cur)) { undo.pop(); return; } all(); push(); }
      if (ev.target.closest("[data-dup]")) { // à côté, avec le numéro suivant ; à la ligne s'il n'y a plus la place
        if (!room(cur)) return; keep(); const n = { ...cur, id: newId() }; if (isFlat(n)) { n.no = freeNo(nextNo(cur.no)); n.who = ""; }
        const w = n.w || 0.05, h = n.h || 0.05; if (n.x + 2 * w <= 1.0005) n.x = r4(n.x + w); else n.y = r4(lim(n.y + h, 0, 1 - h));
        flats.push(n); cur = n; all(); push();
      }
    };
    all();

    /* ---------- liste, image, liste automatique, copie ---------- */
    $("#etList").oninput = (ev) => { const x = byId(ev.target); if (!x) return; x[ev.target.dataset.k] = ev.target.value.trim(); plan(); later(); };
    $("#etList").onclick = (ev) => {
      const x = byId(ev.target); if (!x) return;
      if (ev.target.closest("[data-mv]")) { moving = x; plan(); P.scrollIntoView({ block: "center" }); }
      if (ev.target.closest("[data-rm]") && remove(x)) { all(); push(); }
    };
    $("#etNew").onclick = () => add(null, null);
    $("#etImg").onchange = async (ev) => {
      const file = ev.target.files[0]; ev.target.value = ""; if (!file) return;
      try { const d = await toData(await Store.compressImage(file, 1600, 0.8)); if (!IMG.test(d)) throw new Error("IMAGE"); await Store.saveFloorImg(f.n, d); img = d; f.img = true; all(); c.toast(t("Plan enregistré ✓", "Plan saved ✓")); } catch (x) { c.toast(c.errMsg(x)); }
    };
    $("#etNoImg").onclick = async () => {
      if (!confirm(t("Retirer l'image du plan ? Les logements et le dessin restent.", "Remove the plan picture? The flats and the drawing stay."))) return;
      try { await Store.saveFloorImg(f.n, null); img = ""; f.img = false; moving = null; all(); } catch (x) { c.toast(c.errMsg(x)); }
    };
    $("#etSkF").onsubmit = async (ev) => {
      ev.preventDefault();
      const sides = [parseSide(ev.target.a.value), parseSide(ev.target.b.value)];
      if (!sides[0].length && !sides[1].length) { c.toast(t("Écris au moins un appartement ou une salle.", "Write at least one flat or room.")); return; }
      if ((img || flats.some((x) => x.w)) && !confirm(t("Remplacer le plan actuel de cet étage ? Les prénoms notés sont gardés.", "Replace this floor's current plan? Names are kept."))) return;
      const S = sketch(c, sides), had = flats.filter(isFlat), fresh = S.filter((p) => isFlat(p) && !had.some((x) => x.no === p.no));
      if (had.length + fresh.length > MAX) { c.toast(t(`${MAX} logements au maximum par étage.`, `${MAX} flats at most per floor.`)); return; }
      const b = ev.target.querySelector("button"); b.disabled = true;
      try {
        if (img) { await Store.saveFloorImg(f.n, null); img = ""; f.img = false; }
        keep(); cur = moving = null;
        had.forEach((x) => { const p = S.find((z) => isFlat(z) && z.no === x.no); delete x.w; delete x.h; x.x = x.y = null; if (p) Object.assign(x, p); }); // l'ancien emplacement n'a plus de sens
        flats.splice(0, flats.length, ...had, ...fresh.map((p) => ({ id: newId(), who: "", ...p })), ...S.filter((p) => p.k).map((p) => ({ id: newId(), ...p })));
        all(); await push(); P.scrollIntoView({ block: "center" });
      } catch (x) { c.toast(c.errMsg(x)); }
      b.disabled = false;
    };
    $("#etCp").onsubmit = async (ev) => {
      ev.preventDefault();
      const want = range(ev.target.to.value).filter((n) => n !== f.n), ok = want.filter((n) => !floors.some((z) => z.n === n && (z.img || z.flats.length)));
      if (!want.length) { c.toast(t("Écris par exemple 3-8.", "Write for example 3-8.")); return; }
      if (!ok.length) { c.toast(t("Ces étages sont déjà remplis.", "These floors are already filled in.")); return; }
      const b = ev.target.querySelector("button"), re = new RegExp(`(^|\\D)${f.n}(?=\\d{2})`, "g"); b.disabled = true; // 201 → 301, « Appt 201 » → « Appt 301 »
      try {
        for (const n of ok) {
          const no = (s) => String(s || "").replace(re, `$1${n}`);
          const copy = flats.map((x) => (isFlat(x) ? { ...x, id: newId(), no: no(x.no), who: "" } : { ...x, id: newId(), name: no(x.name) }));
          await Store.saveFloor(n, copy); if (img) await Store.saveFloorImg(n, img);
          floors.push({ n, flats: copy, img: !!img });
        }
        c.toast(t(`Copié vers ${ok.length} étage(s) ✓`, `Copied to ${ok.length} floor(s) ✓`) + (ok.length < want.length ? t(" Les étages déjà remplis n'ont pas changé.", " Floors already filled in were left alone.") : "")); location.hash = "#/admin/etages";
      } catch (x) { b.disabled = false; c.toast(c.errMsg(x)); }
    };
    $("#etDel").onclick = async () => {
      if (!confirm(t("Supprimer cet étage, son plan et tous les noms notés ?", "Delete this floor, its plan and every name?"))) return;
      if (timer) { clearTimeout(timer); timer = 0; waiting--; }
      try { await queue; await Store.deleteFloor(f.n); location.hash = "#/admin/etages"; } catch (x) { c.toast(c.errMsg(x)); }
    };
  }
  window.LEONE_ETAGES = { render };
})();
