/*
 * Couche de données LEONE
 * - Mode Supabase (partagé, sécurisé) si js/config.js est rempli
 * - Sinon mode démo (localStorage du navigateur), qui applique les mêmes règles
 *
 * Erreurs possibles (err.code) : INVALID, EVENT_NOT_FOUND, EVENT_CLOSED,
 * ALREADY_ANSWERED, NAME_TAKEN, FULL, RATE_LIMIT, NOT_FOUND, AUTH, NETWORK
 */
(function () {
  const cfg = window.LEONE_CONFIG || {};
  const REMOTE = Boolean(cfg.supabaseUrl && cfg.supabaseAnonKey);
  const BASE = REMOTE ? cfg.supabaseUrl.replace(/\/+$/, "").replace(/\/rest\/v1$/, "") : "";
  // vitesse : ouvre la connexion à la base pendant que le reste de la page se charge
  if (REMOTE && /^https:\/\//.test(BASE)) { try { const l = document.createElement("link"); l.rel = "preconnect"; l.href = BASE; l.crossOrigin = ""; document.head.appendChild(l); } catch (e) { /* sans effet */ } }
  const LS_EVENTS = "leone.events.v3";
  const LS_RESP = "leone.responses.v3";
  const LS_DEVICE = "leone.device";
  const LS_PROPOSALS = "leone.proposals.v1";
  const LS_VOTES = "leone.votes.v1";
  const LS_GUIDE = "leone.guide.v1";
  const LS_PHOTOS = "leone.photos.v1";
  const LS_ADS = "leone.ads.v1";
  // 🙌 talents, 💛 mercis, 🥕 anti-gaspi, 📚 révisions, 🎟️ sorties, 💸 bons plans s'ajoutent aux annonces
  const AD_KINDS_ALL = ["lend", "give", "seek", "help", "ride", "parcel", "talent", "thanks", "food", "study", "outing", "deal", "cook", "job", "survey"];
  const LS_REPORTS = "leone.reports.v1";
  const LS_POLLS = "leone.polls.v1";
  const LS_POLL_VOTES = "leone.pollVotes.v1";
  const LS_PUSH = "leone.push.v1";
  const LS_PUSH_SUB = "leone.pushSub.v1";
  const isClosed = (p) => Boolean(p.endsAt && new Date(p.endsAt) < new Date());
  const LS_POT = "leone.pot.v1";
  const LS_POT_ENTRIES = "leone.potEntries.v1";
  const LS_INV_GROUPS = "leone.invGroups.v1";
  const LS_INV_ITEMS = "leone.invItems.v1";
  const LS_ANNOUNCE = "leone.announcements.v1";
  const LS_SANTA = "leone.santa.v1";
  const LS_CINEMA = "leone.cinema.v1";
  const LS_CINEMA_SET = "leone.cinemaSettings.v1";
  const DEFAULT_GROUPS = [
    { id: "frigo", name: "Frigo", name_en: "Fridge", emoji: "🧊", sort: 1 },
    { id: "tiroir", name: "Tiroir", name_en: "Drawer", emoji: "🗄️", sort: 2 },
    { id: "lave-vaisselle", name: "Lave-vaisselle", name_en: "Dishwasher", emoji: "🍽️", sort: 3 }
  ];
  const hashLocal = (s) => s.slice(0, 16); // mode démo : pas besoin d'empreinte réelle
  const SS_SESSION = "leone.session";

  const fail = (code) => Object.assign(new Error(code), { code });
  // Cinéma
  const cleanParts = (parts) => (Array.isArray(parts) ? parts : []).slice(0, 12).map((p) => ({
    title: String((p && p.title) || "").trim().slice(0, 120),
    url: /^https:\/\/[^\s"'<>]+$/.test((p && p.url) || "") ? String(p.url).slice(0, 500) : "",
    duration: Math.max(1, Math.min(400, Math.round(Number(p && p.duration) || 0)))
  })).filter((p) => p.title && p.duration);
  const cinemaFromRow = (r) => ({
    id: r.id, title: r.title, year: r.year || null, durationMin: r.duration_min, genre: r.genre || "", age: r.age || "tp",
    synopsis: r.synopsis || "", synopsis_en: r.synopsis_en || "", posterUrl: r.poster_url || "", trailer: r.trailer || "",
    platform: r.platform || "disney", watchUrl: r.watch_url || "", startsAt: new Date(r.starts_at).toISOString(),
    preshowMin: r.preshow_min != null ? r.preshow_min : 15, status: r.status || "scheduled",
    kind: r.kind || "film", episode: r.episode || "", parts: Array.isArray(r.parts) ? r.parts : [], breakMin: r.break_min != null ? r.break_min : 15,
    capacity: 0, audio: r.audio || "vf", edition: r.edition || "", message: r.message || "",
    preshow: Array.isArray(r.preshow) ? r.preshow : null, hostName: r.host_name || "",
    tmdbId: r.tmdb_id || null, media: r.media || "movie", cycleId: r.cycle_id || null,
    teams: r.kind === "match" && r.teams && r.teams.home ? r.teams : null
  });
  /** Match : { home: { name, badge }, away: { name, badge }, comp, channel } nettoyé. */
  const cleanTeam = (t) => ({ name: String((t && t.name) || "").trim().slice(0, 60), badge: /^https:\/\/((www\.|r2\.)?thesportsdb\.com|upload\.wikimedia\.org)\/[^\s"'<>]+$/.test((t && t.badge) || "") && t.badge.length <= 500 ? t.badge : "" });
  const cleanTeams = (m) => {
    if (!m) return null;
    const home = cleanTeam(m.home), away = cleanTeam(m.away);
    return home.name && away.name ? { home, away, comp: String(m.comp || "").trim().slice(0, 60), channel: String(m.channel || "").trim().slice(0, 40) } : null;
  };
  const cinemaToRow = (s) => {
    const teams = s.kind === "match" ? cleanTeams(s.teams) : null;
    const kind = ["film", "serie", "marathon"].includes(s.kind) ? s.kind : s.kind === "match" && teams ? "match" : "film";
    const parts = kind === "film" || kind === "match" ? [] : cleanParts(s.parts);
    const breakMin = Math.max(0, Math.min(60, Number(s.breakMin) >= 0 ? Math.round(Number(s.breakMin)) : 15));
    // durée totale : somme des parties + entractes
    const total = parts.length ? parts.reduce((n, p) => n + p.duration, 0) + breakMin * (parts.length - 1) : Number(s.durationMin) || 120;
    return {
      title: String(s.title || "").trim().slice(0, 120), year: s.year ? Number(s.year) : null,
      duration_min: Math.max(1, Math.min(1440, Math.round(total))), genre: String(s.genre || "").slice(0, 60),
      age: ["tp", "10", "12", "16", "18"].includes(s.age) ? s.age : "tp",
      synopsis: String(s.synopsis || "").slice(0, 1200), synopsis_en: String(s.synopsis_en || "").slice(0, 1200),
      poster_url: /^https:\/\/[^\s"<>]+$/.test(s.posterUrl || "") ? s.posterUrl : "", trailer: /^[A-Za-z0-9_-]{11}$/.test(s.trailer || "") ? s.trailer : "",
      platform: ["disney", "netflix", "prime", "youtube", "other"].includes(s.platform) ? s.platform : "other",
      watch_url: parts.length ? (parts[0].url || "") : /^https:\/\/[^\s"<>]+$/.test(s.watchUrl || "") ? s.watchUrl : "", starts_at: new Date(s.startsAt).toISOString(),
      preshow_min: Math.max(0, Math.min(30, Number(s.preshowMin) >= 0 ? Number(s.preshowMin) : 15)), status: s.status === "cancelled" ? "cancelled" : "scheduled",
      kind, episode: kind === "serie" ? String(s.episode || "").trim().slice(0, 80) : "", parts, break_min: breakMin,
      capacity: 0, audio: ["vf", "vostfr", "vo"].includes(s.audio) ? s.audio : "vf", // places illimitées
      tmdb_id: Number(s.tmdbId || (s.tmdb && s.tmdb.tmdbId)) || null, media: (s.media || (s.tmdb && s.tmdb.type)) === "tv" ? "tv" : "movie",
      cycle_id: /^[0-9a-f-]{36}$/.test(s.cycleId || "") ? s.cycleId : null, ...(teams ? { teams } : {}), // « teams » seulement pour un match
      edition: String(s.edition || "").trim().slice(0, 40), message: String(s.message || "").trim().slice(0, 140),
      // programme d'avant-séance propre à la séance (null = programme par défaut)
      preshow: Array.isArray(s.preshow) && window.LEONE_CINE ? window.LEONE_CINE.cleanProgram(s.preshow) : null
    };
  };
  function cinemaLocal() {
    let v = null;
    try { v = JSON.parse(localStorage.getItem(LS_CINEMA) || "null"); } catch (e) { v = null; }
    if (Array.isArray(v)) return v;
    return []; // plus de séance de démonstration
  }
  // Secret Santa en mode démo
  function santaLocal() {
    let st = null;
    try { st = JSON.parse(localStorage.getItem(LS_SANTA) || "null"); } catch (e) { st = null; }
    return st && Array.isArray(st.participants) ? st : { status: "open", budget: 15, drawnAt: null, participants: [] };
  }
  function santaLocalView(me) {
    const st = santaLocal();
    const target = st.status === "drawn" && me && me.targetId ? st.participants.find((p) => p.id === me.targetId) : null;
    return { status: st.status, budget: st.budget, drawnAt: st.drawnAt, count: st.participants.length,
      me: me ? { name: me.name, wish: me.wish } : null, target: target ? { name: target.name, wish: target.wish } : null };
  }
  const uid = () =>
    crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);

  /* ---------- Type d'appareil (ex. « iPhone · iOS 18 · Safari »), pour les votes ---------- */
  // Les navigateurs ne donnent pas le nom choisi par la personne (« iPhone de … ») : seulement le modèle / système.
  let labelP = null;
  function deviceLabel() {
    if (labelP) return labelP;
    labelP = (async () => {
      const ua = navigator.userAgent || "";
      let os = "", model = "";
      const v = (re) => { const m = ua.match(re); return m ? m[1].replace(/_/g, ".") : ""; };
      if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) { model = "iPad"; os = "iPadOS " + (v(/OS (\d+)/) || v(/Version\/(\d+)/)); }
      else if (/iPhone/.test(ua)) { model = "iPhone"; os = "iOS " + v(/OS (\d+)/); }
      else if (/Android/.test(ua)) { os = "Android " + v(/Android (\d+)/); model = v(/Android [\d.]+; ([^;)]+?)(?: Build|\))/); }
      else if (/Windows/.test(ua)) { model = "PC"; os = "Windows"; }
      else if (/Mac OS X/.test(ua)) { model = "Mac"; os = "macOS"; }
      else if (/CrOS/.test(ua)) { model = "Chromebook"; }
      else if (/Linux/.test(ua)) { model = "PC"; os = "Linux"; }
      try { // Chrome / Edge : modèle exact (ex. SM-S911B) et version du système
        const hd = navigator.userAgentData && await navigator.userAgentData.getHighEntropyValues(["model", "platformVersion"]);
        if (hd && hd.model) model = hd.model;
        if (hd && navigator.userAgentData.platform === "Windows" && hd.platformVersion) os = parseInt(hd.platformVersion, 10) >= 13 ? "Windows 11" : "Windows 10";
      } catch (e) { /* ignore */ }
      if (model === "K") model = ""; // Android masqué par Chrome
      const br = /Edg\//.test(ua) ? "Edge" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /OPR\//.test(ua) ? "Opera"
        : /Firefox|FxiOS/.test(ua) ? "Firefox" : /CriOS|Chrome/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "";
      return [model, os.trim(), br].filter(Boolean).join(" · ").replace(/[^\p{L}\p{N}\s·._()/+,-]/gu, "").slice(0, 80);
    })();
    return labelP;
  }

  /* ---------- Identifiant secret de l'appareil (anti-doublon) ---------- */
  let memDevice = null;
  function device() {
    try {
      let d = localStorage.getItem(LS_DEVICE);
      if (!/^[0-9a-f]{64}$/.test(d || "")) {
        d = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("");
        localStorage.setItem(LS_DEVICE, d);
      }
      return d;
    } catch (e) {
      if (!memDevice) memDevice = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("");
      return memDevice;
    }
  }

  /* ---------- Règles communes ---------- */
  const nameKey = (s) =>
    String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
      .replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
  const eventEnd = (ev) => {
    const end = ev.end ? new Date(ev.end) : new Date(new Date(ev.start).getTime() + 3 * 3600e3);
    return end;
  };

  /* ---------- Exemple : match de l'équipe de France (jeudi prochain) ---------- */
  function nextThursday() {
    const d = new Date();
    let diff = (4 - d.getDay() + 7) % 7;
    if (diff === 0) diff = 7;
    d.setDate(d.getDate() + diff);
    return d;
  }
  function at(date, h, m) {
    const d = new Date(date);
    d.setHours(h, m, 0, 0);
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  function seedEvents() {
    const thu = nextThursday();
    return [{
      id: "match-france",
      title: "Match de l'Équipe de France",
      title_en: "France national team match",
      emoji: "⚽",
      category: "Match",
      category_en: "Match",
      theme: "tricolore",
      start: at(thu, 20, 15),
      end: at(thu, 23, 0),
      location: "Salle commune · RDC",
      location_en: "Common room · ground floor",
      description: "On regarde les Bleus tous ensemble sur grand écran. Rendez-vous 30 min avant le coup d'envoi (20h45).\n\nChacun ramène un petit quelque chose de la liste.",
      description_en: "We're watching Les Bleus together on the big screen. Meet 30 min before kick-off (8:45 pm).\n\nEveryone brings a little something from the list.",
      capacity: 40,
      allowGuests: true,
      items: [
        { id: "chips", emoji: "🥨", label: "Chips & biscuits apéro (paquet)", label_en: "Chips & snacks (bag)", needed: 6 },
        { id: "pizza", emoji: "🍕", label: "Pizzas", label_en: "Pizzas", needed: 5 },
        { id: "softs", emoji: "🥤", label: "Softs (bouteille 1,5 L)", label_en: "Soft drinks (1.5 L bottle)", needed: 6 },
        { id: "bieres", emoji: "🍺", label: "Bières (pack)", label_en: "Beer (pack)", needed: 4 },
        { id: "dessert", emoji: "🍰", label: "Dessert / gâteau", label_en: "Dessert / cake", needed: 2 },
        { id: "gobelets", emoji: "🥤", label: "Gobelets, assiettes & serviettes", label_en: "Cups, plates & napkins", needed: 2 },
        { id: "chaises", emoji: "🪑", label: "Chaise pliante", label_en: "Folding chair", needed: 8 },
        { id: "enceinte", emoji: "🔊", label: "Enceinte Bluetooth", label_en: "Bluetooth speaker", needed: 1 },
        { id: "multiprise", emoji: "🔌", label: "Multiprise / rallonge", label_en: "Power strip / extension cord", needed: 2 },
        { id: "deco", emoji: "🇫🇷", label: "Drapeaux & maquillage tricolore", label_en: "Flags & tricolour face paint", needed: 3 }
      ],
      questions: [
        { id: "prono", label: "Ton pronostic (score final) ?", label_en: "Your prediction (final score)?", type: "text", options: [], options_en: [] }
      ],
      createdAt: new Date().toISOString()
    }];
  }

  /* ---------- Local (démo) ---------- */
  const local = {
    read(key, fallback) {
      try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
    },
    write(key, val) {
      try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* stockage indisponible */ }
    },
    events() {
      let evs = this.read(LS_EVENTS, null);
      if (!evs) { evs = seedEvents(); this.write(LS_EVENTS, evs); }
      return evs;
    },
    responses() { return this.read(LS_RESP, []); }
  };

  // réglages du site modifiables dans Organiser : [forme acceptée] ; vide = bouton masqué
  const LS_SITE = "leone.site";
  const SITE = {
    whatsappUrl: /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+$/, instagramGroupUrl: /^https:\/\/(ig\.me|(www\.)?instagram\.com)\/[A-Za-z0-9_./?=-]+$/,
    laundryUrl: /^https:\/\/[^\s<>"]+$/, creatorInstagram: /^@?[A-Za-z0-9_.]{1,30}$/, publisherName: /^[^<>]{1,80}$/, contactEmail: /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i
  };
  const siteOk = (k, v) => v === "" || (typeof v === "string" && v.length <= 300 && SITE[k].test(v));
  function applySite(d) {
    Object.keys(SITE).forEach((k) => { if (siteOk(k, d[k])) cfg[k] = d[k]; });
    if (typeof d.secretSanta === "boolean") cfg.secretSanta = d.secretSanta;
  }
  applySite(local.read(LS_SITE, null) || {}); // dernière version connue, tout de suite ; loadSite() la rafraîchit

  function localStats(ev, all) {
    const rs = all.filter((r) => r.eventId === ev.id);
    const brought = {};
    rs.filter((r) => r.status !== "no").forEach((r) =>
      Object.entries(r.items || {}).forEach(([k, q]) => (brought[k] = (brought[k] || 0) + q)));
    return {
      headcount: rs.filter((r) => r.status === "yes").reduce((n, r) => n + 1 + r.guests, 0),
      replies: rs.length,
      brought,
      attendees: rs.slice().reverse().map((r) => ({
        name: r.showName ? r.name : null, status: r.status, guests: r.guests,
        items: r.status === "no" ? {} : r.items, other: r.status === "no" ? "" : r.other,
        song: r.status !== "no" && ev.playlist && r.answers ? r.answers.song || null : null
      }))
    };
  }

  /** Mêmes validations que la fonction SQL submit_response. */
  function localSubmit(p, isUpdate) {
    const ev = local.events().find((e) => e.id === p.eventId);
    if (!ev) throw fail("EVENT_NOT_FOUND");
    if (eventEnd(ev) < new Date()) throw fail("EVENT_CLOSED");
    const name = String(p.name || "").replace(/\s+/g, " ").trim();
    const key = nameKey(name);
    if (!name || name.length > 40 || !key) throw fail("INVALID");
    if (!["yes", "maybe", "no"].includes(p.status)) throw fail("INVALID");
    let guests = Number(p.guests) || 0;
    if (guests < 0 || guests > 10) throw fail("INVALID");
    if (!ev.allowGuests || p.status === "no") guests = 0;
    const items = {};
    if (p.status !== "no") {
      for (const [k, q] of Object.entries(p.items || {})) {
        if (!(ev.items || []).some((i) => i.id === k) || !Number.isInteger(q) || q < 0 || q > 20) throw fail("INVALID");
        if (q > 0) items[k] = q;
      }
    }
    const answers = {};
    for (const [k, v] of Object.entries(p.answers || {})) {
      if ((ev.questions || []).some((q) => q.id === k) && String(v).trim()) answers[k] = String(v).trim().slice(0, 200);
    }

    const all = local.responses();
    const dev = device();
    const mine = all.find((r) => r.eventId === ev.id && r.device === dev);
    if (isUpdate && !mine) throw fail("NOT_FOUND");
    if (!isUpdate && mine) throw fail("ALREADY_ANSWERED");
    if (all.some((r) => r.eventId === ev.id && r.nameKey === key && r !== mine)) throw fail("NAME_TAKEN");
    if (ev.capacity > 0 && p.status === "yes") {
      const taken = all.filter((r) => r.eventId === ev.id && r.status === "yes" && r !== mine)
        .reduce((n, r) => n + 1 + r.guests, 0);
      if (taken + 1 + guests > ev.capacity) throw fail("FULL");
    }
    const now = new Date().toISOString();
    const row = {
      ...(mine || { id: uid(), eventId: ev.id, device: dev, createdAt: now }),
      name, nameKey: key, showName: Boolean(p.showName), status: p.status, guests, items,
      other: p.status === "no" ? "" : String(p.other || "").trim().slice(0, 120),
      answers, message: String(p.message || "").trim().slice(0, 300), lang: p.lang === "en" ? "en" : "fr",
      updatedAt: now
    };
    if (mine) all[all.indexOf(mine)] = row; else all.push(row);
    local.write(LS_RESP, all);
    return { id: row.id };
  }
  const publicMine = (r) => r && ({
    id: r.id, eventId: r.eventId, name: r.name, showName: r.showName, status: r.status, guests: r.guests,
    items: r.items, other: r.other, answers: r.answers, message: r.message, createdAt: r.createdAt, updatedAt: r.updatedAt
  });

  /* ---------- Supabase (REST, sans SDK) ---------- */
  function readSession() { try { return JSON.parse(sessionStorage.getItem(SS_SESSION) || "null"); } catch (e) { return null; } }
  function writeSession(s) { try { s ? sessionStorage.setItem(SS_SESSION, JSON.stringify(s)) : sessionStorage.removeItem(SS_SESSION); } catch (e) { /* ignore */ } }

  async function authFetch(path, body) {
    let res;
    try {
      res = await fetch(`${BASE}/auth/v1/${path}`, {
        method: "POST",
        headers: { apikey: cfg.supabaseAnonKey, "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
    } catch (e) { throw fail("NETWORK"); }
    if (!res.ok) throw fail("AUTH");
    const j = await res.json();
    const s = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in || 3600) * 1000, email: j.user && j.user.email };
    writeSession(s);
    return s;
  }
  async function token() {
    let s = readSession();
    if (!s) return null;
    if (s.expires_at - Date.now() < 60e3) {
      try { s = await authFetch("token?grant_type=refresh_token", { refresh_token: s.refresh_token }); }
      catch (e) { writeSession(null); return null; }
    }
    return s.access_token;
  }

  async function sb(path, opts = {}, asUser = false) {
    const bearer = (asUser && (await token())) || cfg.supabaseAnonKey;
    let res;
    try {
      res = await fetch(`${BASE}/rest/v1/${path}`, {
        ...opts,
        headers: {
          apikey: cfg.supabaseAnonKey,
          Authorization: `Bearer ${bearer}`,
          "Content-Type": "application/json",
          Prefer: "return=representation",
          ...(opts.headers || {})
        }
      });
    } catch (e) { throw fail("NETWORK"); }
    const txt = await res.text();
    if (!res.ok) {
      let msg = "", code = "";
      try { const j = JSON.parse(txt); msg = j.message || ""; code = j.code || ""; } catch (e) { /* ignore */ }
      const known = ["INVALID", "ROOM_NOT_FOUND", "ROOM_STARTED", "ROOM_FULL", "ROOM_NAME", "ROOM_TURN", "ROOM_CONFLICT", "EVENT_NOT_FOUND", "EVENT_CLOSED", "ALREADY_ANSWERED", "NAME_TAKEN", "FULL", "NOT_STARTED", "CLOSED", "RATE_LIMIT", "NOT_FOUND", "SANTA_CLOSED", "SANTA_JOINED", "SANTA_NAME", "SANTA_CODE", "TOO_FEW", "AUTH", "WW_NOT_FOUND", "WW_STARTED", "WW_FULL", "WW_NAME", "WW_COUNT", "IMP_NOT_FOUND", "IMP_STARTED", "IMP_FULL", "IMP_NAME", "IMP_COUNT", "BUSY", "BET_RECOVERY", "BET_DEVICE", "BET_PSEUDO", "BET_JOIN", "BET_CODE", "LIMIT", "TEAM_LOGIN", "TEAM_PASSWORD", "TEAM_TAKEN", "FORBIDDEN", "ALREADY_ANSWERED", "HORS_LIGNE", "TOO_BIG", "QUOTA"];
      if (known.includes(msg)) throw fail(msg);
      // table ou fonction absente : supabase.sql n'a pas été relancé après une mise à jour du site
      if (["PGRST205", "PGRST202", "42P01", "42883"].includes(code) || res.status === 404 || /could not find|does not exist/i.test(msg)) {
        console.warn("LEONE : base de données à mettre à jour (relancer supabase.sql) —", code, msg);
        throw fail("DB_OUTDATED");
      }
      if (res.status === 401 || res.status === 403) throw fail("AUTH");
      console.warn("LEONE : refus de la base —", res.status, code, msg);
      throw fail("INVALID");
    }
    return txt ? JSON.parse(txt) : null;
  }
  /** 📴 Hors ligne : garde la dernière réponse et la ressert si le réseau manque (bandeau « hors ligne »). */
  async function cached(key, fn) {
    try {
      const v = await fn();
      try { localStorage.setItem("leone.cache." + key, JSON.stringify(v)); } catch (e) { /* stockage plein : tant pis */ }
      return v;
    } catch (err) {
      if (err && err.code === "NETWORK") {
        let raw = null; try { raw = localStorage.getItem("leone.cache." + key); } catch (e) { /* ignore */ }
        if (raw) { window.LEONE_FROM_CACHE = true; try { dispatchEvent(new Event("leone:cache")); } catch (e) { /* ignore */ } return JSON.parse(raw); }
      }
      throw err;
    }
  }
  const plRes = (r) => { if (r && r.error) throw fail(r.error); return r; };
  const uuid4 = () => (crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)));
  const rpc = (fn, args, asUser) => sb(`rpc/${fn}`, { method: "POST", body: JSON.stringify(args) }, asUser);
  const rowToEvent = (r) => ({ ...r.data, id: r.id });
  const rowToResp = (r) => ({
    id: r.id, eventId: r.event_id, name: r.name, showName: r.show_name, status: r.status, guests: r.guests,
    items: r.items, other: r.other, answers: r.answers, message: r.message, lang: r.lang,
    createdAt: r.created_at, updatedAt: r.updated_at
  });

  /* ---------- API publique ---------- */
  const Store = {
    remote: REMOTE,

    async listEvents() {
      if (!REMOTE) return local.events();
      return cached("events", async () => (await sb("events?select=id,data&order=created_at.asc")).map(rowToEvent));
    },

    async getEvent(id) {
      if (!REMOTE) return local.events().find((e) => e.id === id) || null;
      const rows = await sb(`events?select=id,data&id=eq.${encodeURIComponent(id)}`);
      return rows[0] ? rowToEvent(rows[0]) : null;
    },

    /** Résumé public : { [eventId]: { headcount, replies, brought, attendees } } */
    async stats(eventId) {
      if (!REMOTE) {
        const all = local.responses(), out = {};
        local.events().filter((e) => !eventId || e.id === eventId).forEach((e) => (out[e.id] = localStats(e, all)));
        return out;
      }
      const rows = await cached("stats:" + (eventId || "all"), () => rpc("public_event_stats", { p_event_id: eventId || null }));
      const out = {};
      rows.forEach((r) => (out[r.event_id] = { headcount: r.headcount, replies: r.replies, brought: r.brought || {}, attendees: r.attendees || [] }));
      return out;
    },

    /** La réponse déjà envoyée depuis cet appareil (ou null). */
    /** RGPD : le résident efface lui-même sa réponse (depuis l'appareil qui l'a envoyée). */
    async deleteMyResponse(eventId) {
      if (!REMOTE) { local.write(LS_RESP, local.responses().filter((r) => !(r.eventId === eventId && r.device === device()))); return; }
      await rpc("delete_my_response", { p_event_id: eventId, p_device: device() });
    },
    /** RGPD : effacement des données arrivées au bout de leur durée de conservation (organisateur). */
    async adminPurge() {
      if (!REMOTE) return null;
      let res;
      try { res = await rpc("admin_purge", {}, true); } catch (e) { if (e.code === "DB_OUTDATED") return null; throw e; }
      for (const p of (res && res.paths) || []) await this.removeUpload(p);
      return res;
    },
    async myResponse(eventId) {
      if (!REMOTE) return publicMine(local.responses().find((r) => r.eventId === eventId && r.device === device())) || null;
      return (await rpc("my_response", { p_event_id: eventId, p_device: device() })) || null;
    },

    async submitResponse(p, isUpdate = false) {
      if (!REMOTE) return localSubmit(p, isUpdate);
      return rpc("submit_response", {
        p_event_id: p.eventId, p_device: device(), p_name: p.name, p_show_name: Boolean(p.showName),
        p_status: p.status, p_guests: p.guests, p_items: p.items, p_other: p.other,
        p_answers: p.answers, p_message: p.message, p_lang: p.lang, p_update: isUpdate
      });
    },

    /* ----- Organisateurs ----- */
    authMode: REMOTE ? "account" : "pin",

    async login(email, password) {
      if (!REMOTE) {
        if (password !== String(cfg.demoPin || "")) throw fail("AUTH");
        writeSession({ demo: true, expires_at: Date.now() + 8 * 3600e3 });
        return true;
      }
      email = String(email || "").trim().toLowerCase();
      if (email && !email.includes("@")) email += "@leone.local"; // identifiant créé dans Organiser → Équipe
      await authFetch("token?grant_type=password", { email, password });
      const role = await this.myRole();
      if (!role) { writeSession(null); throw fail("AUTH"); }
      return true;
    },
    /** Rôle du compte connecté : "admin" (tout Organiser) ou "games" (Paris & pronos seulement). */
    adminRole: null,
    async myRole() {
      let r = null;
      try { r = await rpc("my_role", {}, true); }
      catch (e) { try { r = (await rpc("is_admin", {}, true)) ? "admin" : null; } catch (x) { r = null; } } // base pas encore mise à jour
      this.adminRole = r === "admin" || r === "games" ? r : null;
      this.isOwner = false;
      if (this.adminRole === "admin") { try { this.isOwner = (await rpc("is_owner", {}, true)) === true; } catch (e) { this.isOwner = true; } } // base pas encore mise à jour : comptes existants = propriétaires
      return this.adminRole;
    },

    /** Organisateur complet (pas seulement maître du jeu). */
    async isFullAdmin() { try { return (await this.isAdmin()) && this.adminRole === "admin"; } catch (e) { return false; } },
    async isAdmin() {
      const s = readSession();
      if (!s) return false;
      if (!REMOTE) { this.adminRole = "admin"; this.isOwner = true; return Boolean(s.demo && s.expires_at > Date.now()); }
      if (!(await token())) return false;
      return Boolean(await this.myRole());
    },

    isOwner: false,
    // Équipe (propriétaire seulement)
    // 👀 visites anonymes : une par rubrique, par jour et par appareil (rien de personnel n'est envoyé)
    visitHit(section) {
      if (!REMOTE) return;
      try {
        const day = new Date().toLocaleDateString("sv-SE"), k = "leone.visits", seen = JSON.parse(localStorage.getItem(k) || "{}");
        const list = seen.day === day ? seen.list : [];
        const todo = [section, "total"].filter((s) => !list.includes(s));
        if (!todo.length) return;
        localStorage.setItem(k, JSON.stringify({ day, list: [...list, ...todo] }));
        todo.forEach((s) => rpc("visit_hit", { p_section: s }).catch(() => {}));
      } catch (e) { /* stockage bloqué : on ne compte pas */ }
    },
    async adminVisits(days) { if (!REMOTE) return { days: [], sections: [] }; return (await rpc("admin_visits", { p_days: days || 30 }, true)) || { days: [], sections: [] }; },
    async adminLog(limit) { if (!REMOTE) return []; return (await rpc("admin_log_list", { p_limit: limit || 200 }, true)) || []; },
    async adminBackup() { return rpc("admin_backup", {}, true); },
    async adminRestore(data) { return rpc("admin_restore", { p_data: data }, true); },
    async teamList() { if (!REMOTE) return []; return (await rpc("team_list", {}, true)) || []; },
    async teamCreate(login, password, role) { return rpc("team_create", { p_login: login, p_password: password, p_role: role }, true); },
    async teamSetPassword(id, password) { return rpc("team_set_password", { p_user: id, p_password: password }, true); },
    async teamSetRole(id, role) { return rpc("team_set_role", { p_user: id, p_role: role }, true); },
    async teamRemove(id) { return rpc("team_remove", { p_user: id }, true); },
    async logout() {
      if (REMOTE) {
        const tk = await token();
        if (tk) fetch(`${BASE}/auth/v1/logout`, { method: "POST", headers: { apikey: cfg.supabaseAnonKey, Authorization: `Bearer ${tk}` } }).catch(() => {});
      }
      writeSession(null);
    },

    async saveEvent(ev) {
      const isNew = !ev.id;
      const event = { ...ev, id: ev.id || uid(), createdAt: ev.createdAt || new Date().toISOString() };
      if (!REMOTE) {
        const evs = local.events();
        const i = evs.findIndex((e) => e.id === event.id);
        if (i >= 0) evs[i] = event; else evs.push(event);
        local.write(LS_EVENTS, evs);
        return event;
      }
      const { id, ...data } = event;
      if (isNew) await sb("events", { method: "POST", body: JSON.stringify({ id, data }) }, true);
      else await sb(`events?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ data }) }, true);
      return event;
    },

    async deleteEvent(id) {
      if (!REMOTE) {
        local.write(LS_EVENTS, local.events().filter((e) => e.id !== id));
        local.write(LS_RESP, local.responses().filter((r) => r.eventId !== id));
        return;
      }
      await sb(`events?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }, true);
    },

    /** Réponses complètes (organisateurs seulement). */
    async listResponses(eventId) {
      if (!REMOTE) return local.responses().filter((r) => r.eventId === eventId).map(publicMine);
      const rows = await sb(`responses?select=*&event_id=eq.${encodeURIComponent(eventId)}&order=created_at.asc`, {}, true);
      return rows.map(rowToResp);
    },

    async deleteResponse(id) {
      if (!REMOTE) { local.write(LS_RESP, local.responses().filter((r) => r.id !== id)); return; }
      await sb(`responses?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }, true);
    },

    /** Masquer / afficher le prénom d'une réponse (modération). */
    async setShowName(id, show) {
      if (!REMOTE) {
        const all = local.responses();
        const r = all.find((x) => x.id === id);
        if (r) { r.showName = show; local.write(LS_RESP, all); }
        return;
      }
      await sb(`responses?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ show_name: show }) }, true);
    },

    /* ----- Propositions ----- */
    async submitProposal(p) {
      const title = String(p.title || "").replace(/\s+/g, " ").trim();
      if (title.length < 3 || title.length > 80) throw fail("INVALID");
      if (!REMOTE) {
        const all = local.read(LS_PROPOSALS, []);
        const dev = hashLocal(device());
        const recent = all.filter((x) => x.device === dev && Date.now() - new Date(x.createdAt) < 864e5);
        if (recent.length >= 3) throw fail("RATE_LIMIT");
        all.unshift({
          id: uid(), title, description: String(p.description || "").trim().slice(0, 1000),
          whenText: String(p.whenText || "").trim().slice(0, 80), needs: String(p.needs || "").trim().slice(0, 300),
          name: String(p.name || "").trim().slice(0, 40), lang: p.lang, status: "new", device: dev, createdAt: new Date().toISOString()
        });
        local.write(LS_PROPOSALS, all);
        return true;
      }
      await rpc("submit_proposal", {
        p_device: device(), p_title: title, p_description: p.description, p_when: p.whenText,
        p_needs: p.needs, p_name: p.name, p_lang: p.lang
      });
      return true;
    },

    /** Idées déjà proposées, visibles par tous (sans prénom ni besoins). */
    async listPublicProposals() {
      if (!REMOTE) {
        const votes = local.read(LS_VOTES, {});
        const score = (p) => { const v = votes[p.id] || {}; return Object.values(v).reduce((n, x) => n + x, 0); };
        const dev = hashLocal(device());
        return local.read(LS_PROPOSALS, []).filter((p) => p.status !== "rejected")
          .sort((a, b) => (b.status === "accepted") - (a.status === "accepted") || score(b) - score(a) || (b.createdAt || "").localeCompare(a.createdAt || ""))
          .slice(0, 60).map((p) => {
            const v = Object.values(votes[p.id] || {});
            return { id: p.id, title: p.title, description: (p.description || "").slice(0, 200), status: p.status, createdAt: p.createdAt,
              likes: v.filter((x) => x === 1).length, dislikes: v.filter((x) => x === -1).length, myVote: (votes[p.id] || {})[dev] || 0 };
          });
      }
      const rows = await rpc("public_proposals", { p_device: device() });
      return rows.map((r) => ({ id: r.id, title: r.title, description: r.description, status: r.status, createdAt: r.created_at, likes: r.likes, dislikes: r.dislikes, myVote: r.my_vote, reply: r.reply || "", repliedAt: r.replied_at || null }));
    },

    /** Vote 👍 (1) / 👎 (-1) / retrait (0). Renvoie { likes, dislikes, myVote }. */
    async voteProposal(id, value) {
      if (![-1, 0, 1].includes(value)) throw fail("INVALID");
      if (!REMOTE) {
        const p = local.read(LS_PROPOSALS, []).find((x) => x.id === id && x.status !== "rejected");
        if (!p) throw fail("NOT_FOUND");
        const votes = local.read(LS_VOTES, {});
        const dev = hashLocal(device());
        votes[id] = votes[id] || {};
        if (value === 0) delete votes[id][dev]; else votes[id][dev] = value;
        local.write(LS_VOTES, votes);
        if (value !== 0) { const who = local.read(LS_VOTES + ".who", {}); (who[id] = who[id] || {})[dev] = { label: await deviceLabel(), at: new Date().toISOString() }; local.write(LS_VOTES + ".who", who); }
        const v = Object.values(votes[id]);
        return { likes: v.filter((x) => x === 1).length, dislikes: v.filter((x) => x === -1).length, myVote: value };
      }
      const r = await rpc("vote_proposal", { p_id: id, p_device: device(), p_value: value, p_label: value ? await deviceLabel() : null });
      return { likes: r.likes, dislikes: r.dislikes, myVote: r.my_vote };
    },

    async listProposals() {
      const count = (votes, id, val) => votes.filter((v) => v.proposalId === id && v.value === val).length;
      // qui a voté : 👍 puis 👎, les plus récents d'abord
      const voters = (votes, id) => votes.filter((v) => v.proposalId === id)
        .sort((a, b) => b.value - a.value || String(b.at || "").localeCompare(String(a.at || "")))
        .map((v) => ({ value: v.value, label: v.label, ip: v.ip, at: v.at }));
      if (!REMOTE) {
        const all = local.read(LS_VOTES, {});
        const who = local.read(LS_VOTES + ".who", {});
        const votes = Object.entries(all).flatMap(([pid, m]) => Object.entries(m).map(([dev, value]) => ({ proposalId: pid, value,
          label: ((who[pid] || {})[dev] || {}).label || "", ip: "", at: ((who[pid] || {})[dev] || {}).at || null })));
        return local.read(LS_PROPOSALS, []).map((p) => ({ ...p, likes: count(votes, p.id, 1), dislikes: count(votes, p.id, -1), voters: voters(votes, p.id) }));
      }
      const [rows, votesRaw] = await Promise.all([
        sb("proposals?select=id,title,description,when_text,needs,name,lang,status,created_at,reply&order=created_at.desc", {}, true),
        sb("proposal_votes?select=proposal_id,value,device_label,ip,created_at&order=created_at.desc", {}, true)
          .catch(() => sb("proposal_votes?select=proposal_id,value", {}, true)).catch(() => [])
      ]);
      const votes = votesRaw.map((v) => ({ proposalId: v.proposal_id, value: v.value, label: v.device_label || "", ip: v.ip || "", at: v.created_at || null }));
      return rows.map((r) => ({ id: r.id, title: r.title, description: r.description, whenText: r.when_text, needs: r.needs, name: r.name, lang: r.lang, status: r.status, createdAt: r.created_at, reply: r.reply || "",
        likes: count(votes, r.id, 1), dislikes: count(votes, r.id, -1), voters: voters(votes, r.id) }));
    },

    async setProposalStatus(id, status) {
      if (!REMOTE) {
        const all = local.read(LS_PROPOSALS, []);
        const x = all.find((y) => y.id === id);
        if (x) { x.status = status; local.write(LS_PROPOSALS, all); }
        return;
      }
      await sb(`proposals?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ status }) }, true);
    },

    async setProposalReply(id, reply) {
      const v = String(reply || "").trim().slice(0, 400);
      if (!REMOTE) { const all = local.read(LS_PROPOSALS, []); const x = all.find((y) => y.id === id); if (x) { x.reply = v; local.write(LS_PROPOSALS, all); } return; }
      await sb(`proposals?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ reply: v || null, replied_at: v ? new Date().toISOString() : null }) }, true);
    },
    async deleteProposal(id) {
      if (!REMOTE) { local.write(LS_PROPOSALS, local.read(LS_PROPOSALS, []).filter((x) => x.id !== id)); return; }
      await sb(`proposals?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }, true);
    },

    /* ----- Pot commun ----- */
    async getPot() {
      const empty = { url: "", goal: 0, description: "", description_en: "" };
      // lien par défaut (js/config.js) tant qu'aucun lien n'est réglé dans Organiser → Pot commun
      const withDefault = (st) => ({ ...st, url: st.url || cfg.potUrl || "" });
      if (!REMOTE) {
        const entries = local.read(LS_POT_ENTRIES, []).slice()
          .sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.createdAt || "").localeCompare(a.createdAt || ""));
        return { settings: withDefault({ ...empty, ...local.read(LS_POT, {}) }), entries: entries.map((e) => ({ ...e, receiptUrl: e.receipt || null })) };
      }
      const [set, rows] = await Promise.all([
        sb("settings?select=data&key=eq.pot"),
        sb("pot_entries?select=*&order=entry_date.desc,created_at.desc")
      ]);
      return {
        settings: withDefault({ ...empty, ...((set[0] && set[0].data) || {}) }),
        entries: rows.map((r) => ({
          id: r.id, kind: r.kind, cents: r.amount_cents, label: r.label, label_en: r.label_en, date: r.entry_date,
          eventId: r.event_id, createdAt: r.created_at, receiptPath: r.receipt_path || null,
          receiptUrl: r.receipt_path ? `${BASE}/storage/v1/object/public/receipts/${r.receipt_path}` : null
        }))
      };
    },

    async savePotSettings(data) {
      const url = String(data.url || "").trim();
      if (url && !/^https:\/\/[^\s"<>]+$/.test(url)) throw fail("INVALID");
      const clean = {
        url, goal: Math.max(0, Math.round(Number(data.goal) || 0)),
        description: String(data.description || "").slice(0, 600), description_en: String(data.description_en || "").slice(0, 600)
      };
      if (!REMOTE) { local.write(LS_POT, clean); return; }
      await sb("settings?key=eq.pot", { method: "PATCH", body: JSON.stringify({ data: clean, updated_at: new Date().toISOString() }) }, true);
    },

    /**
     * Ré-encode une photo en JPEG (max 1600 px) : allège le fichier et supprime
     * toutes les métadonnées (position GPS, appareil…). Erreur IMAGE si illisible.
     */
    async compressImage(file, maxSide = 1600, quality = 0.82) {
      if (!file || !/^image\//.test(file.type || "image/")) throw fail("IMAGE");
      if (file.size > 25 * 1024 * 1024) throw fail("IMAGE");
      let bmp;
      try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) { throw fail("IMAGE"); }
      const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas");
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(bmp, 0, 0, c.width, c.height);
      bmp.close && bmp.close();
      const blob = await new Promise((res) => c.toBlob(res, "image/jpeg", quality));
      if (!blob) throw fail("IMAGE");
      return blob;
    },

    /** Envoie une photo (ticket ou mode d'emploi) et renvoie sa référence (chemin Storage, ou image en mode démo). */
    async uploadReceipt(file, bucket = "receipts") {
      if (!["receipts", "guide"].includes(bucket)) throw fail("INVALID");
      if (!REMOTE) {
        const blob = await this.compressImage(file, 900, 0.7);
        return await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(fail("IMAGE")); r.readAsDataURL(blob); });
      }
      const blob = await this.compressImage(file);
      if (blob.size > 3 * 1024 * 1024) throw fail("IMAGE");
      const path = `${new Date().getFullYear()}/${crypto.randomUUID ? crypto.randomUUID() : uid()}.jpg`;
      const tk = await token();
      if (!tk) throw fail("AUTH");
      let res;
      try {
        res = await fetch(`${BASE}/storage/v1/object/${bucket}/${path}`, {
          method: "POST",
          headers: { apikey: cfg.supabaseAnonKey, Authorization: `Bearer ${tk}`, "Content-Type": "image/jpeg", "x-upsert": "false" },
          body: blob
        });
      } catch (e) { throw fail("NETWORK"); }
      if (!res.ok) throw fail(res.status === 401 || res.status === 403 ? "AUTH" : "UPLOAD");
      return path;
    },

    async removeReceipt(path, bucket = "receipts") {
      if (!REMOTE || !path || !/^[0-9]{4}\/[0-9a-f-]{36}\.jpg$/.test(path)) return;
      const tk = await token();
      if (!tk) return;
      try {
        await fetch(`${BASE}/storage/v1/object/${bucket}/${path}`, { method: "DELETE", headers: { apikey: cfg.supabaseAnonKey, Authorization: `Bearer ${tk}` } });
      } catch (e) { /* le fichier orphelin pourra être supprimé depuis Supabase */ }
    },

    /* ----- Mode d'emploi ----- */
    /** Adresse affichable d'une photo : image du site, photo démo (data:) ou stockage « guide ». */
    guidePhotoUrl(path) {
      if (!path) return "";
      if (/^img\/guide\/[a-z0-9._-]+$/.test(path) || path.startsWith("data:image/")) return path;
      if (REMOTE && /^[0-9]{4}\/[0-9a-f-]{36}\.jpg$/.test(path)) return `${BASE}/storage/v1/object/public/guide/${path}`;
      return "";
    },

    /** Articles du mode d'emploi ; all = true (organisateurs) : y compris les articles masqués. */
    async listGuide(all = false) {
      let rows;
      if (!REMOTE) rows = local.read(LS_GUIDE, null) || (window.LEONE_GUIDE_SEED || []);
      else {
        const raw = await sb("guide_articles?select=*&order=sort.asc,created_at.asc", {}, all);
        rows = raw.map((a) => ({ id: a.id, emoji: a.emoji, title: a.title, title_en: a.title_en, body: a.body, body_en: a.body_en,
          photos: a.photos || [], sort: a.sort, published: a.published, createdAt: a.created_at, updatedAt: a.updated_at }));
      }
      rows = rows.slice().sort((a, b) => a.sort - b.sort || (a.createdAt || "").localeCompare(b.createdAt || ""));
      return all ? rows : rows.filter((a) => a.published);
    },

    async saveGuideArticle(a) {
      const clean = {
        emoji: String(a.emoji || "📘").trim().slice(0, 8) || "📘",
        title: String(a.title || "").trim().slice(0, 100), title_en: String(a.title_en || "").trim().slice(0, 100),
        body: String(a.body || "").slice(0, 10000), body_en: String(a.body_en || "").slice(0, 10000),
        photos: (a.photos || []).slice(0, 12).map((p) => ({ path: p.path, caption: String(p.caption || "").slice(0, 200), caption_en: String(p.caption_en || "").slice(0, 200) })),
        published: a.published !== false,
        sort: Number.isFinite(a.sort) ? a.sort : Date.now() % 1000000,
        updatedAt: new Date().toISOString()
      };
      if (!clean.title) throw fail("INVALID");
      if (!REMOTE) {
        const all = local.read(LS_GUIDE, null) || (window.LEONE_GUIDE_SEED || []).slice();
        const i = all.findIndex((x) => x.id === a.id);
        if (i >= 0) all[i] = { ...all[i], ...clean }; else all.push({ ...clean, id: uid(), createdAt: new Date().toISOString() });
        local.write(LS_GUIDE, all);
        if ((local.read(LS_GUIDE, []) || []).length !== all.length) throw fail("STORAGE");
        return;
      }
      const body = JSON.stringify({ emoji: clean.emoji, title: clean.title, title_en: clean.title_en, body: clean.body, body_en: clean.body_en,
        photos: clean.photos, published: clean.published, sort: clean.sort, updated_at: clean.updatedAt });
      if (a.id) await sb(`guide_articles?id=eq.${encodeURIComponent(a.id)}`, { method: "PATCH", body }, true);
      else await sb("guide_articles", { method: "POST", body }, true);
    },

    async deleteGuideArticle(a) {
      if (!REMOTE) { local.write(LS_GUIDE, (local.read(LS_GUIDE, null) || (window.LEONE_GUIDE_SEED || [])).filter((x) => x.id !== a.id)); return; }
      await sb(`guide_articles?id=eq.${encodeURIComponent(a.id)}`, { method: "DELETE" }, true);
      for (const p of a.photos || []) await this.removeReceipt(p.path, "guide");
    },

    /** Échange l'ordre de deux articles. */
    async swapGuideOrder(a, b) {
      const sa = a.sort, sb2 = b.sort === sa ? sa + 1 : b.sort;
      await this.saveGuideArticle({ ...a, sort: sb2 });
      await this.saveGuideArticle({ ...b, sort: sa });
    },

    async addPotEntry(e, receiptFile) {
      const row = {
        kind: e.kind === "out" ? "out" : "in",
        cents: Math.round(Number(e.cents) || 0),
        label: String(e.label || "").trim().slice(0, 120),
        label_en: String(e.label_en || "").trim().slice(0, 120),
        date: e.date || new Date().toISOString().slice(0, 10),
        eventId: e.eventId || null
      };
      if (row.cents <= 0 || row.cents > 10000000 || !row.label) throw fail("INVALID");
      const receipt = receiptFile ? await this.uploadReceipt(receiptFile) : null;
      if (!REMOTE) {
        const all = local.read(LS_POT_ENTRIES, []);
        all.push({ ...row, id: uid(), receipt, createdAt: new Date().toISOString() });
        local.write(LS_POT_ENTRIES, all);
        if (receipt && local.read(LS_POT_ENTRIES, []).length !== all.length) throw fail("STORAGE");
        return;
      }
      try {
        await sb("pot_entries", { method: "POST", body: JSON.stringify({
          kind: row.kind, amount_cents: row.cents, label: row.label, label_en: row.label_en,
          entry_date: row.date, event_id: row.eventId, receipt_path: receipt
        }) }, true);
      } catch (err) { await this.removeReceipt(receipt); throw err; }
    },

    /** Ajoute (ou remplace) le ticket d'un mouvement existant. */
    async attachReceipt(entry, file) {
      const receipt = await this.uploadReceipt(file);
      if (!REMOTE) {
        const all = local.read(LS_POT_ENTRIES, []);
        const x = all.find((y) => y.id === entry.id);
        if (x) x.receipt = receipt;
        local.write(LS_POT_ENTRIES, all);
        if ((local.read(LS_POT_ENTRIES, []).find((y) => y.id === entry.id) || {}).receipt !== receipt) throw fail("STORAGE");
        return;
      }
      try {
        await sb(`pot_entries?id=eq.${encodeURIComponent(entry.id)}`, { method: "PATCH", body: JSON.stringify({ receipt_path: receipt }) }, true);
      } catch (err) { await this.removeReceipt(receipt); throw err; }
      if (entry.receiptPath) await this.removeReceipt(entry.receiptPath);
    },

    async deletePotEntry(entry) {
      if (!REMOTE) { local.write(LS_POT_ENTRIES, local.read(LS_POT_ENTRIES, []).filter((x) => x.id !== entry.id)); return; }
      await sb(`pot_entries?id=eq.${encodeURIComponent(entry.id)}`, { method: "DELETE" }, true);
      await this.removeReceipt(entry.receiptPath);
    },

    /* ----- Inventaire ----- */
    async getInventory() {
      if (!REMOTE) {
        const groups = local.read(LS_INV_GROUPS, null) || DEFAULT_GROUPS;
        return { groups: groups.slice().sort((a, b) => a.sort - b.sort), items: local.read(LS_INV_ITEMS, []) };
      }
      const [groups, items] = await Promise.all([
        sb("inventory_groups?select=id,name,name_en,emoji,sort&order=sort.asc,created_at.asc"),
        sb("inventory_items?select=id,group_id,name,name_en,qty,updated_at&order=name.asc")
      ]);
      return { groups, items: items.map((i) => ({ id: i.id, groupId: i.group_id, name: i.name, name_en: i.name_en, qty: i.qty, updatedAt: i.updated_at })) };
    },

    async addInventoryGroup(g) {
      const name = String(g.name || "").trim().slice(0, 40);
      if (!name) throw fail("INVALID");
      const slug = name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "groupe";
      const row = { id: `${slug}-${uid().replace(/-/g, "").slice(0, 4)}`, name, name_en: String(g.name_en || "").trim().slice(0, 40), emoji: String(g.emoji || "📦").trim().slice(0, 8) || "📦", sort: Date.now() % 100000 };
      if (!REMOTE) {
        const groups = local.read(LS_INV_GROUPS, null) || DEFAULT_GROUPS.slice();
        groups.push(row); local.write(LS_INV_GROUPS, groups); return row;
      }
      await sb("inventory_groups", { method: "POST", body: JSON.stringify(row) }, true);
      return row;
    },

    async deleteInventoryGroup(id) {
      if (!REMOTE) {
        local.write(LS_INV_GROUPS, (local.read(LS_INV_GROUPS, null) || DEFAULT_GROUPS).filter((g) => g.id !== id));
        local.write(LS_INV_ITEMS, local.read(LS_INV_ITEMS, []).filter((i) => i.groupId !== id));
        return;
      }
      await sb(`inventory_groups?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }, true);
    },

    async addInventoryItem(it) {
      const row = {
        groupId: it.groupId, name: String(it.name || "").trim().slice(0, 60), name_en: String(it.name_en || "").trim().slice(0, 60),
        qty: Math.max(0, Math.min(999, parseInt(it.qty, 10) || 1))
      };
      if (!row.name || !row.groupId) throw fail("INVALID");
      if (!REMOTE) {
        const items = local.read(LS_INV_ITEMS, []);
        items.push({ ...row, id: uid(), updatedAt: new Date().toISOString() });
        local.write(LS_INV_ITEMS, items); return;
      }
      await sb("inventory_items", { method: "POST", body: JSON.stringify({ group_id: row.groupId, name: row.name, name_en: row.name_en, qty: row.qty }) }, true);
    },

    async setInventoryQty(id, qty) {
      qty = Math.max(0, Math.min(999, parseInt(qty, 10) || 0));
      if (!REMOTE) {
        const items = local.read(LS_INV_ITEMS, []);
        const x = items.find((i) => i.id === id);
        if (x) { x.qty = qty; x.updatedAt = new Date().toISOString(); local.write(LS_INV_ITEMS, items); }
        return;
      }
      await sb(`inventory_items?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ qty, updated_at: new Date().toISOString() }) }, true);
    },

    async deleteInventoryItem(id) {
      if (!REMOTE) { local.write(LS_INV_ITEMS, local.read(LS_INV_ITEMS, []).filter((i) => i.id !== id)); return; }
      await sb(`inventory_items?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }, true);
    },

    /* ----- Informations (messages permanents / pop-up) ----- */
    /** Messages en cours ; all=true (organisateurs) : tous, y compris programmés ou expirés. */
    async listAnnouncements(all = false) {
      const now = Date.now();
      const active = (a) => new Date(a.startsAt).getTime() <= now && (!a.endsAt || new Date(a.endsAt).getTime() > now);
      let rows;
      if (!REMOTE) rows = local.read(LS_ANNOUNCE, []);
      else {
        const raw = all ? await sb("announcements?select=*&order=important.desc,created_at.desc", {}, all)
          : await cached("infos", () => sb("announcements?select=*&order=important.desc,created_at.desc"));
        rows = raw.map((a) => ({ id: a.id, kind: a.kind, important: a.important, urgent: Boolean(a.urgent), title: a.title, title_en: a.title_en, body: a.body, body_en: a.body_en, startsAt: a.starts_at, endsAt: a.ends_at, createdAt: a.created_at }));
      }
      rows = rows.slice().sort((a, b) => (Boolean(b.urgent) - Boolean(a.urgent)) || (b.important - a.important) || (b.createdAt || "").localeCompare(a.createdAt || ""));
      return all ? rows : rows.filter(active);
    },

    async saveAnnouncement(a) {
      const row = {
        kind: a.kind === "popup" ? "popup" : "permanent", important: Boolean(a.important || a.urgent), urgent: Boolean(a.urgent),
        title: String(a.title || "").trim().slice(0, 100), title_en: String(a.title_en || "").trim().slice(0, 100),
        body: String(a.body || "").trim().slice(0, 2000), body_en: String(a.body_en || "").trim().slice(0, 2000),
        startsAt: a.startsAt || new Date().toISOString(), endsAt: a.endsAt || null
      };
      if (!row.title) throw fail("INVALID");
      if (row.endsAt && new Date(row.endsAt) <= new Date(row.startsAt)) throw fail("INVALID");
      if (!REMOTE) {
        const all = local.read(LS_ANNOUNCE, []);
        const i = all.findIndex((x) => x.id === a.id);
        if (i >= 0) all[i] = { ...all[i], ...row }; else all.push({ ...row, id: uid(), createdAt: new Date().toISOString() });
        local.write(LS_ANNOUNCE, all); return;
      }
      const body = JSON.stringify({ kind: row.kind, important: row.important, ...(row.urgent || a.id ? { urgent: row.urgent } : {}), title: row.title, title_en: row.title_en, body: row.body, body_en: row.body_en, starts_at: row.startsAt, ends_at: row.endsAt });
      if (a.id) await sb(`announcements?id=eq.${encodeURIComponent(a.id)}`, { method: "PATCH", body }, true);
      else await sb("announcements", { method: "POST", body }, true);
    },

    async deleteAnnouncement(id) {
      if (!REMOTE) { local.write(LS_ANNOUNCE, local.read(LS_ANNOUNCE, []).filter((x) => x.id !== id)); return; }
      await sb(`announcements?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }, true);
    },

    /* =================== Communauté : photos, annonces, signalements, sondages, notifications =================== */
    /** Envoie une photo de résident dans le stockage public « uploads » (gallery/, reports/, ads/). */
    async uploadPublic(file, prefix) {
      if (!["gallery", "reports", "ads"].includes(prefix)) throw fail("INVALID");
      if (!REMOTE) {
        const blob = await this.compressImage(file, 700, 0.6);
        return await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(fail("IMAGE")); r.readAsDataURL(blob); });
      }
      const blob = await this.compressImage(file);
      if (blob.size > 3 * 1024 * 1024) throw fail("IMAGE");
      const path = `${prefix}/${new Date().getFullYear()}/${crypto.randomUUID ? crypto.randomUUID() : uid()}.jpg`;
      let res;
      try {
        res = await fetch(`${BASE}/storage/v1/object/uploads/${path}`, {
          method: "POST",
          headers: { apikey: cfg.supabaseAnonKey, Authorization: `Bearer ${cfg.supabaseAnonKey}`, "Content-Type": "image/jpeg", "x-upsert": "false" },
          body: blob
        });
      } catch (e) { throw fail("NETWORK"); }
      if (!res.ok) {
        const msg = await res.text().catch(() => "");
        console.warn("Envoi photo refusé", res.status, msg);
        if (/bucket not found/i.test(msg)) throw fail("DB_OUTDATED"); // supabase.sql pas relancé
        if (res.status === 413 || /too large|size/i.test(msg)) throw fail("IMAGE");
        if (/row-level security|unauthorized|403/i.test(msg) || res.status === 403) throw fail("RATE_LIMIT");
        throw fail("UPLOAD");
      }
      return path;
    },
    /** Adresse affichable d'une photo de résident (vide si le chemin est inattendu). */
    uploadUrl(path) {
      if (!path) return "";
      if (path.startsWith("data:image/")) return path;
      if (REMOTE && /^(gallery|reports|ads)\/[0-9]{4}\/[0-9a-f-]{36}\.jpg$/.test(path)) return `${BASE}/storage/v1/object/public/uploads/${path}`;
      return "";
    },
    async removeUpload(path) {
      if (!REMOTE || !path || !/^(gallery|reports|ads)\/[0-9]{4}\/[0-9a-f-]{36}\.jpg$/.test(path)) return;
      const tk = await token();
      if (!tk) return;
      try { await fetch(`${BASE}/storage/v1/object/uploads/${path}`, { method: "DELETE", headers: { apikey: cfg.supabaseAnonKey, Authorization: `Bearer ${tk}` } }); } catch (e) { /* ignore */ }
    },

    /* ----- Cinéma ----- */
    // séances : lecture publique (séances programmées) ; écriture organisateur
    async cinemaList(opts = {}) {
      const since = new Date(Date.now() - (opts.sinceHours != null ? opts.sinceHours : 6) * 3600e3).toISOString();
      if (!REMOTE) {
        return cinemaLocal().filter((s) => (opts.all || s.status === "scheduled") && (opts.all || s.startsAt >= since))
          .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
      }
      const q = opts.all ? "cinema_sessions?select=*&order=starts_at.desc&limit=200"
        : `cinema_sessions?select=*&status=eq.scheduled&starts_at=gte.${encodeURIComponent(since)}&order=starts_at&limit=60`;
      if (opts.all) return (await sb(q, {}, true)).map(cinemaFromRow);
      return (await cached("cine:" + (opts.sinceHours != null ? opts.sinceHours : 6), () => sb(q))).map(cinemaFromRow);
    },
    // 🤖 pilote automatique + 🎞️ cycles
    async cinemaAuto() {
      const def = { vote: { on: false, nth: 1, weekday: 5, time: "20:30", cands: 4, from_day: 10 }, themes: { on: false, halloween: true, noel: true, valentin: true, musique: true } };
      if (!REMOTE) return local.read("leone.cineAuto", def);
      const r = await sb("settings?select=data&key=eq.cinema_auto"); return (r[0] && r[0].data) || def;
    },
    async cinemaAutoSave(data) {
      if (!REMOTE) { local.write("leone.cineAuto", data); return; }
      await sb("settings?key=eq.cinema_auto", { method: "PATCH", body: JSON.stringify({ data, updated_at: new Date().toISOString() }) }, true);
    },
    async cinemaAutoRun() { if (!REMOTE) return 0; return rpc("cinema_auto_run", {}, true); },
    async cinemaCyclesPublic() { if (!REMOTE) return []; return (await rpc("cinema_cycles_public", { p_device: device() })) || []; },
    async cinemaCycles() { if (!REMOTE) return local.read("leone.cineCycles", []); return (await sb("cinema_cycles?select=*&order=created_at.desc", {}, true)) || []; },
    async cinemaCycleSave(cy) {
      const row = { title: String(cy.title || "").trim().slice(0, 80), emoji: String(cy.emoji || "🎞️").slice(0, 16), description: String(cy.description || "").trim().slice(0, 400) };
      if (!REMOTE) { const all = local.read("leone.cineCycles", []); if (cy.id) Object.assign(all.find((x) => x.id === cy.id) || {}, row); else all.unshift({ id: uid(), ...row }); local.write("leone.cineCycles", all); return; }
      if (cy.id) await sb(`cinema_cycles?id=eq.${encodeURIComponent(cy.id)}`, { method: "PATCH", body: JSON.stringify(row) }, true);
      else await sb("cinema_cycles", { method: "POST", body: JSON.stringify(row) }, true);
    },
    async cinemaCycleDelete(id) {
      if (!REMOTE) { local.write("leone.cineCycles", local.read("leone.cineCycles", []).filter((x) => x.id !== id)); return; }
      await sb(`cinema_cycles?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }, true);
    },
    async cinemaStatsPublic() { if (!REMOTE) return null; return rpc("cinema_stats_public", {}); },
    async cinemaReviewWeek() { if (!REMOTE) return null; return rpc("cinema_review_week", {}); },
    async cinemaMyFilms() { if (!REMOTE) return { upcoming: [], seen: [], wish: [] }; return rpc("cinema_my_films", { p_device: device() }); },
    async cinemaHistory() { if (!REMOTE) return []; return rpc("cinema_history", { p_device: device() }); },
    async cinemaRate(id, stars, comment, name) { if (!REMOTE) throw fail("ONLINE"); return rpc("cinema_rate", { p_session: id, p_device: device(), p_stars: Number(stars) || 0, p_comment: comment || "", p_name: name || "" }); },
    async cinemaGet(id) {
      if (!REMOTE) return cinemaLocal().find((s) => s.id === id) || null;
      const r = await sb(`cinema_sessions?select=*&id=eq.${encodeURIComponent(id)}`);
      return r[0] ? cinemaFromRow(r[0]) : null;
    },
    async cinemaSave(s) {
      const row = cinemaToRow(s);
      if (!REMOTE) {
        const all = cinemaLocal(); const i = all.findIndex((x) => x.id === s.id);
        const v = cinemaFromRow({ ...row, id: s.id || uid(), status: s.status || "scheduled" });
        if (i >= 0) all[i] = v; else all.push(v);
        local.write(LS_CINEMA, all); return v;
      }
      if (s.id) { await sb(`cinema_sessions?id=eq.${encodeURIComponent(s.id)}`, { method: "PATCH", body: JSON.stringify(row) }, true); return s; }
      const r = await sb("cinema_sessions", { method: "POST", body: JSON.stringify(row) }, true);
      return cinemaFromRow(r[0]);
    },
    async cinemaDelete(id) {
      if (!REMOTE) { local.write(LS_CINEMA, cinemaLocal().filter((s) => s.id !== id)); return; }
      await sb(`cinema_sessions?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }, true);
    },
    /* ----- Cinéma : places, propositions, votes, salle (base partagée uniquement) ----- */
    async cinemaBookings() { if (!REMOTE) return {}; return (await rpc("cinema_public_bookings", { p_device: device() })) || {}; },
    async cinemaBook(sid, name, seats, snack) {
      if (!REMOTE) throw fail("ONLINE");
      const lang = String(document.documentElement.lang || "").toLowerCase().slice(0, 3).replace(/[^a-z]/g, ""); // langue du site (choix VF / VOSTFR)
      return rpc("cinema_book", { p_session: sid, p_device: device(), p_name: name, p_seats: Number(seats) || 1, p_snack: snack || "", p_lang: lang });
    },
    /* 🍿 buvette et réactions en direct */
    async cinemaOrder(sid, name, items) { if (!REMOTE) throw fail("ONLINE"); return rpc("cinema_order", { p_session: sid, p_device: device(), p_name: name || "", p_items: items }); },
    async cinemaOrderCancel(id) { if (!REMOTE) throw fail("ONLINE"); return rpc("cinema_order_cancel", { p_id: id, p_device: device() }); },
    async cinemaMyOrders(sid) { if (!REMOTE) return []; return (await rpc("cinema_my_orders", { p_session: sid, p_device: device() })) || []; },
    async cinemaOrdersAdmin(sid) { if (!REMOTE) return []; return (await rpc("cinema_orders_admin", { p_session: sid }, true)) || []; },
    async cinemaOrderSet(id, status) { if (!REMOTE) throw fail("ONLINE"); return rpc("cinema_order_set", { p_id: id, p_status: status }, true); },
    async cinemaReact(sid, emoji) { if (!REMOTE) throw fail("ONLINE"); return rpc("cinema_react", { p_session: sid, p_device: device(), p_emoji: emoji }); },
    async cinemaReactionsSince(sid, after) { if (!REMOTE) return { last: 0, list: [], counts: {}, on: false }; return rpc("cinema_reactions_since", { p_session: sid, p_after: Number(after) || 0 }); },
    async cinemaUnbook(sid) { if (!REMOTE) throw fail("ONLINE"); return rpc("cinema_unbook", { p_session: sid, p_device: device() }); },
    async cinemaAdminBookings() { if (!REMOTE) return []; return sb("cinema_bookings?select=session_id,name,seats,snack,created_at&order=created_at", {}, true); },
    async cinemaSuggestions() { if (!REMOTE) return []; return (await rpc("cinema_suggestions_public", { p_device: device() })) || []; },
    async cinemaSuggest(d) {
      if (!REMOTE) throw fail("ONLINE");
      return rpc("cinema_suggest", { p_device: device(), p_media: d.media, p_tmdb: Number(d.tmdb), p_title: d.title, p_year: d.year || null, p_poster: d.poster || "",
        p_overview: (d.overview || "").slice(0, 600), p_runtime: d.runtime || null, p_date: d.date || null, p_note: d.note || "", p_name: d.name || "" });
    },
    /** Programmer soi-même une séance (film ou série TMDB) : visible tout de suite si le créneau est libre. */
    async cinemaProgram(d) {
      if (!REMOTE) throw fail("ONLINE");
      return rpc("cinema_program", { p_device: device(), p_media: d.media, p_tmdb: Number(d.tmdb), p_title: d.title, p_year: d.year || null, p_poster: d.poster || "",
        p_overview: (d.overview || "").slice(0, 1200), p_runtime: d.runtime || null, p_genre: d.genre || "", p_age: d.age || "tp", p_trailer: d.trailer || "",
        p_platform: d.platform || "other", p_start: d.start, p_audio: d.audio || "vf", p_name: d.name || "", p_episode: d.episode || "" });
    },
    /** ⚽ Équipes + logos, recherchés par la base (TheSportsDB). */
    async sportsTeams(q) { if (!REMOTE) throw fail("ONLINE"); return (await rpc("sports_search_teams", { p_q: q })) || []; },
    /** Programmer un match de foot (deux équipes + logos, compétition, chaîne). */
    async cinemaProgramMatch(d) {
      if (!REMOTE) throw fail("ONLINE");
      const m = cleanTeams(d);
      if (!m) throw fail("INVALID");
      return rpc("cinema_program_match", { p_device: device(), p_home: m.home.name, p_home_badge: m.home.badge, p_away: m.away.name, p_away_badge: m.away.badge,
        p_comp: m.comp, p_channel: m.channel, p_start: d.start, p_duration: Number(d.duration) || 120, p_name: d.name || "" });
    },
    async cinemaUnprogram(id) { if (!REMOTE) throw fail("ONLINE"); return rpc("cinema_unprogram", { p_id: id, p_device: device() }); },
    async cinemaMine() { if (!REMOTE) return []; return (await rpc("cinema_my_programs", { p_device: device() }).catch(() => [])) || []; },
    async cinemaSuggestVote(id) { if (!REMOTE) throw fail("ONLINE"); return rpc("cinema_suggest_vote", { p_id: id, p_device: device() }); },
    async cinemaAdminSuggestions() { if (!REMOTE) return []; return (await rpc("cinema_suggestions_admin", {}, true)) || []; },
    async cinemaSetSuggestion(id, status) { await sb(`cinema_suggestions?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ status }) }, true); },
    async cinemaPolls() { if (!REMOTE) return []; return (await rpc("cinema_polls_public", { p_device: device() })) || []; },
    async cinemaPollVote(id, choice) { if (!REMOTE) throw fail("ONLINE"); return rpc("cinema_poll_vote", { p_poll: id, p_device: device(), p_choice: choice }); },
    async cinemaCreatePoll(p) { if (!REMOTE) throw fail("ONLINE"); return sb("cinema_polls", { method: "POST", body: JSON.stringify({ title: p.title, slot: p.slot, closes_at: p.closesAt, candidates: p.candidates }) }, true); },
    async cinemaClosePoll(id) { await sb(`cinema_polls?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ closes_at: new Date(Date.now() - 1000).toISOString() }) }, true); await rpc("cinema_polls_close", {}); },
    async cinemaDeletePoll(id) { await sb(`cinema_polls?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }, true); },
    async tmdbKey() {
      let k = "";
      if (!REMOTE) k = (local.read("leone.tmdb.v1", {}) || {}).key || "";
      else { const r = await sb("settings?select=data&key=eq.tmdb").catch(() => []); k = (r[0] && r[0].data && r[0].data.key) || ""; }
      return k || cfg.tmdbKey || "";
    },
    async saveTmdbKey(k) {
      k = String(k || "").trim();
      if (k && !/^[A-Za-z0-9._-]{20,400}$/.test(k)) throw fail("INVALID");
      if (!REMOTE) { local.write("leone.tmdb.v1", { key: k }); return; }
      await sb("settings?key=eq.tmdb", { method: "PATCH", body: JSON.stringify({ data: { key: k }, updated_at: new Date().toISOString() }) }, true);
    },
    async cinemaSettings() {
      const def = { trailers: [], ads: [], trailerMax: 150 };
      if (!REMOTE) return { ...def, ...(local.read(LS_CINEMA_SET, {}) || {}) };
      const r = await sb("settings?select=data&key=eq.cinema").catch(() => []);
      return { ...def, ...((r[0] && r[0].data) || {}) };
    },
    async cinemaSaveSettings(d) {
      const clean = {
        trailers: (d.trailers || []).filter((t) => /^[A-Za-z0-9_-]{11}$/.test(t.yt)).slice(0, 30).map((t) => ({ yt: t.yt, title: String(t.title || "").slice(0, 80) })),
        ads: (d.ads || []).slice(0, 30).map((a) => ({ emoji: String(a.emoji || "").slice(0, 8), title: String(a.title || "").slice(0, 80), text: String(a.text || "").slice(0, 240) })).filter((a) => a.title || a.text),
        trailerMax: Math.max(20, Math.min(600, Number(d.trailerMax) || 150)),
        // pubs en image / vidéo (envoyées depuis le téléphone) : adresses du stockage « cinema » (ou image démo)
        media: (d.media || []).filter((m) => m && (/^https:\/\/[^\s"<>]+$/.test(m.url) || /^data:image\/jpeg;base64,/.test(m.url)) && String(m.url).length < 2e6)
          .slice(0, 20).map((m) => ({ url: m.url, type: m.type === "video" ? "video" : "image", title: String(m.title || "").slice(0, 80), sec: Math.max(3, Math.min(120, Number(m.sec) || 8)) })),
        // programme d'avant-séance en lignes (remplace trailers / ads / media / order)
        ...(Array.isArray(d.program) && window.LEONE_CINE ? { program: window.LEONE_CINE.cleanProgram(d.program) } : {}),
        loop: d.loop !== false,
        jingle: d.jingle !== false,
        reactions: d.reactions !== false, // 👏 réactions des spectateurs sur l'écran
        order: ["mix", "ads", "trailers"].includes(d.order) ? d.order : "mix"
      };
      if (!REMOTE) { local.write(LS_CINEMA_SET, clean); return clean; }
      await sb("settings?key=eq.cinema", { method: "PATCH", body: JSON.stringify({ data: clean, updated_at: new Date().toISOString() }) }, true);
      return clean;
    },
    /* ----- Paris & pronos (base partagée uniquement) ----- */
    async betsPublic(league) { if (!REMOTE) throw fail("ONLINE"); return rpc("bets_public", { p_device: device(), p_league: league }); },
    async betsJoin(pseudo, code) { if (!REMOTE) throw fail("ONLINE"); return rpc("bets_join", { p_device: device(), p_pseudo: pseudo, p_code: code || null }); },
    async betsAdminIssueCode(pseudo) { return rpc("bets_admin_issue_code", { p_pseudo: pseudo }, true); },
    async betsIssueCode() { return rpc("bets_issue_code", { p_device: device() }); },
    async betsRecover(code) { return rpc("bets_recover", { p_device: device(), p_code: code }); },
    async betsPick(id, choice) { if (!REMOTE) throw fail("ONLINE"); return rpc("bets_pick", { p_device: device(), p_bet: id, p_choice: Number(choice) }); },
    async betsLeave() { if (!REMOTE) throw fail("ONLINE"); return rpc("bets_leave", { p_device: device() }); },
    async betsAdminList(league) { if (!REMOTE) return []; return sb(`bets?select=*&league=eq.${encodeURIComponent(league)}&order=closes_at.desc.nullsfirst&limit=300`, {}, true); },
    /** ☕ entracte : classement, points de la soirée, places gagnées · 🏅 trophées (organisateur : aussi avant qu'ils soient dévoilés). */
    async betsTonight(league) { if (!REMOTE) throw fail("ONLINE"); return rpc("bets_tonight", { p_league: league }); },
    async betsTrophies(league, admin) { if (!REMOTE) return { shown: false, list: [] }; return rpc("bets_trophies", { p_league: league }, !!admin); },
    async betsReset(league) { return rpc("bets_reset", { p_league: league }, true); },
    async betsReorder(league, ids) { return rpc("bets_reorder", { p_league: league, p_ids: ids }, true); },
    async betsAdminCounts() { if (!REMOTE) return {}; return (await rpc("bets_admin_counts", {}, true)) || {}; },
    async betsSave(b) {
      if (!REMOTE) throw fail("ONLINE");
      const row = { league: /^[a-z0-9]{2,12}$/.test(b.league || "") ? b.league : "lg", round: String(b.round || "").slice(0, 60), title: String(b.title || "").slice(0, 140), detail: String(b.detail || "").slice(0, 400),
        options: (b.options || []).map((o) => String(o).trim().slice(0, 60)).filter(Boolean).slice(0, 30), points: Math.max(1, Math.min(50, Math.round(Number(b.points) || 1))), bonus: !!b.bonus,
        cat: /^[a-z0-9_]{1,24}$/.test(b.cat || "") ? b.cat : "", topic: String(b.topic || "").slice(0, 100), opens_at: b.opensAt, closes_at: b.closesAt || null };
      if (b.id) return sb(`bets?id=eq.${encodeURIComponent(b.id)}`, { method: "PATCH", body: JSON.stringify(row) }, true);
      return sb("bets", { method: "POST", body: JSON.stringify(row) }, true);
    },
    /** Sauvegarde complète : tous les pronos de toutes les ligues (sans les votes des joueurs). */
    async betsAdminAll() { if (!REMOTE) return []; return sb("bets?select=league,round,title,detail,options,points,bonus,cat,topic,opens_at,closes_at,answers,cancelled,sort,revealed_at&order=league,opens_at&limit=2000", {}, true); },
    /** Restauration d'un fichier : recrée les pronos (dates, réponses, ordre) — nouveaux identifiants. */
    async betsRestore(rows) {
      if (!REMOTE) throw fail("ONLINE");
      const ts = (x) => (x && !isNaN(new Date(x)) ? new Date(x).toISOString() : null);
      const clean = (rows || []).map((b) => {
        const options = (Array.isArray(b.options) ? b.options : []).map((o) => String(o).trim().slice(0, 60)).filter(Boolean).slice(0, 30);
        const opens = ts(b.opens_at) || new Date().toISOString(), closes = ts(b.closes_at);
        return { league: /^[a-z0-9]{2,12}$/.test(b.league || "") ? b.league : "lg", round: String(b.round || "").slice(0, 60), title: String(b.title || "").trim().slice(0, 140), detail: String(b.detail || "").slice(0, 400),
          options, points: Math.max(1, Math.min(50, Math.round(Number(b.points) || 1))), bonus: !!b.bonus, cat: /^[a-z0-9_]{1,24}$/.test(b.cat || "") ? b.cat : "", topic: String(b.topic || "").slice(0, 100),
          opens_at: opens, closes_at: closes && closes > opens ? closes : null, cancelled: !!b.cancelled, sort: Number.isInteger(b.sort) ? b.sort : null,
          answers: Array.isArray(b.answers) ? b.answers.filter((i) => Number.isInteger(i) && i >= 0 && i < options.length) : null };
      }).filter((b) => b.title.length >= 3 && b.options.length >= 2);
      for (let i = 0; i < clean.length; i += 100) await sb("bets", { method: "POST", body: JSON.stringify(clean.slice(i, i + 100)) }, true);
      return clean.length;
    },
    async betsResolve(id, answers) { await sb(`bets?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ answers: answers && answers.length ? answers : null }) }, true); },
    async betsCancel(id, cancelled) { await sb(`bets?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ cancelled: !!cancelled }) }, true); },
    /** Phases de jeu : ouvrir maintenant / bloquer les pronostics (définitif) — un ou plusieurs paris. */
    async betsOpenNow(ids) { await sb(`bets?id=in.(${ids.map(encodeURIComponent).join(",")})`, { method: "PATCH", body: JSON.stringify({ opens_at: new Date(Date.now() - 1000).toISOString() }) }, true); },
    async betsLock(ids) { await sb(`bets?id=in.(${ids.map(encodeURIComponent).join(",")})`, { method: "PATCH", body: JSON.stringify({ closes_at: new Date().toISOString() }) }, true); },
    /** Code de la partie privée (vide = partie ouverte à tous les résidents). */
    async betsCode() { if (!REMOTE) return ""; const r = await sb("bet_config?select=code&id=eq.true", {}, true).catch(() => []); return (r[0] && r[0].code) || ""; },
    async betsSetCode(code) {
      const c = String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
      await sb("bet_config?id=eq.true", { method: "PATCH", body: JSON.stringify({ code: c }) }, true); return c;
    },
    async betsDeleteMany(ids) { for (let i = 0; i < ids.length; i += 50) await sb(`bets?id=in.(${ids.slice(i, i + 50).map(encodeURIComponent).join(",")})`, { method: "DELETE" }, true); },
    async betsDelete(id) { await sb(`bets?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }, true); },
    async betsSettings() {
      const def = { season: "", lgPlayers: [] };
      if (!REMOTE) return def;
      const r = await sb("settings?select=data&key=eq.bets").catch(() => []);
      return { ...def, ...((r[0] && r[0].data) || {}) };
    },
    /** Photo d'un candidat (recadrée carrée, compressée) → adresse publique. */
    async betsUploadPhoto(file) {
      const blob = await this.compressImage(file, 480, 0.8);
      if (!REMOTE) return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(fail("IMAGE")); r.readAsDataURL(blob); });
      const path = `${new Date().getFullYear()}/${crypto.randomUUID ? crypto.randomUUID() : uid()}.jpg`;
      const tk = await token();
      if (!tk) throw fail("AUTH");
      let res;
      try {
        res = await fetch(`${BASE}/storage/v1/object/bets/${path}`, { method: "POST",
          headers: { apikey: cfg.supabaseAnonKey, Authorization: `Bearer ${tk}`, "Content-Type": "image/jpeg", "x-upsert": "false" }, body: blob });
      } catch (e) { throw fail("NETWORK"); }
      if (!res.ok) throw fail(res.status === 401 || res.status === 403 ? "AUTH" : "UPLOAD");
      return `${BASE}/storage/v1/object/public/bets/${path}`;
    },
    async betsRemovePhoto(url) {
      const m = REMOTE && String(url).match(/\/storage\/v1\/object\/public\/bets\/([0-9]{4}\/[0-9a-f-]{36}\.jpg)$/);
      if (!m) return;
      const tk = await token(); if (!tk) return;
      try { await fetch(`${BASE}/storage/v1/object/bets/${m[1]}`, { method: "DELETE", headers: { apikey: cfg.supabaseAnonKey, Authorization: `Bearer ${tk}` } }); } catch (e) { /* ignore */ }
    },
    async betsSaveSettings(d) {
      const str = (x, n) => String(x || "").trim().slice(0, n);
      const list = (l, n) => [...new Set((Array.isArray(l) ? l : []).map((x) => str(x, 60)).filter(Boolean))].slice(0, n);
      const clean = { season: str(d.season, 60),
        lgPlayers: (d.lgPlayers || []).map((x) => ({ name: str(x.name, 40), job: str(x.job, 60), photo: /^(https:\/\/|data:image\/jpeg;base64,)/.test(x.photo || "") && String(x.photo).length <= 200000 ? String(x.photo) : "", out: !!x.out, roles: list(x.roles, 6), fate: str(x.fate, 60), outRound: str(x.outRound, 60) })).filter((x) => x.name).slice(0, 30),
        cats: (d.cats || []).map((x) => ({ k: str(x.k, 24).toLowerCase().replace(/[^a-z0-9_]/g, ""), emoji: str(x.emoji, 8), label: str(x.label, 40) })).filter((x) => x.k && x.label).slice(0, 20),
        lgRoles: list(d.lgRoles, 29), lgFates: list(d.lgFates, 29),
        // ligues dont les trophées sont dévoilés, et ligues sans coup de pouce aux nouveaux
        trophies: list(d.trophies, 20), welcomeOff: list(d.welcomeOff, 20),
        leagues: (d.leagues || []).map((x) => ({ id: str(x.id, 12).toLowerCase().replace(/[^a-z0-9]/g, ""), emoji: str(x.emoji, 8), name: str(x.name, 30), lead: str(x.lead, 160) }))
          .filter((x) => /^[a-z0-9]{2,12}$/.test(x.id) && !["lg", "leone"].includes(x.id) && x.name).slice(0, 12),
        // personnages gardés de côté (candidats retirés ou sauvegardés)
        castModels: (d.castModels || []).map((x) => ({ name: str(x.name, 40), job: str(x.job, 60), photo: /^https:\/\//.test(x.photo || "") && String(x.photo).length <= 500 ? String(x.photo) : "", out: !!x.out, roles: list(x.roles, 6), fate: str(x.fate, 60), outRound: str(x.outRound, 60) })).filter((x) => x.name).slice(-80),
        // modèles de pronos : questions gardées de côté pour les remettre plus tard
        models: (d.models || []).map((x) => ({ league: /^[a-z0-9]{2,12}$/.test(x.league || "") ? x.league : "lg", round: str(x.round, 60), title: str(x.title, 140), detail: str(x.detail, 400),
          options: (Array.isArray(x.options) ? x.options : []).map((o) => str(o, 60)).filter(Boolean).slice(0, 30), points: Math.max(1, Math.min(50, Math.round(Number(x.points) || 1))), bonus: !!x.bonus,
          cat: /^[a-z0-9_]{1,24}$/.test(x.cat || "") ? x.cat : "", topic: str(x.topic, 100), saved: str(x.saved, 30) }))
          .filter((x) => x.title.length >= 3 && x.options.length >= 2).slice(-300) };
      if (!REMOTE) throw fail("ONLINE");
      await sb("settings?key=eq.bets", { method: "PATCH", body: JSON.stringify({ data: clean, updated_at: new Date().toISOString() }) }, true);
      return clean;
    },

    /** Pub de l'avant-séance : photo (compressée) ou vidéo MP4 (50 Mo max) → adresse publique. */
    async cinemaUploadMedia(file) {
      const isVideo = /^video\/mp4$/.test(file.type) || /\.mp4$/i.test(file.name || "");
      if (!REMOTE) {
        if (isVideo) throw fail("ONLINE");
        const blob = await this.compressImage(file, 1280, 0.75);
        return { url: await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(fail("IMAGE")); r.readAsDataURL(blob); }), type: "image" };
      }
      const blob = isVideo ? file : await this.compressImage(file, 1920, 0.85);
      if (blob.size > 50 * 1024 * 1024) throw fail("IMAGE");
      const path = `${new Date().getFullYear()}/${crypto.randomUUID ? crypto.randomUUID() : uid()}.${isVideo ? "mp4" : "jpg"}`;
      const tk = await token();
      if (!tk) throw fail("AUTH");
      let res;
      try {
        res = await fetch(`${BASE}/storage/v1/object/cinema/${path}`, { method: "POST",
          headers: { apikey: cfg.supabaseAnonKey, Authorization: `Bearer ${tk}`, "Content-Type": isVideo ? "video/mp4" : "image/jpeg", "x-upsert": "false" }, body: blob });
      } catch (e) { throw fail("NETWORK"); }
      if (!res.ok) throw fail(res.status === 401 || res.status === 403 ? "AUTH" : "UPLOAD");
      return { url: `${BASE}/storage/v1/object/public/cinema/${path}`, type: isVideo ? "video" : "image" };
    },
    async cinemaRemoveMedia(url) {
      const m = REMOTE && String(url).match(/\/storage\/v1\/object\/public\/cinema\/([0-9]{4}\/[0-9a-f-]{36}\.(?:jpg|mp4))$/);
      if (!m) return;
      const tk = await token(); if (!tk) return;
      try { await fetch(`${BASE}/storage/v1/object/cinema/${m[1]}`, { method: "DELETE", headers: { apikey: cfg.supabaseAnonKey, Authorization: `Bearer ${tk}` } }); } catch (e) { /* ignore */ }
    },
    async regieStatus() { if (!REMOTE) return null; return rpc("cinema_regie_status", {}, true); },
    async regieNewKey() { if (!REMOTE) throw fail("WW_ONLINE"); return rpc("cinema_regie_newkey", {}, true); },
    async regieShot() { if (!REMOTE) return null; return rpc("cinema_regie_getshot", {}, true); },
    /** 🔴 salle en cours de visionnage (résumé public de l'état envoyé par la régie) */
    async cinemaSalleLive() { if (!REMOTE) return null; return rpc("cinema_salle_live", {}); },
    /** 📊 utilisation de la salle (heures par appli, jour, heure) */
    async cinemaUsageStats(days) { if (!REMOTE) return null; return rpc("cinema_usage_stats", { p_days: days || 30 }); },
    /** 📱 télécommande des résidents (code affiché sur l'écran d'accueil du projecteur) */
    /* ---------- 🎉 Soirée de la passerelle (blind test, quiz, karaoké) et dépôt de médias : tout passe par la base ---------- */
    async soireeEtat(ver) { if (!REMOTE) return { online: false }; return rpc("soiree_etat", { p_ver: ver == null ? -1 : ver }); },
    async soireeKara() { if (!REMOTE) return { items: [] }; return rpc("soiree_kara", {}); },
    async soireeSend(op, arg) { if (!REMOTE) throw fail("HORS_LIGNE"); return rpc("soiree_envoyer", { p_dev: device(), p_op: op, p_arg: arg || {} }); },
    /* ---------- 🎶 Playlist (playlist.html) : ouverte à tous, rangée par la base ---------- */
    async playlist() { return rpc("playlist_get", { p_device: device() }, Boolean(readSession())); },
    async playlistAdd(list, name, text, song) { return plRes(await rpc("playlist_add", { p_device: device(), p_list: list, p_name: name || "", p_text: text || "", p_song: song || null }, Boolean(readSession()))); },
    async playlistRemove(id) { return rpc("playlist_remove", { p_device: device(), p_id: id }, Boolean(readSession())); },
    async playlistAdmin(op, id, val) { return plRes(await rpc("playlist_admin", { p_op: op, p_id: id || null, p_val: val || "" }, true)); },
    async playlistScreen(a) { return rpc("playlist_screen", { p_key: a.key, p_now: a.now || null, p_end: a.end || null, p_fail: Boolean(a.fail), p_dur: a.dur || null }); },
    playlistFileUrl(path) { return /^[0-9a-f-]{36}\.[a-z0-9]{3,4}$/.test(path || "") ? `${BASE}/storage/v1/object/public/playlist/${path}` : ""; },
    /** Envoie un fichier audio (15 Mo au plus), puis l'ajoute à la liste. onPct(0 à 100) suit l'envoi. */
    async playlistFile(list, name, file, title, dur, onPct) {
      const MIME = { mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", ogg: "audio/ogg", opus: "audio/ogg", wav: "audio/wav", flac: "audio/flac" };
      const ext = (String(file && file.name).match(/\.([a-z0-9]+)$/i) || [])[1];
      const type = ext && MIME[ext.toLowerCase()];
      if (!type) throw fail("AUDIO_TYPE");
      if (file.size > 15 * 1024 * 1024) throw fail("AUDIO_BIG");
      const path = `${uuid4()}.${ext.toLowerCase()}`;
      await new Promise((ok, ko) => {
        const x = new XMLHttpRequest();
        x.open("POST", `${BASE}/storage/v1/object/playlist/${path}`);
        x.setRequestHeader("apikey", cfg.supabaseAnonKey); x.setRequestHeader("Authorization", `Bearer ${cfg.supabaseAnonKey}`); x.setRequestHeader("Content-Type", type);
        x.upload.onprogress = (e) => { if (e.lengthComputable && onPct) onPct(Math.round(100 * e.loaded / e.total)); };
        x.onload = () => (x.status < 300 ? ok() : ko(fail(x.status === 413 ? "AUDIO_BIG" : "FULL")));
        x.onerror = () => ko(fail("NETWORK"));
        x.send(file);
      });
      return plRes(await rpc("playlist_add_file", { p_device: device(), p_list: list, p_name: name || "", p_title: title, p_dur: dur || null, p_path: path }));
    },
    /** Fichiers qui ne sont plus dans la liste : effacés du stockage quand un organisateur ouvre la page. */
    async playlistClean() {
      const names = await rpc("playlist_admin", { p_op: "orphans", p_id: null, p_val: "" }, true), tk = await token();
      if (!tk || !Array.isArray(names) || !names.length) return;
      await fetch(`${BASE}/storage/v1/object/playlist`, { method: "DELETE", headers: { apikey: cfg.supabaseAnonKey, Authorization: `Bearer ${tk}`, "Content-Type": "application/json" }, body: JSON.stringify({ prefixes: names }) });
    },

    async soireePid() {
      const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(device()));
      return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
    },
    async soireeDepotDebut(f) { if (!REMOTE) throw fail("HORS_LIGNE"); return rpc("soiree_depot_debut", { p_dev: device(), p_nom: f.nom, p_taille: f.taille, p_de: f.de || "", p_note: f.note || "", p_dossier: f.dossier || "" }); },
    async soireeDepotMorceau(id, n, b64) { return rpc("soiree_depot_morceau", { p_id: id, p_dev: device(), p_n: n, p_data: b64 }); },
    async soireeDepotEtat(id) { return rpc("soiree_depot_etat", { p_id: id, p_dev: device() }); },
    async soireeDepotAnnuler(id) { return rpc("soiree_depot_annuler", { p_id: id, p_dev: device() }); },
    async cinemaRemote(code, cmd, arg) { if (!REMOTE) throw fail("WW_ONLINE"); return rpc("cinema_remote", { p_code: code, p_cmd: cmd, p_arg: arg || "" }); },
    /* ---------- 🎮 Salons de jeu (js/salon.js) ---------- */
    async roomCreate(kind, name, max) { return rpc("room_create", { p_device: device(), p_kind: kind, p_name: name, p_max: max }); },
    async roomJoin(code, name) { return rpc("room_join", { p_code: code, p_device: device(), p_name: name }); },
    async roomGet(code, ver) { return rpc("room_get", { p_code: code, p_device: device(), p_ver: ver }); },
    async roomRead(code, keys) { return rpc("room_read", { p_code: code, p_device: device(), p_keys: keys }); },
    async roomPut(code, k, data) { return rpc("room_put", { p_code: code, p_device: device(), p_k: k, p_data: data }); },
    async roomMove(code, ver, state, o) { return rpc("room_move", { p_code: code, p_device: device(), p_ver: ver, p_state: state, p_status: o.status, p_turn: o.turn, p_priv: o.priv || null, p_phase: o.phase !== false, p_clear: Boolean(o.clear) }); },
    async roomLeave(code, seat) { return rpc("room_leave", { p_code: code, p_device: device(), p_seat: seat }); },
    /* ----- 🏆 Concours, 🗣️ langues et pays, 📺 écran ----- */
    async contests() { return rpc("contests_public", { p_device: device() }, await this.isFullAdmin()); },
    async contestVote(id, item, scores, guess, jury) { return rpc("contest_vote", { p_id: id, p_device: device(), p_item: item, p_scores: scores, p_guess: guess, p_jury: jury || "" }); },
    async contestSave(data, jury) { return rpc("contest_save", { p_data: data, p_jury: jury || "" }, true); },
    async contestSet(id, status) { return rpc("contest_set", { p_id: id, p_status: status }, true); },
    async swaps() { return rpc("swaps_public", { p_device: device() }); },
    async swapSave(o) { return rpc("swap_save", { p_device: device(), p_name: o.name, p_contact: o.contact, p_speaks: o.speaks, p_wants: o.wants, p_note: o.note || "" }); },
    async swapDelete(id) { return rpc("swap_delete", { p_device: device(), p_id: id }, await this.isFullAdmin()); },
    async countrySet(cc) { return rpc("country_set", { p_device: device(), p_cc: cc || "" }); },
    async tvPoll(code) { return rpc("tv_poll", { p_code: code }); },
    async tvSend(code, cmd) { return rpc("tv_send", { p_device: device(), p_code: code, p_cmd: cmd }); },
    async drawingSend(name, data) { return rpc("drawing_send", { p_device: device(), p_name: name || "", p_data: data }); },
    async drawings(all) { if (!REMOTE) return []; return rpc("drawings_list", { p_all: Boolean(all) }, Boolean(all)); },
    async drawingSet(id, ok) { return rpc("drawing_set", { p_id: id, p_ok: Boolean(ok) }, true); },
    async roomProjector(code, remote, cmd) { return rpc("room_projector", { p_code: code, p_device: device(), p_remote: remote || "", p_cmd: cmd }, await this.isFullAdmin()); },
    async videoLink(url) { return rpc("video_link", { p_url: url }); },
    async roomMine() { if (!REMOTE) return []; return rpc("room_mine", { p_device: device() }); },
    async cinemaRemoteState(code, id) { if (!REMOTE) throw fail("WW_ONLINE"); return rpc("cinema_remote_state", { p_code: code, p_id: id || null }); },
    async cinemaCommand(cmd, arg) { if (!REMOTE) throw fail("WW_ONLINE"); return rpc("cinema_command", { p_cmd: cmd, p_arg: arg || "" }, true); },
    supabaseInfo() { return REMOTE ? { url: BASE, anonKey: cfg.supabaseAnonKey } : null; },

    /* ----- Loup Garou : parties « chacun son téléphone » (base partagée uniquement) ----- */
    async wwCreate(mode, name) { if (!REMOTE) throw fail("WW_ONLINE"); return rpc("ww_create", { p_device: device(), p_mode: mode, p_name: name || "" }); },
    async wwJoin(code, name) { if (!REMOTE) throw fail("WW_ONLINE"); return rpc("ww_join", { p_code: code, p_device: device(), p_name: name }); },
    async wwState(code) { if (!REMOTE) throw fail("WW_ONLINE"); return rpc("ww_state", { p_code: code, p_device: device() }); },
    async wwDeal(code, roles) { return rpc("ww_deal", { p_code: code, p_device: device(), p_roles: roles }); },
    async wwReset(code) { return rpc("ww_reset", { p_code: code, p_device: device() }); },
    async wwLeave(code, playerId) { return rpc("ww_leave", { p_code: code, p_device: device(), p_player: playerId || null }); },
    /* ----- L'Imposteur (Boîte à Jeux) ----- */
    async impCreate(name, lang) { if (!REMOTE) throw fail("WW_ONLINE"); return rpc("imp_create", { p_device: device(), p_name: name, p_lang: lang === "en" ? "en" : "fr" }); },
    async impJoin(code, name) { if (!REMOTE) throw fail("WW_ONLINE"); return rpc("imp_join", { p_code: code, p_device: device(), p_name: name }); },
    async impState(code) { if (!REMOTE) throw fail("WW_ONLINE"); return rpc("imp_state", { p_code: code, p_device: device() }); },
    async impStart(code, settings) { return rpc("imp_start", { p_code: code, p_device: device(), p_settings: settings }); },
    async impClue(code, text) { return rpc("imp_clue", { p_code: code, p_device: device(), p_text: text }); },
    async impVote(code, target) { return rpc("imp_vote", { p_code: code, p_device: device(), p_target: target }); },
    async impGuess(code, text) { return rpc("imp_guess", { p_code: code, p_device: device(), p_text: text }); },
    async impNext(code, action) { return rpc("imp_next", { p_code: code, p_device: device(), p_action: action }); },
    async impReset(code, scores) { return rpc("imp_reset", { p_code: code, p_device: device(), p_scores: Boolean(scores) }); },
    async impLeave(code, playerId) { return rpc("imp_leave", { p_code: code, p_device: device(), p_player: playerId || null }); },

    /* ----- Secret Santa ----- */
    // Chaque participant ne voit que la personne à qui il offre ; l'organisateur ne voit jamais les paires.
    async santaStatus() {
      if (!REMOTE) return santaLocalView(santaLocal().participants.find((p) => p.device === device()));
      return rpc("santa_public", { p_device: device() });
    },
    async santaJoin(name, wish) {
      const nm = String(name || "").replace(/\s+/g, " ").trim(), wi = String(wish || "").trim().slice(0, 200);
      if (!nm || nm.length > 40 || !nameKey(nm)) throw fail("INVALID");
      if (!REMOTE) {
        const st = santaLocal();
        if (st.status !== "open") throw fail("SANTA_CLOSED");
        if (st.participants.some((p) => p.device === device())) throw fail("SANTA_JOINED");
        if (st.participants.some((p) => p.nameKey === nameKey(nm))) throw fail("SANTA_NAME");
        const code = Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
        st.participants.push({ id: uid(), name: nm, nameKey: nameKey(nm), wish: wi, device: device(), code, targetId: null, createdAt: new Date().toISOString() });
        local.write(LS_SANTA, st);
        return { code };
      }
      return rpc("santa_join", { p_device: device(), p_name: nm, p_wish: wi });
    },
    async santaLeave() {
      if (!REMOTE) {
        const st = santaLocal();
        if (st.status !== "open") throw fail("SANTA_CLOSED");
        st.participants = st.participants.filter((p) => p.device !== device());
        local.write(LS_SANTA, st); return;
      }
      await rpc("santa_leave", { p_device: device() });
    },
    async santaSetWish(wish) {
      const wi = String(wish || "").trim().slice(0, 200);
      if (!REMOTE) { const st = santaLocal(); const me = st.participants.find((p) => p.device === device()); if (me) me.wish = wi; local.write(LS_SANTA, st); return; }
      await rpc("santa_set_wish", { p_device: device(), p_wish: wi });
    },
    async santaLookup(code) {
      const c = String(code || "").replace(/[^0-9a-f]/gi, "").toUpperCase();
      if (c.length !== 10) throw fail("SANTA_CODE");
      if (!REMOTE) { const p = santaLocal().participants.find((x) => x.code === c); if (!p) throw fail("SANTA_CODE"); return santaLocalView(p); }
      return rpc("santa_lookup", { p_code: c });
    },
    async santaAdminList() {
      if (!REMOTE) { const st = santaLocal(); return { status: st.status, budget: st.budget, drawnAt: st.drawnAt, participants: st.participants.map((p) => ({ id: p.id, name: p.name, createdAt: p.createdAt })) }; }
      return rpc("santa_admin_list", {}, true);
    },
    async santaAdminDraw() {
      if (!REMOTE) {
        const st = santaLocal();
        if (st.status !== "open") throw fail("SANTA_CLOSED");
        const n = st.participants.length;
        if (n < 3) throw fail("TOO_FEW");
        const order = st.participants.map((p) => ({ p, r: crypto.getRandomValues(new Uint32Array(1))[0] })).sort((a, b) => a.r - b.r).map((x) => x.p);
        order.forEach((p, i) => { p.targetId = order[(i + 1) % n].id; });
        st.status = "drawn"; st.drawnAt = new Date().toISOString();
        local.write(LS_SANTA, st); return { count: n };
      }
      return rpc("santa_admin_draw", {}, true);
    },
    async santaAdminReset() {
      if (!REMOTE) { const st = santaLocal(); st.participants.forEach((p) => { p.targetId = null; }); st.status = "open"; st.drawnAt = null; local.write(LS_SANTA, st); return; }
      await rpc("santa_admin_reset", {}, true);
    },
    async santaAdminRemove(id) {
      if (!REMOTE) { const st = santaLocal(); if (st.status !== "open") throw fail("SANTA_CLOSED"); st.participants = st.participants.filter((p) => p.id !== id); local.write(LS_SANTA, st); return; }
      await rpc("santa_admin_remove", { p_id: id }, true);
    },
    /** Nouveau code secret pour un inscrit qui a perdu le sien. Renvoie { code }. */
    async santaAdminNewCode(id) {
      if (!REMOTE) {
        const st = santaLocal(); const p = st.participants.find((x) => x.id === id); if (!p) throw fail("NOT_FOUND");
        p.code = Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
        local.write(LS_SANTA, st); return { code: p.code };
      }
      return rpc("santa_admin_new_code", { p_id: id }, true);
    },
    async santaAdminClear() {
      if (!REMOTE) { local.write(LS_SANTA, { status: "open", budget: 15, drawnAt: null, participants: [] }); return; }
      await rpc("santa_admin_clear", {}, true);
    },

    /* ----- Galerie ----- */
    async listPhotos(eventId) {
      if (!REMOTE) return local.read(LS_PHOTOS, []).filter((p) => p.eventId === eventId && p.status === "approved");
      return (await rpc("public_photos", { p_event_id: eventId })).map((p) => ({ id: p.id, path: p.path, caption: p.caption, createdAt: p.created_at }));
    },
    async submitPhoto(eventId, file, caption) {
      if (!REMOTE) {
        const ev = local.events().find((e) => e.id === eventId);
        if (!ev) throw fail("EVENT_NOT_FOUND");
        if (new Date(ev.start) > new Date()) throw fail("NOT_STARTED");
        const all = local.read(LS_PHOTOS, []);
        const dev = hashLocal(device());
        if (all.filter((p) => p.device === dev && Date.now() - new Date(p.createdAt) < 864e5).length >= 15) throw fail("RATE_LIMIT");
        const path = await this.uploadPublic(file, "gallery");
        all.push({ id: uid(), eventId, path, caption: String(caption || "").slice(0, 140), status: "pending", device: dev, createdAt: new Date().toISOString() });
        local.write(LS_PHOTOS, all);
        if (local.read(LS_PHOTOS, []).length !== all.length) throw fail("STORAGE");
        return;
      }
      const path = await this.uploadPublic(file, "gallery");
      await rpc("submit_photo", { p_event_id: eventId, p_device: device(), p_path: path, p_caption: String(caption || "").slice(0, 140) });
    },
    async adminAddPhoto(eventId, file, caption) {
      const cap = String(caption || "").replace(/\s+/g, " ").trim().slice(0, 140);
      if (!REMOTE) {
        if (!local.events().some((e) => e.id === eventId)) throw fail("EVENT_NOT_FOUND");
        const path = await this.uploadPublic(file, "gallery");
        const all = local.read(LS_PHOTOS, []);
        all.push({ id: uid(), eventId, path, caption: cap, status: "approved", device: "admin", createdAt: new Date().toISOString() });
        local.write(LS_PHOTOS, all);
        if (local.read(LS_PHOTOS, []).length !== all.length) throw fail("STORAGE");
        return;
      }
      if (!(await token())) throw fail("AUTH");
      const path = await this.uploadPublic(file, "gallery");
      await sb("event_photos", { method: "POST", body: JSON.stringify({ event_id: eventId, path, caption: cap, status: "approved", device_hash: "admin" }) }, true);
    },
    async adminListPhotos() {
      if (!REMOTE) return local.read(LS_PHOTOS, []);
      const rows = await sb("event_photos?select=id,event_id,path,caption,status,created_at&order=created_at.desc&limit=300", {}, true);
      return rows.map((p) => ({ id: p.id, eventId: p.event_id, path: p.path, caption: p.caption, status: p.status, createdAt: p.created_at }));
    },
    async setPhotoStatus(id, status) {
      if (!REMOTE) { const all = local.read(LS_PHOTOS, []); const p = all.find((x) => x.id === id); if (p) p.status = status; local.write(LS_PHOTOS, all); return; }
      await sb(`event_photos?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ status }) }, true);
    },
    async deletePhoto(photo) {
      if (!REMOTE) { local.write(LS_PHOTOS, local.read(LS_PHOTOS, []).filter((x) => x.id !== photo.id)); return; }
      await sb(`event_photos?id=eq.${encodeURIComponent(photo.id)}`, { method: "DELETE" }, true);
      await this.removeUpload(photo.path);
    },

    /* ----- 📷 Photos des recettes cuisinées par les résidents (validées par un organisateur) ----- */
    async recipePhotos(recipeId) {
      if (!REMOTE) return local.read("leone.recPh", []).filter((p) => p.recipeId === recipeId && p.status === "approved");
      return (await rpc("public_recipe_photos", { p_recipe: recipeId })).map((p) => ({ id: p.id, path: p.path, caption: p.caption, createdAt: p.created_at }));
    },
    async submitRecipePhoto(recipeId, file, caption) {
      caption = String(caption || "").replace(/\s+/g, " ").trim().slice(0, 140);
      const path = await this.uploadPublic(file, "gallery");
      if (!REMOTE) {
        const all = local.read("leone.recPh", []); all.push({ id: uid(), recipeId, path, caption, status: "pending", createdAt: new Date().toISOString() }); local.write("leone.recPh", all);
        if (local.read("leone.recPh", []).length !== all.length) throw fail("STORAGE");
        return;
      }
      await rpc("submit_recipe_photo", { p_recipe: recipeId, p_device: device(), p_path: path, p_caption: caption });
    },
    async adminRecipePhotos() {
      if (!REMOTE) return local.read("leone.recPh", []);
      return (await sb("recipe_photos?select=id,recipe_id,path,caption,status,created_at&order=created_at.desc&limit=300", {}, true))
        .map((p) => ({ id: p.id, recipeId: p.recipe_id, path: p.path, caption: p.caption, status: p.status, createdAt: p.created_at }));
    },
    async setRecipePhotoStatus(id, status) {
      if (!REMOTE) { local.write("leone.recPh", local.read("leone.recPh", []).map((x) => (x.id === id ? { ...x, status } : x))); return; }
      await sb(`recipe_photos?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ status }) }, true);
    },
    async deleteRecipePhoto(photo) {
      if (!REMOTE) { local.write("leone.recPh", local.read("leone.recPh", []).filter((x) => x.id !== photo.id)); return; }
      await sb(`recipe_photos?id=eq.${encodeURIComponent(photo.id)}`, { method: "DELETE" }, true);
      await this.removeUpload(photo.path);
    },

    /* ----- 💬 Discussion d'un événement ----- */
    async listEventComments(eventId) {
      if (!REMOTE) {
        const dev = hashLocal(device());
        return local.read("leone.evc." + eventId, []).map((x) => ({ ...x, isMine: x.device === dev }));
      }
      return (await rpc("public_event_comments", { p_event: eventId, p_device: device() }))
        .map((x) => ({ id: x.id, name: x.name, body: x.body, createdAt: x.created_at, isMine: x.is_mine }));
    },
    async postEventComment(eventId, name, body) {
      body = String(body || "").replace(/\s+/g, " ").trim().slice(0, 300);
      if (!body) throw fail("INVALID");
      if (!REMOTE) {
        const all = local.read("leone.evc." + eventId, []), dev = hashLocal(device());
        if (all.filter((x) => x.device === dev && Date.now() - new Date(x.createdAt) < 36e5).length >= 5) throw fail("RATE_LIMIT");
        all.push({ id: uid(), name: String(name || "").trim().slice(0, 30), body, device: dev, createdAt: new Date().toISOString() });
        local.write("leone.evc." + eventId, all); return;
      }
      await rpc("post_event_comment", { p_event: eventId, p_device: device(), p_name: name || "", p_body: body });
    },
    async removeEventComment(eventId, id) {
      if (!REMOTE) { local.write("leone.evc." + eventId, local.read("leone.evc." + eventId, []).filter((x) => x.id !== id)); return; }
      await rpc("remove_event_comment", { p_id: id, p_device: device() });
    },

    /* ----- 👩‍🍳 Recettes des résidents et ⏲️ minuteurs de la cuisine commune ----- */
    async listResidentRecipes() {
      if (!REMOTE) { const dev = hashLocal(device()); return local.read("leone.rrec", []).map((x) => ({ ...x, isMine: x.device === dev })); }
      return (await rpc("public_resident_recipes", { p_device: device() })).map((r) => ({ id: r.id, title: r.title, emoji: r.emoji, cat: r.cat, serves: r.serves, minutes: r.minutes,
        ingredients: r.ingredients, steps: r.steps, origin: r.origin, name: r.name, createdAt: r.created_at, isMine: r.is_mine }));
    },
    async postResidentRecipe(r) {
      if (!REMOTE) { const all = local.read("leone.rrec", []); all.unshift({ ...r, id: uid(), device: hashLocal(device()), createdAt: new Date().toISOString() }); local.write("leone.rrec", all); return; }
      await rpc("post_resident_recipe", { p_device: device(), p_title: r.title, p_emoji: r.emoji, p_cat: r.cat, p_serves: r.serves, p_minutes: r.minutes,
        p_ingredients: r.ingredients, p_steps: r.steps, p_origin: r.origin, p_name: r.name });
    },
    async removeResidentRecipe(id) {
      if (!REMOTE) { local.write("leone.rrec", local.read("leone.rrec", []).filter((x) => x.id !== id)); return; }
      await rpc("remove_resident_recipe", { p_id: id, p_device: device() });
    },
    async listKitchenTimers() {
      if (!REMOTE) { const dev = hashLocal(device()); return local.read("leone.ktimers", []).filter((x) => new Date(x.endsAt) > Date.now() - 6e5).map((x) => ({ ...x, isMine: x.device === dev })); }
      return (await rpc("public_kitchen_timers", { p_device: device() })).map((x) => ({ id: x.id, label: x.label, name: x.name, endsAt: x.ends_at, isMine: x.is_mine }));
    },
    async postKitchenTimer(label, minutes, name) {
      if (!REMOTE) { const all = local.read("leone.ktimers", []); all.push({ id: uid(), label, name, endsAt: new Date(Date.now() + minutes * 6e4).toISOString(), device: hashLocal(device()) }); local.write("leone.ktimers", all); return; }
      await rpc("post_kitchen_timer", { p_device: device(), p_label: label, p_minutes: minutes, p_name: name || "" });
    },
    async removeKitchenTimer(id) {
      if (!REMOTE) { local.write("leone.ktimers", local.read("leone.ktimers", []).filter((x) => x.id !== id)); return; }
      await rpc("remove_kitchen_timer", { p_id: id, p_device: device() });
    },

    /* ----- 🛰️ Passerelle : réseau, encre, salles occupées, musique ----- */
    async networkStatus() {
      if (!REMOTE) return null;
      const r = await sb("network_status?select=data,seen_at&id=eq.true").catch(() => []);
      return r[0] && r[0].seen_at ? { ...r[0].data, seenAt: r[0].seen_at } : null;
    },
    async printerForecast() { if (!REMOTE) return []; return (await rpc("printer_forecast", {}).catch(() => [])) || []; },
    async listRoomBusy() {
      if (!REMOTE) { const dev = hashLocal(device()); return local.read("leone.rooms", []).filter((x) => new Date(x.until) > Date.now()).map((x) => ({ ...x, isMine: x.device === dev })); }
      return (await rpc("public_room_busy", { p_device: device() })).map((x) => ({ id: x.id, room: x.room, label: x.label, name: x.name, until: x.until, isMine: x.is_mine }));
    },
    async postRoomBusy(room, label, minutes, name) {
      if (!REMOTE) { const all = local.read("leone.rooms", []); all.push({ id: uid(), room, label, name, until: new Date(Date.now() + minutes * 6e4).toISOString(), device: hashLocal(device()) }); local.write("leone.rooms", all); return; }
      await rpc("post_room_busy", { p_device: device(), p_room: room, p_label: label, p_minutes: minutes, p_name: name || "" });
    },
    async removeRoomBusy(id) {
      if (!REMOTE) { local.write("leone.rooms", local.read("leone.rooms", []).filter((x) => x.id !== id)); return; }
      await rpc("remove_room_busy", { p_id: id, p_device: device() });
    },
    async musicState() {
      if (!REMOTE) return null;
      const r = await sb("music_state?select=data,seen_at&id=eq.true").catch(() => []);
      return r[0] && r[0].seen_at ? { ...r[0].data, seenAt: r[0].seen_at } : null;
    },
    async musicSend(cmd) { if (!REMOTE) return; await rpc("music_send", { p_cmd: cmd }, true); },

    /* ----- 🏓 Ligue (matchs, Elo calculé côté site) et 👟 défi de pas ----- */
    async listLeague(game) {
      if (!REMOTE) { const dev = hashLocal(device()); return local.read("leone.league." + game, []).map((m) => ({ ...m, canUndo: m.device === dev && Date.now() - new Date(m.createdAt) < 36e5 })); }
      return (await rpc("public_league", { p_game: game, p_device: device() })).map((m) => ({ id: m.id, a: m.player_a, b: m.player_b, result: m.result, score: m.score, createdAt: m.created_at, canUndo: m.can_undo }));
    },
    async postLeague(game, a, b, result, score) {
      if (!REMOTE) {
        const all = local.read("leone.league." + game, []);
        all.push({ id: uid(), a: String(a).trim().slice(0, 30), b: String(b).trim().slice(0, 30), result, score: String(score || "").slice(0, 20), device: hashLocal(device()), createdAt: new Date().toISOString() });
        local.write("leone.league." + game, all); return;
      }
      await rpc("post_league_match", { p_device: device(), p_game: game, p_a: a, p_b: b, p_result: result, p_score: score || "" });
    },
    async undoLeague(game, id) {
      if (!REMOTE) { local.write("leone.league." + game, local.read("leone.league." + game, []).filter((m) => m.id !== id)); return; }
      await rpc("undo_league_match", { p_id: id, p_device: device() });
    },
    async steps() {
      if (!REMOTE) {
        const all = local.read("leone.steps", {}), today = new Date().toISOString().slice(0, 10);
        const total = Object.values(all).reduce((n, v) => n + v, 0);
        return { total, people: total ? 1 : 0, goal: 500000, top: total ? [{ name: "Moi", steps: total }] : [], mineToday: all[today] || 0, mineWeek: total, lastWeek: 0 };
      }
      return rpc("public_steps", { p_device: device() });
    },
    async postSteps(name, n) {
      if (!REMOTE) { const all = local.read("leone.steps", {}); all[new Date().toISOString().slice(0, 10)] = n; local.write("leone.steps", all); return; }
      await rpc("post_steps", { p_device: device(), p_name: name || "", p_steps: n });
    },

    /* ----- Réglages simples lisibles par tous, modifiables par les organisateurs (lieux, contacts…) ----- */
    async getSetting(key, def) {
      if (!/^[a-z_]{2,30}$/.test(key)) return def;
      if (!REMOTE) return local.read("leone.set." + key, def);
      const r = await sb(`settings?select=data&key=eq.${key}`).catch(() => []);
      return r[0] && r[0].data != null ? r[0].data : def;
    },
    async saveSetting(key, data) {
      if (!/^[a-z_]{2,30}$/.test(key)) throw fail("INVALID");
      if (!REMOTE) { local.write("leone.set." + key, data); return; }
      const r = await sb(`settings?key=eq.${key}`, { method: "PATCH", body: JSON.stringify({ data, updated_at: new Date().toISOString() }) }, true);
      if (Array.isArray(r) && !r.length) await sb("settings", { method: "POST", body: JSON.stringify({ key, data }) }, true); // premier enregistrement de ce réglage
    },

    /** Le réglage existe dans la base (sinon l'enregistrement ne ferait rien : supabase.sql à relancer) */
    async hasSetting(key) { if (!REMOTE) return true; const r = await sb(`settings?select=key&key=eq.${key}`, {}, true).catch(() => []); return r.length > 0; },
    /** 🛰️ Liens du hub : lus avec le compte de l'organisateur (cachés au public) ; null si la base n'est pas à jour */
    async hubLinks() {
      if (!REMOTE) return local.read("leone.set.hub_links", []);
      const r = await sb("settings?select=data&key=eq.hub_links", {}, true); return r[0] ? (Array.isArray(r[0].data) ? r[0].data : []) : null;
    },

    /** 🔒 Liens privés du propriétaire : jamais gardés dans le navigateur ; null si la base n'est pas à jour */
    async myLinks() {
      if (!REMOTE) return local.read("leone.my_links", []);
      try { return await rpc("my_links_get", {}, true); } catch (e) { if (e.code === "DB_OUTDATED") return null; throw e; }
    },
    async saveMyLinks(rows) { if (!REMOTE) { local.write("leone.my_links", rows); return; } await rpc("my_links_set", { p_data: rows }, true); },

    /* ----- 🏢 Voisins par étage (js/etages.js) : propriétaire seulement, jamais gardé dans le navigateur ----- */
    /** [{ n, flats, img: booléen }] ; null si la base n'est pas à jour */
    async floors() {
      if (!REMOTE) return local.read("leone.floors", []).map((f) => ({ ...f, img: !!f.img }));
      try { return await rpc("floors_get", {}, true); } catch (e) { if (e.code === "DB_OUTDATED") return null; throw e; }
    },
    async floorImg(n) { if (!REMOTE) return (local.read("leone.floors", []).find((f) => f.n === n) || {}).img || ""; return (await rpc("floor_img_get", { p_n: n }, true)) || ""; },
    async saveFloor(n, flats) {
      if (!REMOTE) { const a = local.read("leone.floors", []), f = a.find((x) => x.n === n); if (f) f.flats = flats; else a.push({ n, flats, img: null }); local.write("leone.floors", a); return; }
      await rpc("floor_set", { p_n: n, p_flats: flats }, true);
    },
    async saveFloorImg(n, img) {
      if (!REMOTE) { const a = local.read("leone.floors", []); a.find((x) => x.n === n).img = img; local.write("leone.floors", a); return; }
      await rpc("floor_img_set", { p_n: n, p_img: img }, true);
    },
    async deleteFloor(n) { if (!REMOTE) { local.write("leone.floors", local.read("leone.floors", []).filter((f) => f.n !== n)); return; } await rpc("floor_del", { p_n: n }, true); },

    /* ----- Réglages du site (Organiser → Réglages du site) : remplacent ceux de js/config.js ----- */
    siteOk,
    async loadSite() { const d = await this.getSetting("site", null); if (d) { applySite(d); local.write(LS_SITE, d); } },
    async saveSite(d) {
      if (Object.keys(SITE).some((k) => !siteOk(k, d[k]))) throw fail("INVALID");
      await this.saveSetting("site", d); applySite(d); local.write(LS_SITE, d);
    },

    /* ----- Petites annonces (et 🙌 talents, 💛 mercis, 🥕 anti-gaspi, 📚 révisions, 🎟️ sorties, 💸 bons plans) ----- */
    async listClassifieds() {
      if (!REMOTE) {
        const dev = hashLocal(device());
        return local.read(LS_ADS, []).filter((a) => new Date(a.expiresAt) > new Date())
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((a) => ({ ...a, isMine: a.device === dev }));
      }
      return (await cached("ads", () => rpc("public_classifieds", { p_device: device() }))).map((a) => ({
        id: a.id, kind: a.kind, title: a.title, body: a.body, contact: a.contact, name: a.name, photoPath: a.photo_path,
        createdAt: a.created_at, expiresAt: a.expires_at, isMine: a.is_mine,
        whenAt: a.when_at || null, lentTo: a.lent_to || "", lentAt: a.lent_at || null, joins: a.joins || 0, joined: Boolean(a.joined), link: a.link || "" }));
    },
    async postClassified(a, photoFile) {
      const title = String(a.title || "").replace(/\s+/g, " ").trim();
      if (!AD_KINDS_ALL.includes(a.kind) || title.length < 3 || title.length > 80) throw fail("INVALID");
      const whenAt = ["ride", "study", "outing", "food", "cook"].includes(a.kind) && a.whenAt ? new Date(a.whenAt).toISOString() : null;
      const link = String(a.link || "").trim();
      if (link && (link.length > 300 || !/^https:\/\/[^\s<>"]+$/.test(link))) throw fail("INVALID");
      const days = { parcel: 7, food: 3, talent: 180, deal: 60, job: 60 }[a.kind] || 30;
      if (!REMOTE) {
        const all = local.read(LS_ADS, []);
        const dev = hashLocal(device());
        if (all.filter((x) => x.device === dev && Date.now() - new Date(x.createdAt) < 864e5).length >= 3) throw fail("RATE_LIMIT");
        const photoPath = photoFile ? await this.uploadPublic(photoFile, "ads") : null;
        const now = new Date();
        all.push({ id: uid(), kind: a.kind, title, body: String(a.body || "").trim().slice(0, 600), contact: String(a.contact || "").trim().slice(0, 80),
          name: String(a.name || "").trim().slice(0, 40), photoPath, device: dev, createdAt: now.toISOString(), whenAt, joins: 0, lentTo: "", link,
          expiresAt: new Date(now.getTime() + days * 864e5).toISOString() });
        local.write(LS_ADS, all);
        if (local.read(LS_ADS, []).length !== all.length) throw fail("STORAGE");
        return;
      }
      const photoPath = photoFile ? await this.uploadPublic(photoFile, "ads") : null;
      await rpc("post_classified", { p_device: device(), p_kind: a.kind, p_title: title, p_body: a.body, p_contact: a.contact, p_name: a.name, p_photo: photoPath, p_when: whenAt, p_link: link || null });
    },
    async lendClassified(id, to) {
      if (!REMOTE) { const all = local.read(LS_ADS, []); const x = all.find((y) => y.id === id); if (x) { x.lentTo = String(to || "").trim().slice(0, 40); x.lentAt = x.lentTo ? new Date().toISOString() : null; } local.write(LS_ADS, all); return; }
      await rpc("classified_lend", { p_id: id, p_device: device(), p_to: to || "" });
    },
    async joinClassified(id) {
      if (!REMOTE) { const all = local.read(LS_ADS, []); const x = all.find((y) => y.id === id); if (x) { x.joined = !x.joined; x.joins = (x.joins || 0) + (x.joined ? 1 : -1); } local.write(LS_ADS, all); return x; }
      return rpc("classified_join", { p_id: id, p_device: device() });
    },
    async removeClassified(ad) {
      if (!REMOTE) { local.write(LS_ADS, local.read(LS_ADS, []).filter((x) => x.id !== ad.id)); return; }
      if (ad.isMine) await rpc("remove_classified", { p_id: ad.id, p_device: device() });
      else await sb(`classifieds?id=eq.${encodeURIComponent(ad.id)}`, { method: "DELETE" }, true);
      if (!ad.isMine) await this.removeUpload(ad.photoPath);
    },

    /* ----- Signalements ----- */
    async listReports() {
      if (!REMOTE) {
        return local.read(LS_REPORTS, []).filter((r) => !r.hidden && (r.status !== "fixed" || Date.now() - new Date(r.updatedAt) < 14 * 864e5))
          .sort((a, b) => (a.status === "fixed") - (b.status === "fixed") || b.createdAt.localeCompare(a.createdAt));
      }
      return (await rpc("public_reports", {})).map((r) => ({ id: r.id, category: r.category, location: r.location, body: r.body, photoPath: r.photo_path,
        status: r.status, adminNote: r.admin_note, createdAt: r.created_at, updatedAt: r.updated_at }));
    },
    async submitReport(r, photoFile) {
      const body = String(r.body || "").trim();
      const cats = ["electricity", "water", "heating", "elevator", "cleanliness", "security", "other"];
      if (!cats.includes(r.category) || body.length < 5 || body.length > 800) throw fail("INVALID");
      if (!REMOTE) {
        const all = local.read(LS_REPORTS, []);
        const dev = hashLocal(device());
        if (all.filter((x) => x.device === dev && Date.now() - new Date(x.createdAt) < 864e5).length >= 5) throw fail("RATE_LIMIT");
        const photoPath = photoFile ? await this.uploadPublic(photoFile, "reports") : null;
        const now = new Date().toISOString();
        all.push({ id: uid(), category: r.category, location: String(r.location || "").trim().slice(0, 80), body, name: String(r.name || "").trim().slice(0, 40),
          photoPath, status: "new", adminNote: "", hidden: false, device: dev, createdAt: now, updatedAt: now });
        local.write(LS_REPORTS, all);
        if (local.read(LS_REPORTS, []).length !== all.length) throw fail("STORAGE");
        return;
      }
      const photoPath = photoFile ? await this.uploadPublic(photoFile, "reports") : null;
      await rpc("submit_report", { p_device: device(), p_category: r.category, p_location: r.location, p_body: body, p_name: r.name, p_photo: photoPath });
    },
    async adminListReports() {
      if (!REMOTE) return local.read(LS_REPORTS, []).slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const rows = await sb("reports?select=id,category,location,body,name,photo_path,status,admin_note,hidden,created_at,updated_at&order=created_at.desc&limit=300", {}, true);
      return rows.map((r) => ({ id: r.id, category: r.category, location: r.location, body: r.body, name: r.name, photoPath: r.photo_path, status: r.status,
        adminNote: r.admin_note, hidden: r.hidden, createdAt: r.created_at, updatedAt: r.updated_at }));
    },
    async updateReport(id, patch) {
      const clean = {};
      if (patch.status) clean.status = patch.status;
      if ("adminNote" in patch) clean.admin_note = String(patch.adminNote || "").slice(0, 300);
      if ("hidden" in patch) clean.hidden = Boolean(patch.hidden);
      clean.updated_at = new Date().toISOString();
      if (!REMOTE) {
        const all = local.read(LS_REPORTS, []); const r = all.find((x) => x.id === id);
        if (r) Object.assign(r, { status: clean.status || r.status, adminNote: "admin_note" in clean ? clean.admin_note : r.adminNote, hidden: "hidden" in clean ? clean.hidden : r.hidden, updatedAt: clean.updated_at });
        local.write(LS_REPORTS, all); return;
      }
      await sb(`reports?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(clean) }, true);
    },
    async deleteReport(r) {
      if (!REMOTE) { local.write(LS_REPORTS, local.read(LS_REPORTS, []).filter((x) => x.id !== r.id)); return; }
      await sb(`reports?id=eq.${encodeURIComponent(r.id)}`, { method: "DELETE" }, true);
      await this.removeUpload(r.photoPath);
    },

    /* ----- Sondages ----- */
    async listPolls() {
      if (!REMOTE) {
        const votes = local.read(LS_POLL_VOTES, {});
        const dev = hashLocal(device());
        return local.read(LS_POLLS, []).filter((p) => p.published).map((p) => {
          const v = votes[p.id] || {};
          const counts = {};
          Object.values(v).forEach((o) => (counts[o] = (counts[o] || 0) + 1));
          return { ...p, counts, total: Object.keys(v).length, myChoice: v[dev] || null };
        }).sort((a, b) => (isClosed(a) - isClosed(b)) || b.createdAt.localeCompare(a.createdAt));
      }
      return (await rpc("public_polls", { p_device: device() })).map((p) => ({ id: p.id, question: p.question, question_en: p.question_en, options: p.options,
        endsAt: p.ends_at, createdAt: p.created_at, counts: p.counts || {}, total: p.total, myChoice: p.my_choice }));
    },
    async votePoll(id, option) {
      if (!REMOTE) {
        const p = local.read(LS_POLLS, []).find((x) => x.id === id && x.published);
        if (!p) throw fail("NOT_FOUND");
        if (isClosed(p)) throw fail("CLOSED");
        if (option && !p.options.some((o) => o.id === option)) throw fail("INVALID");
        const votes = local.read(LS_POLL_VOTES, {});
        const dev = hashLocal(device());
        votes[id] = votes[id] || {};
        if (option) votes[id][dev] = option; else delete votes[id][dev];
        local.write(LS_POLL_VOTES, votes);
        return;
      }
      await rpc("vote_poll", { p_id: id, p_device: device(), p_option: option || "" });
    },
    async adminListPolls() {
      if (!REMOTE) {
        const votes = local.read(LS_POLL_VOTES, {});
        return local.read(LS_POLLS, []).map((p) => { const counts = {}; Object.values(votes[p.id] || {}).forEach((o) => (counts[o] = (counts[o] || 0) + 1)); return { ...p, counts, total: Object.keys(votes[p.id] || {}).length }; })
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      }
      const [rows, votes] = await Promise.all([
        sb("polls?select=*&order=created_at.desc", {}, true),
        sb("poll_votes?select=poll_id,option_id", {}, true).catch(() => [])
      ]);
      return rows.map((p) => {
        const counts = {}; let total = 0;
        votes.filter((v) => v.poll_id === p.id).forEach((v) => { counts[v.option_id] = (counts[v.option_id] || 0) + 1; total++; });
        return { id: p.id, question: p.question, question_en: p.question_en, options: p.options, endsAt: p.ends_at, published: p.published, createdAt: p.created_at, counts, total };
      });
    },
    async savePoll(p) {
      const options = (p.options || []).map((o, i) => ({ id: o.id || `o${i + 1}${Math.random().toString(36).slice(2, 6)}`, label: String(o.label || "").trim().slice(0, 80), label_en: String(o.label_en || "").trim().slice(0, 80) }))
        .filter((o) => o.label);
      const row = { question: String(p.question || "").trim().slice(0, 160), question_en: String(p.question_en || "").trim().slice(0, 160), options,
        endsAt: p.endsAt || null, published: p.published !== false };
      if (row.question.length < 3 || options.length < 2 || options.length > 8) throw fail("INVALID");
      if (!REMOTE) {
        const all = local.read(LS_POLLS, []);
        const i = all.findIndex((x) => x.id === p.id);
        if (i >= 0) all[i] = { ...all[i], ...row }; else all.push({ ...row, id: uid(), createdAt: new Date().toISOString() });
        local.write(LS_POLLS, all); return;
      }
      const body = JSON.stringify({ question: row.question, question_en: row.question_en, options: row.options, ends_at: row.endsAt, published: row.published });
      if (p.id) await sb(`polls?id=eq.${encodeURIComponent(p.id)}`, { method: "PATCH", body }, true);
      else await sb("polls", { method: "POST", body }, true);
    },
    async deletePoll(id) {
      if (!REMOTE) { local.write(LS_POLLS, local.read(LS_POLLS, []).filter((x) => x.id !== id)); return; }
      await sb(`polls?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }, true);
    },

    /* ----- Notifications ----- */
    async getPushKey() {
      if (!REMOTE) return (local.read(LS_PUSH, {}) || {}).vapidPublic || "";
      const r = await sb("settings?select=data&key=eq.push").catch(() => []);
      return (r[0] && r[0].data && r[0].data.vapidPublic) || "";
    },
    async savePushKey(vapidPublic) {
      if (!/^[A-Za-z0-9_-]{80,100}$/.test(vapidPublic)) throw fail("INVALID");
      if (!REMOTE) { local.write(LS_PUSH, { vapidPublic }); return; }
      await sb("settings?key=eq.push", { method: "PATCH", body: JSON.stringify({ data: { vapidPublic }, updated_at: new Date().toISOString() }) }, true);
    },
    async pushSubscribe(sub, lang) {
      const j = sub.toJSON();
      if (!REMOTE) { local.write(LS_PUSH_SUB, { endpoint: j.endpoint, lang }); return; }
      await rpc("push_subscribe", { p_device: device(), p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_lang: lang });
    },
    async pushUnsubscribe(endpoint) {
      if (!REMOTE) { try { localStorage.removeItem(LS_PUSH_SUB); } catch (e) { /* ignore */ } return; }
      await rpc("push_unsubscribe", { p_endpoint: endpoint }).catch(() => {});
    },
    async pushCount() {
      if (!REMOTE) return local.read(LS_PUSH_SUB, null) ? 1 : 0;
      const rows = await sb("push_subscriptions?select=endpoint", {}, true);
      return rows.length;
    },
    /* ----- Calendrier commun : anniversaires ----- */
    async eventTemplates() {
      if (!REMOTE) return local.read("leone.evTpl", []);
      const r = await sb("settings?select=data&key=eq.event_templates"); return ((r[0] && r[0].data && r[0].data.list) || []).filter((x) => x && x.name && x.data);
    },
    async eventTemplatesSave(list) {
      const clean = (list || []).slice(-30).map((x) => ({ name: String(x.name).slice(0, 60), data: x.data }));
      if (!REMOTE) { local.write("leone.evTpl", clean); return; }
      await sb("settings?key=eq.event_templates", { method: "PATCH", body: JSON.stringify({ data: { list: clean }, updated_at: new Date().toISOString() }) }, true);
    },
    async birthdays() {
      if (!REMOTE) return local.read("leone.bdays", []).map((b) => ({ ...b, mine: b.mine === true }));
      return (await rpc("birthdays_public", { p_device: device() })) || [];
    },
    async birthdaySet(name, day, month, tv) {
      if (!REMOTE) { const l = local.read("leone.bdays", []).filter((b) => !b.mine); l.push({ name, day, month, tv: Boolean(tv), mine: true }); local.write("leone.bdays", l); return; }
      await rpc("birthday_set", { p_device: device(), p_name: name, p_day: Number(day), p_month: Number(month), p_tv: Boolean(tv) });
    },
    async birthdayRemove() {
      if (!REMOTE) { local.write("leone.bdays", local.read("leone.bdays", []).filter((b) => !b.mine)); return; }
      await rpc("birthday_remove", { p_device: device() });
    },
    /* ----- Imprimante de la résidence (réglages publics, modifiables dans Organiser) ----- */
    async printerGet() {
      const def = { name: "", model: "", ip: "", hubUrl: "", place: "", place_en: "", wifi: "", win: "", mac: "", ios: "", android: "", scanEmail: "", notes: "", notes_en: "" };
      if (!REMOTE) return { ...def, ...local.read("leone.printer", {}) };
      const r = await sb("settings?select=data&key=eq.printer").catch(() => []);
      return { ...def, ...((r[0] && r[0].data) || {}) };
    },
    async printerSave(d) {
      const txt = (v, n) => String(v || "").replace(/\s+/g, " ").trim().slice(0, n);
      const url = (v) => { v = String(v || "").trim(); return /^https:\/\/[^\s"<>]+$/.test(v) ? v.slice(0, 300) : ""; };
      const mail = String(d.scanEmail || "").trim().slice(0, 120);
      const clean = {
        name: txt(d.name, 60), model: txt(d.model, 60), place: txt(d.place, 80), place_en: txt(d.place_en, 80), wifi: txt(d.wifi, 40),
        ip: /^(\d{1,3}\.){3}\d{1,3}$/.test(String(d.ip || "").trim()) ? String(d.ip).trim() : "",
        hubUrl: /^https?:\/\/[A-Za-z0-9.-]+(:\d{2,5})?\/?$/.test(String(d.hubUrl || "").trim()) ? String(d.hubUrl).trim() : "",
        win: url(d.win), mac: url(d.mac), ios: url(d.ios), android: url(d.android),
        scanEmail: /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(mail) ? mail : "",
        notes: String(d.notes || "").trim().slice(0, 400), notes_en: String(d.notes_en || "").trim().slice(0, 400)
      };
      if (!REMOTE) { local.write("leone.printer", clean); return clean; }
      const body = JSON.stringify({ data: clean, updated_at: new Date().toISOString() });
      const r = await sb("settings?key=eq.printer", { method: "PATCH", body }, true);
      if (!r || !r.length) await sb("settings", { method: "POST", body: JSON.stringify({ key: "printer", data: clean }) }, true);
      return clean;
    },
    /** État en direct envoyé par le hub de la résidence : { data, alerts, seen_at } ou null */
    async printerStatus() {
      if (!REMOTE) return null;
      const r = await sb("printer_status?select=data,alerts,seen_at");
      return r[0] || null;
    },
    /** Organiser : nouvelle clé secrète du hub (affichée une seule fois) */
    async printerAgentToken() { return rpc("printer_agent_token", {}, true); },
    /* ----- Météo & transports ----- */
    async placeGet() {
      const def = { city: "", lat: null, lon: null, transport: [] };
      if (!REMOTE) return { ...def, ...local.read("leone.place", {}) };
      const r = await sb("settings?select=data&key=eq.place").catch(() => []);
      return { ...def, ...((r[0] && r[0].data) || {}) };
    },
    async placeSave(d) {
      const clean = {
        city: String(d.city || "").trim().slice(0, 60),
        lat: d.lat == null || d.lat === "" ? null : Math.round(Number(d.lat) * 100) / 100,
        lon: d.lon == null || d.lon === "" ? null : Math.round(Number(d.lon) * 100) / 100,
        transport: (d.transport || []).slice(0, 8).map((t) => ({
          emoji: String(t.emoji || "🚌").slice(0, 4), name: String(t.name || "").trim().slice(0, 40),
          url: /^https:\/\/[^\s"<>]+$/.test(String(t.url || "").trim()) ? String(t.url).trim().slice(0, 300) : "" })).filter((t) => t.name)
      };
      if (!REMOTE) { local.write("leone.place", clean); return clean; }
      const body = JSON.stringify({ data: clean, updated_at: new Date().toISOString() });
      const r = await sb("settings?key=eq.place", { method: "PATCH", body }, true);
      if (!r || !r.length) await sb("settings", { method: "POST", body: JSON.stringify({ key: "place", data: clean }) }, true);
      return clean;
    },
    /** Météo Open-Meteo (gratuit, sans clé), gardée 20 min en cache. */
    async weather(lat, lon) {
      if (lat == null || lon == null) return null;
      const key = `leone.wx:${lat},${lon}`;
      try { const c = JSON.parse(localStorage.getItem(key) || "null"); if (c && Date.now() - c.at < 20 * 60e3) return c.data; } catch (e) { /* ignore */ }
      const u = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,precipitation&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Europe%2FParis&forecast_days=4`;
      const res = await fetch(u); if (!res.ok) throw fail("NETWORK");
      const data = await res.json();
      try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), data })); } catch (e) { /* ignore */ }
      return data;
    },
    async geocode(q) {
      const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=5&language=fr&format=json&name=${encodeURIComponent(q)}`);
      if (!res.ok) throw fail("NETWORK");
      const j = await res.json();
      return (j.results || []).map((r) => ({ name: r.name, admin: [r.admin1, r.country].filter(Boolean).join(", "), lat: r.latitude, lon: r.longitude }));
    },

    /* ----- Jeux : profil commun, classement de l'année, quiz, tournois ----- */
    async playerProfile() { if (!REMOTE) throw fail("ONLINE"); return rpc("player_profile", { p_device: device() }); },
    async playerSet(pseudo, avatar) { if (!REMOTE) throw fail("ONLINE"); return rpc("player_set", { p_device: device(), p_pseudo: pseudo, p_avatar: avatar || "" }); },
    async gamesYear(year) { if (!REMOTE) throw fail("ONLINE"); return rpc("games_year", { p_device: device(), p_year: year || null }); },
    async quizLive() { if (!REMOTE) throw fail("ONLINE"); return rpc("quiz_live", { p_device: device() }); },
    async quizAnswer(id, q, choice, team) { return rpc("quiz_answer", { p_device: device(), p_quiz: id, p_q: q, p_choice: choice, p_team: team || null }); },
    async gamesBoard(year, month) { if (!REMOTE) throw fail("ONLINE"); return rpc("games_board", { p_device: device(), p_year: year || null, p_month: month || null }); },
    async challengeCurrent() { if (!REMOTE) throw fail("ONLINE"); return rpc("challenge_current", { p_device: device() }); },
    async challengeAnswer(id, choice) { return rpc("challenge_answer", { p_device: device(), p_id: id, p_choice: choice }); },
    async challengeAdminList() { if (!REMOTE) return []; return sb("challenges?select=*&order=week_start.desc&limit=30", {}, true); },
    async challengeSave(ch) {
      const body = JSON.stringify({ week_start: ch.week_start, question: ch.question, question_en: ch.question_en || "", options: ch.options, answer: ch.answer, points: ch.points || 10 });
      if (ch.id) return sb(`challenges?id=eq.${encodeURIComponent(ch.id)}`, { method: "PATCH", body }, true);
      return sb("challenges", { method: "POST", body }, true);
    },
    async challengeDelete(id) { await sb(`challenges?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }, true); },
    async tvLive() { if (!REMOTE) return {}; const r = await sb("settings?select=data&key=eq.tv_live"); return (r[0] && r[0].data) || {}; },
    async tvLiveSet(d) {
      const ok = ["", "bets", "cast", "break", "trophies", "podium", "podium_month"].includes(d.mode) ? d.mode : "";
      const data = { mode: ok, league: /^[a-z0-9]{2,12}$/.test(d.league || "") ? d.league : "", until: ok ? new Date(Date.now() + Math.min(Math.max(Number(d.hours) || 3, 1), 12) * 3600e3).toISOString() : null };
      await sb("settings?key=eq.tv_live", { method: "PATCH", body: JSON.stringify({ data, updated_at: new Date().toISOString() }) }, true);
      return data;
    },
    async quizAdminList() { if (!REMOTE) return []; return sb("quizzes?select=*&order=created_at.desc&limit=50", {}, true); },
    async quizSave(z) {
      const teams = (z.teams || []).map((t) => String(t).trim().slice(0, 30)).filter(Boolean).slice(0, 8);
      const body = JSON.stringify({ title: String(z.title || "").trim().slice(0, 80), per_q: Math.max(5, Math.min(120, Number(z.per_q) || 20)), questions: z.questions, teams });
      if (z.id) return sb(`quizzes?id=eq.${encodeURIComponent(z.id)}`, { method: "PATCH", body }, true);
      return sb("quizzes", { method: "POST", body }, true);
    },
    async quizDelete(id) { await sb(`quizzes?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }, true); },
    async quizControl(id, action) { return rpc("quiz_control", { p_quiz: id, p_action: action }, true); },
    async tournamentsPublic() { if (!REMOTE) throw fail("ONLINE"); return (await rpc("tournaments_public", { p_device: device() })) || []; },
    async tournamentJoin(id, join) { return rpc("tournament_join", { p_device: device(), p_tid: id, p_join: join !== false }); },
    async tournamentReport(id, r, m, sa, sb2, asAdmin) { return rpc("tournament_report", { p_device: asAdmin ? null : device(), p_tid: id, p_r: r, p_m: m, p_sa: Number(sa), p_sb: Number(sb2) }, !!asAdmin); },
    async tournAdminList() { if (!REMOTE) return []; return sb("tournaments?select=*,tournament_players(id,pseudo,device_hash)&order=created_at.desc&limit=50", {}, true); },
    async tournSave(t) {
      const body = JSON.stringify({ title: String(t.title || "").trim().slice(0, 80), game: String(t.game || "").trim().slice(0, 60), emoji: String(t.emoji || "🏆").slice(0, 8), max_players: Math.max(2, Math.min(64, Number(t.max) || 16)) });
      if (t.id) return sb(`tournaments?id=eq.${encodeURIComponent(t.id)}`, { method: "PATCH", body }, true);
      return sb("tournaments", { method: "POST", body }, true);
    },
    async tournDelete(id) { await sb(`tournaments?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }, true); },
    async tournAddGuest(tid, pseudo) { await sb("tournament_players", { method: "POST", body: JSON.stringify({ tid, pseudo: String(pseudo).trim().slice(0, 30) }) }, true); },
    async tournRemovePlayer(id) { await sb(`tournament_players?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }, true); },
    async tournStart(id) { return rpc("tournament_start", { p_tid: id }, true); },

    // Notifications automatiques (Organiser) et préférences de l'abonné
    async pushAutoGet() {
      if (!REMOTE) return local.read("leone.pushAuto", { on: false, kinds: {} });
      const r = await sb("settings?select=data&key=eq.push_auto").catch(() => []);
      return (r[0] && r[0].data) || { on: false, kinds: {} };
    },
    async pushAutoSave(data) {
      if (!REMOTE) { local.write("leone.pushAuto", data); return "demo"; }
      return rpc("push_auto_save", { p_data: data, p_url: BASE, p_anon: cfg.supabaseAnonKey }, true);
    },
    async pushSetPrefs(endpoint, prefs) {
      try { localStorage.setItem("leone.pushPrefs", JSON.stringify(prefs)); } catch (e) { /* ignore */ }
      if (!REMOTE || !endpoint) return;
      await rpc("push_set_prefs", { p_endpoint: endpoint, p_prefs: prefs });
    },
    pushPrefs() { try { return JSON.parse(localStorage.getItem("leone.pushPrefs") || "{}") || {}; } catch (e) { return {}; } },
    /** Fait partir les notifications automatiques en attente (sans effet s'il n'y a rien). Limité à 1 appel / 2 min. */
    pushPoke(force) {
      if (!REMOTE) return;
      try {
        const last = Number(localStorage.getItem("leone.pushPoke") || 0);
        if (!force && Date.now() - last < 120e3) return;
        localStorage.setItem("leone.pushPoke", String(Date.now()));
      } catch (e) { /* ignore */ }
      fetch(`${BASE}/functions/v1/notify`, { method: "POST", keepalive: true,
        headers: { apikey: cfg.supabaseAnonKey, Authorization: `Bearer ${cfg.supabaseAnonKey}`, "Content-Type": "application/json" },
        body: '{"mode":"auto"}' }).catch(() => {});
    },
    /** Envoie une notification à tous les abonnés (fonction Supabase « notify »). */
    async sendPush(msg) {
      if (!REMOTE) throw fail("PUSH_DEMO");
      const tk = await token();
      if (!tk) throw fail("AUTH");
      let res;
      try {
        res = await fetch(`${BASE}/functions/v1/notify`, {
          method: "POST",
          headers: { apikey: cfg.supabaseAnonKey, Authorization: `Bearer ${tk}`, "Content-Type": "application/json" },
          body: JSON.stringify(msg)
        });
      } catch (e) { throw fail("PUSH_SERVER"); }
      const out = await res.json().catch(() => ({}));
      if (res.status === 403) throw fail("AUTH");
      if (res.status === 404) throw fail("PUSH_SERVER");
      if (!res.ok) throw fail(out.error === "VAPID_MISSING" ? "PUSH_KEYS" : "PUSH_SERVER");
      return out;
    },

    resetDemo() {
      if (REMOTE) return;
      local.write(LS_EVENTS, seedEvents());
      local.write(LS_RESP, []);
      [LS_PROPOSALS, LS_VOTES, LS_GUIDE, LS_PHOTOS, LS_ADS, LS_REPORTS, LS_POLLS, LS_POLL_VOTES, LS_POT, LS_POT_ENTRIES, LS_INV_GROUPS, LS_INV_ITEMS, LS_ANNOUNCE, LS_SANTA, LS_CINEMA, LS_CINEMA_SET].forEach((k) => { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } });
    },

    uid
  };

  window.Store = Store;
})();
