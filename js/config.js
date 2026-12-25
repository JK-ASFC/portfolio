/*
 * Configuration du site LEONE
 * ---------------------------------------------------------------
 * MODE DÉMO (valeurs vides) : tout est stocké dans le navigateur,
 * personne d'autre ne voit les réponses. Pratique pour tester.
 *
 * MODE PARTAGÉ : crée un projet gratuit sur https://supabase.com,
 * exécute supabase.sql, puis renseigne les deux valeurs ci-dessous
 * (Project Settings > API). La clé "anon" est publique par nature :
 * la sécurité est assurée côté base (RLS + fonctions contrôlées).
 * Les organisateurs se connectent alors avec leur compte Supabase
 * (email + mot de passe), voir README.
 */
window.LEONE_CONFIG = {
  supabaseUrl: "https://dmcqeivddhosfzuttgzb.supabase.co",
  supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRtY3FlaXZkZGhvc2Z6dXR0Z3piIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQwNjgxODAsImV4cCI6MjEwOTY0NDE4MH0.OtasSnLUCjHxiW8u8VpEASfc35r8xIvHnCGcphkdc7o",

  // Code de l'espace organisateur EN MODE DÉMO UNIQUEMENT.
  // Ignoré dès que Supabase est configuré (vrai compte obligatoire).
  demoPin: "leone2026",

  // Lien de paiement du pot commun utilisé par défaut
  // (modifiable ensuite dans Organiser → Pot commun).
  potUrl: "https://revolut.me/kvin7qt5u",

  // Lien d'invitation du groupe WhatsApp de la résidence (vide = bouton masqué)
  whatsappUrl: "https://chat.whatsapp.com/FB8d4RgmAab7Ih2u8mNoLA",

  // 📖 Règles de jeux : lues dans AniGame (même adresse jk-asfc.github.io)
  anigameUrl: "https://jk-asfc.github.io/anigame/",

  // 🧺 Laverie : lien de la résidence dans l'appli WASHiN (page Vivre ensemble → Laverie)
  laundryUrl: "https://washin.app/l/wD5XEQMutbLcgWB4",

  // Lien d'invitation du groupe Instagram (Instagram → discussion de groupe → ⓘ →
  // « Inviter via un lien »), ou lien d'un canal / d'un compte. Vide = bouton masqué.
  instagramGroupUrl: "https://ig.me/j/NgyyaTOo806T8lDp/",

  // Page « Confidentialité & mentions légales » (#/legal).
  // publisherName : ton nom (ex. « Kévin D. ») — recommandé pour être pleinement conforme
  //   (RGPD art. 13 : identité du responsable du traitement). Vide = « Un résident ».
  // contactEmail : adresse pour exercer ses droits RGPD (vide = contact par Instagram).
  publisherName: "",
  contactEmail: "",

  // Thème de Noël : "auto" = du 1er au 26 décembre ; "on" = toujours ; "off" = jamais
  christmas: "off",

  // Secret Santa : true = tuile dans Jeux, bandeau d'accueil et page Organiser (novembre-décembre) ; false = caché partout
  secretSanta: false,

  // Clé TMDB (themoviedb.org, gratuite, lecture seule) : fiches de films / séries automatiques.
  // Peut être remplacée dans Organiser → Cinéma → « Clé TMDB ».
  tmdbKey: "49aec74617d2396707d98322312764d6",

  // Créateur du site, affiché en bas de page (pseudo Instagram, sans @)
  creatorInstagram: "kev_kev_jk_"
};
