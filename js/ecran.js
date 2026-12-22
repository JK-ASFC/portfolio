/* LEONE — 📺 #/ecran : télécommande de la TV (code affiché sur l'écran) et 🎨 dessins des résidents à l'écran (validés par un organisateur). */
(function () {
  "use strict";
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf"), LC = "leone.tv.code";
  async function render(c, sub) {
    const fr = isFr(c), e = c.esc, t = (a, b) => (fr ? a : b), root = c.$("#ecRoot");
    c.$("#ecTitle").textContent = t("L'écran de la salle", "The common room screen"); c.$("#ecLead").textContent = t("Change de page à distance, ou envoie un dessin.", "Change the page remotely, or send a drawing.");
    if (!Store.remote) { root.innerHTML = `<p class="notice">${e(t("Cette page a besoin de la base partagée du site.", "This page needs the site's shared database."))}</p>`; return; }
    let code = /^[A-Za-z]{4}$/.test(sub || "") ? sub.toUpperCase() : ""; try { code = code || sessionStorage.getItem(LC) || ""; } catch (x) { /* ignore */ }
    const adm = await Store.isFullAdmin();
    root.innerHTML = `<div class="panel"><h2>📺 ${e(t("Télécommande", "Remote control"))}</h2><div class="field"><label for="ecC">${e(t("Code à 4 lettres, en bas à droite de la TV", "4-letter code, bottom right of the TV"))}</label><input type="text" id="ecC" class="ec-code" maxlength="4" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${e(code)}"></div>
      <div class="ec-pad"><button type="button" class="btn" data-cmd="prev" aria-label="${e(t("Page précédente", "Previous page"))}">⏮️</button><button type="button" class="btn btn-primary" data-cmd="pause" aria-label="${e(t("Pause ou lecture", "Pause or play"))}">⏯️</button><button type="button" class="btn" data-cmd="next" aria-label="${e(t("Page suivante", "Next page"))}">⏭️</button></div><button type="button" class="btn btn-sm" data-cmd="wake">💡 ${e(t("Rallumer l'écran assombri", "Brighten the dimmed screen"))}</button><p class="card-meta" id="ecS" role="status"></p></div>
      <div class="panel"><h2>🎨 ${e(t("Mon dessin à l'écran", "My drawing on screen"))}</h2><p class="card-meta">${e(t("Un organisateur le valide avant qu'il s'affiche. Il reste 60 jours au maximum.", "An organiser approves it before it is shown. It stays for 60 days at most."))}</p><div id="ecD"></div><div class="field"><label for="ecN">${e(t("Pseudo (facultatif, affiché sous le dessin)", "Nickname (optional, shown under the drawing)"))}</label><input type="text" id="ecN" maxlength="24"></div><button type="button" class="btn btn-primary" id="ecGo">📤 ${e(t("Envoyer", "Send"))}</button></div>
      ${adm ? `<div class="panel vv-adm"><h2>🔧 ${e(t("Dessins à valider", "Drawings to review"))}</h2><div id="ecA"></div></div>` : ""}`;
    const S = c.$("#ecS");
    root.querySelectorAll("[data-cmd]").forEach((b) => b.onclick = async () => {
      const k = c.$("#ecC").value.trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(k)) { S.textContent = t("Entre les 4 lettres du code.", "Enter the 4-letter code."); c.$("#ecC").focus(); return; }
      try { const ok = await Store.tvSend(k, b.dataset.cmd); S.textContent = ok ? t("Envoyé ✓ (quelques secondes)", "Sent ✓ (a few seconds)") : t("Aucun écran allumé avec ce code.", "No screen is on with this code."); if (ok) try { sessionStorage.setItem(LC, k); } catch (x) { /* ignore */ } if (ok && navigator.vibrate) navigator.vibrate(20); } catch (x) { S.textContent = c.errMsg(x); }
    });
    const pad = LEONE_DRAW.pad(c.$("#ecD"), fr);
    c.$("#ecGo").onclick = async () => {
      if (pad.empty()) return c.toast(t("La feuille est vide.", "The page is empty.")); const n = c.$("#ecN").value.trim(); if (n && !c.sensitiveOk(n)) return; c.$("#ecGo").disabled = true;
      try { await Store.drawingSend(n, pad.data()); pad.clear(); c.toast(t("Merci ! Il passera à l'écran après validation.", "Thanks! It will be on screen once approved.")); if (adm) queue(); } catch (x) { c.toast(c.errMsg(x)); } c.$("#ecGo").disabled = false;
    };
    async function queue() {
      const box = c.$("#ecA"); if (!box) return; const L = await Store.drawings(true);
      box.innerHTML = L.length ? `<div class="ec-q">${L.map((d) => `<figure>${LEONE_DRAW.svg(d.data, d.name)}<figcaption>${d.status === "ok" ? "✅" : "🕓"} ${e(d.name || t("Sans nom", "No name"))}</figcaption><div class="btn-row">${d.status === "ok" ? "" : `<button type="button" class="btn btn-sm btn-primary" data-ok="${e(d.id)}">${e(t("Afficher", "Show"))}</button>`}<button type="button" class="btn btn-sm btn-danger" data-no="${e(d.id)}">${e(t("Supprimer", "Delete"))}</button></div></figure>`).join("")}</div>` : `<p class="card-meta">${e(t("Aucun dessin.", "No drawings."))}</p>`;
      box.querySelectorAll("[data-ok],[data-no]").forEach((b) => b.onclick = async () => { try { await Store.drawingSet(b.dataset.ok || b.dataset.no, Boolean(b.dataset.ok)); queue(); } catch (x) { c.toast(c.errMsg(x)); } });
    }
    if (adm) queue().catch((x) => c.toast(c.errMsg(x)));
  }
  window.LEONE_ECRAN = { render };
})();
