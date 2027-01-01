/* LEONE — service worker : appli installable, hors connexion et notifications.
   Stratégie « réseau d'abord » : le site est toujours à jour, et la copie locale
   ne sert que si le réseau est indisponible. Les données (Supabase) ne sont jamais mises en cache. */
const CACHE = "leone-v90";
const SHELL = [
  "./", "index.html", "manifest.webmanifest", "css/fonts.css", "css/style.css", "css/cinema-poster.css", "css/xmas.css",
  "js/theme.js", "js/config.js", "js/i18n.js", "js/guide-seed.js", "js/store.js", "js/residence.js", "js/community.js", "js/legal.js", "js/santa.js", "js/passation.js", "js/team.js", "js/push-auto.js", "js/agenda.js", "js/life.js", "js/games.js", "js/search.js", "js/prize.js", "js/games-admin.js", "js/cinema-core.js", "js/cine-share.js", "js/share-visual.js", "js/cinema-program.js", "js/tmdb.js", "js/sports.js", "js/bets-screen.js", "js/bets.js", "js/cinema-community.js", "js/cinema-history.js", "js/cinema-mine.js", "js/cinema-auto.js", "js/cinema-live.js", "js/cinema-stats.js", "js/cinema-salle.js", "js/cinema.js", "js/regie.js", "js/werewolf.js", "js/imposter-words.js", "js/imposter.js", "js/toybox.js", "js/kitchen-more-ing.js", "js/kitchen-more-apero.js", "js/kitchen-more-entree.js", "js/kitchen-more-plat.js", "js/kitchen-more-dessert.js", "js/kitchen-more-boisson.js", "js/kitchen-more-petitdej.js", "js/kitchen-more-vegan.js", "js/kitchen-plus-apero.js", "js/kitchen-plus-entree.js", "js/kitchen-plus-plat.js", "js/kitchen-plus-dessert.js", "js/kitchen-plus-boisson.js", "js/kitchen-plus-petitdej.js", "js/kitchen-en-ing.js", "js/kitchen-en-1.js", "js/kitchen-en-2.js", "js/kitchen-en-3.js", "js/kitchen-en-4.js", "js/kitchen-en-5.js", "js/kitchen-en-6.js", "js/kitchen-en-7.js", "js/kitchen-data.js", "js/kitchen.js", "js/kitchen-share.js", "js/kitchen-tools.js", "js/hubs.js", "js/orga.js", "js/demarches.js", "js/vivre.js", "js/events-plus.js", "js/planning.js", "js/hunt.js", "js/ligue.js", "js/regles-en.js", "js/regles.js", "js/defis-data.js", "js/defis.js", "js/table.js", "js/terrain.js", "js/jamais-data.js", "js/draw.js", "js/outils.js", "js/concours.js", "js/lexique.js", "js/voisins.js", "js/ecran.js", "js/salon.js", "js/chess.js", "js/salon-duel.js", "js/salon-party.js", "js/salon-rire.js", "js/salon-role.js", "js/app-plus.js", "js/quartier.js", "js/ville.js", "js/app.js", "js/xmas.js",
  "playlist.html", "css/playlist.css", "js/playlist.js", "tv.html", "css/tv.css", "css/bets-screen.css", "js/qr.js", "js/tv.js", "js/printer.js", "js/soiree-kits.js", "js/soiree.js",
  "icons/icon-192.png", "icons/badge-96.png", "fonts/space-grotesk-latin-400-normal.woff2", "fonts/audiowide-latin-400-normal.woff2",
  "js/etages.js"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return; // Supabase, TMDB… : réseau seulement
  // polices et icônes : ne changent jamais → copie locale d'abord (chargement instantané), réseau sinon
  if (/\/(fonts|icons)\//.test(url.pathname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok && res.type === "basic") { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  e.respondWith(
    // « no-cache » : le navigateur revalide chaque fichier auprès du serveur (réponse 304 légère si rien n'a changé),
    // pour que les mises à jour du site apparaissent tout de suite au lieu d'attendre l'expiration du cache (10 min)
    fetch(req.mode === "navigate" ? req : new Request(req, { cache: "no-cache" }))
      .then((res) => {
        if (res.ok && res.type === "basic") { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || (req.mode === "navigate" ? caches.match("index.html") : Response.error())))
  );
});

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { title: "LEONE", body: e.data ? e.data.text() : "" }; }
  const url = typeof d.url === "string" && /^#\/[A-Za-z0-9/_-]{0,80}$/.test(d.url) ? d.url : "#/";
  // raccourci : sur un événement, « 🙋 Je viens » ouvre le formulaire avec « Oui » déjà coché
  const isEvent = /^#\/event\/[A-Za-z0-9_-]{1,64}$/.test(url);
  e.waitUntil(self.registration.showNotification(String(d.title || "LEONE").slice(0, 80), {
    body: String(d.body || "").slice(0, 240),
    icon: "icons/icon-192.png",
    badge: "icons/badge-96.png",
    data: { url },
    tag: "leone-" + url,
    actions: isEvent ? [{ action: "yes", title: "🙋 Je viens · I'm in" }, { action: "open", title: "👀 Voir · View" }] : []
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const base = (e.notification.data && e.notification.data.url) || "#/";
  const target = new URL(self.registration.scope + base + (e.action === "yes" && /^#\/event\//.test(base) ? "/oui" : "")).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const w of list) if (w.url.startsWith(self.registration.scope)) { w.navigate(target); return w.focus(); }
    return self.clients.openWindow(target);
  }));
});
