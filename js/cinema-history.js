/* 🎬 Cinéma : historique des séances passées, notes ⭐ et avis des résidents. */
(function () {
  "use strict";
  const TX = {
    fr: { lead: "Les séances passées, avec la note moyenne des résidents. Tu peux noter une séance pendant 30 jours après son début.",
      none: "Aucune séance passée pour l'instant.", rate: "Ta note", comment: "Ton avis (facultatif)", commentPh: "ex : Super ambiance, film culte !",
      name: "Pseudo (facultatif)", send: "Enregistrer", saved: "Merci pour ta note ⭐", removed: "Note retirée", remove: "Retirer ma note",
      noRate: "Pas encore noté", votes_sg: "{n} note", votes_pl: "{n} notes", reviews: "Avis ({n})", seats: "{n} places réservées", closed: "Notes fermées",
      anon: "Un·e voisin·e", needStars: "Choisis de 1 à 5 étoiles.", filterAll: "Toutes", filterTop: "Les mieux notées" },
    en: { lead: "Past screenings, with the residents' average rating. You can rate a screening for 30 days after it starts.",
      none: "No past screening yet.", rate: "Your rating", comment: "Your review (optional)", commentPh: "e.g. Great vibe, cult film!",
      name: "Nickname (optional)", send: "Save", saved: "Thanks for rating ⭐", removed: "Rating removed", remove: "Remove my rating",
      noRate: "Not rated yet", votes_sg: "{n} rating", votes_pl: "{n} ratings", reviews: "Reviews ({n})", seats: "{n} seats booked", closed: "Ratings closed",
      anon: "A neighbour", needStars: "Pick 1 to 5 stars.", filterAll: "All", filterTop: "Top rated" }
  };
  const T = (c) => (c.lang() === "fr" || String(c.lang()).startsWith("gcf") ? TX.fr : TX.en);
  const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  const starsTxt = (n) => "★".repeat(Math.round(n || 0)) + "☆".repeat(5 - Math.round(n || 0));
  let sort = "date";

  async function render(c, box) {
    const L = T(c);
    let list;
    try { list = await Store.cinemaHistory(); } catch (err) { box.innerHTML = `<div class="empty">${c.esc(c.errMsg(err))}</div>`; return; }
    if (sort === "top") list = [...list].sort((a, b) => (b.avg || 0) - (a.avg || 0) || b.count - a.count);
    const day = (iso) => new Date(iso).toLocaleDateString(c.locale(), { weekday: "short", day: "numeric", month: "long", year: "numeric" });
    box.innerHTML = `<div data-chreview></div><p class="card-meta">${c.esc(L.lead)}</p>
      <div class="filters">${[["date", L.filterAll], ["top", L.filterTop]].map(([k, l]) => `<button type="button" class="chip ${sort === k ? "is-active" : ""}" data-hsort="${k}">${c.esc(l)}</button>`).join("")}</div>
      ${list.length ? `<div class="ch-grid">${list.map((s) => {
        const mine = s.mine || null;
        return `<article class="ch-card" data-sid="${c.esc(s.id)}">
          ${s.poster ? `<img class="ch-poster" src="${c.esc(s.poster)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<div class="ch-poster ch-noposter" aria-hidden="true">🎬</div>`}
          <div class="ch-body">
            <h3>${c.esc(s.title)}${s.year ? ` <span class="card-meta">(${s.year})</span>` : ""}</h3>
            <p class="card-meta">${c.esc(day(s.starts_at))}${s.seats ? ` · ${c.esc(fill(L.seats, { n: s.seats }))}` : ""}</p>
            <p class="ch-avg">${s.count ? `<span class="ch-stars" aria-label="${s.avg}/5">${starsTxt(s.avg)}</span> <strong>${String(s.avg).replace(".", c.lang() === "fr" ? "," : ".")}</strong>/5 · ${c.esc(fill(s.count === 1 ? L.votes_sg : L.votes_pl, { n: s.count }))}` : `<span class="card-meta">${c.esc(L.noRate)}</span>`}</p>
            ${s.can_rate ? `<form class="ch-rate" data-rate="${c.esc(s.id)}">
              <div class="ch-pick" role="radiogroup" aria-label="${c.esc(L.rate)}">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="ch-star ${mine && mine.stars >= n ? "is-on" : ""}" data-star="${n}" aria-label="${n}/5" aria-pressed="${Boolean(mine && mine.stars === n)}">★</button>`).join("")}</div>
              <input type="hidden" name="stars" value="${mine ? mine.stars : 0}">
              <input type="text" name="comment" maxlength="280" placeholder="${c.esc(L.commentPh)}" aria-label="${c.esc(L.comment)}" value="${c.esc(mine ? mine.comment : "")}">
              <input type="text" name="name" maxlength="40" placeholder="${c.esc(L.name)}" aria-label="${c.esc(L.name)}" value="${c.esc(mine ? mine.name : "")}">
              <div class="btn-row"><button class="btn btn-sm btn-primary" type="submit">${c.esc(L.send)}</button>${mine ? `<button class="btn btn-sm" type="button" data-unrate="${c.esc(s.id)}">${c.esc(L.remove)}</button>` : ""}</div>
            </form>` : `<p class="card-meta">🔒 ${c.esc(L.closed)}</p>`}
            ${s.reviews && s.reviews.length ? `<details class="ch-reviews"><summary>💬 ${c.esc(fill(L.reviews, { n: s.reviews.length }))}</summary>
              ${s.reviews.map((r) => `<blockquote><span class="ch-stars">${starsTxt(r.stars)}</span> ${c.esc(r.comment)}<footer>— ${c.esc(r.name || L.anon)}</footer></blockquote>`).join("")}</details>` : ""}
          </div>
        </article>`;
      }).join("")}</div>` : `<div class="empty">🎬 ${c.esc(L.none)}</div>`}`;
    if (window.LEONE_CINESTATS) Store.cinemaReviewWeek().then((r) => { const el = box.querySelector("[data-chreview]"); if (el) el.innerHTML = LEONE_CINESTATS.reviewHTML(c, r); }).catch(() => {});

    box.onclick = async (e) => {
      const so = e.target.closest("[data-hsort]"); if (so) { sort = so.dataset.hsort; return render(c, box); }
      const st = e.target.closest("[data-star]");
      if (st) {
        const f = st.closest("form"), n = Number(st.dataset.star);
        f.stars.value = n;
        f.querySelectorAll("[data-star]").forEach((b) => { b.classList.toggle("is-on", Number(b.dataset.star) <= n); b.setAttribute("aria-pressed", String(Number(b.dataset.star) === n)); });
        return;
      }
      const un = e.target.closest("[data-unrate]");
      if (un) { try { await Store.cinemaRate(un.dataset.unrate, 0, "", ""); c.toast(L.removed); render(c, box); } catch (err) { c.toast(c.errMsg(err)); } }
    };
    box.onsubmit = async (e) => {
      const f = e.target.closest("[data-rate]"); if (!f) return;
      e.preventDefault();
      const n = Number(f.stars.value);
      if (!n) { c.toast(L.needStars); return; }
      if (!c.sensitiveOk(f.comment.value, f.name.value)) return;
      const btn = f.querySelector("[type=submit]"); btn.disabled = true;
      try { await Store.cinemaRate(f.dataset.rate, n, f.comment.value, f.name.value); c.toast(L.saved); render(c, box); }
      catch (err) { btn.disabled = false; c.toast(c.errMsg(err)); }
    };
  }
  window.LEONE_CINEHIST = { render };
})();
