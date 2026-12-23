/* Boîte à Jeux : suite de plus.js (« Tu préfères » : choix A | choix B ; mots interdits : mot | 4 interdits ; questions : question | réponse). */
(() => {
  const { l, paires, ajoute } = window.PLUS_OUTILS, C = window.CONTENUS, K = window.CARTES_TEL;
  if (C) {
    ajoute(C.tuPreferes, paires(`Vivre dans un château hanté|Vivre dans un studio sans fenêtre
Avoir toujours 10 minutes de retard|Avoir toujours une heure d'avance
Ne plus jamais faire la vaisselle|Ne plus jamais faire la lessive
Manger des pâtes tous les jours|Manger du riz tous les jours
Avoir un chef à domicile|Avoir un chauffeur
Connaître la date de ta mort|Connaître la cause de ta mort
Pouvoir parler à ton toi de 10 ans|Pouvoir parler à ton toi de 60 ans
Être beau ou belle sur toutes les photos|Être drôle dans toutes les soirées
Perdre ton téléphone|Perdre ton portefeuille
Dormir par terre un mois|Dormir debout une nuit
Vivre sans chauffage en hiver|Vivre sans frigo en été
Avoir un voisin batteur|Avoir un voisin qui cuisine du poisson chaque soir
Partager ta salle de bain avec 10 personnes|Partager ta chambre avec une seule
Prendre une douche froide chaque matin|Prendre une douche par semaine
Avoir de la musique d'ascenseur dans la tête|Entendre tes pensées à voix haute
Parler en rimes|Parler en criant
Rire comme une hyène|Éternuer comme un éléphant
Avoir un nez qui s'allonge quand tu mens|Des oreilles qui rougissent quand tu dis vrai
Être minuscule|Être géant
Avoir trois bras|Avoir trois yeux
Avoir des ailes sans pouvoir voler|Des nageoires sans savoir nager
Savoir tout faire moyennement|Être le meilleur dans une seule chose inutile
Gagner une médaille olympique|Gagner un Oscar
Être le héros d'un manga|Être le héros d'un film Marvel
Vivre dans le monde de Harry Potter|Vivre dans le monde de Pokémon
Être ami avec un pirate|Être ami avec un vampire
Combattre un canard géant|Combattre cent mini-chevaux
Avoir un éléphant miniature|Avoir un hamster géant
Avoir un chien qui parle|Avoir un chat qui fait le ménage
Être suivi partout par un pigeon|Être suivi partout par une odeur de fromage
Avoir une chèvre comme colocataire|Avoir un perroquet qui répète tout
Manger un ver de terre|Lécher la barre du métro
Boire un verre de vinaigre|Manger une cuillère de cannelle
Manger ton plat préféré froid|Manger un plat que tu détestes bien chaud
Renoncer au fromage|Renoncer au pain
Renoncer au café|Renoncer au sucre
Renoncer aux frites|Renoncer à la pizza
Ne plus boire que de l'eau|Ne plus manger que des légumes
Ketchup sur les pâtes|Mayonnaise sur la pizza
Raclette en été|Glace en hiver
Petit-déjeuner au lit|Dîner sur un toit
Un resto gastronomique tout seul|Un kebab avec tes amis
Cuisiner sans jamais faire la vaisselle|Faire la vaisselle sans jamais cuisiner
Voyager partout sans argent|Être riche sans pouvoir voyager
Partir demain sans savoir où|Préparer un voyage pendant un an
Vacances à la neige|Vacances au soleil
Camping sous la pluie|Hôtel sans climatisation à 40 °C
Traverser la France à vélo|Traverser l'Atlantique à la voile
Visiter la Lune|Visiter le fond de la mer
Vivre à Tokyo|Vivre à New York
Vivre dans une grande ville sans amis|Vivre dans un village avec tous tes amis
Prendre l'avion à côté d'un bébé qui pleure|À côté de quelqu'un qui te raconte sa vie
Rater ton avion|Perdre ta valise
Le métro à 18 h tous les jours|Une heure de marche tous les jours
Ne plus jamais prendre l'ascenseur|Ne plus jamais prendre les transports
Conduire un camion|Conduire un sous-marin
Ne plus jamais voir la mer|Ne plus jamais voir la neige
Un été sans fin|Un hiver sans fin
Vivre au Moyen Âge|Vivre en l'an 3000
Rencontrer Napoléon|Rencontrer Cléopâtre
Assister à la construction des pyramides|Assister au premier pas sur la Lune
Revivre tes années de collège|Revivre ta dernière année
Refaire la même journée mille fois|Sauter dix ans d'un coup
Tout oublier de tes vacances|Tout oublier de tes films préférés
Ne jamais oublier un visage|Ne jamais oublier un prénom
Toujours dire la vérité|Toujours devoir mentir
Savoir quand on te ment|Pouvoir mentir sans être découvert
Lire les pensées de tes amis|Que tes amis lisent les tiennes
Que tes parents lisent tes messages|Que ton patron voie tes photos
Que ton historique soit public|Que ton compte en banque soit public
Que ta vie soit commentée en direct|Que ta vie soit traduite en comédie musicale
Avoir un million d'abonnés|Avoir un vrai meilleur ami
Être détesté sur Internet mais aimé en vrai|Être aimé sur Internet mais seul en vrai
Un mois sans Instagram|Un mois sans musique
Un an sans films|Un an sans jeux vidéo
Une batterie toujours à 5 %|Une connexion toujours lente
Un téléphone à clapet pour toujours|Un ordinateur de 1998 pour toujours
Écrire tous tes messages à la main|Envoyer seulement des messages vocaux
Répondre à tous tes appels|Ne plus jamais pouvoir appeler
Un travail passionnant mal payé|Un travail ennuyeux très bien payé
Travailler 4 longues journées|Travailler 6 petites journées
Travailler la nuit|Te lever à 5 h chaque matin
Avoir un patron trop gentil mais nul|Un patron dur mais génial
Être ton propre chef|N'avoir aucune responsabilité
Travailler avec ta famille|Travailler avec ton ex
Repasser le bac chaque année|Repasser le permis chaque année
Un exposé devant 500 personnes|Un examen surprise de maths
Être invisible une journée|Voler une journée
Contrôler le feu|Contrôler l'eau
Avoir une super force d'une minute par jour|Une super mémoire toute la journée
Pouvoir parler aux plantes|Pouvoir parler aux objets
Devenir liquide|Devenir élastique
Changer d'apparence chaque matin|Changer de voix chaque matin
Pouvoir revenir 10 secondes en arrière|Pouvoir avancer de 10 minutes
Faire apparaître de la nourriture|Faire disparaître les corvées
Avoir une chance incroyable au jeu|Une chance incroyable en amour
Trouver 100 € par jour|Recevoir 2 millions une seule fois
Une maison immense loin de tout|Un petit appart en plein centre
Une piscine|Une salle de cinéma privée
Une chambre sans porte|Une salle de bain sans verrou
Un lit trop petit|Un lit qui grince
Un oreiller toujours chaud|Une couette toujours trop courte
Marcher pieds nus dehors toute l'année|Porter des chaussures de ski toute l'année
Porter un déguisement tous les lundis|Porter le même pull toute l'année
Porter des vêtements trop grands|Porter des vêtements trop petits
Avoir les cheveux verts|Avoir les dents bleues
Une coupe ratée pendant six mois|Un tatouage raté caché pour toujours
Te raser la tête|Te teindre les sourcils en rose
Porter un chapeau géant|Porter une cape
Chanter faux devant 1 000 personnes|Danser mal devant ton crush
Tomber en public|Oublier ton texte sur scène
Appeler ton prof « maman »|Appeler ta mère « madame »
Avoir un fou rire à un enterrement|T'endormir à un mariage
Arriver déguisé à une soirée normale|Arriver en jean à un bal costumé
Aller au ciné tout seul|Aller au resto tout seul
Une soirée calme avec trois amis|Une fête avec cent inconnus
Être le premier arrivé|Être le dernier parti
Organiser la fête|Ranger après la fête
Un karaoké obligatoire chaque semaine|Un cours de sport obligatoire chaque matin
Gagner tous les jeux de société sans plaisir|Perdre toujours en t'amusant
Tricher et gagner|Jouer franc jeu et perdre
Jouer au Monopoly pendant 24 h|Faire un puzzle tout blanc
Être bloqué dans un film d'horreur|Être bloqué dans un dessin animé pour bébés
Une maison pleine de fantômes gentils|Une maison pleine d'araignées discrètes
Une nuit dans un cimetière|Une nuit dans un hôpital abandonné
Croiser un loup|Croiser un essaim d'abeilles
Nager avec des requins|Dormir avec des serpents
Sauter en parachute|Plonger dans une grotte
Marcher sur des braises|Marcher sur des Lego pendant une heure
Avoir des mains moites pour toujours|Avoir des pieds glacés pour toujours
Avoir un cheveu dans la bouche|Avoir un moustique dans la chambre
Une chanson de Noël en boucle toute l'année|Aucune chanson de Noël plus jamais
Noël sans cadeaux|Un anniversaire sans gâteau
Offrir le pire cadeau|Recevoir le pire cadeau
Savoir à l'avance tous tes cadeaux|N'avoir que des surprises ratées
Fêter Noël à la plage|Fêter le Nouvel An au lit
Être fils ou fille de star|Être parent d'une star
Avoir un jumeau maléfique|Avoir un clone paresseux
Être toi dans un autre pays|Être quelqu'un d'autre ici
Être le plus jeune du groupe|Être le plus vieux du groupe
Avoir beaucoup d'amis moyens|Avoir un seul ami parfait
Un ami toujours en retard|Un ami qui annule toujours
Un ami qui parle trop|Un ami qui ne répond jamais
Vivre avec ton meilleur ami|Vivre à côté de ton meilleur ami
Tomber amoureux chaque semaine|Tomber amoureux une seule fois
Un mariage géant|Un mariage secret à deux
Être quitté par message|Être quitté devant tout le monde
Savoir qui t'aime en secret|Savoir qui te déteste en secret
Un premier rendez-vous au musée|Un premier rendez-vous à la fête foraine
Sortir avec quelqu'un sans humour|Sortir avec quelqu'un sans téléphone
Avoir raison et rester seul|Avoir tort et garder tes amis
Sauver un inconnu|Sauver ton animal
Résoudre la faim dans le monde|Arrêter toutes les guerres
Inventer un médicament|Découvrir une planète
Laisser un livre célèbre|Laisser une recette célèbre
Un rôle de méchant culte|Un rôle de héros oublié
Regarder toujours le même film|Ne jamais voir la fin d'un film
Des sous-titres dans la vraie vie|Une musique de film dans la vraie vie
Un narrateur qui raconte tes gestes|Des rires enregistrés à tes blagues
Un bouton pour couper le son des gens|Un bouton pour accélérer les réunions
Avoir toujours faim|Avoir toujours sommeil
N'avoir jamais mal|N'avoir jamais peur
Transpirer du sirop|Pleurer de la limonade
Avoir les doigts aussi longs que les jambes|Les jambes aussi courtes que les doigts
Marcher seulement en arrière|Marcher seulement en crabe
Une journée dans la peau de ton chat|Une journée dans la peau de ton prof
Une trottinette qui vole|Un canapé qui roule
Un robot trop honnête|Un robot trop collant
Un ascenseur lent avec un voisin bavard|Dix étages à pied avec tes courses
La laverie toujours pleine|La cuisine toujours sale
Un voisin qui chante faux|Un voisin qui sent toujours le barbecue
Être le délégué de la résidence|Être le DJ de la résidence`));
    ajoute(C.motsInterdits, paires(`Vélo|roue|pédale|guidon|rouler
Métro|train|Paris|ligne|ticket
Voiture|rouler|volant|moteur|conduire
Train|gare|rail|wagon|voyage
Bateau|mer|voile|naviguer|port
Fusée|espace|lune|décoller|astronaute
Hélicoptère|voler|hélice|pilote|avion
Trottinette|rouler|électrique|roue|debout
Tour Eiffel|Paris|fer|monument|haute
Pyramide|Égypte|pharaon|triangle|désert
Désert|sable|chaud|chameau|Sahara
Forêt|arbre|bois|animaux|vert
Île|mer|eau|plage|désert
Jungle|singe|arbre|Tarzan|sauvage
Hôpital|malade|médecin|infirmier|soigner
École|élève|prof|apprendre|classe
Bibliothèque|livre|lire|silence|emprunter
Supermarché|courses|acheter|caddie|caisse
Boulangerie|pain|baguette|croissant|acheter
Prison|voleur|barreaux|cellule|police
Cirque|clown|chapiteau|lion|acrobate
Musée|tableau|art|visiter|Louvre
Zoo|animaux|cage|visiter|lion
Aéroport|avion|valise|voyage|décoller
Hôtel|dormir|chambre|vacances|réception
Restaurant|manger|serveur|addition|menu
Fromage|lait|camembert|souris|vache
Crêpe|sucre|poêle|Bretagne|Chandeleur
Raclette|fromage|fondu|hiver|pomme de terre
Spaghetti|pâtes|Italie|long|tomate
Hamburger|pain|steak|McDonald's|frites
Frites|pomme de terre|huile|ketchup|belge
Sushi|Japon|poisson|riz|baguettes
Miel|abeille|sucré|ruche|ours
Banane|jaune|singe|fruit|peau
Citron|jaune|acide|fruit|jus
Fraise|rouge|fruit|été|confiture
Pastèque|rouge|vert|pépins|fruit
Carotte|orange|lapin|légume|râpée
Oignon|pleurer|couper|légume|cuisine
Champignon|forêt|pied|poison|cueillir
Café|boire|matin|noir|tasse
Champagne|bulles|fête|bouteille|boire
Gâteau|anniversaire|bougie|sucré|four
Bonbon|sucré|enfant|dents|Haribo
Pop-corn|cinéma|maïs|salé|film
Œuf|poule|coquille|omelette|jaune
Lait|vache|blanc|boire|céréales
Lion|roi|crinière|savane|rugir
Éléphant|trompe|gros|gris|Afrique
Girafe|cou|long|Afrique|tache
Singe|banane|arbre|jungle|gorille
Kangourou|poche|Australie|sauter|boxe
Ours|miel|forêt|hiberner|peluche
Loup|lune|hurler|meute|Chaperon rouge
Renard|roux|rusé|forêt|poule
Vache|lait|meuh|ferme|herbe
Cochon|rose|ferme|jambon|boue
Cheval|galop|cavalier|selle|crinière
Lapin|oreilles|carotte|sauter|terrier
Souris|fromage|chat|petite|ordinateur
Araignée|toile|pattes|peur|insecte
Papillon|ailes|chenille|voler|insecte
Abeille|miel|piquer|ruche|jaune
Serpent|ramper|venin|langue|long
Tortue|lente|carapace|lièvre|mer
Crocodile|dents|vert|rivière|sac
Dauphin|mer|intelligent|sauter|nager
Pieuvre|tentacules|huit|encre|mer
Grenouille|vert|sauter|mare|prince
Coq|matin|poule|chanter|France
Hibou|nuit|oiseau|arbre|yeux
Perroquet|parler|répéter|oiseau|pirate
Licorne magique|corne|cheval|arc-en-ciel|rose
Dragon|feu|voler|écailles|château
Sirène|mer|queue|chanter|poisson
Zombie|mort|cerveau|marcher|manger
Momie|bandelettes|Égypte|pyramide|mort
Squelette|os|mort|corps|Halloween
Extraterrestre|espace|vert|soucoupe|planète
Père Noël|cadeaux|barbe|rouge|renne
Sapin|Noël|arbre|boules|guirlande
Cadeau|Noël|anniversaire|offrir|paquet
Halloween|citrouille|bonbon|déguisement|peur
Mariage|robe|alliance|église|couple
Bébé|petit|pleurer|couche|naître
Grand-mère|vieille|famille|mamie|tricoter
Facteur|lettre|courrier|vélo|poste
Coiffeur|cheveux|ciseaux|couper|salon
Boucher|viande|couteau|steak|magasin
Médecin|malade|soigner|ordonnance|hôpital
Policier|voleur|arrêter|uniforme|menottes
Juge|tribunal|marteau|prison|avocat
Magicien|lapin|chapeau|tour|baguette
Peintre|tableau|pinceau|couleur|Picasso
Chanteur|micro|voix|musique|scène
Acteur|film|jouer|rôle|cinéma
Fermier|vache|tracteur|champ|animaux
Pilote|avion|voler|voiture|course
Espion|secret|James Bond|agent|discret
Mannequin|mode|défilé|beau|vitrine
Tennis|raquette|balle|filet|Nadal
Basket|panier|ballon|dribbler|NBA
Ski|neige|montagne|bâtons|hiver
Natation|piscine|nager|eau|maillot
Boxe|gants|ring|frapper|combat
Judo|kimono|ceinture|tatami|Riner
Golf|trou|club|balle|green
Danse|musique|bouger|ballet|pas
Yoga|zen|tapis|posture|respirer
Pétanque|boule|cochonnet|sud|lancer
Échecs|roi|reine|plateau|mat
Monopoly|argent|rue|prison|jeu
Cache-cache|compter|trouver|jouer|caché
Puzzle|pièces|assembler|image|jeu
Guitare|cordes|musique|gratter|instrument
Piano|touches|noir|blanc|musique
Batterie|tambour|baguettes|taper|musique
Violon|archet|cordes|musique|orchestre
Rap|musique|paroles|rime|Booba
Concert|musique|scène|chanteur|public
Télévision|écran|regarder|chaîne|télécommande
Ordinateur|écran|clavier|souris|Internet
Clavier|touches|écrire|ordinateur|lettres
Appareil photo|image|clic|objectif|flash
Lunettes|voir|yeux|nez|soleil
Montre|heure|poignet|temps|aiguille
Parapluie|pluie|mouillé|ouvrir|temps
Clé|porte|serrure|ouvrir|fermer
Miroir|reflet|voir|verre|visage
Savon|laver|mains|mousse|propre
Brosse à dents|dentifrice|bouche|laver|matin
Papier toilette|WC|rouleau|essuyer|blanc
Lit|dormir|chambre|matelas|nuit
Canapé|salon|s'asseoir|télé|coussin
Frigo|froid|manger|cuisine|glace
Four|chaud|cuire|gâteau|cuisine
Aspirateur|poussière|sol|ménage|bruit
Machine à laver|linge|lessive|tourner|vêtements
Poubelle|jeter|déchets|sac|sentir
Bougie|flamme|cire|gâteau|allumer
Ampoule|lumière|lampe|allumer|électricité
Escalier|marche|monter|étage|descendre
Fenêtre|vitre|ouvrir|voir|rideau
Marteau|clou|taper|outil|bricoler
Échelle|monter|barreaux|haut|grimper
Ciseaux|couper|papier|lames|coiffeur
Stylo|écrire|encre|bleu|bic
Livre|lire|pages|histoire|auteur
Lettre|écrire|timbre|enveloppe|alphabet
Argent|billet|banque|payer|riche
Trésor|pirate|coffre|or|île
Couronne|roi|reine|tête|or
Chaussette|pied|chaussure|paire|trou
Pyjama|dormir|nuit|vêtement|lit
Cravate|costume|cou|nœud|bureau
Maillot de bain|plage|piscine|nager|été
Bonnet|tête|hiver|froid|laine
Tatouage|peau|encre|dessin|aiguille
Moustache|poils|nez|lèvre|raser
Cœur|amour|battre|rouge|sang
Dent|bouche|mâcher|blanche|dentiste
Cheveux|tête|coiffeur|longs|blonds
Pluie|eau|nuage|mouillé|parapluie
Neige|blanc|froid|hiver|flocon
Orage|éclair|tonnerre|pluie|bruit
Soleil|chaud|jaune|ciel|bronzer
Lune|nuit|ciel|ronde|astronaute
Étoile|ciel|nuit|briller|filante
Vent|souffler|air|voile|tempête
Feu|chaud|brûler|flamme|pompier
Rivière|eau|couler|pêcher|pont
Nuit|noir|dormir|lune|jour
Printemps|saison|fleurs|mars|été
Lundi|semaine|jour|travail|week-end
Vacances|partir|repos|plage|été
Rêve|dormir|nuit|cauchemar|imaginer
Secret|cacher|dire|confier|chut
Blague|rire|drôle|Toto|humour
Peur|film d'horreur|crier|monstre|courage
Sieste|dormir|après-midi|repos|lit
Embouteillage|voitures|route|bloqué|klaxon
Police|sirène|voleur|uniforme|17
Wi-Fi|Internet|mot de passe|connexion|box
Mot de passe|secret|compte|code|oublier
Message|envoyer|texto|téléphone|écrire
Hashtag|dièse|Instagram|mot|tendance
Netflix|série|film|regarder|abonnement
YouTube|vidéo|chaîne|regarder|abonner
Harry Potter|sorcier|lunettes|Poudlard|baguette
Pikachu|Pokémon|jaune|électrique|Sacha
Batman|chauve-souris|Gotham|masque|Robin
Titanic|bateau|iceberg|couler|DiCaprio
Shrek|vert|ogre|âne|Fiona
Mario|plombier|Nintendo|rouge|Luigi
Astérix|Gaulois|Obélix|potion|Romains
Napoléon|empereur|Waterloo|chapeau|Corse
Colocataire|appartement|partager|vivre|loyer
Voisin|à côté|immeuble|porte|bruit
Laverie|linge|laver|machine|vêtements
Barbecue|viande|été|griller|braise
Pique-nique|manger|dehors|nappe|panier
Camping|tente|dormir|dehors|feu
Autocollant|coller|image|album|Panini
Karaté|kimono|ceinture|frapper|Japon
Trampoline|sauter|rebondir|haut|toile
Toboggan|glisser|enfant|descendre|parc
Balançoire|parc|enfant|pousser|corde
Feu d'artifice|ciel|14 Juillet|couleurs|exploser
Carnaval|déguisement|défilé|confettis|Rio
Loto|gagner|numéros|argent|chance
Examen|école|note|réviser|réussir
Diplôme|école|études|réussir|papier
Réveil|matin|sonner|heure|se lever`).map(([m, ...i]) => [m, i]));
    const R = { "🎤 Chante": `Chante la liste des courses comme une chanson d'amour|Chante un tube en changeant tous les mots par des noms de fromages|Chante le menu de ce soir en version rap|Chante une berceuse à la personne de droite|Chante l'hymne national la bouche fermée|Chante une chanson en faisant tous les instruments|Fais deviner une chanson en la sifflant|Fais deviner une chanson en tapant le rythme sur la table|Chante un refrain avec l'accent de ton choix|Chante une chanson de Noël comme une chanson de rupture|Chante un générique de dessin animé|Chante en duo avec la personne de ton choix|Chante le plus grave possible, puis le plus aigu|Invente l'hymne officiel de la résidence|Chante les consignes de sécurité d'un avion|Chante une chanson sans jamais dire de voyelle|Chante ta journée d'hier en comédie musicale|Fais chanter un refrain à tout le groupe`,
      "🎭 Imite": `Imite un chat qui voit un concombre|Imite une grand-mère sur TikTok|Imite un touriste perdu dans le métro|Imite un serveur qui a oublié la commande|Imite un vendeur de marché|Imite un prof qui attend le silence|Imite une machine à laver en essorage|Imite un pigeon parisien|Imite quelqu'un qui a mangé trop épicé|Imite un footballeur qui simule une faute|Imite un méchant qui révèle son plan|Imite quelqu'un en visio avec une mauvaise connexion|Imite une personne qui cherche ses clés|Imite un chanteur de karaoké trop sûr de lui|Imite un dinosaure qui fait les courses|Imite un guide de musée passionné par une poubelle|Imite un joueur du groupe : les autres devinent|Imite un film muet`,
      "🗣️ Accent": `Raconte ton dernier repas avec la voix d'un commentateur sportif|Donne la météo comme un aristocrate|Fais une déclaration d'amour en langage robot|Explique les règles d'un jeu comme un pirate|Lis un message de ton téléphone comme une tragédie|Parle comme un sorcier pendant une minute|Vends un stylo comme au téléachat|Donne une recette comme un chef très en colère|Raconte Le Petit Chaperon rouge comme un journaliste|Fais une annonce de métro très poétique|Présente ton voisin comme un combattant de boxe|Parle en chuchotant comme dans un documentaire animalier|Commande un café comme un espion|Explique Internet à un chevalier du Moyen Âge|Parle comme un bébé qui aurait un doctorat|Raconte une blague au ralenti|Fais un discours de victoire en langue inventée|Dis bonjour en cinq langues`,
      "🤸 Défi": `Tiens la planche 20 secondes en racontant une histoire|Fais 10 squats en récitant une table de multiplication|Touche ton nez avec ta langue, ou essaie|Empile cinq objets en 20 secondes|Lance une chaussette dans une chaussure à 2 mètres|Ne cligne pas des yeux pendant 20 secondes|Tiens un livre sur la tête en faisant le tour de la pièce|Trouve un objet de chaque couleur de l'arc-en-ciel en une minute|Dis dix prénoms en M en 15 secondes|Dis « panier-piano » dix fois très vite|Écris ton prénom avec ta mauvaise main|Fais un avion en papier et fais-le voler le plus loin possible|Fais tenir une pièce sur sa tranche|Compte de 50 à 0 de trois en trois|Plie une feuille le plus de fois possible|Bats quelqu'un à pierre-feuille-ciseaux en trois manches|Reste immobile jusqu'à ton prochain tour|Fais une pyramide avec tes chaussures et celles des autres|Cite les jours de la semaine à l'envers en 5 secondes|Tape sur ta tête et frotte ton ventre pendant 15 secondes`,
      "😂 Fou rire": `Dis « je suis une patate » avec un sérieux total à chaque joueur|Fais rire quelqu'un sans parler|Raconte une histoire triste avec un nez bouché|Fais trois grimaces à la suite|Ris de dix façons différentes|Invente une excuse absurde pour avoir mangé le dernier gâteau|Fais la voix d'un objet de la pièce qui se plaint|Lis une phrase au hasard en pleurant|Fais un défilé avec un chapeau en papier|Raconte une blague dont tu as oublié la fin|Fais croire que ta main est un animal|Appelle quelqu'un du groupe avec une banane|Décris ton voisin de gauche comme un plat de restaurant|Fais une danse avec seulement les sourcils|Invente un faux proverbe et explique-le|Fais semblant de coincer dans une porte invisible|Fais une imitation ratée exprès|Présente la météo de ton humeur`,
      "💬 Raconte": `Raconte ta plus grosse honte (gentille)|Raconte ton pire voyage|Raconte la meilleure surprise de ta vie|Raconte ton plus vieux souvenir|Raconte un moment où tu t'es perdu ou perdue|Raconte ton plat raté le plus célèbre|Raconte ce que tu ferais avec 10 000 € à dépenser ce soir|Raconte ton premier jour dans la résidence|Raconte une coïncidence incroyable|Raconte ta meilleure rencontre|Raconte une peur que tu as vaincue|Raconte ton film préféré en trois phrases|Raconte une bêtise que tes parents ignorent|Raconte le meilleur conseil qu'on t'ait donné|Raconte ta journée idéale, du réveil au coucher|Raconte ce que tu emporterais sur une île déserte|Raconte un fou rire mémorable|Raconte une tradition de ta famille ou de ton pays`,
      "🃏 Joker": `Joker ! Échange ta place avec quelqu'un|Joker ! La personne de gauche fait le défi à ta place|Joker ! Tout le monde applaudit, tu salues|Joker ! Tu choisis une chanson pour le groupe|Joker ! Tu donnes un surnom à quelqu'un jusqu'à la fin|Joker ! Relance la roue deux fois et choisis|Joker ! Tout le monde change de place|Joker ! Tu inventes une règle valable cinq minutes|Joker ! Fais un compliment à chacun|Joker ! Tu gardes un « je passe » pour plus tard|Joker ! Le plus jeune choisit ton défi|Joker ! Tout le groupe fait une ola` };
    for (const k in R) if (C.roue[k]) ajoute(C.roue[k], l(R[k]));
  }
  if (K) {
    ajoute(K.defis.cartes, l(`Parle de toi à la troisième personne jusqu'à ton prochain tour.|Raconte ta journée en rimes.|Fais une imitation de sirène de pompier de plus en plus loin.|Fais semblant de téléphoner au Père Noël pour négocier.|Dessine un cochon les yeux fermés.|Dessine le portrait de ton voisin de droite en 20 secondes.|Fais un discours pour devenir maire de cette pièce.|Applaudis à chaque phrase dite jusqu'à ton prochain tour.|Trouve un objet et vends-le au groupe en 30 secondes.|Fais une vague avec ton corps.|Marche au ralenti comme sur la Lune.|Invente une poignée de main secrète avec quelqu'un.|Dis cinq compliments en 15 secondes.|Fais deviner une émotion avec seulement tes yeux.|Fais deviner un métier avec seulement tes mains.|Tiens un objet entre ton menton et ton épaule pendant un tour.|Parle en posant seulement des questions pendant un tour.|Remplace tous les verbes par « schtroumpfer » pendant une minute.|Fais une photo de famille imaginaire : place tout le monde.|Prends l'air très important et lis une étiquette.|Fais le commentaire sportif de quelqu'un qui boit de l'eau.|Invente le bulletin météo de l'an 3000.|Raconte un film connu en 20 secondes sans dire le titre.|Fais dix secondes de beatbox.|Fais un bruit pour chaque pas jusqu'à ton prochain tour.|Compte jusqu'à 20 en remplaçant les multiples de 3 par « miaou ».|Dis le plus de mots possible qui commencent par B en 15 secondes.|Fais semblant de marcher contre un vent très fort.|Fais semblant de porter un piano avec quelqu'un.|Joue du violon imaginaire pendant qu'un autre raconte un malheur.|Fais le tour de la pièce sans toucher le sol, avec des coussins.|Fais un origami, même raté, en une minute.|Construis un personnage avec trois objets.|Fais un théâtre de marionnettes avec tes chaussettes.|Pose une devinette que tu viens d'inventer.|Raconte un mensonge énorme avec le plus grand calme.|Fais la publicité de ton plat préféré.|Imite un réveil jusqu'à ce que quelqu'un t'éteigne.|Imite trois voitures différentes.|Imite la voix du métro qui annonce une station inventée.|Fais une minute de gym pour tout le monde.|Fais une déclaration solennelle au frigo.|Fais un arbre de yoga pendant 20 secondes.|Souffle sur une plume ou un papier pour qu'il ne tombe pas pendant 10 secondes.|Fais rouler une balle ou une orange avec ton nez.|Attrape un objet avec tes pieds.|Mets et enlève ton pull le plus vite possible.|Dis ton prénom à l'envers et garde-le un tour.|Trouve trois points communs avec la personne en face.|Devine l'âge du plus vieil objet de la pièce.|Devine le nombre de pas jusqu'à la porte, puis vérifie.|Invente un mot et sa définition.|Donne un nom à trois objets de la pièce.|Fais un rapport de police sur un gâteau disparu.|Sois un guide touristique dans la cuisine.|Écris un haïku sur la laverie.|Fais une annonce de mariage pour deux chaussettes.|Explique pourquoi les pigeons dominent le monde.|Propose une loi absurde et défends-la.|Remercie quelqu'un ici pour une vraie raison.|Fais un toast en l'honneur du voisin du dessous.|Raconte une anecdote en faisant tous les bruitages.|Fais semblant d'être coincé dans un ascenseur.|Joue la fin d'un film dramatique tout seul.|Fais le mannequin de vitrine jusqu'à ton prochain tour.|Remplace le « r » par « l » pendant un tour.|Parle comme si tu étais au ralenti.|Fais semblant de découvrir le feu.|Chuchote un mot, que tout le cercle doit se passer à l'oreille.|Lance un regard mystérieux à chacun et tais-toi.|Fais une interview de la personne à ta gauche, star internationale.|Tiens-toi en équilibre sur la pointe des pieds 20 secondes.|Fais cinq tours sur toi-même puis marche droit.|Devine les yeux fermés qui te touche l'épaule.|Reconnais un aliment les yeux fermés, à l'odeur.|Lis un texte à l'envers.|Raconte ta semaine en cinq mots.|Raconte une histoire en utilisant trois mots donnés par le groupe.|Fais ton plus beau rire de méchant.|Fais un clin d'œil de chaque œil, trois fois vite.|Fais la statue de la Liberté pendant un tour.|Demande pardon à une plante.|Fais une danse de la pluie.|Crie « Bingo ! » au moment le plus inattendu du prochain tour.`));
    ajoute(K.debats.cartes, l(`Le lundi devrait être un jour férié.|Les films sont meilleurs que les livres.|Il faut manger la frite avant le burger.|Les aubergines ne servent à rien.|Le ketchup va avec tout.|Les pâtes doivent se couper avec un couteau.|La raclette se mange toute l'année.|Le pain au chocolat s'appelle chocolatine.|Les céréales se mettent avant le lait.|Il faut dormir avec des chaussettes.|Une douche le matin vaut mieux que le soir.|Un lit fait ne sert à rien.|Il vaut mieux arriver en retard qu'en avance.|Il faudrait interdire les messages vocaux.|On devrait toujours répondre par des émojis.|Les selfies devraient être payants.|Les réseaux sociaux rendent plus heureux.|Les robots devraient voter.|Les voitures volantes sont une mauvaise idée.|Les extraterrestres nous évitent exprès.|Les dinosaures auraient de bons voisins.|Les pigeons sont les vrais maîtres de Paris.|Le métro est plus agréable que le taxi.|Les escalators devraient être réservés aux gens pressés.|Il faudrait une piscine sur chaque toit.|Les ascenseurs devraient diffuser du karaoké.|Tout le monde devrait savoir cuisiner cinq plats.|On devrait apprendre à perdre à l'école.|Les devoirs sont inutiles.|Les notes devraient disparaître.|L'uniforme à l'école est une bonne idée.|Il faut apprendre les tables de multiplication même avec un téléphone.|Il faudrait commencer les cours à 10 h.|Travailler de chez soi, c'est mieux.|La semaine devrait compter trois jours de week-end.|L'argent fait le bonheur.|Il vaut mieux être drôle que beau.|Il vaut mieux avoir des regrets que des remords.|On peut être ami avec son ex.|L'amour à distance peut marcher.|Le coup de foudre existe.|Il faut tout se dire dans un couple.|Un ami doit toujours dire la vérité.|Il faut toujours rembourser, même 50 centimes.|Celui qui invite paie.|Le pourboire devrait être obligatoire.|Offrir de l'argent est un bon cadeau.|On peut réoffrir un cadeau.|Le Père Noël devrait passer deux fois par an.|Le sapin peut rester jusqu'en mars.|Les anniversaires devraient durer une semaine.|Le karaoké devrait être un sport olympique.|Les jeux vidéo sont un sport.|La pétanque est un sport intense.|Les échecs sont plus fatigants que le foot.|Tricher un peu à un jeu, ce n'est pas grave.|Le Monopoly détruit les amitiés.|Il faut finir une série même si elle est nulle.|Les suites de films sont toujours moins bonnes.|La version originale est toujours meilleure.|Les méchants sont plus intéressants que les héros.|Batman n'est pas un super-héros.|Shrek est le meilleur film du monde.|On a le droit de parler au cinéma.|Le pop-corn sucré bat le salé.|Il faut rester jusqu'à la fin du générique.|La musique d'avant était meilleure.|On peut porter des chaussettes avec des sandales.|Les crocs sont élégantes.|La mode, c'est de la triche.|Il faut repasser ses vêtements.|Un vêtement peut se porter trois jours.|Il vaut mieux avoir trop chaud que trop froid.|L'automne est la meilleure saison.|La plage est surcotée.|La campagne est mieux que la ville.|Le camping, ce ne sont pas des vacances.|Il faut voyager seul au moins une fois.|Il faut goûter à tout, même aux insectes.|Les légumes sont meilleurs crus.|Le fromage peut remplacer le dessert.|Le petit-déjeuner peut être salé.|L'eau gazeuse est meilleure que l'eau plate.|Le thé est supérieur au café.|Le brunch est une arnaque.|La cuisine commune devrait avoir un arbitre.|La vaisselle doit être faite tout de suite.|Celui qui cuisine ne lave pas.|On peut emprunter du sel sans le rendre.|Un bon voisin apporte du gâteau.|Il faut toujours dire bonjour dans l'ascenseur.|La sieste devrait être payée.|Se coucher tôt est un super-pouvoir.|Les gens du matin sont suspects.|Le hasard n'existe pas.|Les horoscopes disent parfois vrai.|Il vaut mieux connaître l'avenir que le passé.|Vivre jusqu'à 200 ans serait une punition.|Mieux vaut être invisible que voler.|Une île déserte serait un paradis.|Les chaussettes disparues ont une vie secrète.`));
    ajoute(K.devinettes.cartes, paires(`Qu'est-ce qui a un chapeau mais pas de tête ?|Un champignon
Qu'est-ce qui a un lit mais ne dort jamais ?|Une rivière
Qu'est-ce qui a une bouche mais ne parle pas ?|Une rivière (son embouchure) ou un métro
Qu'est-ce qui a des bras mais pas de mains ?|Un fauteuil
Qu'est-ce qui a des oreilles mais n'entend rien ?|Une marmite (ou un oreiller !)
Qu'est-ce qui a une langue mais ne parle jamais ?|Une chaussure
Qu'est-ce qui a des villes, des forêts et des mers, mais ni maisons, ni arbres, ni eau ?|Une carte
Plus il y en a, moins on voit. Qu'est-ce que c'est ?|L'obscurité (ou le brouillard)
Plus il est chaud, plus il est frais. Qui est-ce ?|Le pain
Plus elle est haute, moins on la voit. Qui suis-je ?|… La fumée, qui se disperse en montant
Je grandis sans être vivant et j'ai besoin d'air. Qui suis-je ?|Le feu
On me jette quand on a besoin de moi et on me reprend quand on n'en a plus besoin. Qui suis-je ?|Une ancre
Je parle toutes les langues sans en avoir appris une seule. Qui suis-je ?|L'écho
Je monte et je descends sans bouger. Qui suis-je ?|Un escalier
Je fais le tour du bois sans jamais y entrer. Qui suis-je ?|L'écorce
J'ai deux aiguilles mais je ne tricote pas. Qui suis-je ?|Une horloge
On me prend sans me toucher. Qui suis-je ?|Une photo
On me donne et on doit ensuite me tenir. Qui suis-je ?|Une promesse (ou sa parole)
On peut me briser sans me toucher. Qui suis-je ?|Une promesse (ou un cœur)
Tout le monde peut m'ouvrir, mais personne ne sait me refermer. Qui suis-je ?|Un œuf
Je suis blanc quand je suis sale et noir quand je suis propre. Qui suis-je ?|Un tableau noir
Je tombe sans jamais me faire mal. Qui suis-je ?|La pluie (ou la nuit)
Je tombe mais je ne me casse pas ; l'autre se casse sans tomber. Qui sommes-nous ?|La nuit tombe et le jour se lève (il « se casse » à l'aube)
Je suis plein le jour et vide la nuit, et je marche à côté du lit. Qui suis-je ?|Une chaussure
J'ai quatre roues et des mouches, je sens mauvais. Qui suis-je ?|Un camion-poubelle
Quel mois les bavards parlent-ils le moins ?|Février, c'est le plus court
Quel mot devient plus court quand on lui ajoute deux lettres ?|Court
Quelle lettre se boit ?|Le T (thé)
Quelle est la lettre la plus coupante ?|Le H (hache)
Quelle lettre est toujours en colère ?|Le N (haine)
Quelles sont les deux lettres qui vieillissent ?|A, G (âgé)
Quelle est la capitale de la France, en une lettre ?|P, sa majuscule
Quel est le fruit que les poissons n'aiment pas ?|La pêche
Quel fruit a le plus de noyaux ?|Aucun : ils en ont tous un seul… ou des pépins !
Quel est l'animal le plus heureux ?|Le hibou, parce que sa femme est chouette
Quel est l'animal le plus connecté ?|Le porc USB
Quel animal est toujours à la mode ?|Le zèbre… il ne quitte jamais ses rayures
Quel est le sport le plus silencieux ?|Le para-chut
Quel est le sport le plus fruité ?|La boxe : on y prend des pêches et des marrons
Que fait une fraise sur un cheval ?|Tagada, tagada !
Que dit un oignon quand il se cogne ?|Aïe (ail) !
Que dit une imprimante dans l'eau ?|J'ai papier !
Que dit un citron cambrioleur ?|Plus un zeste !
Que fait un geek quand il a peur ?|Il URL
Comment appelle-t-on un chat tout-terrain ?|Un cat-cat
Comment appelle-t-on un chien sans pattes ?|On ne l'appelle pas, on va le chercher
Comment appelle-t-on un lapin sourd ?|LAAAPIN !
Comment appelle-t-on un boomerang qui ne revient pas ?|Un bout de bois
Comment appelle-t-on un ascenseur au Japon ?|En appuyant sur le bouton
Pourquoi les plongeurs plongent-ils en arrière ?|Parce que sinon ils tomberaient dans le bateau
Pourquoi les vaches ferment-elles les yeux pendant la traite ?|Pour faire du lait concentré
Pourquoi le livre de maths est-il triste ?|Parce qu'il a trop de problèmes
Pourquoi les squelettes ne se battent-ils jamais ?|Ils n'ont pas assez de tripes
Pourquoi les canards sont-ils toujours à l'heure ?|Parce qu'ils sont dans l'étang (le temps)
Deux pères et deux fils mangent trois œufs, un chacun. Comment est-ce possible ?|Ils sont trois : un grand-père, son fils et son petit-fils
Une mère a cinq filles, chacune a un frère. Combien d'enfants a-t-elle ?|Six : elles ont le même frère
Si tu doubles le deuxième dans une course, tu deviens combientième ?|Deuxième
Combien de fois peut-on soustraire 5 de 25 ?|Une seule fois : ensuite ce n'est plus 25
Qu'est-ce qui pèse le plus lourd, un kilo de plumes ou un kilo de plomb ?|Pareil : un kilo
Un avion s'écrase juste sur une frontière. Où enterre-t-on les survivants ?|On n'enterre pas les survivants !
Un homme sort sous la pluie sans parapluie ni chapeau, et pas un cheveu n'est mouillé. Pourquoi ?|Il est chauve
Tu entres dans une pièce noire avec une allumette, une bougie et une lampe. Qu'allumes-tu en premier ?|L'allumette
Qu'est-ce qui est toujours au milieu de Paris ?|La lettre R
Qu'est-ce qui vient une fois par minute, deux fois par moment, mais jamais en une heure ?|La lettre M
Qu'est-ce qui commence par un E, finit par un E et ne contient qu'une lettre ?|Une enveloppe
Qu'est-ce qui a treize cœurs mais aucun autre organe ?|Un jeu de cartes
Qu'est-ce qui a des branches mais ni feuilles ni fruits ?|Une paire de lunettes (ou une banque)
Qu'est-ce qui se lève sans jamais se coucher, se remplit et se vide deux fois par jour ?|La marée
Qu'est-ce qu'on peut tenir dans sa main droite mais jamais dans sa main gauche ?|Sa main gauche (ou son coude gauche)
Qu'est-ce qui t'appartient et que tu perds quand tu te lèves ?|Tes genoux (pour s'asseoir dessus)
Je suis devant l'homme et derrière la femme. Qui suis-je ?|La lettre M ? Non : l'article ! Devant « homme » il y a L', derrière « femme »… rien. Débattez !`).filter(x => !/Débattez|se casse » à l'aube|se disperse/.test(x[1])));
    ajoute(K["vrai-faux"].cartes, paires(`Les requins existaient avant les arbres.|Vrai : ils sont apparus il y a plus de 400 millions d'années, un peu avant les premiers arbres.
Les loutres de mer se tiennent parfois la patte en dormant.|Vrai : cela les aide à ne pas dériver.
Le colibri peut voler en arrière.|Vrai : c'est l'oiseau champion du vol sur place et à reculons.
Les taureaux sont énervés par la couleur rouge.|Faux : c'est le mouvement de la cape qui les attire, ils distinguent mal le rouge.
Les vaches produisent plus de lait quand on leur donne un prénom.|Plutôt vrai : une étude britannique a observé un peu plus de lait chez les vaches nommées.
Un cafard peut survivre plusieurs jours sans tête.|Vrai : il respire par le corps et finit par mourir de soif.
Les caméléons changent de couleur surtout pour se camoufler.|Faux : c'est surtout pour communiquer et réguler leur température.
Le cri du canard ne fait pas d'écho.|Faux : il en fait un, simplement difficile à entendre.
Les ours polaires ont la peau noire.|Vrai : leur fourrure paraît blanche mais leur peau est noire.
Les crevettes ont le cœur dans la tête.|Plutôt vrai : il est situé dans la partie avant, sous la carapace de la tête.
Les escargots ont des milliers de dents.|Vrai : de minuscules dents sur une langue râpeuse.
Le homard peut vivre sans jamais mourir.|Faux : il vit longtemps mais finit par mourir, souvent d'épuisement en muant.
Les éléphants peuvent sauter.|Faux : adultes, ils ne décollent pas les quatre pattes en même temps.
Les manchots vivent au pôle Nord.|Faux : ils vivent dans l'hémisphère Sud. Au Nord, on trouve des pingouins.
Les fourmis dorment.|Vrai : par toutes petites siestes.
Le paresseux descend de son arbre environ une fois par semaine.|Vrai : pour faire ses besoins.
Un groupe de corbeaux peut reconnaître un visage humain.|Vrai : et s'en souvenir longtemps.
Les abeilles meurent toujours après avoir piqué.|Faux : c'est surtout vrai de l'abeille à miel quand elle pique un mammifère.
Les serpents entendent avec leur langue.|Faux : leur langue sert à sentir.
La baleine bleue est le plus gros animal connu.|Vrai : jusqu'à environ 30 mètres.
La fraise est une vraie baie pour les botanistes.|Faux : mais la banane, elle, en est une !
Les cacahuètes sont des noix.|Faux : ce sont des légumineuses, comme les pois.
Le chocolat blanc ne contient pas de pâte de cacao.|Vrai : seulement du beurre de cacao, du sucre et du lait.
Les carottes ont toujours été orange.|Faux : beaucoup étaient violettes, blanches ou jaunes.
La frite a été inventée avec certitude en Belgique.|Faux : la France et la Belgique se disputent toujours son origine.
Le croissant a été inventé en France.|Plutôt faux : il descend du kipferl autrichien.
Le ketchup a été vendu comme médicament.|Vrai : aux États-Unis, dans les années 1830.
Une pomme flotte dans l'eau.|Vrai : elle contient environ un quart d'air.
Manger des carottes permet de voir la nuit.|Faux : la vitamine A est utile, mais ne donne pas une super vue.
Le miel est fabriqué à partir du nectar des fleurs.|Vrai : les abeilles le transforment et le sèchent.
Le café décaféiné ne contient aucune caféine.|Faux : il en reste un tout petit peu.
Le wasabi servi en Europe est souvent du raifort coloré.|Vrai : le vrai wasabi est rare et cher.
Le Soleil est une étoile.|Vrai : la plus proche de nous.
Le Soleil est jaune.|Faux : il est blanc, c'est l'atmosphère qui le jaunit.
Il y a du bruit dans l'espace.|Faux : le son ne se propage pas dans le vide.
Saturne pourrait flotter sur l'eau.|Vrai en théorie : sa densité est plus faible que celle de l'eau.
Jupiter est la plus grande planète du système solaire.|Vrai.
Pluton est encore une planète officielle.|Faux : c'est une planète naine depuis 2006.
Les traces de pas sur la Lune y sont encore.|Vrai : il n'y a pas de vent pour les effacer.
Il fait plus chaud sur Vénus que sur Mercure.|Vrai : à cause de son épaisse atmosphère.
La Terre est parfaitement ronde.|Faux : elle est légèrement aplatie aux pôles.
La Terre est plus proche du Soleil pendant l'hiver français.|Vrai : début janvier. Les saisons viennent de l'inclinaison de la Terre.
On voit toujours la même face de la Lune.|Vrai : elle tourne sur elle-même au même rythme qu'autour de la Terre.
Un éclair est plus chaud que la surface du Soleil.|Vrai : environ cinq fois plus.
Les diamants sont faits de carbone.|Vrai : comme la mine de crayon, mais organisé autrement.
Le verre est un liquide qui coule très lentement.|Faux : c'est un solide, le mythe vient des vieux vitraux irréguliers.
L'eau chaude peut parfois geler plus vite que l'eau froide.|Débattu : c'est l'effet Mpemba, pas toujours reproduit.
Le plus grand désert du monde est le Sahara.|Faux : c'est l'Antarctique, un désert froid.
La Russie a une frontière avec la Corée du Nord.|Vrai : d'une vingtaine de kilomètres.
La France a sa plus longue frontière terrestre avec le Brésil.|Vrai : en Guyane, environ 730 km.
La France est le pays qui a le plus de fuseaux horaires.|Vrai : douze, grâce à l'outre-mer.
Istanbul est la capitale de la Turquie.|Faux : c'est Ankara.
Sydney est la capitale de l'Australie.|Faux : c'est Canberra.
Le Canada a deux langues officielles.|Vrai : l'anglais et le français.
Le Vatican est le plus petit pays du monde.|Vrai : moins d'un demi-kilomètre carré.
L'Afrique est un pays.|Faux : c'est un continent de 54 pays.
La tour Eiffel grandit en été.|Vrai : le métal se dilate, de quelques centimètres jusqu'à une quinzaine.
La tour Eiffel devait être démontée au bout de 20 ans.|Vrai : la radio l'a sauvée.
La tour Eiffel a toujours été de la même couleur.|Faux : elle a été rouge et jaune ocre.
La statue de la Liberté a été offerte par la France.|Vrai : et inaugurée en 1886.
Napoléon était très petit.|Faux : environ 1,69 m, dans la moyenne de son époque.
Les Vikings portaient des casques à cornes.|Faux : c'est une invention d'artistes du XIXe siècle.
Cléopâtre a vécu plus près de nous que de la construction des grandes pyramides.|Vrai : les pyramides avaient déjà environ 2 500 ans.
Marie-Antoinette a dit « Qu'ils mangent de la brioche ».|Faux : rien ne prouve qu'elle l'ait dit.
La guerre de Cent Ans a duré exactement cent ans.|Faux : 116 ans, avec des pauses.
Léonard de Vinci est mort en France.|Vrai : à Amboise, en 1519.
La Joconde a été volée.|Vrai : en 1911, et retrouvée deux ans plus tard.
Einstein était nul en maths à l'école.|Faux : il était très bon.
Marie Curie a reçu deux prix Nobel.|Vrai : en physique puis en chimie.
Les Jeux olympiques modernes ont commencé à Athènes.|Vrai : en 1896.
Un marathon fait 42,195 km.|Vrai.
Le tir à la corde a été un sport olympique.|Vrai : de 1900 à 1920.
Un match de foot dure 80 minutes.|Faux : 90, plus le temps additionnel. Le rugby dure 80 minutes.
Se craquer les doigts donne de l'arthrose.|Faux : les études ne le montrent pas.
Les ongles continuent de pousser après la mort.|Faux : c'est la peau qui se rétracte.
Les cheveux repoussent plus épais quand on les rase.|Faux : c'est une illusion.
On peut éternuer en gardant les yeux ouverts.|Vrai : c'est difficile mais possible.
Un bébé a plus d'os qu'un adulte.|Vrai : certains se soudent en grandissant.
Le muscle le plus gros du corps est le grand fessier.|Vrai.
L'estomac humain peut digérer un chewing-gum en sept ans.|Faux : il ressort comme le reste, en quelques jours.
Nos empreintes digitales sont uniques.|Vrai : même chez les vrais jumeaux.
Les gauchers sont environ une personne sur dix.|Vrai.
On respire surtout par une narine à la fois.|Plutôt vrai : elles se relaient toutes les quelques heures.
Lire dans le noir abîme définitivement les yeux.|Faux : cela fatigue, sans dégât durable.
Le premier SMS disait « Joyeux Noël ».|Vrai : « Merry Christmas », en décembre 1992.
Le Bluetooth porte le surnom d'un roi viking.|Vrai : Harald à la dent bleue.
Le symbole @ a été inventé pour les e-mails.|Faux : il existait bien avant, chez les marchands.
Le logo d'Apple est croqué pour ne pas ressembler à une cerise.|Vrai : son créateur l'a expliqué ainsi.
Nintendo vendait des cartes à jouer à ses débuts.|Vrai : dès 1889.
Mario s'est d'abord appelé Jumpman.|Vrai : dans Donkey Kong, en 1981.
Dark Vador dit « Luke, je suis ton père ».|Faux : il dit « Non, je suis ton père ».
Monopoly vient d'un jeu qui critiquait les propriétaires.|Vrai : The Landlord's Game, d'Elizabeth Magie.
Un dé a toujours 7 comme somme de ses faces opposées.|Vrai pour un dé classique.
Un échiquier a 72 cases.|Faux : 64.
Il y a plus de parties d'échecs possibles que d'atomes dans l'univers observable.|Vrai, selon les estimations.
Le mot « robot » vient du tchèque.|Vrai : d'un mot qui veut dire corvée.
« Oiseau » contient toutes les voyelles sauf le Y et le U.|Faux : il contient aussi le U. Il ne lui manque que le Y !
Le français a une seule académie qui décide de tout l'usage.|Faux : l'Académie française conseille, l'usage décide.`));
    ajoute(K.estimations.cartes, paires(`En quelle année la tour Eiffel a-t-elle été inaugurée ?|1889
En quelle année a coulé le Titanic ?|1912
En quelle année est tombé le mur de Berlin ?|1989
En quelle année est sorti le premier iPhone ?|2007
En quelle année a été créé YouTube ?|2005
En quelle année est sorti le premier film Harry Potter ?|2001
En quelle année est sorti le premier Star Wars ?|1977
En quelle année a commencé la Révolution française ?|1789
En quelle année Christophe Colomb a-t-il atteint l'Amérique ?|1492
En quelle année les Françaises ont-elles obtenu le droit de vote ?|1944
En quelle année la France a-t-elle gagné sa première Coupe du monde de foot ?|1998
En quelle année a ouvert Disneyland Paris ?|1992
En quelle année l'euro est-il arrivé dans les porte-monnaie ?|2002
En quelle année a ouvert le métro de Paris ?|1900
Quelle est la hauteur du mont Blanc (en mètres) ?|Environ 4 806 m
Quelle est la hauteur de l'Everest (en mètres) ?|Environ 8 849 m
Quelle est la longueur de la Seine (en km) ?|Environ 775 km
Quelle est la longueur du Nil (en km) ?|Environ 6 650 km
Combien de marches faut-il monter jusqu'au 2e étage de la tour Eiffel ?|674
Combien de stations compte le métro de Paris ?|Un peu plus de 300
Combien de départements y a-t-il en France ?|101
Combien de régions y a-t-il en France, outre-mer compris ?|18
Combien de pays y a-t-il dans l'Union européenne ?|27
Combien de pays y a-t-il en Afrique ?|54
Combien d'arrondissements a Paris ?|20
Combien de kilomètres fait un marathon ?|42,195 km
Combien de joueurs a une équipe de rugby à XV sur le terrain ?|15
Combien de temps dure un match de basket NBA (sans les arrêts) ?|48 minutes
Quelle est la longueur d'une piscine olympique ?|50 m
Quel est le record du monde du 100 m (en secondes) ?|9,58 s, par Usain Bolt en 2009
À quelle hauteur est un panier de basket ?|3,05 m
Combien de touches a une guitare classique… de cordes ?|6
Combien de lettres a le mot « anticonstitutionnellement » ?|25
Combien de minutes y a-t-il dans une journée ?|1 440
Combien de secondes y a-t-il dans une heure ?|3 600
Combien d'heures y a-t-il dans une année ?|8 760
Combien de points vaut la lettre Z au Scrabble français ?|10
Combien de cartes a un jeu de UNO classique ?|108
Combien de points vaut le centre d'une cible de fléchettes ?|50
Combien de dominos dans un jeu classique ?|28
Combien de vertèbres a un humain adulte ?|Environ 33, dont certaines soudées
Combien de muscles a le corps humain ?|Environ 600
Quelle est la température normale du corps (en °C) ?|Environ 37 °C
Combien de vertèbres cervicales a une girafe ?|7, comme nous !
Combien de pattes a une araignée ?|8
Combien d'yeux ont la plupart des araignées ?|8
Combien de temps dure la grossesse d'une éléphante (en mois) ?|Environ 22 mois
Combien pèse une baleine bleue (en tonnes) ?|Jusqu'à 150 tonnes environ
À quelle vitesse va un escargot (en mètres par heure) ?|Quelques mètres par heure
Quelle est l'envergure d'un albatros hurleur ?|Jusqu'à environ 3,50 m
Combien de planètes y a-t-il dans le système solaire ?|8
Combien de minutes met la lumière du Soleil pour arriver jusqu'à nous ?|Environ 8 minutes
Quelle est la vitesse de la lumière (en km/s) ?|Environ 300 000 km/s
Quel est le tour de la Terre à l'équateur (en km) ?|Environ 40 000 km
Combien d'humains ont marché sur la Lune ?|12
Combien d'œuvres sont exposées au Louvre ?|Environ 35 000
Combien de spectateurs tiennent au Stade de France ?|Environ 80 000
Combien de fromages différents compte la France ?|Plus de 1 000 selon les producteurs
Combien de litres d'eau utilise une chasse d'eau classique ?|Entre 6 et 10 litres
Combien de litres d'eau utilise une douche de 5 minutes ?|Environ 60 litres`).filter(x => !/guitare classique/.test(x[0])));
    ajoute(K["qui-suis-je"].cartes, paires(`1. Je suis un animal. 2. J'ai une trompe. 3. On dit que j'ai une bonne mémoire.|L'éléphant
1. Je suis un animal. 2. Je porte ma maison. 3. Je bave un peu.|L'escargot
1. Je suis un animal. 2. Je saute. 3. J'ai une poche sur le ventre.|Le kangourou
1. Je suis un animal. 2. J'ai des piquants. 3. Je me roule en boule.|Le hérisson
1. Je suis un oiseau. 2. Je vis dans les villes. 3. J'adore les miettes de sandwich.|Le pigeon
1. Je suis un insecte. 2. Je suis rouge. 3. J'ai des points noirs.|La coccinelle
1. Je vis dans la mer. 2. J'ai cinq bras. 3. Je porte un nom qui brille.|L'étoile de mer
1. Je suis un pays. 2. Mon drapeau a un cercle rouge. 3. On y mange des sushis.|Le Japon
1. Je suis un pays. 2. J'ai des pyramides. 3. Le Nil me traverse.|L'Égypte
1. Je suis un pays. 2. J'ai une feuille sur mon drapeau. 3. On y mange de la poutine.|Le Canada
1. Je suis un pays. 2. Je suis aussi un continent. 3. Les kangourous y vivent.|L'Australie
1. Je suis une ville. 2. On s'y déplace en gondole. 3. Mon carnaval est célèbre.|Venise
1. Je suis une ville. 2. On m'appelle la Grosse Pomme. 3. Mes taxis sont jaunes.|New York
1. Je suis une ville. 2. J'ai un vieux port. 3. On y mange de la bouillabaisse.|Marseille
1. Je suis un monument. 2. Je suis très longue. 3. Je suis en Chine.|La Grande Muraille
1. Je suis un monument. 2. Des gladiateurs s'y battaient. 3. Je suis à Rome.|Le Colisée
1. Je suis dans la maison. 2. J'avale tout. 3. Le chat me déteste.|L'aspirateur
1. Je suis dans la maison. 2. Je tourne. 3. Je mange des chaussettes.|La machine à laver
1. On me trouve dans un sac. 2. On me retourne quand je casse. 3. Je protège de la pluie.|Le parapluie
1. J'ai des dents. 2. Je ne mords pas. 3. Je passe dans tes cheveux.|Le peigne
1. J'ai des pages. 2. On me dévore. 3. Je raconte des histoires.|Le livre
1. Je suis ronde ou carrée. 2. Je naquis à Naples. 3. L'ananas me divise.|La pizza
1. Je suis un aliment. 2. Je fais pleurer. 3. J'ai plusieurs couches.|L'oignon
1. Je suis un aliment. 2. Je sors d'une poule. 3. On me casse pour me manger.|L'œuf
1. Je suis un aliment. 2. J'ai des trous. 3. Je viens de Suisse ou de Savoie.|L'emmental
1. Je suis une boisson. 2. Je suis noire. 3. Je réveille.|Le café
1. Je suis un fruit. 2. J'ai une couronne. 3. Je pique un peu.|L'ananas
1. Je suis un sport. 2. On porte un kimono. 3. On vise la ceinture noire.|Le judo (ou le karaté)
1. Je suis un sport. 2. Il faut des quilles. 3. On porte de drôles de chaussures.|Le bowling
1. Je suis un sport. 2. On me pratique sur un tapis. 3. On y fait le chien tête en bas.|Le yoga
1. Je suis un métier. 2. Je me lève très tôt. 3. Je sens bon le pain.|Boulanger
1. Je suis un métier. 2. Je porte une blouse. 3. Je te demande d'ouvrir la bouche.|Dentiste
1. Je suis un métier. 2. Je vis en apesanteur. 3. Je vois la Terre de loin.|Astronaute
1. Je suis un métier. 2. J'ai un sifflet. 3. Je sors des cartons.|Arbitre
1. Je suis un personnage. 2. Je porte du rouge. 3. Je passe par la cheminée.|Le Père Noël
1. Je suis un personnage. 2. Je suis plombier. 3. Je saute sur des tortues.|Mario
1. Je suis un personnage. 2. J'ai une cicatrice. 3. Je suis sorcier.|Harry Potter
1. Je suis un personnage. 2. Je suis vert. 3. J'habite un marais avec un âne.|Shrek
1. Je suis un personnage. 2. Je vis dans un ananas. 3. Je suis une éponge.|Bob l'éponge
1. Je suis un personnage. 2. Je perds ma chaussure. 3. Je dois rentrer avant minuit.|Cendrillon
1. Je suis un personnage. 2. J'ai été piqué par une araignée. 3. Je grimpe aux murs.|Spider-Man
1. J'ai vraiment existé. 2. J'étais empereur. 3. On me dessine la main dans le gilet.|Napoléon
1. J'ai vraiment existé. 2. J'ai peint La Joconde. 3. J'ai imaginé des machines volantes.|Léonard de Vinci
1. J'ai vraiment existé. 2. J'ai entendu des voix. 3. J'ai libéré Orléans.|Jeanne d'Arc
1. Je suis dans la nature. 2. Je gronde. 3. Je crache de la lave.|Le volcan
1. Je suis dans la nature. 2. Je suis blanc. 3. On fait des bonshommes avec moi.|La neige
1. Je suis dans le ciel. 2. Je change de forme chaque nuit. 3. Des humains ont marché sur moi.|La Lune
1. Je suis un moyen de transport. 2. Je roule sous la terre. 3. Je suis bondé à 18 h.|Le métro
1. Je suis un moyen de transport. 2. J'ai une nacelle. 3. Je vole à l'air chaud.|La montgolfière
1. Je suis un instrument. 2. J'ai des touches noires et blanches. 3. Je peux avoir une queue.|Le piano
1. Je suis un instrument. 2. On souffle dedans. 3. Je suis célèbre en Écosse.|La cornemuse
1. Je suis invisible. 2. Tout le monde me demande le mot de passe. 3. Sans moi, plus de séries.|Le Wi-Fi
1. Je suis petit. 2. Tu me regardes cent fois par jour. 3. Je sonne et je vibre.|Le téléphone
1. J'ai des boutons. 2. Je monte et je descends. 3. On n'ose pas parler dans moi.|L'ascenseur
1. Je suis une fête. 2. On frappe aux portes. 3. On repart avec des bonbons.|Halloween
1. Je suis une fête. 2. On compte à l'envers. 3. On s'embrasse à minuit.|Le Nouvel An
1. J'apparais une fois par an. 2. J'ai des bougies. 3. On fait un vœu avant de me manger.|Le gâteau d'anniversaire`));
    if (window.LEONE_JAMAIS) ajoute(K["je-n-ai-jamais"].cartes, LEONE_JAMAIS.themes.flatMap(x => x.cards.map((_, i) => LEONE_JAMAIS.say(x.id, i, true).replace(/([^.…!?])$/, "$1."))));
    ajoute(K.emotions.combinaisons.phrases, l(`Quelqu'un a mangé mon yaourt.|L'ascenseur est encore en panne.|Il n'y a plus de papier toilette.|Ma machine à laver est terminée.|J'ai trouvé une chaussette qui n'est pas à moi.|Le Wi-Fi ne marche plus.|On a gagné deux places de cinéma.|Tu as du sel ?|Je crois que j'ai oublié mes clés.|Le voisin chante sous la douche.|J'ai adopté un chat.|Mon train est annulé.|Le colis est arrivé.|C'est moi qui ai fait ce gâteau.|Il reste une part de pizza.|Je me suis coupé les cheveux tout seul.|Tu as un truc entre les dents.|J'ai raté le dernier métro.|On mange quoi ce soir ?|J'ai reçu un message de mon ex.|Le film commence dans une minute.|Mon téléphone est à 1 %.|Il neige !|Demain, c'est lundi.|J'ai cassé ton mug préféré.|Tu peux baisser la musique ?|Je n'ai rien compris au film.|Le frigo fait un bruit bizarre.|J'ai encore perdu au Monopoly.|Quelqu'un sonne à la porte.|J'ai mis du sucre à la place du sel.|C'est mon anniversaire aujourd'hui.|J'ai trouvé 20 euros par terre.|Il y a une réunion demain à 8 h.|Je commence le sport lundi.|Le chat a disparu.|Je t'ai gardé la dernière frite.|On part en vacances demain.|Mon pantalon a craqué.|Le bébé a dit son premier mot.`));
    ajoute(K.emotions.combinaisons.emotions, l(`😒 jaloux/se|🥱 en bâillant|🤧 très enrhumé·e|😳 très gêné·e|🧐 comme un détective|👵 comme une grand-mère|⚽ comme un commentateur de foot|🎬 comme une bande-annonce de film|🛫 comme une annonce d'aéroport|💔 comme une rupture|🎅 comme le Père Noël|🐌 au ralenti|⏩ en accéléré|👻 comme un fantôme|🧛 comme un vampire|🏆 comme si tu gagnais un Oscar|🙄 très déçu·e|😌 très zen, comme un prof de yoga|🤠 comme un cow-boy|🦜 comme un perroquet`));
  }
})();
