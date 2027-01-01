/* LEONE — Confidentialité & mentions légales (RGPD, loi Informatique et Libertés, LCEN).
   Texte de référence en français ; version anglaise pour les résidents étrangers.
   Les autres langues affichent la version anglaise (le français fait foi). */
(function () {
  "use strict";
  const UPDATED = "2026-11-12";
  const SUPPORT = { mail: "support@livecolonies.com", help: "https://support.livecolonies.com/fr/" };

  function contactHTML(c, lang) {
    const cfg = window.LEONE_CONFIG || {};
    const mail = /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(cfg.contactEmail || "") ? cfg.contactEmail : "";
    const ig = /^[A-Za-z0-9_.]{1,30}$/.test(String(cfg.creatorInstagram || "").replace(/^@/, "")) ? String(cfg.creatorInstagram).replace(/^@/, "") : "";
    const parts = [];
    if (mail) parts.push(`<a href="mailto:${c.esc(mail)}">${c.esc(mail)}</a>`);
    if (ig) parts.push(`${lang === "fr" ? "message privé Instagram" : "Instagram direct message"} <a href="https://www.instagram.com/${c.esc(ig)}/" target="_blank" rel="noopener noreferrer">@${c.esc(ig)}</a>`);
    return parts.join(lang === "fr" ? " ou " : " or ") || (lang === "fr" ? "via le groupe WhatsApp de la résidence" : "via the residence WhatsApp group");
  }
  function publisher(c, lang) {
    const cfg = window.LEONE_CONFIG || {};
    const name = String(cfg.publisherName || "").trim().slice(0, 80);
    if (name) return `${c.esc(name)}, ${lang === "fr" ? "résident, à titre personnel et non professionnel" : "resident, acting in a personal, non-professional capacity"}`;
    return lang === "fr" ? "Un résident de la résidence, particulier agissant à titre personnel et non professionnel" : "A resident of the building, a private individual acting in a personal, non-professional capacity";
  }

  const FR = (c) => `
    <p class="legal-updated">Dernière mise à jour : 1er janvier 2027</p>
    <div class="notice legal-aff"><strong>Site non affilié à Colonies.</strong> LEONE est une initiative personnelle et bénévole d'un résident pour organiser des événements entre voisins. Il n'est ni géré, ni validé, ni financé par Colonies, et Colonies ne reçoit rien de ce qui est envoyé ici. Pour toute demande liée à ton logement : <a href="#/report">contacter le support Colonies</a>.</div>

    <h2>1. Mentions légales</h2>
    <dl class="legal-dl">
      <dt>Éditeur et directeur de la publication</dt><dd>${publisher(c, "fr")}.</dd>
      <dt>Contact</dt><dd>${contactHTML(c, "fr")}.</dd>
      <dt>Hébergement du site</dt><dd>GitHub Pages — GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis (github.com).</dd>
      <dt>Base de données et fichiers</dt><dd>Supabase, Inc. (supabase.com), prestataire technique agissant comme sous-traitant.</dd>
    </dl>
    <p>Mentions établies conformément à l'article 6 de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l'économie numérique (LCEN).</p>

    <h2>2. Protection des données personnelles</h2>
    <p>Ce site respecte le Règlement (UE) 2016/679 (RGPD) et la loi n° 78-17 du 6 janvier 1978 « Informatique et Libertés ». Il collecte le moins de données possible : <strong>pas de compte résident, pas de nom de famille ni de numéro de chambre demandé aux visiteurs, pas de cookie publicitaire ni de mesure d'audience.</strong> Seule exception : le plan des étages de l'éditeur, décrit dans le tableau ci-dessous.</p>

    <h3>2.1 Responsable du traitement</h3>
    <p>L'éditeur du site (voir ci-dessus), joignable ${contactHTML(c, "fr")}. Aucun délégué à la protection des données n'est désigné (non obligatoire pour ce site).</p>

    <h3>2.2 Données traitées, finalités, bases légales et durées</h3>
    <div class="table-wrap"><table class="legal-table">
      <thead><tr><th>Quoi</th><th>Données</th><th>Pourquoi</th><th>Base légale (art. 6 RGPD)</th><th>Conservation</th></tr></thead>
      <tbody>
        <tr><td>Réponse à un événement</td><td>Prénom, présence, nombre d'invités, ce que tu apportes, réponses aux questions, message aux organisateurs</td><td>Organiser l'événement (effectifs, courses). Ton prénom et ton message ne sont vus que par les organisateurs ; le public voit seulement « Un·e voisin·e », la présence et ce qui est apporté.</td><td>Consentement (6.1.a) — tu choisis de répondre, et tu peux supprimer ta réponse.</td><td>Supprimée 6 mois après l'événement.</td></tr>
        <tr><td>Idées d'événements</td><td>Titre, description, période, besoins, prénom facultatif</td><td>Recueillir et classer les idées. Titre et description sont publics ; prénom et besoins restent privés.</td><td>Consentement (6.1.a)</td><td>12 mois.</td></tr>
        <tr><td>Votes (idées, sondages)</td><td>Choix + identifiant technique anonyme de l'appareil</td><td>Compter une voix par appareil.</td><td>Consentement (6.1.a)</td><td>12 mois.</td></tr>
        <tr><td>Votes 👍 / 👎 sur les idées</td><td>Type d'appareil (modèle, système, navigateur) et adresse IP</td><td>Permettre aux organisateurs de voir qui a voté et de repérer les votes en double. Visible par les organisateurs seulement.</td><td>Intérêt légitime (6.1.f) : fiabilité des votes.</td><td>Adresse IP : 30 jours. Type d'appareil : comme le vote (12 mois).</td></tr>
        <tr><td>Petites annonces</td><td>Titre, détails, moyen de contact choisi, prénom facultatif, photo</td><td>Entraide entre voisins (contenu public).</td><td>Consentement (6.1.a)</td><td>En ligne 30 jours, effacée 30 jours après expiration (ou dès que tu la retires).</td></tr>
        <tr><td>Échange de langues</td><td>Pseudo, langues, moyen de contact choisi, petit mot</td><td>Trouver un partenaire de conversation (contenu public).</td><td>Consentement (6.1.a)</td><td>6 mois, ou dès que tu la retires.</td></tr>
        <tr><td>Mur des pays</td><td>Un pays + identifiant technique anonyme de l'appareil</td><td>Afficher un nombre par pays, jamais qui a choisi quoi.</td><td>Consentement (6.1.a)</td><td>Jusqu'à ce que tu choisisses « Aucun ».</td></tr>
        <tr><td>Concours</td><td>Notes, goût deviné, identifiant technique anonyme de l'appareil</td><td>Calculer le classement. Seules les moyennes sont affichées.</td><td>Consentement (6.1.a)</td><td>Jusqu'à la suppression du concours par un organisateur.</td></tr>
        <tr><td>Dessins à l'écran</td><td>Dessin, pseudo facultatif</td><td>Les afficher sur la TV de la salle commune après validation.</td><td>Consentement (6.1.a)</td><td>60 jours au maximum.</td></tr>
        <tr><td>Photos d'événements</td><td>Photo, légende</td><td>Galerie des événements, après validation. Les métadonnées (dont la position GPS) sont supprimées avant l'envoi.</td><td>Consentement (6.1.a)</td><td>Jusqu'au retrait par un organisateur ou sur simple demande.</td></tr>
        <tr><td>Plan des étages</td><td>Prénom et logement, notés par l'éditeur du site</td><td>Savoir quel voisin habite à quel étage. Lisible par le seul éditeur du site : ni les autres organisateurs, ni les résidents, ni les visiteurs.</td><td>Consentement (6.1.a)</td><td>Effacé au départ du résident ou sur simple demande.</td></tr>
        ${(window.LEONE_CONFIG || {}).secretSanta === true ? `<tr><td>Secret Santa</td><td>Prénom, idée de cadeau facultative, code secret (conservé sous forme d'empreinte)</td><td>Tirage au sort des cadeaux. Seule la personne qui t'offre un cadeau voit ton prénom et ton idée ; les organisateurs voient la liste des prénoms inscrits, jamais qui offre à qui.</td><td>Consentement (6.1.a) — tu peux te désinscrire avant le tirage.</td><td>Effacé 60 jours après le tirage.</td></tr>` : ""}
        <tr><td>Loup Garou (cartes)</td><td>Prénom, carte reçue</td><td>Distribuer les cartes d'une partie. Les joueurs de la partie voient les prénoms ; chacun ne voit que sa carte (le narrateur les voit toutes).</td><td>Consentement (6.1.a)</td><td>Effacé 2 jours après la création de la partie.</td></tr>
        <tr><td>Cinéma : réservation de place</td><td>Prénom, nombre de places, ce que tu apportes à la buvette</td><td>Connaître le nombre de spectateurs. Seuls les organisateurs voient les prénoms ; le public voit le nombre de places prises et la liste de la buvette, sans nom.</td><td>Consentement (6.1.a) — tu peux annuler ta réservation.</td><td>Effacée 30 jours après la séance.</td></tr>
        <tr><td>Cinéma : films proposés</td><td>Film choisi (fiche TMDB), date souhaitée, petit mot, prénom facultatif</td><td>Programmer les films demandés. Le film et le mot sont publics ; le prénom n'est vu que par les organisateurs.</td><td>Consentement (6.1.a)</td><td>12 mois.</td></tr>
        <tr><td>Cinéma : réservation de la salle</td><td>Créneau, prénom, nombre de personnes, motif</td><td>Valider les séances privées. Le public voit seulement que le créneau est pris (« Séance privée »).</td><td>Consentement (6.1.a)</td><td>Effacée 60 jours après le créneau.</td></tr>
        <tr><td>Paris &amp; pronos</td><td>Pseudo choisi, paris faits, identifiant technique anonyme de l'appareil</td><td>Faire le jeu et le classement. Le pseudo et les points sont publics dans le classement (évite ton nom et ton numéro d'appartement).</td><td>Consentement (6.1.a)</td><td>12 mois après ta dernière participation ; « Quitter le jeu » efface tout tout de suite.</td></tr>
        <tr><td>Notifications</td><td>Adresse technique d'abonnement fournie par ton navigateur, langue</td><td>T'envoyer les annonces d'événements que tu as demandées.</td><td>Consentement (6.1.a)</td><td>Jusqu'à ta désinscription.</td></tr>
        <tr><td>Sécurité, anti-abus</td><td>Empreinte (hachage SHA-256) d'un identifiant aléatoire stocké sur ton appareil et de ton adresse IP (l'adresse IP en clair n'est gardée que pour les votes sur les idées, voir plus haut)</td><td>Éviter les doublons, les envois massifs et les abus.</td><td>Intérêt légitime (6.1.f) : sécurité du service.</td><td>Même durée que le contenu concerné.</td></tr>
        <tr><td>Comptes organisateurs</td><td>E-mail, mot de passe (stocké sous forme hachée)</td><td>Accès à l'espace Organiser.</td><td>Intérêt légitime (6.1.f)</td><td>Tant que la personne est organisatrice.</td></tr>
      </tbody>
    </table></div>
    <p><strong>Pot commun :</strong> les paiements se font directement sur Revolut, qui agit sous sa propre responsabilité (voir sa politique de confidentialité). Ce site n'enregistre aucune donnée bancaire ni le nom des donateurs : le journal publié est anonyme et accompagné des tickets d'achat.</p>
    <p><strong>Hébergeur :</strong> comme tout serveur web, GitHub peut enregistrer l'adresse IP des visiteurs dans ses journaux techniques, à des fins de sécurité (voir la déclaration de confidentialité de GitHub).</p>

    <h3>2.3 Stockage sur ton appareil</h3>
    <p>Le site n'utilise <strong>aucun cookie</strong>. Il enregistre dans le stockage local de ton navigateur : un identifiant aléatoire d'appareil (anti-doublon), la langue choisie, les messages déjà lus et les événements auxquels tu as répondu ; l'application installée garde aussi une copie des pages pour fonctionner hors connexion. Ces éléments sont strictement nécessaires au service que tu demandes et sont donc dispensés de consentement (article 82 de la loi Informatique et Libertés). Tu peux les effacer à tout moment en supprimant les données du site dans ton navigateur. Les polices de caractères sont hébergées sur le site lui-même : aucun appel n'est fait à Google.</p>

    <h3>2.4 Destinataires</h3>
    <p>Seuls les organisateurs bénévoles du site accèdent aux données non publiques. Prestataires techniques (sous-traitants, art. 28 RGPD) : GitHub (hébergement), Supabase (base de données, fichiers, envoi des notifications). Pour les notifications, le service de ton navigateur (Google, Apple ou Mozilla) achemine le message. <strong>Aucune donnée n'est vendue, utilisée pour de la publicité ni transmise à Colonies.</strong></p>

    <h3>2.5 Transferts hors de l'Union européenne</h3>
    <p>GitHub et Supabase sont des sociétés américaines : des données peuvent être traitées aux États-Unis. Ces transferts sont encadrés par les garanties prévues aux articles 45 et 46 du RGPD (décision d'adéquation « EU-US Data Privacy Framework » et/ou clauses contractuelles types de la Commission européenne).</p>

    <h3>2.6 Sécurité</h3>
    <p>Connexion chiffrée (HTTPS) ; règles d'accès en base de données limitant chaque visiteur à ce qui est public ; espace organisateur protégé par compte ; photos ré-encodées ; limitation du nombre d'envois.</p>

    <h3>2.7 Tes droits</h3>
    <p>Tu disposes des droits d'accès, de rectification, d'effacement, de limitation, d'opposition et de portabilité (articles 15 à 21 du RGPD), du droit de retirer ton consentement à tout moment (sans remettre en cause ce qui a été fait avant), et du droit de définir des directives sur le sort de tes données après ton décès (article 85 de la loi Informatique et Libertés).</p>
    <ul>
      <li><strong>Directement sur le site :</strong> modifier ou supprimer ta réponse depuis la page de l'événement, retirer ton annonce, désactiver les notifications (page Appli &amp; notifications).</li>
      <li><strong>Pour tout le reste :</strong> écris à l'éditeur, ${contactHTML(c, "fr")}. Réponse sous un mois au plus (article 12 du RGPD).</li>
      <li><strong>Réclamation :</strong> tu peux saisir la CNIL — 3 place de Fontenoy, TSA 80715, 75334 Paris Cedex 07 — <a href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noopener noreferrer">www.cnil.fr/fr/plaintes</a>.</li>
    </ul>
    <p>Aucune décision automatisée ni aucun profilage n'est réalisé. Le site s'adresse aux résidents majeurs ; un mineur de moins de 15 ans ne doit pas y laisser de données sans l'accord d'un parent (article 45 de la loi Informatique et Libertés).</p>

    <h2>3. Règles de publication — le site est public</h2>
    <p>Tout ce qui est publié ici est visible par n'importe qui sur Internet. <strong>Ne publie jamais :</strong></p>
    <ul>
      <li>de code d'accès, digicode, code de boîte à clés ou mot de passe Wi-Fi ;</li>
      <li>de nom de famille, de numéro de chambre ou d'appartement, de numéro de téléphone ou d'adresse e-mail (les tiens ou ceux d'autres résidents) ;</li>
      <li>d'information sur la santé, la religion, les opinions ou la vie privée de quelqu'un ;</li>
      <li>de photo d'une personne reconnaissable sans son accord (droit à l'image, article 9 du Code civil).</li>
    </ul>
    <p>Les contenus contraires à ces règles ou manifestement illicites sont retirés dès qu'ils sont signalés (article 6 de la LCEN). Pour signaler un contenu ou demander le retrait d'une photo : ${contactHTML(c, "fr")}.</p>

    <h2>4. Propriété intellectuelle</h2>
    <p>Les fiches de films et de séries (affiches, résumés, durées) proviennent de <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer">TMDB</a>. Ce site utilise l'API TMDB mais n'est ni approuvé ni certifié par TMDB.</p>
    <p>Si tu utilises le micro 🎤, le son est transformé en texte par le service vocal de ton navigateur (Google, Apple, Microsoft…). LEONE ne reçoit et ne garde aucun enregistrement. La photo du frigo part uniquement vers l'appli que tu choisis toi-même.</p>
    <p>Le jeu « Essaye de ne pas rire » affiche des vidéos avec les lecteurs officiels de YouTube, TikTok et Instagram. Quand une vidéo est lancée sur ton appareil, ou quand tu colles un lien court TikTok, ces sites reçoivent les mêmes informations que si tu les visitais (adresse IP, cookies éventuels). Les liens déposés s'effacent avec le salon. Un lien court « Partager » est ouvert par notre base pour retrouver la vidéo, puis oublié après 2 jours environ.</p>
    <p>Playlist : les morceaux ajoutés et le prénom facultatif sont publics, jusqu'à leur retrait par toi ou un organisateur. Pendant la saisie, le texte est envoyé à l'annuaire iTunes d'Apple pour proposer des titres ; les liens et titres sont ensuite cherchés sur YouTube et Spotify par nos serveurs. N'importe que des fichiers que tu as le droit de partager.</p>
    <p>Les photos restent la propriété de leurs auteurs, qui en autorisent l'affichage sur le site et peuvent en demander le retrait à tout moment. Les polices Audiowide, Space Grotesk et Space Mono sont utilisées sous licence SIL Open Font License 1.1.</p>`;

  const EN = (c) => `
    <p class="legal-updated">Last updated: 1 January 2027 · The French version is the reference text.</p>
    <div class="notice legal-aff"><strong>Not affiliated with Colonies.</strong> LEONE is a personal, volunteer initiative by a resident to organise events between neighbours. It is not run, approved or funded by Colonies, and Colonies receives nothing sent here. For anything about your accommodation: <a href="#/report">contact Colonies support</a>.</div>

    <h2>1. Legal notice</h2>
    <dl class="legal-dl">
      <dt>Publisher and editor</dt><dd>${publisher(c, "en")}.</dd>
      <dt>Contact</dt><dd>${contactHTML(c, "en")}.</dd>
      <dt>Website hosting</dt><dd>GitHub Pages — GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, USA (github.com).</dd>
      <dt>Database and files</dt><dd>Supabase, Inc. (supabase.com), technical provider acting as a processor.</dd>
    </dl>
    <p>Notice provided under Article 6 of French law no. 2004-575 of 21 June 2004 (LCEN).</p>

    <h2>2. Personal data</h2>
    <p>This site complies with the GDPR (Regulation (EU) 2016/679) and the French Data Protection Act. It collects as little as possible: <strong>no resident account, no surname or room number asked of visitors, no advertising cookies and no analytics.</strong> The only exception is the publisher's floor plan, described in the table below.</p>

    <h3>2.1 Controller</h3>
    <p>The publisher (see above), reachable ${contactHTML(c, "en")}. No data protection officer has been appointed (not required for this site).</p>

    <h3>2.2 Data, purposes, legal bases and retention</h3>
    <div class="table-wrap"><table class="legal-table">
      <thead><tr><th>What</th><th>Data</th><th>Why</th><th>Legal basis (GDPR art. 6)</th><th>Retention</th></tr></thead>
      <tbody>
        <tr><td>Event reply</td><td>First name, attendance, number of guests, what you bring, answers, message to organisers</td><td>Organising the event. Your first name and message are only seen by organisers; the public only sees “A neighbour”, attendance and what is brought.</td><td>Consent (6.1.a) — you choose to reply and can delete your reply.</td><td>Deleted 6 months after the event.</td></tr>
        <tr><td>Event ideas</td><td>Title, description, timing, needs, optional first name</td><td>Collecting ideas. Title and description are public; first name and needs stay private.</td><td>Consent (6.1.a)</td><td>12 months.</td></tr>
        <tr><td>Votes (ideas, polls)</td><td>Choice + anonymous technical device identifier</td><td>One vote per device.</td><td>Consent (6.1.a)</td><td>12 months.</td></tr>
        <tr><td>👍 / 👎 votes on ideas</td><td>Device type (model, system, browser) and IP address</td><td>Let organizers see who voted and spot duplicate votes. Visible to organizers only.</td><td>Legitimate interest (6.1.f): reliable votes.</td><td>IP address: 30 days. Device type: same as the vote (12 months).</td></tr>
        <tr><td>Classified ads</td><td>Title, details, chosen contact method, optional first name, photo</td><td>Neighbour-to-neighbour help (public content).</td><td>Consent (6.1.a)</td><td>Online 30 days, erased 30 days after expiry (or as soon as you remove it).</td></tr>
        <tr><td>Language swap</td><td>Nickname, languages, contact method you choose, short note</td><td>Find a conversation partner (public content).</td><td>Consent (6.1.a)</td><td>6 months, or as soon as you remove it.</td></tr>
        <tr><td>Country wall</td><td>One country + anonymous technical device identifier</td><td>Show a number per country, never who chose what.</td><td>Consent (6.1.a)</td><td>Until you choose “None”.</td></tr>
        <tr><td>Contests</td><td>Scores, guessed flavour, anonymous technical device identifier</td><td>Work out the ranking. Only averages are shown.</td><td>Consent (6.1.a)</td><td>Until an organiser deletes the contest.</td></tr>
        <tr><td>Drawings on screen</td><td>Drawing, optional nickname</td><td>Show them on the common room TV once approved.</td><td>Consent (6.1.a)</td><td>60 days at most.</td></tr>
        <tr><td>Event photos</td><td>Photo, caption</td><td>Event gallery, after approval. Metadata (including GPS location) is removed before upload.</td><td>Consent (6.1.a)</td><td>Until removed by an organiser or on request.</td></tr>
        <tr><td>Floor plan</td><td>First name and flat, noted by the site publisher</td><td>Knowing which neighbour lives on which floor. Readable by the site publisher only: not other organisers, residents or visitors.</td><td>Consent (6.1.a)</td><td>Erased when the resident moves out, or on request.</td></tr>
        ${(window.LEONE_CONFIG || {}).secretSanta === true ? `<tr><td>Secret Santa</td><td>First name, optional gift idea, secret code (stored as a hash)</td><td>Gift draw. Only the person giving you a gift sees your first name and idea; organisers see the list of first names, never who gives to whom.</td><td>Consent (6.1.a) — you can withdraw before the draw.</td><td>Erased 60 days after the draw.</td></tr>` : ""}
        <tr><td>Werewolf (cards)</td><td>First name, card received</td><td>Dealing the cards of a game. Players in the game see the names; each sees only their own card (the narrator sees them all).</td><td>Consent (6.1.a)</td><td>Erased 2 days after the game is created.</td></tr>
        <tr><td>Cinema: seat booking</td><td>First name, number of seats, what you bring to the snack bar</td><td>Knowing how many people are coming. Only organisers see first names; the public sees the number of seats taken and the snack list, without names.</td><td>Consent (6.1.a) — you can cancel your booking.</td><td>Deleted 30 days after the screening.</td></tr>
        <tr><td>Cinema: suggested films</td><td>Chosen film (TMDB details), preferred date, short note, optional first name</td><td>Scheduling requested films. The film and note are public; the first name is only seen by organisers.</td><td>Consent (6.1.a)</td><td>12 months.</td></tr>
        <tr><td>Cinema: room booking</td><td>Time slot, first name, number of people, reason</td><td>Approving private screenings. The public only sees that the slot is taken (“Private screening”).</td><td>Consent (6.1.a)</td><td>Deleted 60 days after the slot.</td></tr>
        <tr><td>Bets &amp; predictions</td><td>Chosen nickname, bets placed, anonymous technical device identifier</td><td>Running the game and leaderboard. The nickname and points are public in the leaderboard (avoid your name and apartment number).</td><td>Consent (6.1.a)</td><td>12 months after your last activity; “Leave the game” erases everything immediately.</td></tr>
        <tr><td>Notifications</td><td>Technical subscription address provided by your browser, language</td><td>Sending the event updates you asked for.</td><td>Consent (6.1.a)</td><td>Until you unsubscribe.</td></tr>
        <tr><td>Security, anti-abuse</td><td>Hash (SHA-256) of a random identifier stored on your device and of your IP address (the IP address in clear is only kept for votes on ideas, see above)</td><td>Preventing duplicates, mass posting and abuse.</td><td>Legitimate interest (6.1.f): service security.</td><td>Same as the related content.</td></tr>
        <tr><td>Organiser accounts</td><td>Email, password (stored hashed)</td><td>Access to the Organiser area.</td><td>Legitimate interest (6.1.f)</td><td>While the person is an organiser.</td></tr>
      </tbody>
    </table></div>
    <p><strong>Shared fund:</strong> payments are made directly on Revolut, which acts under its own responsibility (see its privacy policy). This site stores no bank details and no donor names: the published ledger is anonymous and backed by purchase receipts.</p>
    <p><strong>Host:</strong> like any web server, GitHub may log visitors' IP addresses for security purposes (see GitHub's privacy statement).</p>

    <h3>2.3 Storage on your device</h3>
    <p>The site uses <strong>no cookies</strong>. It keeps in your browser's local storage: a random device identifier (anti-duplicate), your chosen language, messages already read and events you replied to; the installed app also keeps a copy of the pages to work offline. These are strictly necessary for the service you request and therefore exempt from consent (Article 82 of the French Data Protection Act). You can erase them at any time by clearing the site's data in your browser. Fonts are hosted on the site itself: no request is made to Google.</p>

    <h3>2.4 Recipients</h3>
    <p>Only the site's volunteer organisers can access non-public data. Technical processors (GDPR art. 28): GitHub (hosting), Supabase (database, files, sending notifications). For notifications, your browser's push service (Google, Apple or Mozilla) delivers the message. <strong>No data is sold, used for advertising or passed on to Colonies.</strong></p>

    <h3>2.5 Transfers outside the EU</h3>
    <p>GitHub and Supabase are US companies: data may be processed in the United States. These transfers rely on the safeguards of GDPR Articles 45 and 46 (EU-US Data Privacy Framework adequacy decision and/or the European Commission's standard contractual clauses).</p>

    <h3>2.6 Security</h3>
    <p>Encrypted connection (HTTPS); database access rules limiting visitors to public content; account-protected Organiser area; re-encoded photos; rate limits.</p>

    <h3>2.7 Your rights</h3>
    <p>You have the rights of access, rectification, erasure, restriction, objection and portability (GDPR Articles 15 to 21), the right to withdraw consent at any time (without affecting what was done before), and the right to set instructions for your data after your death (Article 85 of the French Data Protection Act).</p>
    <ul>
      <li><strong>Directly on the site:</strong> edit or delete your reply on the event page, remove your ad, turn off notifications (App &amp; notifications page).</li>
      <li><strong>For anything else:</strong> write to the publisher, ${contactHTML(c, "en")}. Reply within one month at most (GDPR Article 12).</li>
      <li><strong>Complaints:</strong> you can contact the CNIL (French data protection authority) — 3 place de Fontenoy, TSA 80715, 75334 Paris Cedex 07, France — <a href="https://www.cnil.fr/en/complaints" target="_blank" rel="noopener noreferrer">www.cnil.fr</a>.</li>
    </ul>
    <p>No automated decision-making or profiling takes place. The site is meant for adult residents; children under 15 must not leave data here without a parent's consent.</p>

    <h2>3. Posting rules — this site is public</h2>
    <p>Anything posted here can be seen by anyone on the Internet. <strong>Never post:</strong></p>
    <ul>
      <li>access codes, door codes, key-box codes or Wi-Fi passwords;</li>
      <li>surnames, room or flat numbers, phone numbers or email addresses (yours or other residents');</li>
      <li>information about someone's health, religion, opinions or private life;</li>
      <li>photos of an identifiable person without their consent (image rights, French Civil Code Article 9).</li>
    </ul>
    <p>Content breaking these rules or clearly unlawful is removed as soon as it is reported. To report content or ask for a photo to be removed: ${contactHTML(c, "en")}.</p>

    <h2>4. Intellectual property</h2>
    <p>Film and series information (posters, synopses, lengths) comes from <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer">TMDB</a>. This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
    <p>If you use the 🎤 microphone, the sound is turned into text by your browser's voice service (Google, Apple, Microsoft…). LEONE never receives or stores the recording. The fridge photo is only sent to the app you choose yourself.</p>
    <p>The “Try not to laugh” game shows videos in the official YouTube, TikTok and Instagram players. When a video starts on your device, or when you paste a TikTok short link, those sites receive the same information as if you visited them (IP address, possible cookies). The links you add are erased with the room. A short “Share” link is opened by our database to find the video, then forgotten after about 2 days.</p>
    <p>Playlist: the songs added and the optional first name are public, until removed by you or an organiser. While you type, the text is sent to Apple's iTunes directory to suggest songs; links and titles are then looked up on YouTube and Spotify by our servers. Only upload files you have the right to share.</p>
    <p>Photos remain the property of their authors, who allow them to be displayed on the site and may ask for their removal at any time. The Audiowide, Space Grotesk and Space Mono fonts are used under the SIL Open Font License 1.1.</p>`;

  function render(c) {
    const root = c.$("#legalRoot");
    const fr = c.lang() === "fr" || String(c.lang()).startsWith("gcf");
    root.innerHTML = `<article class="legal" lang="${fr ? "fr" : "en"}">${fr ? FR(c) : EN(c)}</article>`;
  }

  window.LEONE_LEGAL = { render, SUPPORT, UPDATED };
})();
