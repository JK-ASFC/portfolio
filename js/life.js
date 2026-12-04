/* Vie de la résidence : bandeau d'alerte urgente, météo & transports (accueil), réglages Organiser. */
(function () {
  "use strict";
  const TX = {
    fr: {
      urgent: "ALERTE", see: "Détails", hide: "Réduire",
      wxT: "🌤️ Météo", trT: "🚇 Transports", feels: "ressenti {x}", wind: "vent {x} km/h", rain: "pluie {x} %",
      wxErr: "Météo indisponible pour le moment.", today: "Auj.",
      admT: "🌤️ Météo & transports",
      admLead: "Affichés sur l'accueil et l'écran TV. Indique seulement la ville (pas d'adresse) : la météo vient d'Open-Meteo, gratuite et sans compte.",
      city: "Ville", cityPh: "ex. Lyon", find: "Chercher", pick: "Choisis la bonne ville :", none: "Aucune ville trouvée.",
      trLead: "Lignes utiles avec un lien vers les horaires en temps réel (site ou appli du réseau de transport).",
      trEmoji: "Icône", trName: "Nom (ex. Métro A — direction centre)", trUrl: "Lien https:// (horaires, info trafic)", trAdd: "＋ Ajouter une ligne",
      save: "Enregistrer", saved: "Enregistré ✓", del: "Retirer", cityNeed: "Choisis d'abord une ville dans la liste."
    },
    en: {
      urgent: "ALERT", see: "Details", hide: "Collapse",
      wxT: "🌤️ Weather", trT: "🚇 Transport", feels: "feels like {x}", wind: "wind {x} km/h", rain: "rain {x}%",
      wxErr: "Weather unavailable right now.", today: "Today",
      admT: "🌤️ Weather & transport",
      admLead: "Shown on the home page and the TV screen. Only give the city (no address): weather comes from Open-Meteo, free and without an account.",
      city: "City", cityPh: "e.g. Lyon", find: "Search", pick: "Pick the right city:", none: "No city found.",
      trLead: "Useful lines with a link to real-time times (transport network website or app).",
      trEmoji: "Icon", trName: "Name (e.g. Metro A — towards centre)", trUrl: "https:// link (times, traffic)", trAdd: "＋ Add a line",
      save: "Save", saved: "Saved ✓", del: "Remove", cityNeed: "Pick a city from the list first."
    }
  };
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const T = (c) => (isFr(c) ? TX.fr : TX.en);
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));

  // codes météo WMO → emoji + libellé
  const WMO = [
    [[0], "☀️", "Ciel dégagé", "Clear sky"], [[1], "🌤️", "Plutôt ensoleillé", "Mainly clear"], [[2], "⛅", "Partiellement nuageux", "Partly cloudy"],
    [[3], "☁️", "Couvert", "Overcast"], [[45, 48], "🌫️", "Brouillard", "Fog"], [[51, 53, 55, 56, 57], "🌦️", "Bruine", "Drizzle"],
    [[61, 63, 65, 66, 67], "🌧️", "Pluie", "Rain"], [[71, 73, 75, 77], "🌨️", "Neige", "Snow"], [[80, 81, 82], "🌧️", "Averses", "Showers"],
    [[85, 86], "🌨️", "Averses de neige", "Snow showers"], [[95, 96, 99], "⛈️", "Orage", "Thunderstorm"]
  ];
  const wmo = (code, fr) => { const w = WMO.find((x) => x[0].includes(Number(code))) || [[], "🌡️", "—", "—"]; return { ico: w[1], txt: fr ? w[2] : w[3] }; };
  window.LEONE_WMO = wmo;

  /* ---------- Bandeau d'alerte urgente (toutes les pages) ---------- */
  let urgentAt = 0, urgentCache = [];
  async function urgent(c, force) {
    const bar = c.$("#urgentBar"); if (!bar) return;
    if (force || Date.now() - urgentAt > 60e3) {
      urgentAt = Date.now();
      urgentCache = (await Store.listAnnouncements().catch(() => urgentCache)).filter((a) => a.urgent);
    }
    const L = T(c), list = urgentCache;
    let closed = []; try { closed = JSON.parse(sessionStorage.getItem("leone.urgentMin") || "[]"); } catch (e) { /* ignore */ }
    if (!list.length) { bar.hidden = true; bar.innerHTML = ""; document.body.classList.remove("has-urgent"); return; }
    const min = list.every((a) => closed.includes(a.id));
    bar.hidden = false; document.body.classList.add("has-urgent");
    bar.classList.toggle("is-min", min);
    bar.innerHTML = list.map((a) => `<div class="urgent-item"><span class="urgent-ico" aria-hidden="true">🚨</span>
      <div class="urgent-txt"><strong>${c.esc(L.urgent)} · ${c.esc(c.loc(a, "title"))}</strong>${!min && c.loc(a, "body") ? `<span>${c.esc(c.loc(a, "body").slice(0, 220))}</span>` : ""}</div>
      <a class="btn btn-sm" href="#/infos">${c.esc(L.see)}</a></div>`).join("")
      + `<button type="button" class="urgent-min" aria-label="${c.esc(L.hide)}" aria-expanded="${!min}">${min ? "▾" : "▴"}</button>`;
    bar.querySelector(".urgent-min").onclick = () => {
      const ids = list.map((a) => a.id);
      try { sessionStorage.setItem("leone.urgentMin", JSON.stringify(min ? [] : ids)); } catch (e) { /* ignore */ }
      urgent(c);
    };
  }

  /* ---------- Accueil : météo + transports ---------- */
  async function renderHome(c, sel) {
    const box = c.$(sel); if (!box) return;
    const place = await Store.placeGet().catch(() => null);
    if (!place || (place.lat == null && !(place.transport || []).length)) { box.innerHTML = ""; return; }
    const L = T(c), fr = isFr(c);
    const tr = (place.transport || []).length ? `<div class="wx-tr"><h3>${c.esc(L.trT)}</h3><div class="wx-lines">${place.transport.map((t) =>
      t.url ? `<a class="chip" href="${c.esc(t.url)}" target="_blank" rel="noopener noreferrer">${c.esc(t.emoji)} ${c.esc(t.name)} ↗</a>` : `<span class="chip">${c.esc(t.emoji)} ${c.esc(t.name)}</span>`).join("")}</div></div>` : "";
    box.innerHTML = `<section class="panel home-wx">${place.lat != null ? `<div class="wx-now" id="wxNow"><p class="card-meta">⏳</p></div>` : ""}${tr}</section>`;
    if (place.lat == null) return;
    try {
      const w = await Store.weather(place.lat, place.lon);
      const cur = w.current || {}, d = w.daily || {}, now = wmo(cur.weather_code, fr);
      const days = (d.time || []).slice(0, 4).map((t, i) => {
        const x = wmo(d.weather_code[i], fr), dt = new Date(t + "T12:00");
        return `<li title="${c.esc(x.txt)}"><span>${c.esc(i ? dt.toLocaleDateString(c.locale(), { weekday: "short" }) : L.today)}</span><b aria-hidden="true">${x.ico}</b><span>${Math.round(d.temperature_2m_max[i])}° <small>${Math.round(d.temperature_2m_min[i])}°</small></span>${d.precipitation_probability_max && d.precipitation_probability_max[i] >= 30 ? `<small>💧${d.precipitation_probability_max[i]}%</small>` : ""}</li>`;
      }).join("");
      c.$("#wxNow").innerHTML = `<div class="wx-cur"><span class="wx-ico" aria-hidden="true">${now.ico}</span>
          <div><strong class="wx-temp">${Math.round(cur.temperature_2m)}°C</strong> <span>${c.esc(now.txt)}</span>
          <div class="card-meta">${c.esc(place.city)} · ${c.esc(fill(L.feels, { x: Math.round(cur.apparent_temperature) + "°" }))} · ${c.esc(fill(L.wind, { x: Math.round(cur.wind_speed_10m) }))}</div></div></div>
        <ul class="wx-days">${days}</ul>`;
    } catch (err) { c.$("#wxNow").innerHTML = `<p class="card-meta">${c.esc(L.wxErr)}</p>`; }
  }

  /* ---------- Organiser : réglages ---------- */
  async function renderAdmin(c, tabs) {
    const root = c.$("#adminRoot"), L = T(c);
    const place = await Store.placeGet().catch(() => ({ city: "", lat: null, lon: null, transport: [] }));
    let picked = place.lat != null ? { name: place.city, lat: place.lat, lon: place.lon } : null;
    const lineRow = (t = {}) => `<div class="pl-line"><input name="emoji" maxlength="4" value="${c.esc(t.emoji || "🚌")}" aria-label="${c.esc(L.trEmoji)}">
      <input name="name" maxlength="40" placeholder="${c.esc(L.trName)}" value="${c.esc(t.name || "")}">
      <input name="url" maxlength="300" type="url" placeholder="${c.esc(L.trUrl)}" value="${c.esc(t.url || "")}">
      <button type="button" class="btn btn-sm btn-danger" data-pldel>${c.esc(L.del)}</button></div>`;
    root.innerHTML = `${tabs}
      <form class="panel form" id="plForm" novalidate>
        <h2>${c.esc(L.admT)}</h2><p class="card-meta">${c.esc(L.admLead)}</p>
        <div class="field"><label for="pl_city">${c.esc(L.city)}</label>
          <div class="rg-open"><input id="pl_city" maxlength="60" placeholder="${c.esc(L.cityPh)}" value="${c.esc(place.city || "")}"><button class="btn" type="button" id="plFind">${c.esc(L.find)}</button></div>
          <div id="plRes" class="pl-res"></div></div>
        <h3>${c.esc(L.trT)}</h3><p class="card-meta">${c.esc(L.trLead)}</p>
        <div id="plLines">${(place.transport || []).map(lineRow).join("")}</div>
        <button type="button" class="btn btn-sm" id="plAdd">${c.esc(L.trAdd)}</button>
        <div class="btn-row"><button class="btn btn-primary" type="submit">${c.esc(L.save)}</button></div>
      </form>`;
    const res = c.$("#plRes"), lines = c.$("#plLines");
    c.$("#plFind").onclick = async () => {
      const q = c.$("#pl_city").value.trim(); if (q.length < 2) return;
      res.innerHTML = "⏳";
      try {
        const r = await Store.geocode(q);
        res.innerHTML = r.length ? `<p class="card-meta">${c.esc(L.pick)}</p>` + r.map((x, i) => `<button type="button" class="chip" data-plpick="${i}">${c.esc(x.name)} <small>${c.esc(x.admin)}</small></button>`).join("") : `<p class="card-meta">${c.esc(L.none)}</p>`;
        res.onclick = (e) => { const b = e.target.closest("[data-plpick]"); if (!b) return; picked = r[Number(b.dataset.plpick)]; c.$("#pl_city").value = picked.name; res.innerHTML = `<p class="card-meta">✅ ${c.esc(picked.name)} · ${c.esc(picked.admin || "")}</p>`; };
      } catch (err) { res.innerHTML = `<p class="notice">${c.esc(c.errMsg(err))}</p>`; }
    };
    c.$("#pl_city").oninput = () => { picked = null; };
    c.$("#plAdd").onclick = () => lines.insertAdjacentHTML("beforeend", lineRow());
    lines.onclick = (e) => { const d = e.target.closest("[data-pldel]"); if (d) d.closest(".pl-line").remove(); };
    c.$("#plForm").onsubmit = async (e) => {
      e.preventDefault();
      const city = c.$("#pl_city").value.trim();
      if (city && !picked) { c.toast(L.cityNeed); return; }
      const transport = [...lines.querySelectorAll(".pl-line")].map((r) => ({ emoji: r.querySelector("[name=emoji]").value, name: r.querySelector("[name=name]").value, url: r.querySelector("[name=url]").value }));
      try {
        await Store.placeSave({ city: city ? picked.name : "", lat: city ? picked.lat : null, lon: city ? picked.lon : null, transport });
        c.toast(L.saved); renderAdmin(c, tabs);
      } catch (err) { c.toast(c.errMsg(err)); }
    };
  }

  window.LEONE_LIFE = { urgent, renderHome, renderAdmin, wmo };
})();
