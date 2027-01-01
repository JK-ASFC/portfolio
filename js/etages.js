/* LEONE — 🏢 Organiser → Voisins par étage (#/admin/etages, #/admin/etages/<niveau>) : qui habite où, sur le plan de chaque étage.
   Propriétaire seulement. Rien de tout cela n'est dans le code (dépôt public) : ni nom, ni numéro de logement, ni image de plan.
   Tout est dans la table « floor_plans », lisible par le seul compte qui l'a écrit, et jamais gardé dans le navigateur (sauf mode démo).
   Logement = { id, no, who, x, y } ; x et y sont des fractions du plan (0 à 1), null si pas encore placé. */
(function () {
  "use strict";
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const IMG = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/, MAX = 60, TOP = 30;
  const name = (c, n) => (isFr(c) ? (n === 0 ? "Rez-de-chaussée" : n < 0 ? `Sous-sol ${-n}` : `Étage ${n}`) : n === 0 ? "Ground floor" : n < 0 ? `Basement ${-n}` : `Floor ${n}`);
  const short = (n) => (n === 0 ? "RDC" : String(n));
  const byNo = (a, b) => String(a.no || "~").localeCompare(String(b.no || "~"), "fr", { numeric: true });
  const here = () => location.hash.startsWith("#/admin/etages");
  const newId = () => [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const toData = (blob) => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(blob); });

  /* ---------- schéma dessiné d'après ce que l'organisateur écrit, un champ par côté du couloir ----------
     « 201:5 » = appartement 201 de 5 chambres (2011 à 2015, comme sur les annonces de Colonies) ; « 903:1 » ou « 903 » = un seul logement ;
     « Laverie » = une salle. Rien n'est deviné : seuls l'ordre, les numéros et le nombre de chambres sont écrits. Aucun numéro n'est dans l'image. */
  function parseSide(s) {
    return String(s || "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 20).map((x) => {
      const m = x.match(/^(\d{1,5})\s*(?::\s*(\d{1,2}))?$/);
      return m ? { no: m[1], rooms: Math.min(9, Math.max(1, Number(m[2] || 1))) } : { text: x.slice(0, 30) };
    });
  }
  function sketch(c, sides) {
    const W = 1600, M = 30, B = 360, K = 120, H = 2 * (M + B) + K + 40, k = document.createElement("canvas"), g = k.getContext("2d"), pins = [];
    k.width = W; k.height = H; g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.textAlign = "center"; g.textBaseline = "middle"; g.strokeStyle = "#14123a";
    const text = (s, x, y, w, px) => { g.fillStyle = "#14123a"; do g.font = `600 ${px}px system-ui, sans-serif`; while (g.measureText(s).width > w && --px > 12); g.fillText(s, x, y, w); };
    sides.forEach((L, side) => {
      const y = side ? M + B + K : M, unit = (W - 2 * M) / L.reduce((a, z) => a + (z.rooms || 2) + 0.6, 0); let x = M;
      L.forEach((z) => {
        const w = unit * ((z.rooms || 2) + 0.6), R = B * 0.68, ry = side ? y + B - R : y; // chambres côté façade, pièce commune côté couloir
        g.fillStyle = z.text ? "#e3f4f1" : "#fff4d6"; g.fillRect(x, y, w, B);
        if (z.text) text(z.text, x + w / 2, y + B / 2, w - 16, 34);
        else if (z.rooms === 1) pins.push({ no: z.no, x: (x + w / 2) / W, y: (y + B / 2) / H });
        else for (let i = 0; i < z.rooms; i++) {
          const cw = w / z.rooms; g.fillStyle = "#fff"; g.fillRect(x + i * cw, ry, cw, R); g.lineWidth = 2; g.strokeRect(x + i * cw, ry, cw, R);
          pins.push({ no: z.no + (i + 1), x: (x + (i + 0.5) * cw) / W, y: (ry + R * (i % 2 ? 0.7 : 0.3)) / H });
        }
        g.lineWidth = 6; g.strokeRect(x, y, w, B); x += w;
      });
    });
    text(isFr(c) ? "Couloir" : "Corridor", W / 2, M + B + K / 2, W, 32);
    text(isFr(c) ? "Schéma approximatif, pas à l'échelle" : "Approximate sketch, not to scale", W / 2, H - 28, W, 24);
    return { img: k.toDataURL("image/jpeg", 0.85), pins };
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
        const L = f.flats.slice().sort(byNo).filter((x) => w.every((k) => norm(`${x.no} ${x.who}`).includes(k)));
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
    const e = c.esc, t = (a, b) => (isFr(c) ? a : b), flats = f.flats;
    let img = f.img ? await Store.floorImg(f.n) : "", moving = null, timer = 0, queue = Promise.resolve();
    if (!here()) return;
    if (!IMG.test(img || "")) img = "";
    root.innerHTML = `${tabs}<section class="panel">${head}
      <h3>${e(name(c, f.n))}</h3><p class="card-meta" id="etHint" role="status"></p><div id="etPlan"></div>
      <div class="btn-row"><label class="btn btn-sm et-file">🖼️ <span id="etImgT"></span><input type="file" accept="image/*" class="sr-only" id="etImg"></label><button type="button" class="btn btn-sm" id="etNoImg">${e(t("Retirer l'image", "Remove the picture"))}</button></div>
      <details class="oa-row" id="etSk"><summary>✏️ ${e(t("Dessiner un schéma sans image", "Draw a sketch without a picture"))}</summary>
        <p class="card-meta">${e(t("Écris les appartements dans l'ordre du couloir, séparés par des virgules, avec leur nombre de chambres après « : ». Une salle s'écrit par son nom.", "Write the flats in corridor order, separated by commas, with their number of bedrooms after “:”. A room is written by its name."))}</p>
        <form id="etSkF"><label class="field"><span>${e(t("D'un côté du couloir", "One side of the corridor"))}</span><input type="text" name="a" maxlength="300" autocomplete="off" placeholder="${f.n > 0 ? f.n : ""}01:5, ${f.n > 0 ? f.n : ""}03:4"></label><label class="field"><span>${e(t("De l'autre côté", "The other side"))}</span><input type="text" name="b" maxlength="300" autocomplete="off" placeholder="${f.n > 0 ? f.n : ""}02:3, ${e(t("Laverie", "Laundry"))}"></label><button class="btn btn-primary" type="submit">${e(t("Dessiner", "Draw"))}</button></form></details>
      <details class="oa-row"><summary>📑 ${e(t("Copier cet étage vers d'autres", "Copy this floor to others"))}</summary>
        <p class="card-meta">${e(t("Le plan et les numéros sont copiés (201 devient 301), jamais les prénoms. Un étage déjà rempli n'est pas touché.", "The plan and numbers are copied (201 becomes 301), never the names. A floor already filled in is left alone."))}</p>
        <form id="etCp" class="et-add"><label class="field"><span>${e(t("Étages (ex. 3-8)", "Floors (e.g. 3-8)"))}</span><input type="text" name="to" maxlength="40" autocomplete="off" placeholder="3-8"></label><button class="btn" type="submit">${e(t("Copier", "Copy"))}</button></form></details>
      <h3>${e(t("Logements", "Flats"))}</h3><div id="etList"></div>
      <div class="btn-row"><button type="button" class="btn btn-primary" id="etNew">＋ ${e(t("Ajouter un logement", "Add a flat"))}</button><button type="button" class="btn btn-sm btn-danger" id="etDel">${e(t("Supprimer l'étage", "Delete this floor"))}</button><span id="etSt" role="status"></span></div></section>`;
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

    const label = (x) => `${x.no || "?"}${x.who ? ` ${x.who}` : ""}`;
    const plan = () => {
      $("#etImgT").textContent = img ? t("Changer l'image", "Change the picture") : t("Mettre l'image du plan", "Add the floor plan picture"); $("#etNoImg").hidden = !img;
      $("#etHint").textContent = moving ? t(`Touche le plan pour placer le logement ${moving.no || "?"}.`, `Tap the plan to place flat ${moving.no || "?"}.`) : img ? t("Touche le plan à l'endroit d'un logement pour l'ajouter.", "Tap the plan where a flat is to add it.") : t("Pas encore de plan pour cet étage : tu peux déjà noter les logements ci-dessous.", "No plan for this floor yet: you can already note the flats below.");
      $("#etPlan").innerHTML = img ? `<div class="et-plan ${moving ? "is-moving" : ""}"><img src="${img}" alt="${e(t("Plan", "Plan"))} ${e(name(c, f.n))}">${flats.filter((x) => x.x != null).map((x) => `<button type="button" class="et-pin ${x.who ? "is-on" : ""} ${x === moving ? "is-cur" : ""}" data-id="${e(x.id)}" style="left:${(x.x * 100).toFixed(2)}%;top:${(x.y * 100).toFixed(2)}%" aria-label="${e(label(x))}"><b>${e(x.no || "?")}</b>${x.who ? `<small>${e(x.who)}</small>` : ""}</button>`).join("")}</div>` : "";
    };
    const list = () => {
      $("#etList").innerHTML = flats.length ? flats.slice().sort(byNo).map((x) => `<div class="et-row" data-id="${e(x.id)}"><input type="text" data-k="no" maxlength="12" value="${e(x.no)}" placeholder="N°" aria-label="${e(t("Numéro du logement", "Flat number"))}"><input type="text" data-k="who" maxlength="80" value="${e(x.who)}" autocomplete="off" placeholder="${e(t("Prénom", "First name"))}" aria-label="${e(t("Qui habite là", "Who lives there"))}">${img ? `<button type="button" class="btn btn-sm" data-mv aria-label="${e(x.x == null ? t("Placer", "Place") : t("Déplacer", "Move"))} ${e(x.no)}">📍<span> ${e(x.x == null ? t("Placer", "Place") : t("Déplacer", "Move"))}</span></button>` : ""}<button type="button" class="btn btn-sm btn-danger" data-rm aria-label="${e(t("Retirer le logement", "Remove flat"))} ${e(x.no)}">✕</button></div>`).join("") : `<p class="empty">${e(t("Aucun logement noté.", "No flat noted."))}</p>`;
    };
    const focus = (id, k) => { const r = [...c.$$("#etList .et-row")].find((z) => z.dataset.id === id), i = r && r.querySelector(`[data-k=${k}]`); if (i) { i.focus(); i.scrollIntoView({ block: "center" }); } };
    const add = (x, y) => {
      if (flats.length >= MAX) { c.toast(t(`${MAX} logements au maximum par étage.`, `${MAX} flats at most per floor.`)); return; }
      const n = { id: newId(), no: "", who: "", x, y };
      flats.push(n); plan(); list(); push(); focus(n.id, "no");
    };
    const find = (el) => { const r = el.closest("[data-id]"); return r && flats.find((x) => x.id === r.dataset.id); };
    plan(); list();

    $("#etPlan").onclick = (ev) => {
      const box = ev.target.closest(".et-plan"); if (!box) return;
      const pin = ev.target.closest(".et-pin"); if (pin && !moving) { focus(pin.dataset.id, "who"); return; }
      const r = box.querySelector("img").getBoundingClientRect(), cl = (v) => Math.round(Math.min(1, Math.max(0, v)) * 1e4) / 1e4;
      const x = cl((ev.clientX - r.left) / r.width), y = cl((ev.clientY - r.top) / r.height);
      if (moving) { moving.x = x; moving.y = y; moving = null; plan(); list(); push(); } else add(x, y);
    };
    $("#etList").oninput = (ev) => { const x = find(ev.target); if (!x) return; x[ev.target.dataset.k] = ev.target.value.trim(); plan(); later(); };
    $("#etList").onclick = (ev) => {
      const x = find(ev.target); if (!x) return;
      if (ev.target.closest("[data-mv]")) { moving = x; plan(); $("#etPlan").scrollIntoView({ block: "center" }); }
      if (ev.target.closest("[data-rm]")) { if (x.who && !confirm(t("Retirer ce logement et le nom noté ?", "Remove this flat and the name?"))) return; flats.splice(flats.indexOf(x), 1); if (moving === x) moving = null; plan(); list(); push(); }
    };
    $("#etNew").onclick = () => add(null, null);
    $("#etImg").onchange = async (ev) => {
      const file = ev.target.files[0]; ev.target.value = ""; if (!file) return;
      try { const d = await toData(await Store.compressImage(file, 1600, 0.8)); if (!IMG.test(d)) throw new Error("IMAGE"); await Store.saveFloorImg(f.n, d); img = d; f.img = true; plan(); list(); c.toast(t("Plan enregistré ✓", "Plan saved ✓")); } catch (x) { c.toast(c.errMsg(x)); }
    };
    $("#etSkF").onsubmit = async (ev) => {
      ev.preventDefault();
      const sides = [parseSide(ev.target.a.value), parseSide(ev.target.b.value)];
      if (!sides[0].length && !sides[1].length) { c.toast(t("Écris au moins un appartement ou une salle.", "Write at least one flat or room.")); return; }
      if (img && !confirm(t("Remplacer l'image du plan par ce schéma ? Les prénoms notés sont gardés.", "Replace the plan picture with this sketch? Names are kept."))) return;
      const s = sketch(c, sides), fresh = s.pins.filter((p) => !flats.some((x) => x.no === p.no));
      if (flats.length + fresh.length > MAX) { c.toast(t(`${MAX} logements au maximum par étage.`, `${MAX} flats at most per floor.`)); return; }
      const b = ev.target.querySelector("button"); b.disabled = true;
      try {
        await Store.saveFloorImg(f.n, s.img); img = s.img; f.img = true; moving = null;
        flats.forEach((x) => { const p = s.pins.find((z) => z.no === x.no); x.x = p ? p.x : null; x.y = p ? p.y : null; }); // l'ancien emplacement n'a plus de sens
        fresh.forEach((p) => flats.push({ id: newId(), no: p.no, who: "", x: p.x, y: p.y }));
        plan(); list(); await push(); $("#etPlan").scrollIntoView({ block: "center" });
      } catch (x) { c.toast(c.errMsg(x)); }
      b.disabled = false;
    };
    $("#etCp").onsubmit = async (ev) => {
      ev.preventDefault();
      const want = range(ev.target.to.value).filter((n) => n !== f.n), ok = want.filter((n) => !floors.some((z) => z.n === n && (z.img || z.flats.length)));
      if (!want.length) { c.toast(t("Écris par exemple 3-8.", "Write for example 3-8.")); return; }
      if (!ok.length) { c.toast(t("Ces étages sont déjà remplis.", "These floors are already filled in.")); return; }
      const from = String(f.n), b = ev.target.querySelector("button"); b.disabled = true;
      try {
        for (const n of ok) {
          const copy = flats.map((x) => ({ id: newId(), no: x.no.length > 2 && x.no.startsWith(from) ? n + x.no.slice(from.length) : x.no, who: "", x: x.x, y: x.y }));
          await Store.saveFloor(n, copy); if (img) await Store.saveFloorImg(n, img);
          floors.push({ n, flats: copy, img: !!img });
        }
        c.toast(t(`Copié vers ${ok.length} étage(s) ✓`, `Copied to ${ok.length} floor(s) ✓`) + (ok.length < want.length ? t(" Les étages déjà remplis n'ont pas changé.", " Floors already filled in were left alone.") : "")); location.hash = "#/admin/etages";
      } catch (x) { b.disabled = false; c.toast(c.errMsg(x)); }
    };
    $("#etNoImg").onclick = async () => {
      if (!confirm(t("Retirer l'image du plan ? Les logements restent notés.", "Remove the plan picture? The flats stay noted."))) return;
      try { await Store.saveFloorImg(f.n, null); img = ""; f.img = false; moving = null; plan(); list(); } catch (x) { c.toast(c.errMsg(x)); }
    };
    $("#etDel").onclick = async () => {
      if (!confirm(t("Supprimer cet étage, son plan et tous les noms notés ?", "Delete this floor, its plan and every name?"))) return;
      if (timer) { clearTimeout(timer); timer = 0; waiting--; }
      try { await queue; await Store.deleteFloor(f.n); location.hash = "#/admin/etages"; } catch (x) { c.toast(c.errMsg(x)); }
    };
  }
  window.LEONE_ETAGES = { render };
})();
