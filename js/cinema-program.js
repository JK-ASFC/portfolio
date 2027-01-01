/* LEONE — éditeur du programme d'avant-séance : une ligne par élément, dans l'ordre de passage, sans durée à saisir.
   Utilisé dans Organiser → Cinéma (programme par défaut) et dans le formulaire d'une séance (programme spécial). */
(function () {
  "use strict";
  const C = () => window.LEONE_CINE;
  const TX = {
    fr: {
      yt: "Bande-annonce YouTube", text: "Annonce", media: "Photo / vidéo",
      films: "Films bientôt au cinéma", filmsD: "Automatique : bandes-annonces récentes des films qui vont sortir en France. La liste se met à jour seule et remplit le temps libre.", fills: "s'adapte",
      coming: "Bandes-annonces des prochaines séances", comingD: "Automatique : la bande-annonce de chaque séance à venir.",
      event: "Prochain événement LEONE", eventD: "Automatique : titre, date et QR code du prochain événement.",
      sessions: "Prochaines séances", sessionsD: "Automatique : les 3 prochaines séances avec QR code.",
      quiz: "Quiz ciné", quizD: "Automatique : 3 questions (dont une sur le film du soir), la réponse s'affiche après quelques secondes.",
      bets: "Pronos de la soirée", betsD: "Automatique : QR code des paris et mur des personnages, seulement si la séance a sa ligue (ex. Loups garous). Sans cette ligne, il passe en premier.",
      addYt: "🎞️ Bande-annonce", addText: "📝 Annonce", addMedia: "🖼️ Photo / vidéo", addAuto: "✨ Automatique…",
      ytUrl: "Lien YouTube", ytTitle: "Titre affiché (facultatif)", emoji: "Emoji", title: "Titre", textPh: "Texte (facultatif)", mTitle: "Titre (facultatif)",
      up: "Monter", down: "Descendre", del: "Retirer", empty: "Aucune ligne : ajoute une bande-annonce, une annonce ou une photo.",
      uploading: "Envoi en cours…", uploaded: "Ajouté ✓", tooBig: "Fichier trop lourd (50 Mo max).",
      full: "en entier", total: "Programme ≈ {d}", window: "avant-séance de {m} min",
      over: "⚠️ Plus long que l'avant-séance : ce qui dépasse sera coupé à « Éteignez vos téléphones ».",
      loopLeft: "Il restera ≈ {d} : la liste repartira du début.", waitLeft: "Il restera ≈ {d} : compte à rebours jusqu'au film.",
      fixed: "Toujours au début : jingle, titre du film, message spécial. Toujours à la fin : « Éteignez vos téléphones » puis « Bonne séance »."
    },
    en: {
      yt: "YouTube trailer", text: "Announcement", media: "Photo / video",
      films: "Films coming to cinemas", filmsD: "Automatic: recent trailers of films about to open in France. The list updates itself and fills the free time.", fills: "adapts",
      coming: "Trailers of upcoming screenings", comingD: "Automatic: the trailer of each upcoming screening.",
      event: "Next LEONE event", eventD: "Automatic: title, date and QR code of the next event.",
      sessions: "Upcoming screenings", sessionsD: "Automatic: the next 3 screenings with a QR code.",
      quiz: "Cinema quiz", quizD: "Automatic: 3 questions (one about tonight's film), the answer shows after a few seconds.",
      bets: "Tonight's predictions", betsD: "Automatic: betting QR code and character wall, only if the screening has its own league (e.g. Werewolves). Without this row, it plays first.",
      addYt: "🎞️ Trailer", addText: "📝 Announcement", addMedia: "🖼️ Photo / video", addAuto: "✨ Automatic…",
      ytUrl: "YouTube link", ytTitle: "Displayed title (optional)", emoji: "Emoji", title: "Title", textPh: "Text (optional)", mTitle: "Title (optional)",
      up: "Move up", down: "Move down", del: "Remove", empty: "No rows yet: add a trailer, an announcement or a photo.",
      uploading: "Uploading…", uploaded: "Added ✓", tooBig: "File too large (50 MB max).",
      full: "full length", total: "Programme ≈ {d}", window: "pre-show of {m} min",
      over: "⚠️ Longer than the pre-show: anything beyond is cut at “Switch off your phones”.",
      loopLeft: "≈ {d} left over: the list starts again.", waitLeft: "≈ {d} left over: countdown until the film.",
      fixed: "Always first: jingle, film title, special message. Always last: “Switch off your phones” then “Enjoy the film”."
    }
  };
  const L = (c) => { const l = String(c.lang ? c.lang() : "fr"); return l === "fr" || l.startsWith("gcf") ? TX.fr : TX.en; };
  const ICON = { yt: "🎞️", text: "📝", media: "🖼️", films: "🍿", coming: "🎬", event: "🎉", sessions: "📅", quiz: "🧠", bets: "🎯" };
  const AUTO = ["films", "coming", "event", "sessions", "quiz", "bets"];
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
  const dur = (sec) => { sec = Math.round(sec); const m = Math.floor(sec / 60), s = sec % 60; return m ? `${m} min${s ? " " + String(s).padStart(2, "0") : ""}` : `${s} s`; };

  function row(c, T, x) {
    const e = c.esc;
    let body = "";
    if (x.k === "yt") body = `<div class="pg-yt">${x.yt ? `<img class="pg-thumb" src="${e(C().ytThumb(x.yt))}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ""}
        <input type="url" class="pg-url" value="${x.yt ? `https://www.youtube.com/watch?v=${e(x.yt)}` : ""}" placeholder="https://www.youtube.com/watch?v=…" aria-label="${e(T.ytUrl)}">
        <input type="text" class="pg-title" maxlength="80" value="${e(x.title || "")}" placeholder="${e(T.ytTitle)}" aria-label="${e(T.ytTitle)}"></div>`;
    else if (x.k === "text") body = `<div class="pg-text"><input type="text" class="pg-emoji" maxlength="8" value="${e(x.emoji || "")}" placeholder="📣" aria-label="${e(T.emoji)}">
        <input type="text" class="pg-title" maxlength="80" value="${e(x.title || "")}" placeholder="${e(T.title)}" aria-label="${e(T.title)}">
        <input type="text" class="pg-body" maxlength="240" value="${e(x.text || "")}" placeholder="${e(T.textPh)}" aria-label="${e(T.textPh)}"></div>`;
    else if (x.k === "media") body = `<div class="pg-media">${x.type === "video" ? `<span class="pg-thumb pg-vid">🎞️</span>` : `<img class="pg-thumb" src="${e(x.url)}" alt="" loading="lazy">`}
        <input type="text" class="pg-title" maxlength="80" value="${e(x.title || "")}" placeholder="${e(T.mTitle)}" aria-label="${e(T.mTitle)}"></div>`;
    else body = `<div class="pg-auto"><strong>${e(T[x.k])}</strong><small>${e(T[x.k + "D"])}</small></div>`;
    const data = x.k === "media" ? ` data-url="${e(x.url)}" data-type="${e(x.type)}" data-dur="${Number(x.dur) || 0}"` : "";
    return `<li class="pg-row is-${x.k}" data-k="${x.k}"${data}>
      <span class="pg-n"></span><span class="pg-ic" aria-hidden="true">${ICON[x.k]}</span>
      <div class="pg-f"><span class="pg-kind">${e(T[x.k])}</span>${body}</div>
      <span class="pg-d"></span>
      <div class="pg-a"><button type="button" class="btn btn-sm" data-pgup aria-label="${e(T.up)}">↑</button><button type="button" class="btn btn-sm" data-pgdown aria-label="${e(T.down)}">↓</button><button type="button" class="btn btn-sm btn-danger" data-pgdel aria-label="${e(T.del)}">✕</button></div>
    </li>`;
  }

  /** HTML de l'éditeur. opts : { id, minutes, nComing, loop, message } */
  function html(c, list, opts) {
    const T = L(c), e = c.esc;
    return `<div class="pg" id="${e(opts.id)}">
      <p class="card-meta pg-fixed">🔒 ${e(T.fixed)}</p>
      <ol class="pg-list">${(list || []).map((x) => row(c, T, x)).join("")}</ol>
      <p class="pg-empty card-meta">${e(T.empty)}</p>
      <div class="pg-add">
        <button type="button" class="btn btn-sm" data-pgadd="yt">${e(T.addYt)}</button>
        <button type="button" class="btn btn-sm" data-pgadd="text">${e(T.addText)}</button>
        <label class="btn btn-sm"><input type="file" class="pg-file" accept="image/jpeg,image/png,video/mp4" hidden>${e(T.addMedia)}</label>
        <select class="pg-auto-add" aria-label="${e(T.addAuto)}"><option value="">${e(T.addAuto)}</option>${AUTO.map((k) => `<option value="${k}">${ICON[k]} ${e(T[k])}</option>`).join("")}</select>
      </div>
      <p class="pg-total"></p>
    </div>`;
  }

  function read(el) {
    if (!el) return [];
    return C().cleanProgram([...el.querySelectorAll(".pg-row")].map((r) => {
      const k = r.dataset.k, v = (cls) => { const i = r.querySelector(cls); return i ? i.value : ""; };
      if (k === "yt") return { k, yt: C().ytId(v(".pg-url")), title: v(".pg-title") };
      if (k === "text") return { k, emoji: v(".pg-emoji"), title: v(".pg-title"), text: v(".pg-body") };
      if (k === "media") return { k, url: r.dataset.url, type: r.dataset.type, title: v(".pg-title"), dur: Number(r.dataset.dur) || 0 };
      return { k };
    }));
  }

  /** Branche l'éditeur. opts : { minutes: () => n, nComing, loop: () => bool, message: () => bool, onChange } */
  function bind(c, el, opts) {
    if (!el) return;
    const T = L(c), list = el.querySelector(".pg-list");
    const refresh = () => {
      const rows = [...list.querySelectorAll(".pg-row")];
      let sum = 0;
      rows.forEach((r, i) => {
        r.querySelector(".pg-n").textContent = i + 1;
        const k = r.dataset.k, x = { k, type: r.dataset.type, dur: Number(r.dataset.dur) || 0 };
        const s = C().itemSec(x, opts.nComing || 0); sum += s;
        r.querySelector(".pg-d").textContent = k === "films" ? T.fills : k === "yt" || (k === "media" && x.type === "video" && !x.dur) ? "≈ " + T.full : "≈ " + dur(s);
      });
      el.querySelector(".pg-empty").hidden = rows.length > 0;
      const min = Number(opts.minutes ? opts.minutes() : 15) || 0;
      // éléments fixes : jingle 6,5 s + titre 8 s + message 10 s + téléphones / bonne séance 25 s
      const fixed = 6.5 + 8 + (opts.message && opts.message() ? 10 : 0) + 25;
      const left = min * 60 - fixed - sum;
      const tot = el.querySelector(".pg-total");
      tot.className = "pg-total" + (left < 0 ? " is-over" : "");
      tot.textContent = `⏱️ ${fill(T.total, { d: dur(sum) })} · ${fill(T.window, { m: min })}. ` +
        (left < 0 ? T.over : left >= 20 && !rows.some((r) => r.dataset.k === "films") ? fill(opts.loop && opts.loop() && rows.length ? T.loopLeft : T.waitLeft, { d: dur(left) }) : "");
    };
    const add = (x) => { list.insertAdjacentHTML("beforeend", row(c, T, x)); refresh(); const f = list.lastElementChild.querySelector("input"); if (f) f.focus(); };
    el.addEventListener("click", (ev) => {
      const t = ev.target, r = t.closest(".pg-row");
      const a = t.closest("[data-pgadd]");
      if (a) { add(a.dataset.pgadd === "yt" ? { k: "yt", yt: "", title: "" } : { k: "text", emoji: "", title: "", text: "" }); return; }
      if (!r) return;
      if (t.closest("[data-pgup]") && r.previousElementSibling) r.parentNode.insertBefore(r, r.previousElementSibling);
      else if (t.closest("[data-pgdown]") && r.nextElementSibling) r.parentNode.insertBefore(r.nextElementSibling, r);
      else if (t.closest("[data-pgdel]")) r.remove();
      else return;
      refresh();
    });
    el.addEventListener("change", (ev) => {
      const t = ev.target;
      if (t.classList.contains("pg-auto-add")) { if (t.value) add({ k: t.value }); t.value = ""; return; }
      if (t.classList.contains("pg-url")) {
        const id = C().ytId(t.value), box = t.closest(".pg-yt"); let img = box.querySelector(".pg-thumb");
        if (id) { if (!img) { box.insertAdjacentHTML("afterbegin", `<img class="pg-thumb" alt="" referrerpolicy="no-referrer">`); img = box.querySelector(".pg-thumb"); } img.src = C().ytThumb(id); }
        else if (img) img.remove();
      }
    });
    el.querySelector(".pg-file").onchange = async (ev) => {
      const f = ev.target.files[0]; ev.target.value = ""; if (!f) return;
      if (f.size > 50 * 1024 * 1024) { c.toast(T.tooBig); return; }
      c.toast(T.uploading);
      // durée de la vidéo lue sur le fichier, pour l'estimation
      const d = f.type.startsWith("video") ? await new Promise((res) => {
        const v = document.createElement("video"), u = URL.createObjectURL(f); v.preload = "metadata";
        v.onloadedmetadata = () => { URL.revokeObjectURL(u); res(isFinite(v.duration) ? Math.round(v.duration) : 0); };
        v.onerror = () => { URL.revokeObjectURL(u); res(0); }; v.src = u; setTimeout(() => res(0), 4000);
      }) : 0;
      try { const m = await Store.cinemaUploadMedia(f); add({ k: "media", url: m.url, type: m.type, title: "", dur: d }); c.toast(T.uploaded); if (opts.onChange) opts.onChange(); }
      catch (err) { c.toast(c.errMsg(err)); }
    };
    el.refresh = refresh;
    refresh();
  }
  /** Liens des médias utilisés par un programme. */
  const mediaUrls = (list) => (list || []).filter((x) => x.k === "media").map((x) => x.url);
  window.LEONE_PROG = { html, bind, read, mediaUrls };
})();
