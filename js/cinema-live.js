/* LEONE — Cinéma en direct, depuis le téléphone pendant la séance :
   • 👏 réactions : un émoji touché s'envole sur l'écran de la salle (désactivable dans Organiser → Cinéma) ;
   • 🍿 buvette : on commande (popcorn, boisson…), la régie voit la commande et la marque « servie ».
   Affiché sur la carte de la séance d'1 h avant à 15 min après (buvette : 30 min avant → fin). */
(function () {
  "use strict";
  const C = () => window.LEONE_CINE;
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const EMOJIS = ["👏", "😂", "😱", "❤️", "🔥", "🍿", "😢", "🤯"];
  const TX = {
    fr: {
      react: "Réagis sur le grand écran", reactOff: "Les réactions sont désactivées pour cette séance.", sent: "Envoyé ! 🚀",
      buvT: "🍿 Buvette", buvLead: "Commande depuis ta place, on te l'apporte (entre voisins, c'est gratuit).", order: "Commander", orderPh: "ex. 1 popcorn + 1 coca",
      chips: ["🍿 Popcorn", "🥤 Soda", "💧 Eau", "🍬 Bonbons", "🥨 Chips", "🍫 Chocolat"], ordered: "Commande envoyée à la buvette ✓",
      mine: "Mes commandes", st: { new: "⏳ en préparation", done: "✅ servie" }, cancel: "Annuler", cancelled: "Commande annulée",
      soon: "La buvette ouvre 30 min avant la séance.", name: "Prénom ou pseudo (pour te trouver)"
    },
    en: {
      react: "React on the big screen", reactOff: "Reactions are turned off for this screening.", sent: "Sent! 🚀",
      buvT: "🍿 Snack bar", buvLead: "Order from your seat, we'll bring it over (between neighbours, it's free).", order: "Order", orderPh: "e.g. 1 popcorn + 1 coke",
      chips: ["🍿 Popcorn", "🥤 Soda", "💧 Water", "🍬 Sweets", "🥨 Crisps", "🍫 Chocolate"], ordered: "Order sent to the snack bar ✓",
      mine: "My orders", st: { new: "⏳ being prepared", done: "✅ served" }, cancel: "Cancel", cancelled: "Order cancelled",
      soon: "The snack bar opens 30 min before the screening.", name: "First name or nickname (so we can find you)"
    }
  };
  const T = (c) => TX[isFr(c) ? "fr" : "en"];
  const win = (s) => { const a = new Date(s.startsAt).getTime(), b = C().endOf(s).getTime(), n = Date.now(); return { react: n >= a - 3600e3 && n <= b + 900e3, buv: n >= a - 1800e3 && n <= b }; };
  const NAME_KEY = "leone.cineOrderName";
  const getName = () => { try { return localStorage.getItem(NAME_KEY) || ""; } catch (e) { return ""; } };
  const setName = (v) => { try { localStorage.setItem(NAME_KEY, v); } catch (e) { /* ignore */ } };

  /** Bloc « en direct » d'une séance (vide en dehors de la fenêtre). */
  function html(c, s) {
    if (!Store.remote || s.private) return "";
    const w = win(s);
    if (!w.react) return "";
    const L = T(c), id = c.esc(s.id);
    return `<div class="cl-live" data-clive="${id}">
      <div class="cl-react" data-clreactbox hidden><p class="cl-h">📱 ${c.esc(L.react)}</p>
        <div class="cl-emojis">${EMOJIS.map((e) => `<button type="button" class="cl-emoji" data-clreact="${e}" aria-label="${e}">${e}</button>`).join("")}</div></div>
      <div class="cl-buv"><p class="cl-h">${c.esc(L.buvT)}</p>
        ${w.buv ? `<p class="card-meta">${c.esc(L.buvLead)}</p>
          <form class="cl-form" data-clorder="${id}" novalidate>
            <div class="cl-chips">${L.chips.map((x) => `<button type="button" class="chip" data-clchip="${c.esc(x)}">${c.esc(x)}</button>`).join("")}</div>
            <input name="clname" maxlength="40" placeholder="${c.esc(L.name)}" aria-label="${c.esc(L.name)}" value="${c.esc(getName())}" autocomplete="given-name">
            <div class="rg-open"><input name="clitems" maxlength="120" placeholder="${c.esc(L.orderPh)}" aria-label="${c.esc(L.orderPh)}"><button class="btn btn-primary" type="submit">${c.esc(L.order)}</button></div>
          </form>
          <div data-clmine></div>` : `<p class="card-meta">${c.esc(L.soon)}</p>`}
      </div></div>`;
  }

  async function fill(c, root) {
    const L = T(c);
    for (const box of root.querySelectorAll("[data-clive]")) {
      const sid = box.dataset.clive;
      Store.cinemaReactionsSince(sid, 1e15).then((r) => { const rb = box.querySelector("[data-clreactbox]"); if (rb && r && r.on) rb.hidden = false; }).catch(() => {});
      const mineBox = box.querySelector("[data-clmine]");
      if (!mineBox) continue;
      const list = await Store.cinemaMyOrders(sid).catch(() => []);
      mineBox.innerHTML = list.length ? `<p class="cl-h2">${c.esc(L.mine)}</p><ul class="cl-orders">${list.map((o) => `<li class="is-${c.esc(o.status)}"><span>${c.esc(o.items)}</span><em>${c.esc(L.st[o.status] || o.status)}</em>${o.status === "new" ? `<button type="button" class="btn btn-sm" data-clcancel="${c.esc(o.id)}">${c.esc(L.cancel)}</button>` : ""}</li>`).join("")}</ul>` : "";
    }
  }

  function bind(c, root) {
    root._clCtx = c;
    fill(c, root);
    clearInterval(root._clTimer);
    if (root.querySelector("[data-clmine]")) root._clTimer = setInterval(() => { if (!document.body.contains(root) || !root.querySelector("[data-clmine]")) { clearInterval(root._clTimer); return; } if (!document.hidden) fill(root._clCtx, root); }, 20e3);
    if (root._clBound) return;
    root._clBound = true;
    root.addEventListener("click", async (e) => {
      const cx = root._clCtx, L = T(cx);
      const r = e.target.closest("[data-clreact]");
      if (r) {
        const box = r.closest("[data-clive]");
        r.classList.remove("is-pop"); void r.offsetWidth; r.classList.add("is-pop");
        try { await Store.cinemaReact(box.dataset.clive, r.dataset.clreact); }
        catch (err) { cx.toast(err && err.code === "CLOSED" ? L.reactOff : err && err.code === "RATE_LIMIT" ? "⏳" : cx.errMsg(err)); }
        return;
      }
      const ch = e.target.closest("[data-clchip]");
      if (ch) { const inp = ch.closest("form").clitems; inp.value = (inp.value.trim() ? inp.value.trim() + " + " : "") + "1 " + ch.dataset.clchip.replace(/^\S+\s/, "").toLowerCase(); inp.focus(); return; }
      const x = e.target.closest("[data-clcancel]");
      if (x) { try { await Store.cinemaOrderCancel(x.dataset.clcancel); cx.toast(L.cancelled); fill(cx, root); } catch (err) { cx.toast(cx.errMsg(err)); } }
    });
    root.addEventListener("submit", async (e) => {
      const f = e.target.closest("[data-clorder]"); if (!f) return;
      e.preventDefault();
      const cx = root._clCtx, L = T(cx), items = f.clitems.value.trim(), name = f.clname.value.trim();
      if (!items) { f.clitems.focus(); return; }
      if (cx.sensitiveOk && !cx.sensitiveOk(name, items)) return;
      try { await Store.cinemaOrder(f.dataset.clorder, name, items); setName(name); f.clitems.value = ""; cx.toast(L.ordered); fill(cx, root); }
      catch (err) { cx.toast(err && err.code === "RATE_LIMIT" ? "⏳ " + cx.errMsg(err) : cx.errMsg(err)); }
    });
  }

  window.LEONE_CINELIVE = { html, bind, EMOJIS, T };
})();
