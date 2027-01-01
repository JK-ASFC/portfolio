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
  const toData = (blob) => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(blob); });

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
    if (cur) return renderFloor(c, root, tabs, head + menu, cur);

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

  async function renderFloor(c, root, tabs, head, f) {
    const e = c.esc, t = (a, b) => (isFr(c) ? a : b), flats = f.flats;
    let img = f.img ? await Store.floorImg(f.n) : "", moving = null, timer = 0, queue = Promise.resolve();
    if (!here()) return;
    if (!IMG.test(img || "")) img = "";
    root.innerHTML = `${tabs}<section class="panel">${head}
      <h3>${e(name(c, f.n))}</h3><p class="card-meta" id="etHint" role="status"></p><div id="etPlan"></div>
      <div class="btn-row"><label class="btn btn-sm et-file">🖼️ <span id="etImgT"></span><input type="file" accept="image/*" class="sr-only" id="etImg"></label><button type="button" class="btn btn-sm" id="etNoImg">${e(t("Retirer l'image", "Remove the picture"))}</button></div>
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
      const n = { id: [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, "0")).join(""), no: "", who: "", x, y };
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
