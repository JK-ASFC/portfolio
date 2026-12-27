// Fonction Supabase « notify » : envoie une notification aux résidents abonnés (appli installée).
// Appelée depuis Organiser → Tableau de bord. Réservée aux organisateurs (vérifié avec is_admin()).
// Mode « auto » : envoie la file des notifications automatiques (nouvel événement, film programmé,
// pari ouvert, info, mode d'emploi mis à jour…). Appelée chaque minute par la base (pg_cron),
// par la régie et par le site lui-même : sans risque, elle n'envoie que ce qui est en attente.
// Mode « cinema » : appelée chaque minute par la régie (avec sa clé) pour le rappel 1 h avant une séance, le sondage du lendemain,
// envoyé seulement aux appareils qui ont réservé une place.
//
// Secrets à définir dans Supabase (Edge Functions → Secrets) :
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY  (générées dans Organiser → Tableau de bord → Notifications)
//   VAPID_SUBJECT                         (ex : mailto:ton-adresse@exemple.fr)
// SUPABASE_URL, SUPABASE_ANON_KEY et SUPABASE_SERVICE_ROLE_KEY sont fournis automatiquement.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const clip = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json(405, { error: "METHOD" });

  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const pub = Deno.env.get("VAPID_PUBLIC_KEY");
  const priv = Deno.env.get("VAPID_PRIVATE_KEY");
  const subject = Deno.env.get("VAPID_SUBJECT") || "mailto:leone@example.org";
  if (!pub || !priv) return json(500, { error: "VAPID_MISSING" });

  let input: Record<string, unknown>;
  try { input = await req.json(); } catch { return json(400, { error: "INVALID" }); }
  webpush.setVapidDetails(subject, pub, priv);
  const admin = createClient(url, service);

  type Sub = { endpoint: string; p256dh: string; auth: string; lang: string; prefs?: Record<string, unknown>; device_hash?: string };
  type Item = { category: string; title: string; body: string; title_en: string; body_en: string; url: string; ttl: number; devices?: string[] | null };
  const sendTo = async (subs: Sub[], make: (fr: boolean) => string, ttl?: number) => {
    let sent = 0, removed = 0, failed = 0;
    await Promise.all(subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, make(String(s.lang).startsWith("fr")), { TTL: ttl ?? (input.mode === "cinema" ? 3600 : 86400) });
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) { await admin.from("push_subscriptions").delete().eq("endpoint", s.endpoint); removed++; }
        else failed++;
      }
    }));
    return { sent, removed, failed };
  };

  // Heures de silence choisies par l'abonné (prefs.quiet = [de, à], heures de Paris) : rien sauf l'urgent
  const parisHour = Number(new Date().toLocaleString("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Europe/Paris" }));
  const quiet = (p: Record<string, unknown>) => {
    const q = p.quiet as number[] | undefined;
    if (!Array.isArray(q) || q.length !== 2) return false;
    const [a, b] = q.map(Number); if (!(a >= 0 && a < 24 && b >= 0 && b < 24) || a === b) return false;
    return a < b ? parisHour >= a && parisHour < b : parisHour >= a || parisHour < b;
  };
  // File automatique : chaque abonné peut couper une catégorie (prefs[catégorie] = false)
  const drainOutbox = async () => {
    const { data: items, error: takeErr } = await admin.rpc("push_outbox_take");
    // rappels réservés à certains appareils (ex. paris pas encore faits une heure avant la soirée)
    const { data: targeted } = await admin.rpc("push_outbox_take_targeted");
    const queue = [...(takeErr ? [] : items ?? []), ...(targeted ?? [])] as Item[];
    if (!queue.length) return { items: 0, sent: 0, removed: 0, failed: 0 };
    const { data: all } = await admin.from("push_subscriptions").select("endpoint, p256dh, auth, lang, prefs, device_hash");
    let total = { items: 0, sent: 0, removed: 0, failed: 0 };
    for (const it of queue) {
      const subs = ((all ?? []) as Sub[]).filter((s) => !it.devices || it.devices.includes(s.device_hash ?? "")).filter((s) => !s.prefs || (s.prefs[it.category] !== false && (it.category === "urgent" || !quiet(s.prefs))));
      const link = /^#\/[A-Za-z0-9/_%.-]{0,120}$/.test(it.url) ? it.url : "#/";
      const r = await sendTo(subs, (fr) => JSON.stringify({ title: clip(fr ? it.title : it.title_en || it.title, 80), body: clip(fr ? it.body : it.body_en || it.body, 240), url: link }), it.ttl);
      total = { items: total.items + 1, sent: total.sent + r.sent, removed: total.removed + r.removed, failed: total.failed + r.failed };
    }
    return total;
  };
  if (input.mode === "auto") return json(200, await drainOutbox());

  // Rappel cinéma (régie) : la clé de la régie est vérifiée par la base
  if (input.mode === "cinema") {
    const { data: due, error: dueErr } = await admin.rpc("cinema_reminders_due", { p_key: clip(input.key, 200) });
    if (dueErr) return json(403, { error: "AUTH" });
    let total = { sent: 0, removed: 0, failed: 0 };
    type Due = { title: string; starts_at: string; devices: string[] };
    // chaque abonné peut couper le rappel 1 h avant (prefs.cine1h = false) ou celui de 18 h (prefs.cine18 = false)
    const remind = async (list: Due[], pref: string, txt: (fr: boolean, title: string, t: string) => { title: string; body: string }, link = "#/cinema") => {
      for (const d of list) {
        if (!d.devices.length) continue;
        const { data: subs } = await admin.from("push_subscriptions").select("endpoint, p256dh, auth, lang, prefs").in("device_hash", d.devices);
        const ok = ((subs ?? []) as Sub[]).filter((s) => !s.prefs || s.prefs[pref] !== false);
        const t = new Date(d.starts_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
        const r = await sendTo(ok, (fr) => JSON.stringify({ ...txt(fr, clip(d.title, 60), t), url: link }));
        total = { sent: total.sent + r.sent, removed: total.removed + r.removed, failed: total.failed + r.failed };
      }
    };
    await remind((due ?? []) as Due[], "cine1h", (fr, title, t) => fr
      ? { title: `🎬 ${title} à ${t}`, body: "Ta séance commence dans 1 h, salle LEONE. Bon film !" }
      : { title: `🎬 ${title} at ${t}`, body: "Your screening starts in 1 hour in the LEONE room. Enjoy!" });
    const { data: day } = await admin.rpc("cinema_reminders_day", { p_key: clip(input.key, 200) });
    await remind((day ?? []) as Due[], "cine18", (fr, title, t) => fr
      ? { title: `🍿 Ce soir : ${title} à ${t}`, body: "Tu as dit « Je viens » : rendez-vous salle LEONE. Pense à la buvette !" }
      : { title: `🍿 Tonight: ${title} at ${t}`, body: "You said you're coming: see you in the LEONE room. Don't forget the snacks!" });
    // ⭐ sondage du lendemain : « Tu as aimé ? Note le film » (seulement ceux qui ne l'ont pas encore noté)
    const { data: survey } = await admin.rpc("cinema_survey_due", { p_key: clip(input.key, 200) });
    await remind((survey ?? []) as Due[], "cinesurvey", (fr, title) => fr
      ? { title: `⭐ Tu as aimé « ${title} » ?`, body: "Donne ta note en 2 secondes : elle aide à choisir les prochains films." }
      : { title: `⭐ Did you like “${title}”?`, body: "Rate it in 2 seconds: it helps choose the next films." }, "#/cinema/hist");
    const auto = await drainOutbox(); // la régie fait aussi partir les notifications automatiques
    return json(200, { sessions: (due ?? []).length, ...total, auto });
  }

  // 1. l'appelant doit être organisateur
  const userClient = createClient(url, anon, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
  const { data: isAdmin, error: adminErr } = await userClient.rpc("is_admin");
  if (adminErr || isAdmin !== true) return json(403, { error: "AUTH" });

  // 2. contenu (FR + EN facultatif), lien interne au site uniquement
  const title = clip(input.title, 80), body = clip(input.body, 240);
  const titleEn = clip(input.title_en, 80) || title, bodyEn = clip(input.body_en, 240) || body;
  const link = /^#\/[A-Za-z0-9/_-]{0,80}$/.test(String(input.url ?? "")) ? String(input.url) : "#/";
  if (!title) return json(400, { error: "INVALID" });

  // 3. envoi à tous les abonnés ; les abonnements expirés sont supprimés
  const { data: subs, error } = await admin.from("push_subscriptions").select("endpoint, p256dh, auth, lang");
  if (error) return json(500, { error: "DB" });
  const r = await sendTo(subs ?? [], (fr) => JSON.stringify({ title: fr ? title : titleEn, body: fr ? body : bodyEn, url: link }));
  return json(200, { ...r, total: subs?.length ?? 0 });
});
