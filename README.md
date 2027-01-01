# LEONE — les événements de la résidence

Site statique (HTML/CSS/JS, sans build), en 20 langues, hébergé sur GitHub Pages.
Les résidents consultent les événements, répondent et indiquent ce qu'ils ramènent.
Les organisateurs gèrent les événements depuis **Organiser**.

### 🗂️ Organiser (`#/admin`, `js/orga.js`)
Tout se modifie depuis cet espace. L'accueil montre ce qui attend, les prochains événements, l'état du hub et une recherche (« Que veux-tu modifier ? »). Les pages sont rangées en cinq rubriques : **Événements & infos**, **Résidence**, **Cinéma & hub**, **Jeux**, **Le site**. Le rangement est la liste `SECTIONS` : une ligne par page.
- **Pages du site avec des réglages** (inventaire, musique, écran TV, concours, étages, escape game, chasse au trésor) : elles s'ouvrent réglages dépliés, avec un lien « ← Organiser ».
- **Listes** (`#/admin/liste/…`) : salles, contacts, bonnes adresses, lieux, liens étudiants, démarches, ludothèque et liens du hub se modifient fiche par fiche. Rien n'est changé sur le site avant « Enregistrer ».
- **🛰️ Hub** (`#/admin/hub`) : liens utiles, état (régie, projecteur, imprimante, Internet, musique) et commandes. Les adresses sont dans le réglage `hub_links`, lisible par les organisateurs seulement : ne les écris pas dans le code, le dépôt est public. N'y mets ni code ni mot de passe.
- **🗓️ Planning** (`#/admin/planning`, `js/planning.js`) : un calendrier qui crée les vrais événements du site (table `events`, aucune table à part, rien à relancer dans Supabase).
  - Toucher un jour ouvre une fiche courte : nom, heure, lieu, ce qu'on apporte. « Créer l'événement » le met en ligne tout de suite. « Plus de réglages » ouvre l'éditeur complet avec ce qui est déjà rempli.
  - **Propositions des résidents** : on choisit l'idée, puis le jour (ou on la glisse à la souris). Si le titre est reconnu (`GUESS`), la fiche reprend le modèle qui a le même emoji. L'idée passe en « acceptée » et l'événement garde son numéro (`proposalId`) : annuler ou supprimer l'événement depuis le planning la remet dans la liste. Le bouton « Choisir une date » de la page Propositions mène au même endroit (`#/admin/planning/<id>`).
  - **Déplacer** : glisser l'événement, ou bouton « Déplacer » puis le nouveau jour. S'il y a déjà des réponses, le site demande confirmation (les inscrits ne sont pas prévenus).
  - Les séances de cinéma sont affichées ; la fiche signale un autre événement ou un film au même moment.
- **🔒 Mes liens privés** (`#/admin/prive`) : une liste propre au compte propriétaire (table `my_links`), illisible pour les autres organisateurs et absente du journal et des sauvegardes. **Relancer `supabase.sql`** pour l'activer.
- **🏢 Voisins par étage** (`#/admin/etages`, `js/etages.js`) : le plan de chaque étage (une image), les logements placés dessus et qui y habite, avec une recherche. Le plan se dessine à la main sur un quadrillage (logements, salles, couloirs, à la souris ou au doigt), ou d'après la liste des appartements (« 201:5, 203:4 »), ou se place sur une image ; un étage se copie vers les étages identiques, sans les prénoms. Propriétaire seulement (table `floor_plans`, une copie par compte), absent du journal et des sauvegardes. Ne mets ni nom, ni numéro de logement, ni plan dans le dépôt : il est public. **Relancer `supabase.sql`** pour l'activer.
- **🔧 Réglages du site** (`#/admin/reglages`) : WhatsApp, Instagram, laverie, contact et Secret Santa. Enregistrés dans le réglage `site`, ils remplacent les valeurs de départ de `js/config.js`. L'écran TV les prend à son prochain rechargement.
- **Relancer `supabase.sql`** pour activer les liens du hub.
- Restent dans le code : lexique, règles des jeux, recettes d'origine, texte des premiers pas.

```
index.html        accueil (liste des événements), page événement, espace organisateur
css/style.css     style rétro-futuriste
js/i18n.js        traductions FR / EN
js/config.js      configuration (Supabase)
js/store.js       données : Supabase, ou mode démo (localStorage)
js/app.js         rendu, formulaires, modération
tv.html           écran TV de la salle commune (carrousel d'infos) : js/tv.js, css/tv.css, js/qr.js
supabase.sql      schéma, sécurité (RLS + fonctions) et événement d'exemple
```

## 🧭 Navigation : 4 onglets

Barre du bas (téléphone) ou du haut (ordinateur), sans menu caché. Chaque page a **une seule place** (`js/hubs.js`) et un lien « ← » vers son onglet.

| Onglet | Ce qu'on y trouve |
|---|---|
| 🏠 **Accueil** | Événements, idées, et en haut : Infos, Agenda, Galerie, Sondages |
| 🍿 **Cinéma** | Programme, réservations, votes, planifier un film |
| 🎮 **Jeux** (`#/jouer`) | *Tous les jeux* : 🎲 Boîte à Jeux (jeux en ligne, sur un téléphone, Burger Quiz ↗, défis du jour, table de jeu, règles, ludothèque) · *En vrai, ensemble* : Soirée, Grandeur nature (rallye, escape game, chasse au trésor, killer) · *Se défier* : **🏆 Défis & tournois** (`#/defier`), Pronos. **Un nouveau jeu va dans la Boîte à Jeux, pas dans l'onglet.** |
| 🏡 **Résidence** (`#/vivre`) | *Au quotidien* : Laverie, Imprimante, Cuisine, Salles, Mode d'emploi, Signaler · *Entre voisins* : Annonces, Saint-Ouen & études, Pot commun · *Infos pratiques* : Bienvenue, Urgences, Où est quoi ?, Wi-Fi, Musique, Inventaire · *Réglages* : Appli, Organiser |

Les anciens liens fonctionnent toujours. La 🔍 recherche trouve aussi les pages (« linge » → Laverie). Les choix viennent des visites réelles (tableau de bord), qui comptent maintenant aussi les nouvelles rubriques.

### 🏆 Défis & tournois (`#/defier`)
Une seule page à onglets réunit ce qui était dispersé : en ce moment, défi de la semaine, tournois, matchs (Elo), concours, coupe des étages, défi de pas, quiz, classement, podium et profil. La liste des onglets est `COMPETE` dans `js/hubs.js` ; chaque rubrique garde son fichier et ses anciens liens. **Un nouveau concours ou classement s'ajoute là, pas dans l'onglet Jeux.**

### 🎁 Page Soirée : groupe et soirées clés en main (`js/soiree-kits.js`)
- **👥 Le groupe de ce soir** : prénoms écrits une fois (ou repris de la partie en cours), gardés sur le téléphone. Bouton **🐺 Loup Garou** : `https://jk-asfc.github.io/loup-garou/?joueurs=Ana,Bob&retour=leone` (prénoms encodés, 40 au plus).
- **🎁 Soirées clés en main** : 7 soirées avec étapes à cocher de la semaine d'avant au rangement, plan B, message pour le groupe et idée préremplie.

**🐺 Soirée Loup Garou programmée** : un événement dont le titre contient « Loup Garou » affiche, dans sa page et sur la page Soirée, un seul lien pour tous (`loup-garou/?soiree=ID&titre=…&heure=ISO&retour=leone`). Le jeu en déduit le code de la partie et l'ouvre à l'heure si la page de l'organisateur reste allumée. Aucun prénom dans ce lien. Format décrit dans le README de `JK-ASFC/loup-garou`.

## Cinéma (salle ciné automatisée)

- **Onglet Cinéma** (barre du bas, et bandeau « Prochaine séance » sur l'accueil) : le programme des séances, comme sur le site d'un cinéma. Pour chaque film : affiche, horaire, durée, genre, âge, plateforme, résumé et bande-annonce.
- **Organiser → Cinéma :**
  - ajouter ou modifier les séances : film, date, plateforme, lien du film, affiche, bande-annonce ;
  - régler l'avant-séance : le programme en lignes (par défaut, ou spécial pour une séance) ;
  - générer la clé de la régie ;
  - **télécommande à distance** : avant-séance, test, film, lecture/pause, accueil, volume, allumer, veille, écran d'accueil.
- **Côté résidents** (onglets de la page Cinéma, avec la base partagée) :
  - **🙋 Je viens** : places illimitées, on dit combien on sera et ce qu'on apporte à la buvette, on modifie ou on annule. L'organisateur voit la liste des prénoms. Bouton **📅 Agenda** (Google Agenda ou fichier .ics) et filtre **👶 Séances enfants** ;
  - **🍿 Mes films** : les séances où je viens, mes films vus et mes notes, mes envies, ma **🎟️ carte ciné** (un tampon par film, badges à 5, 10 et 25 films), mes chiffres et **🎁 Mon année ciné** (image à partager), plus **📊 la salle LEONE en chiffres** ;
  - **🎞️ Cycles / festivals** (Organiser → Cinéma) : un bandeau sur le programme et un badge pour qui a tout vu ; **🎲 Film surprise** dans l'onglet Votes ;
  - **📱 En direct pendant la séance** (sur la carte de la séance) : **👏 réactions** qui s'envolent sur l'écran de la salle (désactivables dans Organiser → Cinéma → Avant-séance) et **🍿 commande à la buvette** (30 min avant → fin), suivie et marquée « servie » dans **Organiser → Régie** ;
  - **🖼️ Affiche du mois** (bouton sur le programme) et **✍️ critique de la semaine** (accueil, historique, TV) ;
  - **📅 Planifier un film** : recherche TMDB, la fiche se remplit toute seule ; on choisit jour, heure et VF / VOSTFR / VO et la séance apparaît tout de suite au planning si le créneau est libre. Sans date : « ❤️ Ajouter à mes envies ». Dès 3 ❤️, le film est mis en avant avec un bouton « Le programmer » ;
  - **🗳️ Votes** : l'organisateur met 2 à 4 films en compétition ; à la fin du vote, le gagnant est programmé automatiquement au créneau prévu ;
  - **⭐ Historique & notes** : les séances passées (18 derniers mois) avec leur affiche, le nombre de places réservées et la **note moyenne**. Chacun note de 1 à 5 ⭐ (une note par appareil, modifiable), avec un petit avis et un pseudo facultatifs, pendant 30 jours après le début de la séance. Tri « Les mieux notées ».
  - Infos de séance : VF / VOSTFR / VO, version (longue, cinéma…) et message spécial (anniversaire…).
  - **🔔 Rappels** pour ceux qui viennent et ont activé les notifications : à 18 h le jour J et 1 h avant, puis **⭐ « Tu as aimé le film ? »** le lendemain (envoyés par la régie via la fonction `notify`). Annonces automatiques pour tous : **J-7**, **le jour J à 10 h** et **le programme du mois le 1er** (réglables dans Organiser → Notifications).
- **🤖 Pilote automatique** (Organiser → Cinéma) : vote du **film du mois** ouvert tout seul avec les films les plus aimés, **soirées à thème** (Halloween, Noël, Saint-Valentin, Fête de la musique), **VF ou VOSTFR** choisie 3 h avant selon les langues des spectateurs, vérification que les films sont toujours sur la plateforme (avec des films de secours). Les séances peuvent être **récurrentes** (chaque semaine / 15 jours) et une alerte prévient en cas de **conflit** avec un événement ou une autre séance.
- **Régie** : checklist d'avant-séance (ambiance comprise), **déroulé automatique** de la séance, **buvette en direct** (son à chaque commande) et **langues des spectateurs** avec le conseil VF / VOSTFR.
- **🧠 Quiz ciné** : ligne automatique de l'avant-séance (3 questions, dont l'année de sortie du film du soir). **Pronos ciné** : modèles Oscars, César, note du film et nombre de spectateurs dans Organiser → Paris & pronos. **📺 TV** : diapo cinéma (prochaines séances, mieux notés, critique de la semaine), en premier quand une séance approche.
- **Programme d'avant-séance en lignes** (Organiser → Cinéma) : on ajoute des lignes dans l'ordre de passage, **sans durée à régler** : 🎞️ bande-annonce YouTube (passe jusqu'au bout), 📝 annonce (emoji, titre, texte : 10 s), 🖼️ photo (8 s) ou vidéo MP4 (en entier) envoyée depuis le téléphone (stockage `cinema`, 50 Mo max), et des lignes ✨ automatiques (**films bientôt au cinéma**, bandes-annonces des prochaines séances, prochain événement LEONE, prochaines séances). Boutons ↑ ↓ ✕ pour l'ordre, durée totale estimée et alerte si ça dépasse. S'il reste du temps, la liste recommence (ou compte à rebours, au choix).
  - Toujours au début : **jingle LEONE** (option), titre du film, **message spécial** de la séance. Toujours à la fin : « Éteignez vos téléphones » puis « Bonne séance ».
  - **🍿 Films bientôt au cinéma** (`js/cinema-trailers.js`) : bandes-annonces des films qui sortent en salle en France dans les 5 prochains mois. **Rien à entretenir** : l'écran demande la liste à TMDB, un film en sort dès le jour de sa sortie, l'ordre change à chaque séance et le nombre s'adapte au temps libre. VOSTFR d'abord, puis VF, puis version originale. Ni horreur ni film déconseillé aux plus jeunes que l'âge de la séance, sauf séance 16 ou 18. Vidéo supprimée, interdite hors de YouTube ou qui ne démarre pas : on passe à la suivante. TMDB muet : la dernière liste gardée par l'écran sert (45 jours au plus), sinon l'avant-séance continue sans cette ligne.
  - **Programme spécial par séance** : dans la fiche d'une séance, « Programme spécial pour cette séance » part d'une copie du programme par défaut (colonne `cinema_sessions.preshow`). Les anciens réglages (bandes-annonces / pubs / ordre) sont convertis automatiquement en lignes.
- **Écran d'entrée animé** : les 3 prochaines séances défilent toutes les 20 s, la bande-annonce passe en fond (sans le son), et le QR code « 🙋 Je viens » affiche les places prises.
- **🖼️ Visuel WhatsApp** : sur chaque séance programmée (onglet Cinéma et Organiser → Cinéma), un bouton génère l'image d'annonce au style de l'écran `cinema.html` (affiche, titre, date et heure, version, infos, résumé ou épisodes, QR vers le programme), en **français ou en anglais**. On la télécharge en PNG (1080×1350) ou on la partage directement depuis le téléphone, avec un message prêt à coller.
- **`cinema.html`** : l'écran d'entrée « Prochaine séance », façon CGR ou Mégarama. Il affiche l'affiche, l'horaire, le compte à rebours, les infos du film, les séances suivantes et un QR code vers le programme.
- **`cinema.html#preshow/<id>`** : l'avant-séance sur le projecteur, qui se cale sur l'heure du film :
  1. une introduction ;
  2. les bandes-annonces des films bientôt au cinéma (automatique), des prochaines séances et celles choisies ;
  3. des pubs maison, dont le prochain événement LEONE et les prochaines séances ;
  4. « Merci d'éteindre vos téléphones » ;
  5. « Bonne séance » avec le logo LEONE, des rideaux et une fanfare.

  Avec `/test`, elle est raccourcie à 90 secondes.
- **La régie** (`tools/cinema-regie/`, voir son LISEZMOI) : un script Windows qui pilote le projecteur JMGO par ADB. Il ouvre l'avant-séance à l'heure prévue, puis lance le film dans Disney+, Netflix, Prime Video ou YouTube. Il exécute aussi la télécommande du site.
  - **Version Linux** : `tools/cinema-regie/regie_linux.py` (Python, mêmes fonctions et même `regie.config.json`). Sur la **passerelle** de la résidence (PC portable Debian, `tools/passerelle/`, voir son LISEZMOI), elle tourne en service `leone-regie` à côté du hub de l'imprimante.

Il faut relancer `supabase.sql` pour activer le cinéma.

### ✅ Contrôle la veille d'une séance (régie Linux)
Dès 24 h avant la séance, `regie_linux.py` vérifie la place libre sur la passerelle, la mémoire du projecteur, l'appli de la plateforme et le lien du film (vidéo YouTube retirée, page disparue). Si `mediaDir` est rempli dans `regie.config.json`, il cherche aussi le fichier du film dans ce dossier et vérifie qu'il est complet. Il recommence toutes les 6 h, ou toutes les heures tant qu'un point reste à régler. Résultat dans Organiser → Régie. Il n'allume jamais le projecteur : s'il dort, ses points sont notés « pas encore vérifiés ». Réglage de la place minimale : `diskMinGB` (2 par défaut). La version Windows (`regie.ps1`) n'a pas ce contrôle.

## 🍳 Cuisine

Menu **Résidence → 🍳 Cuisine** (`#/cuisine`) : l'assistant pour bien manger sans se ruiner. Tout reste sur le téléphone (aucun compte, aucune donnée envoyée).

- **🧊 Mon frigo** : on touche les ingrédients qu'on a (257 au choix, par rayon, avec recherche). Toucher un ingrédient ne referme pas la liste et ne fait pas remonter la page. Le site propose les recettes faisables tout de suite, puis celles où il manque 1 ou 2 ingrédients (et lesquels). Sel, poivre, huile, farine et sucre sont comptés d'office.
- **🍽️ Composer un repas** : le site compose un repas complet (apéro, entrée, plat, dessert, boisson : on choisit les plats voulus) selon les goûts, pour une occasion ou non. Chaque plat se relance (🔄) ou se garde (🔒), avec le coût total pour le nombre de personnes, tout ajouter aux courses et partager le menu.
- **🎲 Surprise** : une recette au hasard par catégorie (apéro, entrée, plat, dessert, boisson, petit-déj & goûter), avec temps et budget maximum.
- **📚 Recettes** : 923 recettes originales (au moins 150 par catégorie, dont plus de 230 vegan), en français et en anglais, recherche par nom ou ingrédient, filtres.
- **🎉 Fêtes** : Noël, Jour de l'an, Galette des rois, Chandeleur, Mardi gras, Saint-Valentin, Pâques, Ramadan & Aïd, Été & barbecue, Halloween, Thanksgiving, Anniversaire, Soirée ciné. La fête du moment est mise en avant.
- **🗓️ Menu de la semaine** : 3 à 7 plats variés et pas chers, à changer un par un, coût total estimé, tout ajouter aux courses d'un coup.
- **🛒 Courses** : liste par rayon, quantités cumulées, articles libres, estimation du prix, partage WhatsApp ou copie.
- **⚙️ Mes goûts** : régime (tout, végétarien, vegan), sans alcool, les 14 allergènes réglementaires, les aliments que je n'aime pas. Les recettes qui ne conviennent pas sont cachées partout.
- **Fiche recette** : portions ajustables (quantités et prix recalculés), coût total et par personne, allergènes, badges vegan / végé / sans gluten, ingrédients déjà dans le frigo, étapes à cocher, minuteurs, favoris ❤️, « J'ai cuisiné ça », partage.
- **👨‍🍳 Mode cuisine** : une étape à la fois en grand, minuteurs, écran qui reste allumé.
- Données : `js/kitchen-data.js`, `js/kitchen-more-*.js` et `js/kitchen-plus-*.js` (ingrédients avec prix indicatifs, allergènes, régime ; recettes par catégorie). Le régime et les allergènes d'une recette sont calculés à partir de ses ingrédients. Les recettes et les ingrédients sont traduits en anglais (`js/kitchen-en-*.js`, ou directement dans les fichiers `kitchen-plus-*.js`) : l'onglet s'affiche dans la langue choisie sur le site.

### 👥 Cuisine → Ensemble (`#/cuisine/ensemble`, `js/kitchen-share.js`)
- **🍲 Repas partagés de la semaine** : un nouveau type d'annonce « Je cuisine pour plusieurs » (date, bouton « Je viens manger »), listé par date.
- **🥕 Anti-gaspi** : les annonces de nourriture à donner (3 jours).
- **⏲️ Minuteurs de la cuisine commune** : « Four : lasagnes, encore 12:30 », visibles par tout le monde (1 à 240 min, 3 par appareil).
- **👩‍🍳 Recettes des résidents** : nom, emoji, catégorie, personnes, temps, ingrédients, étapes, pays d'origine, pseudo facultatif (3 par jour et par appareil ; l'auteur retire la sienne, les organisateurs tout).
- **🧮 Courses pour un événement** : choisir un événement à venir (nombre d'inscrits repris automatiquement, modifiable) et des recettes de la base : quantités recalculées, coût estimé, tout ajouter à la liste de courses.

### 🍳 Outils de cuisine en plus (`js/kitchen-tools.js`), rangés dans les onglets existants
- **🔌 Mon matériel** (⚙️ Mes goûts) : four, plaques (0, 1, 2 feux), casserole, poêle, mixeur… Les recettes impossibles sont cachées. Le matériel d'une recette est deviné dans ses étapes (expressions `RE`).
- **💶 Mes prix** (fiche recette) : prix payé et quantité par ingrédient ; tous les coûts suivent, sur ce téléphone seulement.
- **🍲 10, 20 ou 40 personnes** (fiche recette) : quantités, temps estimé seul ou à plusieurs, nombre de fournées, conseils.
- **👥 Cuisiner à plusieurs** (fiche recette) : préparation et étapes partagées entre 2 à 8 prénoms. Tout est dans le lien (`#/cuisine/recette/<id>/equipe/<personnes>/<prénoms>`), rien n'est envoyé à la base ; les coches restent sur chaque téléphone.
- **📷 Vos réalisations** (fiche recette) : photos des résidents, validées dans Organiser → Photos (table `recipe_photos`, **relancer `supabase.sql`** ; avant cela le bloc reste caché).
- **🌍 Cuisine d'un pays** (👥 Ensemble) : recettes du site et des résidents, musique, volontaires (annonce « Je cuisine » préremplie) et idée de soirée préremplie.

## 🎟️ Easter egg

Toute l'année (`js/prize.js`) : taper `RESIDENCELEONE` dans une barre de recherche du site (majuscules, espaces et accents n'ont pas d'importance) déclenche une explosion de confettis et le message « Félicitations, tu viens de remporter une place de cinéma de ton choix ! », avec la date et l'heure du gain pour la capture d'écran.

## 🎲 Boîte à Jeux

Menu **Jeux → 🎲 Boîte à Jeux** (`#/boite`) : tous les jeux d'ambiance de la résidence au même endroit.

- **Entre voisins, chacun son téléphone** : 🕵️ **L'Imposteur** (`#/imposteur`, voir ci-dessous), 🃏 **Loup Garou : cartes & voix** (`#/loup-garou`) et 🐺 l'appli **Loup Garou**.
- **Mini-jeux sur un seul téléphone** (dossier `boite/`) : Sur le front, La bombe à mots, 5 secondes chrono, Tu préfères…, Qui pourrait le plus…, La roue des défis, Dessin express, Synchro, Mots interdits, Mime express, Devinettes, Vrai ou faux, Défis rigolos, Je n'ai jamais…, Action ou vérité 18+ (5 niveaux, cartes modifiables gardées sur le téléphone, ou tout à l'oral), Débats express, Dis-le avec émotion, L'histoire à mots imposés, Le plus proche gagne, Qui suis-je ?, Le doigt du destin, Réflexes, Code secret. Recherche et filtres (Ambiance, Mots, Équipes, Rapides).
- Les mini-jeux viennent d'[AniGame](https://github.com/JK-ASFC/anigame) : mêmes règles, aux couleurs de LEONE, contenus adaptés à la résidence (`boite/contenus.js`, `boite/cartes-contenus.js`). Ils sont en français.

### ✨ Nouveaux mini-jeux et 🏓 Ligue & défis
- **Mini-jeux sur un seul téléphone** (dossier `boite/`) : ⏳ **Time's Up** (3 manches avec les mêmes cartes), 🎱 **Bingo de soirée** (l'animateur tire et annonce à voix haute, chacun coche sa grille unique), 🟩 **Mot du jour** (5 lettres, 6 essais, le même mot pour toute la résidence, résultat à partager sans le mot), 🎯 **Roue de la soirée** (tes propres choix : prénoms, corvées, gages, « on mange quoi ? »), 💬 **Qui a dit ça ?** (citations célèbres), 🔓 **Escape game : la salle ciné** (6 énigmes, 30 min, indices).
- **🏓 Ligue & défis** (`#/ligue`, `js/ligue.js`, menu Jeux) :
  - **Classements Elo** : ping-pong, baby-foot, billard, Mario Kart, FIFA, Smash, échecs, fléchettes. N'importe qui enregistre un match (pseudos), le classement se calcule tout seul (départ 1000). L'auteur peut annuler pendant 1 h, les organisateurs retirent tout.
  - **👟 Défi de pas** (`#/pas`) : chacun ajoute ses pas du jour, la résidence avance vers l'objectif de la semaine (réglage `steps_goal`, 500 000 par défaut), top 10 des pseudos.
  - **📚 Ludothèque** (`#/ludo`) : les jeux de société de la résidence (joueurs, durée, où), filtre par nombre de joueurs ; liste modifiée dans la page par un organisateur.
- Déjà disponibles ailleurs : karaoké, blind test et quiz en direct (🎉 Soirée), tournois et badges (🏆 Jeux), pronos sportifs (🎯 Paris), Undercover (🕵️ L'Imposteur).

### 📱 Jouer en ligne (`#/salon`, `js/salon.js`)

**🔳 Inviter par QR code** : `LEONE_INVITE` (`js/outils.js`) montre en grand le QR d'une partie précise. Présent dans tous les salons, L'Imposteur (`#/imposteur/CODE`), Loup Garou : cartes & voix (`#/loup-garou/CODE`), la Soirée et le quiz ; le bingo a le sien (`boite/bingo.html#carte`). Burger Quiz, l'appli Loup Garou et le buzzer affichent le leur dans leur propre écran : ne pas en ajouter un deuxième ici. Un nouveau jeu en ligne utilise `LEONE_INVITE.img(lien, nom, code)` ou `.btn(…)`.

Chacun son téléphone, un code à 4 lettres ou un QR. Un seul moteur (`js/salon.js`, fonctions `room_*` de `supabase.sql`) gère les salons ; chaque jeu s'ajoute avec `LEONE_SALON.add(...)`.

- `js/salon-party.js` : dessin téléphone (façon Gartic Phone), petit bac, deux vérités un mensonge, devine le voisin, Je n'ai jamais (378 phrases en 9 thèmes dans `js/jamais-data.js`, aussi jouable à un seul téléphone : `boite/jamais.html`), Arc-en-ciel.
- `js/salon-rire.js` : Essaye de ne pas rire. Chacun colle ses liens TikTok, Instagram ou YouTube, l'appareil de l'hôte (relié au projecteur) les affiche avec le lecteur officiel de chaque site ; un lien court impossible à lire s'ouvre dans un onglet. Page projetée : `#/salon/CODE/ecran`, envoyée au projecteur par la régie (`room_projector`) ou ouverte dans une fenêtre. Les liens courts « Partager » sont résolus par la base (`video_link`, extension `http`).
- `js/salon-duel.js` : 4 à la suite, morpion géant, échecs (règles dans `js/chess.js`), bataille navale. Jouables en direct ou un coup de temps en temps : « À toi de jouer » s'affiche dans l'onglet Jeux.
- `js/salon-role.js` : killer (plusieurs jours) et soirée enquête.

**🦸 Avengers** : `boite/avenger.html` (quiz, 12 questions et 15 héros ; `avenger.js`) et `boite/heros.html` (créer son héros : entretien guidé, fiche en image, scènes d'impro, texte à copier pour une vraie IA ; `heros.js`). FR/EN, tout reste sur le téléphone, aucune IA n'est appelée par le site. Quiz de fans, sans lien avec Marvel.

**Cartes en plus et mémoire** : `boite/plus.js` et `boite/plus-2.js` complètent les contenus de tous les mini-jeux ; `boite/verite-cartes-1.js` et `-2.js` donnent à Action ou vérité plus de 500 vérités et 500 actions sur 5 niveaux (`V|fr|en`, `A|fr|en`, `[a;b;c]` = une carte par choix). `Tel.pioche(liste, clé)` retient sur le téléphone les cartes déjà passées (`leone.boite.vus.<clé>`) : rien ne revient avant la fin de la liste. En ligne, `LEONE_SALON.fresh` fait pareil sur l'appareil de l'hôte. Dans `js/jamais-data.js`, `QS` et `MISSIONS`, n'ajouter qu'à la fin d'une liste (les parties en cours gardent des numéros).

**Sur le front** (`boite/front.js`) : plus de 3 000 mots en 18 thèmes (`boite/front-mots.js`, en plus de `contenus.js`) ; les mots déjà passés sont retenus sur le téléphone et ne reviennent qu'une fois le thème épuisé. l'inclinaison est lue par `boite/incline.js`, qui corrige le sens inversé entre iPhone et Android et mesure la position de repos avant chaque manche.

Les cartes, flottes et cibles ne sont envoyées qu'à leur joueur. En revanche la pioche d'Arc-en-ciel et la solution de l'enquête passent par l'état commun : quelqu'un qui fouille les outils du navigateur peut les lire. Un salon s'efface tout seul après 2 jours (14 pour les duels, 21 pour le killer, 45 pour les échecs).

### 🗓️ Défis, 🧮 table de jeu, 🏃 grandeur nature

- **Défis du jour** (`#/defis`, `js/defis.js`, contenus dans `js/defis-data.js`) : défi à cocher, sudoku (3 niveaux), mots croisés de la semaine, pays mystère, memory avec les photos de la galerie. Les grilles sont calculées à partir de la date, donc identiques pour tout le monde, sans serveur.
- **Table de jeu** (`#/table`, `js/table.js`) : scores de n'importe quel jeu, minuteur par tour ou pendule, choix d'un jeu selon le nombre de joueurs et le temps.
- **Grandeur nature** (`#/terrain`, `js/terrain.js`) : rallye photo (photos gardées sur le téléphone), coupe des étages (points donnés par les organisateurs, réglage `etages`), escape game à imprimer (lieux choisis par les organisateurs, réglage `escape`, lisible par tous : un tricheur pourrait lire les lieux).
- **Concours** (`#/concours`, `js/concours.js`) : chips Bret's, aliments, cuisine avec jury. Les organisateurs créent, chacun note depuis son téléphone. À l'aveugle, le site ne donne le nom des numéros qu'à la fin.
- **Langues, pays, histoire** (`#/langues`, `#/langues/pays`, `#/histoire`, `js/voisins.js`).
- **Écran TV** (`#/ecran`, `js/ecran.js`) : télécommande avec le code affiché en bas de la TV, dessins envoyés par les résidents et validés par un organisateur. Compte à rebours du Nouvel An automatique ; essai : `tv.html?minuit=20`.
- **Outils** (`js/outils.js`) : dictée 🎤 et QR code de chaque page 🔳. La photo du frigo passe par l'appli d'IA du résident (aucune clé, aucun coût).

### 📖 Règles de jeux (`#/regles`, `js/regles.js`) : relié à AniGame
- **🎲 Jeux de société** (299 règles à ce jour) et **🎉 Jeux de groupe** (ceux d'AniGame qui conviennent à des adultes ; ni chants, ni contes, ni outils d'animation). Recherche, famille, nombre de joueurs, durée, « Au hasard », lien vers la règle officielle, partage.
- **Rien n'est recopié** : les fiches sont lues dans [AniGame](https://jk-asfc.github.io/anigame/) (`anigameUrl` dans `js/config.js`, fichiers `data/dist/`). Une règle ajoutée ou corrigée là-bas apparaît ici. Une fiche déjà ouverte reste lisible hors ligne ; si AniGame ne répond pas, un bouton y renvoie.
- **Lien avec la ludothèque** : un organisateur connecté touche « ➕ On l'a à la résidence » sur une règle ; le jeu porte alors « 📍 À la résidence » et la ludothèque affiche un bouton « 📖 Règle ».
- La 🔍 recherche du site trouve les règles (« belote »). **🔴 Le buzzer** de la Boîte à Jeux s'ouvre dans AniGame (il utilise sa base).

### 🕵️ L'Imposteur

Tout le monde reçoit le même mot secret… sauf l'imposteur. Chacun donne un indice, on débat, on vote.

- **Chacun son téléphone** : l'hôte crée une partie (code de 4 lettres, lien `#/imposteur/CODE`), les autres la rejoignent. Le **serveur tire le mot** : même l'hôte ne le connaît pas, et chaque téléphone ne reçoit que le sien.
- **Un seul téléphone** : on se passe le téléphone pour découvrir son mot, puis on joue autour de la table (aussi sans la base).
- **Variantes** :
  - 🕵️ **Classique** : l'imposteur n'a pas de mot (option : il connaît le thème) ;
  - 🎭 **Undercover** : il a un mot proche (« Chat » / « Lion ») et ne sait pas qu'il est l'imposteur ;
  - 👻 **Undercover + Mr White** : en plus, Mr White n'a aucun mot ;
  - ❓ **Questions** : chacun répond à une question, l'imposteur en a reçu une autre ;
  - 🌀 **Chaos** (option) : nombre d'imposteurs secret, peut-être zéro (vote « Il n'y a pas d'imposteur »).
- Réglages : 1 à 4 imposteurs, 0 à 2 Mr White, thème (20 thèmes, plus de 1 000 paires en français et en anglais, 98 questions), indices **écrits** sur les téléphones (dévoilés quand tout le monde a répondu) ou **à voix haute** (ordre de parole qui tourne), chrono du débat, rôle dévoilé ou non à l'élimination.
- Déroulé : indices → vote sur les téléphones (égalité = personne) → élimination → l'imposteur classique ou Mr White démasqué peut **deviner le mot** pour gagner quand même → tour suivant jusqu'à la victoire d'un camp.
- **Points** cumulés d'une manche à l'autre : civils gagnants +2, imposteurs gagnants +3, bonne devinette +2.
- **Mots rigolos** : « Au hasard » tire environ 2 fois sur 3 dans les thèmes drôles (💩 Corps, 🙈 Moments gênants, 🥳 Soirée, 🤪 N'importe quoi ; `fun` dans `js/imposter-words.js`).
- **-18** : la case « Glisser un truc coquin de temps en temps », décochée au départ, ajoute environ 1 mot (ou 1 question) coquin sur 5. Le thème 🔞 Coquin peut aussi être choisi. Sans cela, aucun mot -18 ne sort.
- Banque de mots : `js/imposter-words.js`. Sur un seul téléphone, les mots déjà sortis sont retenus et ne reviennent qu'une fois le thème épuisé. Après l'avoir modifiée, lancer `node tools/imposter-sql.js` pour la recopier dans `supabase.sql` (table `imp_words`), puis relancer `supabase.sql`.
- Parties effacées au bout de 2 jours. Nécessite d'avoir relancé `supabase.sql` (tables `imp_*`).

## Loup Garou : cartes & voix

Dans **Jeux → Boîte à Jeux → Loup Garou : cartes & voix** (`#/loup-garou`), chacun tire sa carte, puis la partie se joue sans rien toucher.

**Distribution des cartes :**
- **Chacun son téléphone** :
  1. L'hôte crée une partie et obtient un code de 4 lettres.
  2. Les joueurs entrent ce code sur leur téléphone.
  3. L'hôte choisit les cartes (une composition est proposée selon le nombre de joueurs) et les distribue.
  4. Chacun touche sa carte pour la voir, puis la cache.
- **Un seul téléphone** : on saisit les prénoms et on se passe le téléphone. Ce mode marche aussi sans la base.

**Qui mène la partie :**
- **Sans narrateur** : la voix du téléphone, posé au centre, annonce la nuit (Cupidon, Voyante, Loups-garous, Sorcière), le lever du jour, le débat chronométré et le vote. Les actions se font autour de la table, d'un geste (épaule touchée, main levée).
- **Avec narrateur** : l'hôte ne reçoit pas de carte. Il voit la carte de chacun et dispose de l'aide-mémoire, avec la même voix s'il le souhaite.

Les rôles disponibles sont Loup-garou, Voyante, Sorcière, Chasseur, Cupidon, Petite fille et Villageois. Les textes et la voix sont en français, et en anglais pour les autres langues. Les parties sont effacées au bout de 2 jours. Il faut relancer `supabase.sql` pour le mode « chacun son téléphone ».

## Cinéma : tout le monde programme (planning façon CGR)

- **🎟️ Programmer / proposer** : chaque résident cherche un film ou une série (fiche TMDB), choisit le jour, l'heure et la version **VF / VOSTFR / VO**, et la séance apparaît tout de suite au planning si la salle est libre (ni séance, avant-séance comprise, ni réservation privée acceptée). Sinon : « créneau pas libre ». Il peut aussi seulement 💡 proposer le film.
- **⚽ Matchs de foot** (📅 Planifier → ⚽ Match de foot) : on cherche les deux équipes, leur logo est récupéré automatiquement sur [TheSportsDB](https://www.thesportsdb.com) (gratuit, sans compte ; si une équipe n'est pas trouvée, un écusson avec les initiales est créé). On choisit la compétition, la chaîne, le jour et l'heure du coup d'envoi : le match apparaît au planning, sur l'écran de la salle et sur la TV avec une affiche « Équipe VS Équipe ». Mêmes garde-fous qu'un film. L'organisateur peut aussi créer ou corriger un match dans Organiser (type « Match »).
- Garde-fous : 3 séances à venir maximum par appareil, 8 par jour depuis une même connexion. L'auteur (empreinte de l'appareil) est gardé à part dans `cinema_session_owners` (lisible par l'organisateur seulement) ; il peut annuler sa séance. Le prénom / pseudo saisi est affiché (« 👤 Programmé par … »).
- **🎬 Programme** : vue **📅 Planning** façon CGR (bandeau de jours → films du jour → horaires avec la version et les places restantes ; un horaire ouvre le détail et la réservation) ou vue **🎞️ Affiches**. L'organisateur garde la main dans Organiser (modifier, annuler, supprimer).
- Nécessite d'avoir relancé `supabase.sql` (fonctions `cinema_program`, `cinema_unprogram`, `cinema_my_programs`).

## Paris & pronos (MPP version Loups-Garous + paris LEONE)

Menu **Jeux → 🎯 Paris & pronos** (`#/paris`). Façon « Mon Petit Prono » : chacun rejoint la partie avec un **pseudo** (pas de compte), pronostique pendant la Watch Party et grimpe au classement. Points fictifs uniquement.

- **Quatre onglets** : 🎯 *Pronostics* (ouverts, bloqués, à venir, derniers résultats), 🎭 *Personnages* (chaque candidat : en jeu / éliminé, rôles et événements révélés, ce que pense le groupe, mes pronostics sur lui), 🏆 *Classement* (général ou par épisode, mis à jour en direct), 👤 *Mon profil* (points, rang, réussite, bonus, série en cours / meilleure série, points par épisode, historique).
- **Trois familles** : 🎭 rôles (Loup-Garou, Voyante, Sorcière, rôle spécial), ⚡ événements (éliminé au vote, dévoré, sauvé, découvre une identité), 🏆 issue du jeu (camp gagnant, gagnant, dernier survivant).
- **Barème** : Loup-Garou +10 · rôle spécial +15 · prochain éliminé +10 · événement précis +5 · camp gagnant +20 · gagnant individuel +30 (modifiable pari par pari).
- **Bonus** : 💎 *audace* +50 % si 25 % des joueurs ou moins ont trouvé (4 joueurs minimum) ; 🔥 *série* +5 à chaque 3ᵉ bonne réponse d'affilée. ⏩ *anticipation* (catégorie rôles) : +5 par épisode commencé entre le pronostic et la révélation (10 épisodes max) — ex. Loup révélé à l'épisode 4 : trouvé à l'ép. 1 = 30 pts, ép. 4 = 15.
- **Onglet Pronostics** : trois sections repliables (mémorisées sur l'appareil) — 📜 passés & résolus (points gagnés par réponse), 🔥 en cours (par catégorie + 🃏 fiches personnages), 🏆 saison. Pronostics secrets jusqu'au blocage, puis 📊 baromètre (répartition en %).
- **Catégories libres** (emoji + nom) et listes de **rôles** / **destins** : Organiser → 🏷️ Catégories & listes.
- **Candidats avec photo et métier** (Organiser → 🐺 Candidats) : 📷 envoyer une photo (recadrée, compressée, bucket public `bets`), 🔗 coller l'adresse d'une image, 🚫 la retirer ; bouton « 📥 Casting saison 3 » qui pré-remplit les 12 joueurs connus (prénom + métier), à vérifier et compléter. Photos visibles sur les fiches et dans les réponses des pronostics.
- **Fiches pronos** : « 🎭 X : quel rôle ? » et « 🪦 X : quel destin ? » pour chaque candidat en jeu, ouvertes jusqu'à la révélation.
- **🎭 Révéler / 🪦 Éliminer** (volet Soirée ou télécommande) : tranche les pronostics liés (« Qui est Loup ? » de tous les épisodes, fiches, « éliminé au vote / dévoré » de l'épisode choisi), bloque ceux encore ouverts, distribue les points. Un éliminé n'est plus proposé dans les nouveaux pronostics, un rôle révélé non plus dans les « Qui est <ce rôle> ? ».
- **Organiser → 🎮 Jeux → 🎯 Paris & pronos**, quatre volets : 🎬 **Soirée** (à révéler, ouvertes par épisode, à venir, personnages, classement), 👥 **Personnages** (candidats, photos, sauvegarde, fiches), 📝 **Questions** (nouveau prono, préparer un épisode, recherche et filtres, ordre), ⚙️ **Réglages** (partie privée, trophées, coup de pouce, catégories, sauvegarde, remise à zéro). « 🔧 Personnages à mettre à jour » apparaît quand une réponse validée n'est pas encore sur la fiche du personnage.
- **📱 Télécommande de soirée** (volet Soirée) : une question à la fois, ▶️ ouvrir → 🔒 **bloquer** dès la révélation à l'écran (définitif) → toucher la bonne réponse → ✅ révéler → question suivante. Les points et le classement se calculent tout seuls. Elle choisit aussi ce que montre le projecteur. Une fermeture automatique à une date reste possible.
- **📽️ Au projecteur** (`cinema.html#paris/<ligue>/<écran>`, ouvert par la régie, compte administrateur) : l'épisode se met en pause, et « 🎬 Revenir à l'épisode » rouvre l'appli là où elle en était. Pendant ce temps, la régie ne lance ni relance, ni entracte, ni veille. Demande une régie Linux à jour (`leone mettre-a-jour`) : sans cela, le retour montre l'écran « Prochaine séance ». Écrans : 🏆 classement, 🐺 **mur des personnages** (en jeu, éliminés, rôles connus), ☕ **entracte** (points de la soirée, plus belle remontée : fonction `bets_tonight`, 10 dernières heures), 🏅 trophées. Les mêmes écrans existent sur la TV (`tv.html`) par Organiser → Quiz → Mode soirée. Affichage partagé : `js/bets-screen.js`.
- **🎯 Dans l'avant-séance** : une séance dont le titre correspond à une ligue (« Loups garous », ou le nom d'une ligue ajoutée) montre toute seule le **QR code des pronos** et le mur des personnages ; à l'entracte entre deux parties, le classement d'abord. La ligne « Pronos de la soirée » du programme choisit à quel moment.
- **⏰ Rappel une heure avant** (`bets_remind`, Organiser → Notifications) : seulement aux joueurs abonnés qui ont encore des paris ouverts à faire. Demande `supabase.sql` **et** la fonction `notify` à jour.
- **🤝 Coup de pouce** (`bets_welcome`) : un joueur arrivé en cours de saison reçoit la moitié des points gagnés en moyenne sur les questions fermées avant son premier prono. Classement général de la ligue seulement, réglable par ligue.
- **🏅 Trophées de fin de saison** (`bets_trophies`) : meilleur flair, plus gros pari, pire intuition, anticipation, plus longue série. Vus par l'organisateur seul jusqu'à « Dévoiler les trophées ».
- **📅 Préparer un épisode** (crée d'un coup les pronostics avec les candidats encore en jeu) et **🏆 Pronostics de saison** (camp, gagnant, dernier survivant).
- **🔒 Partie privée** : un code (ex. `LOUP42`) dans Organiser ; seuls ceux qui ont le code ou le lien d'invitation `#/paris/rejoindre/LOUP42` voient et rejoignent la partie. Code vide = ouvert à tous les résidents.
- Vie privée : seul le pseudo est public ; « Quitter le jeu » efface le joueur et ses pronostics ; effacement auto après 12 mois d'inactivité.
- **Maître du jeu** : un compte qui accède à Organiser **uniquement** pour les Paris & pronos (ligues Loup Garou et LEONE) — ni événements, ni cinéma, ni pot commun. Création : **Organiser → 👥 Équipe** (voir ci-dessous).
- **👥 Équipe** (Organiser, visible par le **propriétaire** seulement) : crée un compte avec un **identifiant** (ex. `julie.admin`, ou un email) et un **mot de passe** (bouton 🎲 pour en générer un), rôle **🛡️ Admin délégué** (tout Organiser sauf Équipe) ou **🎮 Maître du jeu**. La personne se connecte dans Organiser avec cet identifiant. Changer le mot de passe, changer de rôle ou retirer l'accès en un clic. Les comptes déjà présents dans `admins` avant cette mise à jour sont propriétaires.
- Nécessite d'avoir relancé `supabase.sql` (tables `bet_players`, `bets`, `bet_picks`, `bet_config`, `game_masters`).

## Secret Santa

> **Coupé pour l'instant** : `secretSanta: false` dans `js/config.js` cache la tuile, le bandeau d'accueil, la page et l'onglet Organiser. Mettre `true` pour la prochaine édition.

L'onglet **Jeux → Secret Santa** (et un bandeau sur l'accueil en novembre et décembre) fonctionne en 4 temps :
1. Les résidents **s'inscrivent** avec leur prénom et, s'ils veulent, une idée de cadeau. Un **code secret** leur est donné pour retrouver leur résultat depuis un autre téléphone.
2. L'organisateur lance le tirage dans **Organiser → Secret Santa**. Il faut au moins 3 participants.
3. Le tirage forme **un seul grand cercle** au hasard : personne ne se tire soi-même.
4. Chacun voit, sur la page Secret Santa, **la personne à qui il offre un cadeau**, avec son idée de cadeau et le **budget maximum de 15 €**. Le nom est caché derrière « Toucher pour découvrir ».

**Ce que voit chacun :**
- Personne, **même pas l'organisateur**, ne voit les autres paires. L'organisateur peut donc participer lui aussi.
- L'organisateur ne voit que la liste des prénoms inscrits.

**Actions possibles :**
- Organisateur : annuler le tirage (les inscriptions rouvrent), retirer un inscrit avant le tirage, tout effacer pour une nouvelle édition.
- Participants : se désinscrire avant le tirage, modifier leur idée de cadeau à tout moment.

Les données sont effacées 60 jours après le tirage. Il faut relancer `supabase.sql` pour activer cette fonction.

## Thème de Noël

> **Coupé pour l'instant** : `christmas: "off"` dans `js/config.js`. Mettre `"auto"` pour le retrouver du 1er au 26 décembre.

Du **1er au 26 décembre inclus** (heure de Paris), le site et l'écran TV passent en thème de Noël :
- neige animée en fond ;
- sapins lumineux de part et d'autre du soleil (un seul sapin sur téléphone, à côté du titre) ;
- guirlande clignotante sous la barre du haut ;
- bonnet sur le logo et sol « glacé ».

Le 27 décembre, tout disparaît tout seul, y compris sur la TV allumée en continu. La neige ne bloque aucun clic.

- Avec le réglage « réduire les animations » du téléphone, tout reste immobile.
- Dans `js/config.js`, `christmas` vaut `"auto"` (du 1er au 26 décembre), `"on"` ou `"off"`.
- Pour un aperçu à n'importe quelle date, ajouter `?noel=1` à l'adresse (`?noel=0` pour couper), par exemple `tv.html?noel=1`.

## Langues

20 langues : français, anglais, espagnol, portugais, italien, allemand, polonais, russe, ukrainien,
turc, arabe (de droite à gauche), hindi, vietnamien, malais, chinois, japonais, coréen, lingala,
créole guadeloupéen et créole martiniquais.

- **Bascule automatique** selon la langue de l'appareil (sinon anglais) ; choix manuel avec le menu 🌐,
  mémorisé sur l'appareil.
- Les textes vus par les résidents sont traduits dans chaque langue (`js/lang/<code>.js`, chargé à la
  demande). L'espace organisateur reste en français / anglais.
- Le contenu écrit par les organisateurs (événements, messages…) s'affiche en anglais (si la version
  anglaise est remplie) pour toutes les langues autres que le français.
- Ajouter ou corriger une langue : modifier `js/lang/<code>.js`, puis vérifier avec
  `node tools/check-i18n.js` (textes manquants, variables `{n}` / `{x}` cassées).
- ⚠ Lingala et créoles : traductions à faire relire par une personne dont c'est la langue.

## Mise en ligne (GitHub Pages)

1. Fusionner sur `main`.
2. **Settings → Pages → Deploy from a branch** → `main` / `(root)`.
3. Site publié sur `https://<utilisateur>.github.io/portfolio/`.

Sans Supabase, le site tourne en **mode démo** : chaque navigateur a ses propres données.

## Réseaux (`js/config.js`)

- `whatsappUrl` : le lien d'invitation du groupe WhatsApp. Il ajoute un bouton sur l'accueil et un lien en bas de page.
- `instagramGroupUrl` : le lien d'invitation du groupe Instagram. Pour l'obtenir dans Instagram : discussion de groupe → nom du groupe → **Inviter via un lien** → copier. On peut aussi mettre le lien d'un canal ou d'un compte. Le bouton reste masqué tant que ce champ est vide.
- `creatorInstagram` : le pseudo affiché en bas de page dans « Site créé par @… ».
- `publisherName`, `contactEmail` : l'éditeur et l'adresse de contact affichés sur la page « Confidentialité & mentions légales ».

## Base partagée et sécurisée (Supabase, gratuit)

1. Créer un projet sur <https://supabase.com>.
2. **SQL Editor** → coller `supabase.sql` → **Run** (réexécutable sans risque).
3. **Authentication → Providers → Email** : désactiver *Allow new users to sign up*.
4. **Authentication → Users → Add user** : créer le compte de chaque organisateur (email + mot de passe).
5. Donner les droits organisateur (SQL Editor) :
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'organisateur@exemple.fr'
   on conflict do nothing;
   ```
6. **Project Settings → API** : copier `Project URL` et la clé `anon public` dans `js/config.js`, puis commit.

## Propositions d'événements

Sur la **page d'accueil**, sous les événements, la section **« Idées des résidents »** liste les idées
en attente ou acceptées (titre, extrait, statut — jamais le prénom ni les besoins). Le bouton
**« Proposer une idée »** ouvre le formulaire sur place (titre, détails, quand, ce qu'il faudrait,
prénom facultatif). L'ancien lien `#/propose` mène à l'accueil, formulaire ouvert. Les organisateurs gèrent les
propositions dans Organiser → Propositions : refuser (l'idée disparaît de la liste publique),
supprimer, ou **Créer l'événement** (éditeur pré-rempli). Limite : 3 propositions / 24 h par appareil, 10 / heure par connexion.

**Votes 👍 / 👎** : chaque idée affiche ses « j'aime » et « je n'aime pas ». Un vote par appareil et par
idée (vérifié par la base, comme les réponses) ; recliquer retire le vote, on peut changer d'avis.
Les idées les plus appréciées remontent en tête de liste (les idées acceptées restent en premier).
Le détail de qui a voté quoi n'est jamais public ; les organisateurs voient les totaux dans
Organiser → Propositions. Limite : 120 votes / 10 min par connexion.

**💬 Réponse des organisateurs** : dans Organiser → Propositions, chaque idée a un champ « Réponse publique ». La réponse s'affiche sous l'idée, sur l'accueil, pour tout le monde.

## Pot commun

Le site **n'encaisse aucun argent** et ne stocke aucune donnée bancaire. Il :
- renvoie vers une page de paiement externe (HelloAsso, Lydia, Leetchi…) réglée dans
  Organiser → Pot commun (lien `https://` uniquement, vérifié aussi par la base) ;
- affiche un **solde**, un **objectif** et des **comptes transparents** (entrées et dépenses saisies
  par les organisateurs, sans nom de donateur) ;
- indique sur la page d'un événement ce qui a été **pris en charge par le pot**.

Le lien par défaut est le Revolut de l'organisateur (`potUrl` dans `js/config.js`). La page précise
que **les virements arrivent sur un compte personnel** et affiche l'engagement de l'organisateur à
n'utiliser l'argent que pour les événements ; le visiteur doit cocher une case avant d'ouvrir le lien.

### Tickets de caisse

Chaque dépense peut recevoir la **photo de son ticket** (Organiser → Pot commun, à l'ajout ou après coup).
Les tickets sont publiés dans la section « Tickets de caisse » du pot et sur la page de l'événement ;
les dépenses sans ticket sont signalées « ticket manquant ».
- Photos ré-encodées en JPEG avant l'envoi : **métadonnées supprimées** (position GPS, appareil…).
- Stockage Supabase `receipts` : lecture publique, envoi/suppression réservés aux organisateurs,
  3 Mo max, JPEG uniquement. Pense à masquer nom et numéro de carte avant de photographier.

## Inventaire

Onglet **Résidence → Inventaire** : les objets présents dans les espaces communs, rangés par espace
(🧊 Frigo, 🗄️ Tiroir, 🍽️ Lave-vaisselle au départ). Tout le monde consulte et peut rechercher un objet ;
un organisateur connecté modifie directement sur la page : quantités avec − / +, ajout et retrait
d'objets, ajout et suppression d'espaces. Un objet à 0 apparaît « épuisé ».

## Infos (messages aux résidents)

Les organisateurs publient des messages depuis **Organiser → Infos** :
- **Permanent** : visible dans l'onglet Infos et en bandeau sur l'accueil ;
- **Pop-up** : s'ouvre à l'arrivée sur le site, une seule fois par appareil (bouton « J'ai compris »).

Chaque message peut être marqué important, traduit en anglais, programmé (date de début) et
limité dans le temps (date de fin). Le public ne voit que les messages en cours.

## Mode d'emploi

Onglet **Résidence → Mode d'emploi** : les consignes pratiques de la résidence, sous forme d'articles.
Premier article : **« Chauffage au sol : le thermostat »** (réglage, positions de la molette, lecture de
l'écran, règle des 19 °C, délai de 48 h), avec deux schémas sans texte (`img/guide/`).

Les organisateurs gèrent les articles dans **Organiser → Mode d'emploi** : créer, modifier, monter /
descendre, masquer / publier, supprimer. Chaque article a un titre et un texte (FR + EN facultatif)
et jusqu'à 12 **photos avec légende**, envoyées depuis le téléphone (ré-encodées, métadonnées GPS
supprimées, stockage Supabase `guide`). Mise en forme simple : `## intertitre`, `- liste`,
`1. étape`, `**gras**`, `> encadré`, `[photo 1]` pour placer une photo ; bouton **Aperçu**.
Le texte est échappé avant mise en forme (pas d'injection de code possible).
Les langues autres que le français affichent la version anglaise de l'article.

## Rappels avant un événement

Sur chaque événement à venir : **Ajouter à mon agenda**, avec deux options.
- **Google Agenda** : un lien direct.
- **iPhone / Outlook** : un fichier `.ics` à l'heure de Paris, avec un rappel automatique 2 h avant.

Les organisateurs peuvent aussi envoyer une **notification** de rappel (voir plus bas).

## Galerie photos

Onglet **Galerie** : toutes les photos, classées par événement, avec un filtre par événement. Le formulaire « Ajouter des photos » permet de choisir l'**événement de rattachement**. Un résident ne peut choisir qu'un événement déjà commencé, et ses photos attendent une validation. Un organisateur connecté sur le même appareil peut choisir n'importe quel événement, et ses photos sont publiées tout de suite.

Une fois l'événement commencé, chacun peut ajouter ses photos sur la page de l'événement.
- Les photos sont ré-encodées en JPEG sur le téléphone, ce qui supprime les métadonnées GPS. Taille maximale : 3 Mo.
- Elles restent invisibles tant qu'un organisateur ne les a pas validées dans **Organiser → Photos**.
- L'organisateur peut aussi ajouter ses propres photos dans **Organiser → Photos → Ajouter des photos** : il choisit l'événement, et ses photos sont publiées tout de suite, même avant le début de l'événement.

## Petites annonces

Onglet **Annonces** : Je prête, Je donne, Je cherche, Un coup de main.
- Une annonce a un titre, des détails, un moyen de contact (l'avertissement « pas de téléphone ni d'appartement » est affiché), un prénom facultatif et une photo.
- Elle expire au bout de 30 jours.
- **🔁 Prêt d'objets suivi** : sur une annonce « Je prête », l'auteur clique « 📤 Je l'ai prêté » (prénom ou pseudo de l'emprunteur), puis « ✅ C'est rendu ». Tout le monde voit « ✅ Disponible » ou « 📤 Prêté à… ».
- **🚗 Trajet / courses groupées** : date et heure facultatives, bouton **🙋 Je viens** (un par appareil) avec le nombre de participants. L'annonce disparaît le lendemain du trajet.
- **📦 Colis gardé** : prévenir qu'on a récupéré un colis pour un voisin (prénom ou pseudo écrit dessus, jamais l'appartement). L'annonce dure 7 jours.
- **🙌 Je peux aider en…** (talents, 6 mois, bouton ✋ « Ça m'intéresse »), **💛 Merci !** (mur des remerciements, bouton ❤️), **🥕 Anti-gaspi** (nourriture à donner, 3 jours, « Je prends »), **📚 Révisions** et **🎟️ Sorties** (date et heure, « Je viens »), **💸 Bons plans** (2 mois, 👍 « Utile »). Talents, révisions, sorties et bons plans acceptent un **lien** facultatif (https).
- Lien direct vers un type : `#/ads/talent`, `#/ads/thanks`, `#/ads/food`, `#/ads/study`, `#/ads/outing`, `#/ads/deal`, `#/ads/ride`…
- L'auteur peut la retirer depuis son appareil. L'organisateur peut retirer n'importe quelle annonce (**Organiser → Annonces**).

## 🏡 Vivre ensemble

Onglet **🏡 Résidence** (`#/vivre`) : des tuiles vers tout ce qui facilite la vie à la résidence (`js/vivre.js`).

- **🧺 Laverie** (`#/laverie`, aussi dans le menu) : bouton vers la résidence dans l'appli **WASHiN** (lien `laundryUrl` dans `js/config.js`), numéros des machines, mode d'emploi, et **minuteur « Ma lessive »** (30 à 120 min) : il continue si on change de page ou recharge, et prévient par vibration, message et notification.
- **👋 Bienvenue** (`#/bienvenue`) : le livret des nouveaux arrivants, 10 étapes à cocher (WhatsApp, appli, notifications, mode d'emploi, laverie, imprimante, salles, urgences, première soirée, talents). La progression reste sur le téléphone.
- **🗺️ Où est quoi ?** (`#/plan`) et **🆘 Urgences** (`#/urgences`) : numéros d'urgence français (112, 15, 18, 17, 114, 3114, 3919, 115, centre antipoison) à toucher pour appeler, bons réflexes (incendie, fuite d'eau, coupure, ascenseur, malaise, porte claquée) et lien vers le support Colonies. Les lieux de la résidence et ses contacts se modifient **directement dans la page** par un organisateur connecté (une ligne par élément : `emoji | nom | détail FR | détail EN`) ; jamais de numéro d'appartement.
- Raccourcis vers les annonces d'entraide : talents, mercis, trajets & courses, anti-gaspi, révisions, sorties, bons plans.

- **🚪 Salles occupées** (`#/vivre/salles`) : on signale qu'on utilise la salle commune, la salle ciné, la cuisine ou la salle d'étude (30 min à 6 h, pseudo et motif facultatifs) ; visible aussi sur la TV.
- **📶 Wi-Fi & Internet** (`#/vivre/wifi`) : la passerelle vérifie toutes les 5 minutes la box, l'accès à Internet, les DNS, le temps de réponse et le signal Wi-Fi.
- **🎶 Playlist** (`playlist.html`, `js/playlist.js`, lien depuis Résidence → Musique et Organiser) : page publique, sans compte, à partager sur WhatsApp (aperçu : `img/playlist-partage.jpg`). Deux listes : musique pour la soirée et karaoké.
  - Un titre (propositions de l'annuaire iTunes), un lien YouTube, un lien Spotify (titre et artiste lus par la base) ou un fichier audio (15 Mo, stockage `playlist`). Limites : 30 morceaux par appareil et par liste, 500 par liste, 150 fichiers.
  - Un titre sans lien est retrouvé sur YouTube par la régie Linux (`tools/cinema-regie/playlist_hub.py`, avec `yt-dlp`). Sans elle, il reste « recherche en cours » ; les liens YouTube et les fichiers marchent toujours.
  - Organisateur connecté : durée totale, retirer, « passer ensuite », changer la vidéo, fermer les ajouts, pause, suivant, lancer sur le projecteur.
  - Playlist préparée « Nouvel An » (`tools/playlist/nouvel-an.json`, chargée dans la base avec `device_hash = 'nouvel-an'`) : morceaux étiquetés « Ambiance tranquille », « enjaillée », « danse » ou « bonus », joués dans cet ordre ; un organisateur saute à une ambiance avec un bouton. Les ajouts des invités passent en priorité.
  - Grand écran : `playlist-ecran.html#clé` (la clé change à chaque lancement). Une personne après l'autre ; vidéo illisible : autre version, puis morceau suivant ; liste finie : elle recommence. Pendant la soirée, les morceaux s'enchaînent en fondu de 4 s, dans le style du « Boom Player » de JK (`T.fade` dans `js/playlist-ecran.js`) ; si l'appareil ne sait pas lire deux vidéos à la fois, l'écran le voit et revient à l'enchaînement simple. Pas de fondu au karaoké. Pas de mise en veille tant qu'il tourne (`playlist_on`).
  - **Relancer la partie « 🎶 PLAYLIST » de `supabase.sql`** pour l'activer. Essais : `python3 tools/cinema-regie/test_playlist.py`.
- **🎵 Musique de la salle commune** (`#/vivre/musique`) : ce que joue la passerelle (dossier `/var/lib/leone/musique`, lecteur mpv) ; lecture, pause, morceau suivant/précédent, volume, aléatoire pour les organisateurs connectés.

Il faut relancer `supabase.sql` (nouveaux types d'annonces, lien, réglages `places`, `contacts` et `hunt`, discussion des événements, playlist, ligue et défi de pas, réglages `ludo` et `steps_goal`, recettes des résidents, minuteurs de cuisine, passerelle : réseau, encre, salles, musique, sauvegarde, réglage `ville`).

## 🏙️ Saint-Ouen & études

Menu **Résidence → 🏙️ Saint-Ouen & études** (`#/ville`, `js/ville.js`) :
- **📚 Sessions de révision**, **🎟️ Sorties** et **💸 Bons plans** des résidents (annonces de type révisions, sortie, bon plan), avec un bouton pour en proposer.
- **📍 À voir à Saint-Ouen** (Puces, Grand Parc des Docks, château, médiathèques, Stade de France, métro 14 / 13 / RER C) et **🎓 liens utiles pour les étudiants** (Mes services étudiant, Crous, Navigo étudiant, musées, 1 jeune 1 solution).
- Ces deux listes se modifient **dans la page** par un organisateur connecté (réglage `ville` ; une ligne = `emoji | nom | détail | lien https`).
- **📍 Bonnes adresses étudiantes** (`js/quartier.js`) : prix, source et **date de contrôle** pour chaque adresse, carte sur demande (fond IGN, chargé seulement après un appui). Au-delà d'un an, la fiche affiche « Prix à confirmer ». Troisième rubrique du même réglage : `emoji | nom | adresse | prix | contrôlé le AAAA-MM-JJ | lien source | latitude, longitude`.
- **🚶 Balades à faire ensemble** : point de rendez-vous, étapes, itinéraire à pied ; « Proposer une date » prépare une annonce Sortie avec « Je viens ».

**📑 Démarches en France** (`js/demarches.js`, sous les premiers pas de `#/bienvenue`) : visa et titre de séjour, assurance maladie, logement, Caf, banque, travail, soutien psychologique, filtrés par situation. Chaque fiche cite la page officielle, sa date et le jour du contrôle (`SEEN`) : **à relire à chaque rentrée**, les montants changent.

**📖 Lexique** (`js/lexique.js`, `#/langues/lexique`) : une quarantaine de mots en français et dans les 19 autres langues, avec écoute en français. Traductions **à faire relire** par des personnes dont c'est la langue ; marche sans la base partagée.

## 🔍 Recherche globale

La loupe en haut de chaque page (`#/search`) cherche en même temps dans les événements, les séances ciné, les pronos (Loup Garou et LEONE), les infos, les petites annonces, les sondages, le mode d'emploi et l'inventaire. La recherche ignore les accents et les majuscules. Chaque résultat ouvre la bonne page.

## Un problème dans le logement → support Colonies

Le site **n'est pas affilié à Colonies** et ne transmet rien. L'onglet **Résidence → Signaler un problème** renvoie donc vers le support officiel :
- la messagerie de l'espace locataire ;
- support@livecolonies.com ;
- https://support.livecolonies.com/fr/

Le rappel « urgence = 112 » reste affiché. L'ancien formulaire est désactivé côté base. Les anciens signalements enregistrés sont effacés à la première purge (voir RGPD).

## Sondages rapides

Les organisateurs créent un sondage dans **Organiser → Sondages** :
- une question, de 2 à 8 réponses (une par ligne, `français | anglais`) et une date de fin facultative ;
- une seule voix par appareil, modifiable ;
- le sondage en cours s'affiche aussi sur l'accueil.

## 📆 Agenda, 🚨 alertes urgentes, 🌤️ météo & transports
- **Agenda** (Accueil → 📆 Agenda) : vue **mois** ou **à venir**, avec les événements, séances ciné, fins de sondage et anniversaires (filtres par type). Bouton **📥 Tout ajouter à mon agenda (.ics)** : le fichier ajoute tout d'un coup à Google, Apple ou Outlook (anniversaires répétés chaque année).
- **Anniversaires** : chacun peut ajouter le sien (prénom ou pseudo + jour et mois, **sans l'année**) et le retirer quand il veut.
- **🚨 Alerte urgente** : dans Organiser → Infos, case « Alerte urgente ». Bandeau rouge en haut de **toutes les pages** et sur l'**écran TV**, et **notification immédiate** à tous les abonnés (même s'ils ont coupé les infos, et même si les notifications automatiques sont désactivées). Elle disparaît à sa date de fin ou quand on la supprime.
- **🌤️ Météo & transports** (Organiser → Résidence → Météo & transports) : la **ville** seulement (pas d'adresse), météo du moment et des 4 jours (Open-Meteo, gratuit, sans compte), sur l'accueil et l'écran TV. **Lignes utiles** (icône, nom, lien vers les horaires en temps réel du réseau). Les horaires en direct eux-mêmes demandent une clé d'API propre à chaque réseau : le site renvoie vers la page officielle.

## 🏆 Jeux : profil, classement de l'année, quiz du vendredi, tournois

Menu **Jeux → Jeux & classement** (`#/jeux`).

- **Profil de joueur** : un seul pseudo + un avatar emoji pour tous les jeux (paris, quiz, tournois), avec ses stats et **14 badges** à débloquer.
- **Classement de l'année** : additionne les points des paris (toutes les ligues), du quiz (1ᵉʳ 30, 2ᵉ 20, 3ᵉ 10, participation 3) et des tournois (vainqueur 30, finaliste 15, demi 8, participation 3).
- **🧠 Quiz du vendredi** : Organiser → 🧠 Quiz. Prépare les questions (2 à 4 réponses, coche la bonne), puis **Lancer le quiz** et pilote le direct : *Montrer la réponse*, *Question suivante*, *Terminer*. Les voisins répondent sur leur téléphone (`#/jeux/quiz`) ; plus on répond vite, plus on marque (500 + bonus jusqu'à 500). L'**écran TV** bascule tout seul sur le quiz (question, chrono, réponses, classement et QR pour jouer) tant qu'il est en cours.
- **🥊 Tournois** : Organiser → 🥊 Tournois. Crée le tournoi (inscriptions ouvertes), ajoute des joueurs à la main si besoin, puis **Tirer au sort et lancer** : le tableau est généré (qualifiés d'office si le nombre n'est pas une puissance de 2). Chaque joueur saisit le score de son match depuis son téléphone ; l'organisateur peut corriger tant que le match suivant n'est pas joué.
- **🗓️ Classement du mois** (Jeux → Classement → Mois) : repart de zéro chaque 1ᵉʳ du mois, en plus du classement de l'année.
- **📆 Défi de la semaine** : Organiser → 🧠 Quiz → Défi de la semaine. Une question par semaine (lundi → dimanche), 2 à 4 réponses, points au choix (10 par défaut). Les joueurs répondent dans Jeux → Défi (modifiable jusqu'à dimanche) ; la bonne réponse et les points arrivent le lundi suivant, dans les classements du mois et de l'année (colonne « Défis »).
- **🥇 Podium** (Jeux → Podium) : les 3 premiers de l'année ou du mois en grand, avec un bouton **plein écran** pour le vidéoprojecteur.
- **👥 Quiz en équipes** : dans le quiz, champ « Équipes » (ex. `Étage 1, Étage 2`). Chaque joueur choisit son équipe à sa première réponse ; les équipes sont classées à la **moyenne par joueur** (sur les téléphones et l'écran TV).
- **🎵 Blind-test** : pour une question, coller un lien YouTube et la seconde de départ. L'écran TV joue l'extrait (le son, la vidéo reste cachée) pendant le chrono. Si la TV ne joue pas le son, appuyer une fois sur OK de la télécommande.
- **📺 Mode soirée** (Organiser → 🧠 Quiz → Mode soirée) : l'écran TV affiche en grand, pendant 1 à 12 h, le **classement des pronos** d'une ligue (pendant l'émission) ou le **podium** de l'année / du mois. Le quiz en direct passe toujours avant.
- **🎂 Anniversaires sur la TV** : dans l'Agenda, case « Afficher Joyeux anniversaire sur l'écran TV ». Seuls ceux qui la cochent ont leur diapo le jour J.
- **Ligues de pronos personnalisées** (Paris & pronos → ＋ Nouvelle ligue) : Star Academy, Koh-Lanta, foot… en plus de Loup Garou et LEONE.
- **💾 Sauvegarde & modèles** (Paris & pronos) : enregistre les questions comme modèles pour les remettre en un clic ; un prono supprimé reste gardé dans les modèles. **Exporter** télécharge un fichier avec tous les pronos de toutes les ligues (sans les votes des joueurs) ; **Importer** remet ce qui manque, sans doublon.
- **💾 Sauvegarde des personnages** (sous la liste des candidats Loup Garou) : garde les candidats de côté (photo, métier, rôles, destin) pour les remettre en un clic ; un candidat retiré de la liste est gardé automatiquement à l'enregistrement. Export / import de fichier, sans doublon (l'export complet des Paris contient aussi les personnages).
- **🔄 Remise à 0 des paris** (Paris & pronos, en bas du panneau des pronos en cours) : nouvelle partie pour la ligue ; les questions et les personnages sont gardés, mais les pronostics des joueurs, les bonnes réponses, le classement et les rôles / destins / éliminations des personnages sont effacés. Confirmation en écrivant ZERO.
- **🗑️ Supprimer les pronos passés et résolus** (section « Terminés ») : efface d'un coup tous les pronos résolus ou annulés (et leurs points). Ils sont gardés dans les modèles. La remise à 0 propose aussi une case (cochée) pour les supprimer en même temps.
- Les comptes **maître du jeu** ont accès aux Paris, au Quiz et aux Tournois.
- Notifications automatiques : début d'un quiz, ouverture et début d'un tournoi (catégorie « Paris & jeux »).

## Appli (Android et iPhone) et notifications

- **♿ Affichage** (Appli → Affichage) : thème clair / sombre / comme le téléphone, taille du texte, **contraste élevé** (bordures épaisses, textes pleins, liens soulignés) et **animations réduites**. Gardé sur l'appareil.
- **🙋 « Je viens » depuis la notification** : sur une notification d'événement, le bouton « Je viens » ouvre le formulaire avec « Oui » déjà coché et le prénom à remplir (`#/event/<id>/oui`).
- **📅 Mon agenda** (Appli) : un fichier .ics avec tous les événements à venir où j'ai répondu « Oui » ou « Peut-être » (rappel 2 h avant).
- **Raccourcis de l'icône** (appui long sur l'icône de l'appli installée) : Événements, Laverie, Cuisine, Vivre ensemble, Signaler un problème. *(Un vrai widget d'écran d'accueil n'est pas possible pour un site installé ; les raccourcis le remplacent.)*
- **📴 Hors ligne** : les derniers événements, infos, annonces et séances reçus restent affichés sans réseau, avec un bandeau « Hors ligne ».
- **🌐 Traduire** : lien vers Google Traduction sur les annonces, messages d'événements et recettes des résidents (rien n'est envoyé tant qu'on ne clique pas).

Le site s'installe comme une application : la page **Résidence → Appli & notifications** donne les étapes pour iPhone (Safari) et pour Android (Chrome).
- Les notifications fonctionnent sur Android et ordinateur.
- Sur iPhone, il faut **iOS 16.4 ou plus**, avec l'appli installée sur l'écran d'accueil.
- Aucune donnée personnelle n'est stockée : seulement l'adresse technique d'envoi.

Mise en service, une seule fois :
1. Relancer `supabase.sql` dans Supabase → SQL Editor.
2. Aller dans **Organiser → Événements & infos → Notifications** et cliquer **Générer les clés**. La clé publique est enregistrée automatiquement.
3. Dans Supabase → Edge Functions → Secrets, ajouter :
   - `VAPID_PUBLIC_KEY` et `VAPID_PRIVATE_KEY` (les valeurs affichées à l'étape 2) ;
   - `VAPID_SUBJECT` = `mailto:` suivi de votre adresse.
4. Toujours dans Edge Functions, créer la fonction **`notify`** et y coller `supabase/functions/notify/index.ts`, puis la déployer.

Ensuite, la même page permet d'envoyer une notification (titre, texte, page à ouvrir) à tous les abonnés.

### ⚡ Notifications automatiques
Dans **Organiser → Événements & infos → Notifications → ⚡ Notifications automatiques**, coche « Activer » puis **Enregistrer**. Les abonnés sont prévenus tout seuls :
- 📅 nouvel événement publié · ⏰ événement qui commence dans 1 h · 🎅 tirage du Secret Santa ;
- 📢 info / message important (à sa date de début) · 📖 fiche du mode d'emploi ajoutée ou modifiée ;
- 🎬 film programmé · 🍿 séance dans 15 min · 🗳️ vote de film ouvert / terminé ;
- 🎯 début des paris · ⏳ dernière heure pour parier · 🏆 résultat d'un pari ;
- 📊 sondage ouvert / terminé · 🤝 nouvelle petite annonce.

Chaque type peut être coupé. Plusieurs nouveautés au même moment donnent **une seule notification groupée** (« 3 nouveaux paris ouverts »), et rien n'est envoyé deux fois. À l'activation, seul ce qui arrive ensuite est notifié (pas de rattrapage).

Chaque abonné choisit aussi ses catégories dans **Résidence → Appli & notifications** (« Je veux être prévenu pour… »). Il peut aussi régler des **🌙 heures de silence** (par ex. de 22:00 à 08:00, heure de Paris) : rien n'est envoyé pendant ce créneau, sauf les alertes urgentes 🚨. **Redéployer la fonction `notify`** pour activer ce réglage.

### 🎨 Affichage
Dans **Résidence → Appli & notifications → Affichage** : couleurs **claires**, **sombres** ou **comme le téléphone**, et taille du texte **A / A+ / A++**. Le choix est gardé sur l'appareil.

Envoi : chaque minute par la base si les extensions **pg_cron** et **pg_net** sont actives (Supabase → Database → Extensions ; le message après « Enregistrer » le confirme). Sinon, les notifications partent dès qu'une personne ouvre le site ou que la régie du cinéma tourne. **Redéployer la fonction `notify`** avec la nouvelle version de `supabase/functions/notify/index.ts`.

## Tableau de bord organisateur

**Organiser → Le site → Statistiques** regroupe (ce qui attend et les prochains événements sont sur l'accueil d'Organiser) :
- les chiffres clés : événements à venir, réponses, solde du pot, abonnés aux notifications ;
- une liste « À traiter » : photos à valider, nouvelles idées, dépenses sans ticket ;
- les prochains événements, avec la part des besoins couverts ;
- la participation par événement (graphique et tableau) ;
- les idées les plus aimées, le pot, les articles en rupture, les sondages ouverts ;
- l'envoi de notifications.
- 👀 les **visites des 30 derniers jours** (graphique, rubriques les plus vues, tableau) : comptage anonyme, une visite par appareil, par rubrique et par jour ; ni adresse IP, ni identifiant, ni cookie. Effacé après 400 jours.

### 📋 Modèles d'événements
Dans **Nouvel événement**, « Partir d'un modèle » pré-remplit tout (titre FR/EN, description, couleur, liste « À ramener », questions) : 3 modèles intégrés (raclette, ciné, tournoi) + ceux que l'équipe enregistre avec « 💾 Enregistrer comme modèle » (30 max, sans date). Il reste à choisir la date.

### 🎭 Soirées à thème, 🔁 récurrence, 🎵 playlist, 💬 discussion, 🎟️ tombola, 🖨️ affiche (`js/events-plus.js`)
- **12 modèles en plus** dans « Partir d'un modèle » : jeux de société, crêpes, karaoké, blind test, soirée internationale, brunch, pique-nique, Halloween, années 80, pyjama ciné, casino (pour du faux), galette des rois. Chacun avec description FR/EN (idées de déco, musique, recettes) et liste « À ramener ».
- **🔁 Répéter** (nouvel événement) : chaque semaine, toutes les 2 semaines ou chaque mois, de 2 à 12 dates créées d'un coup.
- **🎵 Playlist collaborative** (case à cocher) : le formulaire d'inscription demande « Une chanson à passer ? » et la page affiche la liste (sans dire qui l'a proposée), avec un lien YouTube par chanson et « Copier la liste ».
- **💬 Questions & messages** sur chaque événement : pseudo facultatif, 300 caractères, 5 messages par heure et par appareil ; l'auteur retire le sien, les organisateurs retirent tout.
- **Page des réponses** (organisateurs) : **🎟️ tirage au sort** parmi les « oui » (mélange cryptographique, lots facultatifs, résultat à copier) et **🖨️ affiche A4** bilingue avec QR code vers l'inscription.

### 🗺️ Chasse au trésor (`#/chasse`, `js/hunt.js`)
- L'organisateur (connecté) écrit les indices sur la page : le site crée un code secret par étape et imprime une feuille de QR codes à cacher dans la résidence.
- Chaque indice est **chiffré** avec le code du QR précédent : impossible de lire la suite sans avoir trouvé le QR, même en fouillant les données. Les étapes doivent être trouvées dans l'ordre.
- La progression et le temps restent sur le téléphone du joueur ; à la fin, le message du trésor s'affiche. Les codes ne sont gardés que sur l'appareil de l'organisateur (imprimer tout de suite).

### 🖼️ Visuels à partager
- Page d'un événement à venir → « 🖼️ Visuel à partager » : image 1080×1350 (titre, date, heure, lieu, besoins, QR code vers la page), en français ou en anglais, avec le message à coller.
- Paris & pronos → 🏆 Classement → « 🖼️ Image du classement » : podium + suite du classement (pseudos uniquement).

### 📜 Journal des actions et 💾 sauvegarde complète (propriétaire, onglet 👥 Équipe)
- **Journal** : qui (identifiant d'équipe) a ajouté / modifié / supprimé quoi (événement, info, mode d'emploi, pot, inventaire, sondage, séance, prono, quiz, tournoi, défi, photo, réglage, équipe), gardé 180 jours. Le contenu des réglages (clés) n'est jamais noté, seulement leur nom.
- **Sauvegarde** : un fichier JSON avec tout le contenu du site (y compris les prénoms des réponses : à garder en lieu sûr). Jamais les clés TMDB / régie, ni les abonnements aux notifications, ni les comptes.
- **Restauration** : remet ce qui manque, sans rien écraser ni dupliquer (confirmation en tapant RESTAURER).

### 🧭 Passation (`#/admin/passation`, `js/passation.js`)
Rangé dans Organiser → Le site, avec un lien dans l'onglet Équipe.
- **Tutoriel de deux minutes** : 8 étapes pour la personne qui reprend le site, chacune avec un lien vers la bonne page.
- **Dossier de passation** : une page HTML à imprimer (ce qu'il faut transmettre, accès par rôle, à venir, cagnotte, inventaire, contacts, mode d'emploi). Toute ligne qui parle d'un mot de passe, d'un code ou d'une clé est retirée ; relire quand même avant l'envoi.
- **Données du site** (propriétaire) : la sauvegarde complète avec le même filtre, sans le code des ligues. Elle se recharge dans l'onglet Équipe.

### ⚡ Vitesse
Polices préchargées et servies depuis la copie locale de l'appli, connexion à la base ouverte dès le début, affiches TMDB à la taille de l'écran (w342 sur téléphone), images chargées seulement quand elles apparaissent.
- Dans `index.html`, tous les scripts de fin de page portent `defer` : à garder pour chaque nouveau script. La règle de sécurité (CSP) écrite dans la page empêche Chrome de les précharger ; sans `defer`, il les télécharge un par un et l'ouverture prend plus de 10 secondes.
- L'adresse de la base est aussi dans `index.html` (`preconnect`) : la changer en même temps que `supabaseUrl` dans `js/config.js`.

## Écran TV (salle commune)

- **🏠 En ce moment** (nouvelle diapo) : météo sur 4 jours, lignes de transport, salles occupées, minuteurs de la cuisine commune et alerte si Internet est en panne (vu par la passerelle).

`https://<utilisateur>.github.io/portfolio/tv.html` (ou `#/tv`) : un carrousel plein écran
pour une TV ou un écran d'accueil. Il tourne tout seul, sans menu ni clic :
- prochains événements (3 max) : date, lieu, participants, compte à rebours, ce qu'il manque ;
- infos en cours (les importantes passent en premier), sondages ouverts, idées les plus aimées,
  petites annonces ;
- le **mode d'emploi** : une diapo par partie (`## intertitre`) de chaque article publié
  (3 articles et 8 diapos au plus), avec ses étapes et la photo de la partie ;
- une page **« Bienvenue » animée de 20 secondes** en fin de boucle : « bienvenue » dans les
  20 langues du site, soleil qui se lève, et les QR codes du groupe **WhatsApp** et du
  compte **Instagram** (`whatsappUrl` et `instagramGroupUrl` dans `js/config.js` ;
  sans eux, le QR code du site les remplace). Durée réglable : `WELCOME_MS` dans `js/tv.js`.

Chaque diapo a un **QR code** vers la bonne page (répondre, voter, participer au pot…).
Textes en français avec l'anglais en dessous. Uniquement des données déjà publiques,
**jamais de prénoms** (ni participants, ni auteurs d'annonces, ni contacts).

- Scène 1920×1080 mise à l'échelle de n'importe quel écran ; animations légères.
- Données rechargées toutes les 5 minutes : un événement ou une info ajouté apparaît aussitôt,
  sans interrompre la diapo affichée (pendant la page « Bienvenue », à la fin de celle-ci).
  Page rechargée toutes les 6 h ; hors connexion, la dernière version reste affichée.
- Télécommande : ◀ ▶ diapo précédente / suivante, **OK** = pause.
- **Veille** : sans appui sur la télécommande pendant 10 minutes, l'écran s'assombrit (voile
  noir à 65 %) ; la première touche rallume sans changer de diapo. Délai réglable dans
  l'adresse : `tv.html?veille=5` (en minutes) ; `tv.html?veille=0` la désactive (utilisé par
  l'écran d'accueil LEONE installé sur la TV, qui assombrit lui-même tout l'écran).
- **Allumage** : à l'ouverture de la page, et quand la TV sort de veille avec la page déjà
  ouverte, la page « Bienvenue » s'affiche en premier, en pleine luminosité.
- QR codes générés sur place par `js/qr.js` (aucun service externe).

## Confidentialité, RGPD et mentions légales

- La page **#/legal** (« Confidentialité & mentions légales », lien en bas de chaque page) contient :
  - les mentions légales (LCEN) ;
  - le responsable du traitement ;
  - pour chaque donnée : la finalité, la base légale et la durée de conservation ;
  - le stockage sur l'appareil, les destinataires et les transferts hors UE ;
  - les droits RGPD, la CNIL et les règles de publication.
- Elle existe en français (texte de référence) et en anglais (toutes les autres langues).
- Dans `js/config.js`, renseigner :
  - `publisherName` (nom de l'éditeur) ;
  - `contactEmail` (adresse pour exercer ses droits).

  Sans eux, la page affiche « Un résident » et le contact Instagram.
- **Mention « non affilié à Colonies »** en bas de chaque page, sur la page légale et sur la page support.
- **Aucun prénom n'est affiché publiquement**. Le public voit « Un·e voisin·e » ; seuls les organisateurs voient les prénoms (la base l'impose aussi).
- **Pas de numéro de chambre, pas de compte, aucun cookie, aucun appel à Google** : les polices sont hébergées dans `fonts/`.
- **Alerte avant publication** : un texte qui ressemble à un numéro de chambre, un code, un mot de passe Wi-Fi, un téléphone ou un e-mail déclenche une confirmation. Cela vaut pour les réponses, les idées, les annonces et les légendes de photos. L'espace Organiser affiche le même rappel.
- **Droit à l'effacement en libre-service** : bouton « Supprimer ma réponse » sur la page de l'événement.
- **Durées de conservation** : la fonction `admin_purge`, lancée une fois par jour à l'ouverture du tableau de bord organisateur, efface :
  - les réponses, 6 mois après l'événement ;
  - les idées, après 12 mois ;
  - les votes de sondage, 12 mois après la fin du sondage ;
  - les annonces, 30 jours après leur expiration ;
  - les anciens signalements.
- Le message et les réponses aux questions ne sont visibles **que par les organisateurs**. Le public ne reçoit qu'un résumé.

## Anti-doublons et anti-triche

- Chaque appareil reçoit un identifiant secret aléatoire (stocké dans le navigateur, seule son
  empreinte SHA-256 est enregistrée). **Une réponse par appareil et par événement** : si la personne
  revient, le site affiche « Tu as déjà répondu » et propose de **modifier** sa réponse.
- On répond avec son **prénom** (champ libre, sans format imposé).
- **Un même prénom ne peut répondre qu'une fois par événement** (insensible aux accents, majuscules
  et ponctuation : « Marc » et « marc. » sont identiques). Le second « Marc » est invité à ajouter
  l'initiale de son nom (« Marc D. »).
- Côté organisateurs, seuls les cas douteux sont signalés (« Marc D. » / « Marc Du. ») ; deux homonymes
  bien distingués ne déclenchent pas d'alerte.
- Vérifié **côté serveur** (contraintes `UNIQUE` + fonction `submit_response`) : impossible de
  contourner en appelant l'API directement.
- Limite de 15 réponses / 10 min par connexion, champ piège anti-robots, délai minimum de saisie.
- Dans l'espace organisateur : prénoms proches signalés, suppression d'une réponse, masquage d'un prénom.

Limite connue : sans identification des résidents, une personne déterminée peut encore répondre
depuis un autre appareil / navigateur **avec un autre prénom**. Les organisateurs peuvent alors
supprimer la réponse. Pour aller plus loin : un code d'accès par événement, ou une connexion des
résidents par lien email.

## Sécurité côté serveur (`supabase.sql`)

- RLS activé partout. Événements : lecture publique, écriture réservée aux organisateurs (`admins`).
- Réponses : aucun accès direct pour le public ; uniquement via des fonctions contrôlées
  (`public_event_stats`, `my_response`, `submit_response`).
- `submit_response` valide tout : événement existant et non terminé (heure de Paris), longueurs,
  statut, invités autorisés, objets appartenant à l'événement, quantités, questions, places max.
- Organisateurs : vrais comptes Supabase Auth (email + mot de passe), jeton de session court
  renouvelé automatiquement, déconnexion côté serveur.

## Sécurité côté site

- Politique de sécurité du contenu (CSP) stricte : scripts du site uniquement, connexions limitées à
  `*.supabase.co`, pas de formulaire ni d'objet externe.
- Tout le contenu affiché est échappé (protection XSS), export CSV protégé contre l'injection de formules.
- Connexion organisateur : délai croissant après chaque échec.

## 🖨️ Imprimante de la résidence (Canon PIXMA TS4150i · 192.168.1.115 · Wi-Fi « Leone R+1 »)

- Page publique `#/printer` (aussi `#/imprimante`) :
  - un **modèle 3D animé** de l'imprimante ;
  - l'**état en direct** (prête / en pause / hors ligne, niveaux d'encre, alertes) ;
  - l'**installation en un clic** pour l'appareil reconnu ;
  - le **scanner** et la page web de l'imprimante.
- **Windows** : `printer/Installer-Imprimante-LEONE.exe` (logo LEONE, sans Microsoft Store).
  - Il utilise le pilote intégré de Windows (« Microsoft IPP Class Driver ») et propose une page de test.
  - Le programme n'est pas signé : Windows affiche « Windows a protégé votre ordinateur » → « Informations complémentaires » → « Exécuter quand même ».
  - Sources : `printer/windows/` (`installer.ps1`, `installer.c`) ; reconstruction avec `printer/windows/build.sh` (mingw-w64).
- **iPhone / iPad / Mac** : `printer/LEONE-Imprimante.mobileconfig` (profil AirPrint qui ajoute l'imprimante).
- **Android** : Mopria Print Service (ou le service d'impression intégré) et l'app Canon PRINT.
- **Hub de la résidence** (`printer/hub/`, voir son README) : petit programme Python à faire tourner sur un appareil toujours allumé du Wi-Fi « Leone R+1 ». Sur la passerelle Debian, `tools/passerelle/install.sh` l'installe en service `leone-hub` (dans `/opt/leone/hub`).
  - Il envoie l'état de l'imprimante au site (fonction `printer_report`, clé créée dans Organiser).
  - Il propose une page de scan dans le navigateur : PDF / JPEG, ou envoi par mail depuis l'adresse générique des scans.
- **Notifications** : encre basse, plus de papier, bourrage, capot ouvert, hors ligne, mise à jour installée.
  - Type « 🖨️ Imprimante » dans les notifications automatiques, catégorie Infos.
- **Organiser → 🖨️ Imprimante** : réglages, adresse du hub, clé du hub, **affiche A4** bilingue avec QR code.
- **📉 Prévision « encre à commander »** : le site garde un niveau par jour et par cartouche (table `printer_ink_history`) et calcule la consommation depuis la dernière cartouche changée : « ≈ 16 jours avant le seuil bas (vers le 7 janvier) », avec une mini-courbe sur 90 jours.
