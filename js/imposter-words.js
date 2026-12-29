/* LEONE — L'Imposteur : banque de mots (FR / EN).
   Chaque paire = [mot des civils, mot proche (Undercover)] en français puis en anglais.
   Les questions : [question des civils, question de l'imposteur] (réponses compatibles, pour bluffer).
   Thèmes « fun » : tirés plus souvent au hasard. Thème « adult » et adultQuestions : seulement si l'hôte le demande.
   La même banque est copiée dans supabase.sql (table imp_words) par tools/imposter-sql.js
   pour les parties en ligne : le serveur tire le mot, personne ne le voit à l'avance. */
(function () {
  "use strict";
  const C = (id, emoji, fr, en, pairs) => ({ id, emoji, fr, en, pairs });
  const P = (t) => t.trim().split("\n").map((l) => l.split("|"));
  const W = window.LEONE_IMP_WORDS = {
    cats: [
      C("food", "🍕", "Bouffe", "Food", [
        ["Pizza", "Tarte flambée", "Pizza", "Flatbread"], ["Sushi", "Maki", "Sushi", "Poke bowl"], ["Crêpe", "Gaufre", "Pancake", "Waffle"],
        ["Tacos", "Burrito", "Taco", "Burrito"], ["Raclette", "Fondue", "Raclette", "Fondue"], ["Burger", "Hot-dog", "Burger", "Hot dog"],
        ["Croissant", "Pain au chocolat", "Croissant", "Brioche"], ["Spaghetti", "Lasagnes", "Spaghetti", "Lasagna"], ["Glace", "Sorbet", "Ice cream", "Sorbet"],
        ["Frites", "Chips", "Fries", "Crisps"], ["Couscous", "Tajine", "Couscous", "Tagine"], ["Kebab", "Shawarma", "Kebab", "Shawarma"],
        ["Pop-corn", "Chips", "Popcorn", "Nachos"], ["Chocolat chaud", "Café", "Hot chocolate", "Coffee"], ["Baguette", "Pain de mie", "Baguette", "Sliced bread"],
        ["Omelette", "Œuf au plat", "Omelette", "Fried egg"], ["Paella", "Risotto", "Paella", "Risotto"],
        ["Nutella", "Confiture", "Nutella", "Jam"], ["Barbe à papa", "Chamallow", "Cotton candy", "Marshmallow"], ["Fromage", "Yaourt", "Cheese", "Yogurt"],
        ["Banane", "Mangue", "Banana", "Mango"], ["Fraise", "Framboise", "Strawberry", "Raspberry"], ["Citron", "Orange", "Lemon", "Orange"]
      ]),
      C("places", "📍", "Lieux", "Places", [
        ["Plage", "Piscine", "Beach", "Swimming pool"], ["Cinéma", "Théâtre", "Cinema", "Theatre"], ["Hôpital", "Pharmacie", "Hospital", "Pharmacy"],
        ["Aéroport", "Gare", "Airport", "Train station"], ["Bibliothèque", "Librairie", "Library", "Bookshop"], ["Supermarché", "Marché", "Supermarket", "Market"],
        ["Prison", "Commissariat", "Prison", "Police station"], ["Château", "Palais", "Castle", "Palace"], ["Zoo", "Ferme", "Zoo", "Farm"],
        ["Stade", "Gymnase", "Stadium", "Gym"], ["Boulangerie", "Pâtisserie", "Bakery", "Cake shop"], ["Fête foraine", "Parc d'attractions", "Funfair", "Theme park"],
        ["Désert", "Savane", "Desert", "Savanna"], ["Volcan", "Montagne", "Volcano", "Mountain"], ["Igloo", "Chalet", "Igloo", "Chalet"],
        ["Station de ski", "Patinoire", "Ski resort", "Ice rink"], ["Camping", "Auberge de jeunesse", "Campsite", "Hostel"],
        ["Discothèque", "Bar", "Nightclub", "Bar"], ["Laverie", "Pressing", "Laundromat", "Dry cleaner"], ["Bureau", "Salle de classe", "Office", "Classroom"],
        ["Église", "Cathédrale", "Church", "Cathedral"], ["Restaurant", "Cantine", "Restaurant", "Canteen"]
      ]),
      C("objects", "🎒", "Objets", "Objects", [
        ["Parapluie", "Imperméable", "Umbrella", "Raincoat"], ["Brosse à dents", "Dentifrice", "Toothbrush", "Toothpaste"], ["Télécommande", "Manette", "Remote control", "Game controller"],
        ["Trottinette", "Vélo", "Scooter", "Bike"], ["Casque audio", "Écouteurs", "Headphones", "Earbuds"], ["Bougie", "Lampe", "Candle", "Lamp"],
        ["Valise", "Sac à dos", "Suitcase", "Backpack"], ["Miroir", "Fenêtre", "Mirror", "Window"], ["Aspirateur", "Balai", "Vacuum cleaner", "Broom"],
        ["Ventilateur", "Climatiseur", "Fan", "Air conditioner"], ["Montre", "Réveil", "Watch", "Alarm clock"], ["Chargeur", "Batterie externe", "Charger", "Power bank"],
        ["Oreiller", "Couverture", "Pillow", "Blanket"], ["Sèche-cheveux", "Lisseur", "Hair dryer", "Straightener"], ["Clé USB", "Disque dur", "USB stick", "Hard drive"],
        ["Cadenas", "Clé", "Padlock", "Key"], ["Tente", "Sac de couchage", "Tent", "Sleeping bag"], ["Stylo", "Crayon", "Pen", "Pencil"],
        ["Ciseaux", "Couteau", "Scissors", "Knife"], ["Lunettes", "Lentilles", "Glasses", "Contact lenses"], ["Téléphone", "Tablette", "Phone", "Tablet"],
        ["Frigo", "Congélateur", "Fridge", "Freezer"], ["Canapé", "Fauteuil", "Sofa", "Armchair"], ["Douche", "Baignoire", "Shower", "Bathtub"]
      ]),
      C("animals", "🐾", "Animaux", "Animals", [
        ["Chat", "Lion", "Cat", "Lion"], ["Chien", "Loup", "Dog", "Wolf"], ["Dauphin", "Requin", "Dolphin", "Shark"], ["Aigle", "Faucon", "Eagle", "Falcon"],
        ["Grenouille", "Crapaud", "Frog", "Toad"], ["Abeille", "Guêpe", "Bee", "Wasp"], ["Cheval", "Âne", "Horse", "Donkey"], ["Tortue", "Escargot", "Turtle", "Snail"],
        ["Lapin", "Hamster", "Rabbit", "Hamster"], ["Papillon", "Libellule", "Butterfly", "Dragonfly"],
        ["Singe", "Gorille", "Monkey", "Gorilla"], ["Vache", "Chèvre", "Cow", "Goat"], ["Éléphant", "Rhinocéros", "Elephant", "Rhino"],
        ["Girafe", "Zèbre", "Giraffe", "Zebra"], ["Serpent", "Lézard", "Snake", "Lizard"], ["Poule", "Canard", "Chicken", "Duck"], ["Ours", "Panda", "Bear", "Panda"]
      ]),
      C("jobs", "💼", "Métiers", "Jobs", [
        ["Médecin", "Infirmier", "Doctor", "Nurse"], ["Pompier", "Policier", "Firefighter", "Police officer"], ["Boulanger", "Pâtissier", "Baker", "Pastry chef"],
        ["Pilote", "Hôtesse de l'air", "Pilot", "Flight attendant"], ["Professeur", "Directeur d'école", "Teacher", "Head teacher"], ["Cuisinier", "Serveur", "Chef", "Waiter"],
        ["Avocat", "Juge", "Lawyer", "Judge"], ["Coiffeur", "Barbier", "Hairdresser", "Barber"], ["Plombier", "Électricien", "Plumber", "Electrician"],
        ["Astronaute", "Pilote de chasse", "Astronaut", "Fighter pilot"], ["Acteur", "Chanteur", "Actor", "Singer"], ["Dentiste", "Opticien", "Dentist", "Optician"],
        ["Journaliste", "Écrivain", "Journalist", "Writer"], ["Facteur", "Livreur", "Postman", "Delivery driver"], ["Vétérinaire", "Éleveur", "Vet", "Farmer"],
        ["Footballeur", "Arbitre", "Footballer", "Referee"], ["Architecte", "Maçon", "Architect", "Builder"], ["Influenceur", "Youtubeur", "Influencer", "YouTuber"]
      ]),
      C("sports", "⚽", "Sports & loisirs", "Sports & hobbies", [
        ["Football", "Rugby", "Football", "Rugby"], ["Tennis", "Badminton", "Tennis", "Badminton"], ["Basket", "Handball", "Basketball", "Handball"],
        ["Natation", "Plongée", "Swimming", "Diving"], ["Ski", "Snowboard", "Skiing", "Snowboarding"], ["Boxe", "Judo", "Boxing", "Judo"],
        ["Yoga", "Pilates", "Yoga", "Pilates"], ["Vélo", "Course à pied", "Cycling", "Running"], ["Échecs", "Dames", "Chess", "Checkers"],
        ["Bowling", "Billard", "Bowling", "Pool"], ["Karaoké", "Blind-test", "Karaoke", "Music quiz"], ["Surf", "Skate", "Surfing", "Skateboarding"],
        ["Escalade", "Randonnée", "Climbing", "Hiking"], ["Danse", "Zumba", "Dancing", "Zumba"],
        ["Jeux vidéo", "Jeux de société", "Video games", "Board games"], ["Golf", "Mini-golf", "Golf", "Mini golf"], ["Ping-pong", "Baby-foot", "Table tennis", "Table football"]
      ]),
      C("residence", "🏠", "La résidence", "Residence life", [
        ["Salle cinéma", "Salle commune", "Cinema room", "Common room"], ["Laverie", "Séchoir", "Laundry room", "Drying rack"], ["Ascenseur", "Escalier", "Lift", "Stairs"],
        ["Colocataire", "Voisin", "Flatmate", "Neighbour"], ["Soirée pizza", "Apéro", "Pizza night", "Drinks party"], ["Wi-Fi", "Box internet", "Wi-Fi", "Router"],
        ["Boîte aux lettres", "Colis", "Letterbox", "Parcel"], ["Badge", "Clé", "Key fob", "Key"], ["Projecteur", "Télévision", "Projector", "TV"],
        ["Imprimante", "Scanner", "Printer", "Scanner"], ["Poubelle", "Tri sélectif", "Bin", "Recycling"], ["Parking", "Garage à vélos", "Car park", "Bike shed"],
        ["Sapin de Noël", "Guirlande", "Christmas tree", "Fairy lights"], ["Secret Santa", "Calendrier de l'Avent", "Secret Santa", "Advent calendar"], ["Gardien", "Propriétaire", "Caretaker", "Landlord"]
      ]),
      C("movies", "🎬", "Films & séries", "Films & series", [
        ["Titanic", "Avatar", "Titanic", "Avatar"], ["Harry Potter", "Le Seigneur des anneaux", "Harry Potter", "The Lord of the Rings"], ["Star Wars", "Star Trek", "Star Wars", "Star Trek"],
        ["Le Roi Lion", "Le Livre de la jungle", "The Lion King", "The Jungle Book"], ["La Reine des neiges", "Raiponce", "Frozen", "Tangled"], ["Batman", "Spider-Man", "Batman", "Spider-Man"],
        ["Friends", "How I Met Your Mother", "Friends", "How I Met Your Mother"], ["Stranger Things", "Mercredi", "Stranger Things", "Wednesday"],
        ["La Casa de Papel", "Lupin", "Money Heist", "Lupin"], ["Shrek", "L'Âge de glace", "Shrek", "Ice Age"], ["Les Simpson", "Les Griffin", "The Simpsons", "Family Guy"],
        ["Toy Story", "Cars", "Toy Story", "Cars"], ["Jurassic Park", "King Kong", "Jurassic Park", "King Kong"], ["Pirates des Caraïbes", "Indiana Jones", "Pirates of the Caribbean", "Indiana Jones"],
        ["Le Loup-Garou (émission)", "Koh-Lanta", "Werewolf (TV show)", "Survivor"], ["Barbie", "Oppenheimer", "Barbie", "Oppenheimer"]
      ]),
      C("christmas", "🎄", "Noël & fêtes", "Christmas & holidays", [
        ["Père Noël", "Lutin", "Santa Claus", "Elf"], ["Bûche", "Galette des rois", "Yule log", "King cake"],
        ["Cadeau", "Chaussette", "Present", "Stocking"], ["Renne", "Traîneau", "Reindeer", "Sleigh"], ["Bonhomme de neige", "Igloo", "Snowman", "Igloo"],
        ["Réveillon", "Nouvel an", "Christmas Eve", "New Year's Eve"], ["Champagne", "Vin chaud", "Champagne", "Mulled wine"], ["Guirlande", "Boule de Noël", "Tinsel", "Bauble"],
        ["Halloween", "Carnaval", "Halloween", "Carnival"], ["Feu d'artifice", "Pétard", "Fireworks", "Firecracker"], ["Pâques", "Chasse aux œufs", "Easter", "Egg hunt"]
      ]),
      C("brands", "🏷️", "Marques & apps", "Brands & apps", [
        ["Instagram", "TikTok", "Instagram", "TikTok"], ["WhatsApp", "Messenger", "WhatsApp", "Messenger"], ["Netflix", "Disney+", "Netflix", "Disney+"],
        ["McDonald's", "Burger King", "McDonald's", "Burger King"], ["Coca-Cola", "Pepsi", "Coca-Cola", "Pepsi"], ["Nike", "Adidas", "Nike", "Adidas"],
        ["Apple", "Samsung", "Apple", "Samsung"], ["Google", "Wikipédia", "Google", "Wikipedia"], ["Spotify", "Deezer", "Spotify", "Apple Music"],
        ["Uber", "Taxi", "Uber", "Taxi"], ["Amazon", "Vinted", "Amazon", "eBay"], ["Lego", "Playmobil", "Lego", "Playmobil"],
        ["PlayStation", "Xbox", "PlayStation", "Xbox"], ["IKEA", "Leroy Merlin", "IKEA", "B&Q"],
      ])
    ],
    // Variante « Questions » : l'imposteur reçoit une question différente mais qui appelle le même type de réponse
    questions: [
      ["Combien d'heures dors-tu par nuit ?", "Combien d'heures passes-tu sur ton téléphone par jour ?", "How many hours do you sleep a night?", "How many hours a day do you spend on your phone?"],
      ["Quel est ton plat préféré ?", "Quel plat ne mangerais-tu jamais ?", "What's your favourite dish?", "What dish would you never eat?"],
      ["Dans quel pays rêves-tu de vivre ?", "Dans quel pays as-tu déjà été en vacances ?", "Which country would you love to live in?", "Which country have you been to on holiday?"],
      ["À quel âge as-tu eu ton premier téléphone ?", "À quel âge aimerais-tu prendre ta retraite ?", "How old were you when you got your first phone?", "At what age would you like to retire?"],
      ["Quel animal serais-tu ?", "Quel animal te fait le plus peur ?", "Which animal would you be?", "Which animal scares you the most?"],
      ["Combien de cafés bois-tu par jour ?", "Combien de fois par semaine fais-tu du sport ?", "How many coffees do you drink a day?", "How many times a week do you exercise?"],
      ["Quel super-pouvoir voudrais-tu ?", "Quel métier rêvais-tu de faire enfant ?", "Which superpower would you like?", "What job did you dream of as a kid?"],
      ["Quelle est ta saison préférée ?", "À quelle saison es-tu né·e ?", "What's your favourite season?", "Which season were you born in?"],
      ["Quel film pourrais-tu revoir 10 fois ?", "Quel est le dernier film que tu as vu ?", "Which film could you watch 10 times?", "What's the last film you watched?"],
      ["Quelle couleur porterais-tu toute ta vie ?", "Quelle est la couleur de ta brosse à dents ?", "Which colour would you wear all your life?", "What colour is your toothbrush?"],
      ["Combien de personnes inviterais-tu à ton anniversaire ?", "Combien de contacts as-tu dans ton téléphone (en centaines) ?", "How many people would you invite to your birthday?", "How many contacts are in your phone (in hundreds)?"],
      ["Quelle est ta chanson pour danser ?", "Quelle chanson chantes-tu sous la douche ?", "What's your song to dance to?", "What song do you sing in the shower?"],
      ["Qu'emportes-tu sur une île déserte ?", "Qu'oublies-tu toujours en partant de chez toi ?", "What would you take to a desert island?", "What do you always forget when you leave home?"],
      ["À quelle heure te lèves-tu le week-end ?", "À quelle heure manges-tu le soir ?", "What time do you get up at weekends?", "What time do you have dinner?"],
      ["Quel est ton emoji préféré ?", "Quel emoji utilises-tu pour te moquer ?", "What's your favourite emoji?", "Which emoji do you use to tease people?"],
      ["Note ta cuisine sur 10", "Note ton chant sur 10", "Rate your cooking out of 10", "Rate your singing out of 10"],
      ["Quel est le meilleur endroit de la résidence ?", "Où ranges-tu tes clés ?", "What's the best spot in the residence?", "Where do you keep your keys?"],
      ["Quel prénom donnerais-tu à un chat ?", "Quel est le prénom de ton premier amour ?", "What name would you give a cat?", "What was your first crush's name?"],
      ["Combien de temps tiens-tu sans sucre ?", "Combien de temps tiens-tu sans parler ?", "How long can you last without sugar?", "How long can you last without talking?"],
      ["Quel est ton jeu de société préféré ?", "À quel jeu triches-tu le plus ?", "What's your favourite board game?", "Which game do you cheat at the most?"]
    ]
  };
  /* Suite de la banque : une paire par ligne, « mot | mot proche | word | close word ». */
  const PLUS = {
    food: `
Quiche|Tarte salée|Quiche|Savoury pie
Croque-monsieur|Panini|Toastie|Panini
Bière|Cidre|Beer|Cider
Vin rouge|Vin blanc|Red wine|White wine
Thé|Tisane|Tea|Herbal tea
Limonade|Eau gazeuse|Lemonade|Sparkling water
Jus d'orange|Smoothie|Orange juice|Smoothie
Lait|Crème|Milk|Cream
Beurre|Margarine|Butter|Margarine
Riz|Semoule|Rice|Couscous
Purée|Gratin dauphinois|Mashed potato|Potato gratin
Tomate|Poivron|Tomato|Pepper
Concombre|Courgette|Cucumber|Courgette
Oignon|Ail|Onion|Garlic
Salade|Épinards|Lettuce|Spinach
Brocoli|Chou-fleur|Broccoli|Cauliflower
Petits pois|Haricots verts|Peas|Green beans
Lentilles|Pois chiches|Lentils|Chickpeas
Champignon|Truffe|Mushroom|Truffle
Pomme|Poire|Apple|Pear
Pêche|Abricot|Peach|Apricot
Cerise|Raisin|Cherry|Grape
Pastèque|Melon|Watermelon|Melon
Ananas|Noix de coco|Pineapple|Coconut
Kiwi|Fruit de la passion|Kiwi|Passion fruit
Avocat (le fruit)|Olive|Avocado|Olive
Noisette|Amande|Hazelnut|Almond
Cacahuète|Noix de cajou|Peanut|Cashew
Saucisse|Merguez|Sausage|Chorizo
Jambon|Saucisson|Ham|Salami
Poulet rôti|Nuggets|Roast chicken|Nuggets
Steak|Côtelette|Steak|Chop
Saumon|Thon|Salmon|Tuna
Crevette|Homard|Prawn|Lobster
Moules|Huîtres|Mussels|Oysters
Soupe|Velouté|Soup|Broth
Ketchup|Mayonnaise|Ketchup|Mayonnaise
Sel|Poivre|Salt|Pepper
Sucre|Miel|Sugar|Honey
Vinaigre|Huile d'olive|Vinegar|Olive oil
Cookie|Brownie|Cookie|Brownie
Donut|Beignet|Doughnut|Churro
Macaron|Meringue|Macaron|Meringue
Éclair|Chou à la crème|Éclair|Cream puff
Tiramisu|Cheesecake|Tiramisu|Cheesecake
Mousse au chocolat|Crème brûlée|Chocolate mousse|Crème brûlée
Bonbon|Chewing-gum|Sweet|Chewing gum
Sucette|Caramel|Lollipop|Caramel
Céréales|Muesli|Cereal|Granola
Nems|Rouleaux de printemps|Fried spring rolls|Fresh spring rolls
Curry|Chili con carne|Curry|Chilli con carne
Falafel|Houmous|Falafel|Hummus
Bubble tea|Milkshake|Bubble tea|Milkshake
Choucroute|Cassoulet|Sauerkraut|Bean stew`,
    places: `
Parc|Jardin botanique|Park|Botanical garden
Forêt|Jungle|Forest|Jungle
Rivière|Canal|River|Canal
Océan|Mer|Ocean|Sea
Grotte|Tunnel|Cave|Tunnel
Phare|Tour de contrôle|Lighthouse|Control tower
Métro|Tramway|Underground|Tram
Arrêt de bus|Station de taxis|Bus stop|Taxi rank
Autoroute|Périphérique|Motorway|Ring road
Station-service|Garage|Petrol station|Garage
Banque|Bureau de poste|Bank|Post office
École|Collège|Primary school|Secondary school
Université|Lycée|University|Sixth form
Crèche|École maternelle|Nursery|Preschool
Cour de récré|Aire de jeux|Schoolyard|Playground
Maison hantée|Manoir|Haunted house|Manor
Hôtel|Airbnb|Hotel|Airbnb
Spa|Hammam|Spa|Sauna
Salle de concert|Opéra|Concert hall|Opera house
Casino|Salle d'arcade|Casino|Arcade
Karting|Circuit automobile|Go-kart track|Racetrack
Bowling|Laser game|Bowling alley|Laser tag arena
Cirque|Zoo|Circus|Zoo
Aquarium|Parc aquatique|Aquarium|Water park
Lune|Mars|Moon|Mars
Usine|Entrepôt|Factory|Warehouse
Cuisine|Salle à manger|Kitchen|Dining room
Salon|Chambre|Living room|Bedroom
Salle de bain|Toilettes|Bathroom|Toilet
Cave|Grenier|Basement|Attic
Balcon|Terrasse|Balcony|Terrace
Toit|Cheminée|Roof|Chimney
Couloir|Hall d'entrée|Corridor|Lobby
Studio|Loft|Studio flat|Loft
Gratte-ciel|Tour Eiffel|Skyscraper|Eiffel Tower
Banlieue|Centre-ville|Suburb|City centre
Café|Salon de thé|Café|Tea room
Fast-food|Food truck|Fast-food place|Food truck
Boucherie|Poissonnerie|Butcher's|Fishmonger's
Friperie|Brocante|Vintage shop|Flea market
Centre commercial|Grand magasin|Shopping centre|Department store
Salle d'attente|File d'attente|Waiting room|Queue
Piste de danse|Scène|Dance floor|Stage
Vestiaire|Cabine d'essayage|Changing room|Fitting room
Mosquée|Temple|Mosque|Temple
Pôle Nord|Pôle Sud|North Pole|South Pole`,
    objects: `
Fourchette|Cuillère|Fork|Spoon
Assiette|Bol|Plate|Bowl
Verre|Tasse|Glass|Mug
Casserole|Poêle|Saucepan|Frying pan
Four|Micro-ondes|Oven|Microwave
Grille-pain|Appareil à raclette|Toaster|Sandwich maker
Bouilloire|Cafetière|Kettle|Coffee machine
Tire-bouchon|Décapsuleur|Corkscrew|Bottle opener
Lave-vaisselle|Lave-linge|Dishwasher|Washing machine
Cintre|Porte-manteau|Hanger|Coat rack
Lit|Hamac|Bed|Hammock
Table|Bureau|Table|Desk
Chaise|Tabouret|Chair|Stool
Armoire|Commode|Wardrobe|Chest of drawers
Étagère|Bibliothèque (meuble)|Shelf|Bookcase
Tapis|Paillasson|Rug|Doormat
Rideau|Store|Curtain|Blind
Vase|Pot de fleurs|Vase|Flower pot
Tableau|Affiche|Painting|Poster
Cadre photo|Album photo|Picture frame|Photo album
Calendrier|Agenda|Calendar|Diary
Livre|Magazine|Book|Magazine
Bande dessinée|Manga|Comic book|Manga
Cahier|Bloc-notes|Exercise book|Notepad
Gomme|Correcteur|Rubber|Correction fluid
Colle|Scotch|Glue|Sticky tape
Marteau|Tournevis|Hammer|Screwdriver
Perceuse|Scie|Drill|Saw
Clou|Vis|Nail|Screw
Échelle|Escabeau|Ladder|Stepladder
Corde|Chaîne|Rope|Chain
Lampe de poche|Lampe frontale|Torch|Headlamp
Briquet|Allumette|Lighter|Match
Boussole|GPS|Compass|GPS
Ordinateur portable|Ordinateur fixe|Laptop|Desktop computer
Clavier|Souris|Keyboard|Mouse
Webcam|Appareil photo|Webcam|Camera
Micro|Enceinte|Microphone|Speaker
Drone|Cerf-volant|Drone|Kite
Portefeuille|Porte-monnaie|Wallet|Purse
Carte bancaire|Billet de banque|Bank card|Banknote
Passeport|Carte d'identité|Passport|ID card
Savon|Shampoing|Soap|Shampoo
Rasoir|Pince à épiler|Razor|Tweezers
Peigne|Brosse à cheveux|Comb|Hairbrush
Parfum|Déodorant|Perfume|Deodorant
Rouge à lèvres|Vernis à ongles|Lipstick|Nail polish
Mouchoir|Papier toilette|Tissue|Toilet paper
Pansement|Bandage|Plaster|Bandage
Thermomètre|Balance|Thermometer|Scales
Peluche|Poupée|Teddy bear|Doll
Ballon|Bulle de savon|Balloon|Soap bubble
Puzzle|Rubik's Cube|Jigsaw|Rubik's Cube
Dé|Jeton|Dice|Token`,
    animals: `
Souris|Rat|Mouse|Rat
Tigre|Léopard|Tiger|Leopard
Baleine|Orque|Whale|Killer whale
Pieuvre|Méduse|Octopus|Jellyfish
Hippocampe|Étoile de mer|Seahorse|Starfish
Poisson rouge|Poisson-clown|Goldfish|Clownfish
Mouton|Lama|Sheep|Llama
Cochon|Sanglier|Pig|Wild boar
Cerf|Élan|Deer|Moose
Bison|Taureau|Bison|Bull
Kangourou|Koala|Kangaroo|Koala
Hérisson|Porc-épic|Hedgehog|Porcupine
Taupe|Marmotte|Mole|Groundhog
Loutre|Castor|Otter|Beaver
Blaireau|Raton laveur|Badger|Raccoon
Chauve-souris|Corbeau|Vampire bat|Raven
Pigeon|Mouette|Pigeon|Seagull
Perroquet|Toucan|Parrot|Toucan
Flamant rose|Autruche|Flamingo|Ostrich
Paon|Dinde|Peacock|Turkey
Cygne|Oie|Swan|Goose
Mouche|Moustique|Fly|Mosquito
Araignée|Scorpion|Spider|Scorpion
Coccinelle|Scarabée|Ladybird|Beetle
Mille-pattes|Chenille|Centipede|Caterpillar
Ver de terre|Limace|Earthworm|Slug
Tyrannosaure|Diplodocus|T. rex|Diplodocus
Mammouth|Tigre à dents de sabre|Mammoth|Sabre-toothed tiger
Licorne|Pégase|Unicorn|Pegasus
Dragon|Phénix|Dragon|Phoenix`,
    jobs: `
Psychologue|Coach de vie|Psychologist|Life coach
Ambulancier|Secouriste|Paramedic|First-aider
Détective|Espion|Detective|Spy
Militaire|Gendarme|Soldier|Military policeman
Garde du corps|Videur|Bodyguard|Bouncer
Gardien de prison|Agent de sécurité|Prison guard|Security guard
Agent immobilier|Vendeur de voitures|Estate agent|Car salesman
Caissier|Vendeur|Cashier|Shop assistant
Fleuriste|Jardinier|Florist|Gardener
Boucher|Poissonnier|Butcher|Fishmonger
Pizzaïolo|Crêpier|Pizza maker|Pancake maker
Chauffeur de taxi|Chauffeur de bus|Taxi driver|Bus driver
Conducteur de train|Contrôleur|Train driver|Ticket inspector
Routier|Déménageur|Lorry driver|Removal man
Capitaine de bateau|Pirate|Ship's captain|Pirate
Pêcheur|Chasseur|Fisherman|Hunter
Agriculteur|Vigneron|Farmer|Winemaker
Mécanicien|Garagiste|Mechanic|Garage owner
Éboueur|Balayeur|Dustman|Street sweeper
Développeur|Hacker|Developer|Hacker
Photographe|Caméraman|Photographer|Cameraman
Cascadeur|Acrobate|Stuntman|Acrobat
Clown|Mime|Clown|Mime
Magicien|Hypnotiseur|Magician|Hypnotist
Humoriste|Animateur télé|Comedian|TV host
DJ|Rappeur|DJ|Rapper
Musicien|Chef d'orchestre|Musician|Conductor
Peintre|Sculpteur|Painter|Sculptor
Mannequin|Styliste|Model|Fashion designer
Maquilleur|Tatoueur|Make-up artist|Tattoo artist
Scientifique|Inventeur|Scientist|Inventor
Maître-nageur|Moniteur de ski|Lifeguard|Ski instructor
Entraîneur|Prof de sport|Coach|PE teacher
Président|Ministre|President|Minister
Prêtre|Moine|Priest|Monk
Concierge|Femme de ménage|Caretaker|Cleaner
Baby-sitter|Animateur de colo|Babysitter|Camp counsellor
Stagiaire|Apprenti|Intern|Apprentice
Patron|Secrétaire|Boss|Secretary`,
    sports: `
Volley|Beach-volley|Volleyball|Beach volleyball
Lutte|Sumo|Wrestling|Sumo
Escrime|Tir à l'arc|Fencing|Archery
Marathon|Sprint|Marathon|Sprint
Gymnastique|Trampoline|Gymnastics|Trampolining
Patinage artistique|Danse classique|Figure skating|Ballet
Roller|Trottinette freestyle|Rollerblading|Freestyle scooter
Parachute|Parapente|Skydiving|Paragliding
Saut à l'élastique|Accrobranche|Bungee jumping|Treetop adventure
Ski de fond|Raquettes|Cross-country skiing|Snowshoeing
Luge|Bobsleigh|Luge|Bobsleigh
Formule 1|Rallye|Formula 1|Rally
Moto|Karting|Motorcycling|Go-karting
VTT|BMX|Mountain biking|BMX
Musculation|CrossFit|Weightlifting|CrossFit
Pêche|Chasse|Fishing|Hunting
Jardinage|Bricolage|Gardening|DIY
Cuisine|Pâtisserie|Cooking|Baking
Tricot|Couture|Knitting|Sewing
Peinture|Dessin|Painting|Drawing
Poterie|Sculpture|Pottery|Sculpting
Photo|Vidéo|Photography|Filmmaking
Lecture|Écriture|Reading|Writing
Théâtre|Improvisation|Acting|Improv
Magie|Jonglage|Magic|Juggling
Chorale|Karaoké|Choir|Karaoke
Poker|Belote|Poker|Bridge
Monopoly|Risk|Monopoly|Risk
Uno|Bataille|Uno|Snap
Scrabble|Mots croisés|Scrabble|Crosswords
Sudoku|Puzzle|Sudoku|Jigsaw puzzle
Cluedo|Escape game|Cluedo|Escape room
Loup-garou|Imposteur|Werewolf|Imposter
Cache-cache|Chat perché|Hide-and-seek|Tag
Marelle|Corde à sauter|Hopscotch|Skipping
Paintball|Airsoft|Paintball|Airsoft
Méditation|Sieste|Meditation|Napping
Shopping|Lèche-vitrines|Shopping|Window shopping
Voyage|Road trip|Travelling|Road trip`,
    residence: `
Studio|Chambre|Studio flat|Bedroom
Digicode|Interphone|Door code|Intercom
Clé perdue|Porte claquée|Lost key|Locked out
Machine à laver|Sèche-linge|Washing machine|Tumble dryer
Lessive|Adoucissant|Detergent|Fabric softener
Linge oublié|Chaussette perdue|Forgotten laundry|Lost sock
Alarme incendie|Sonnette|Fire alarm|Doorbell
Extincteur|Détecteur de fumée|Fire extinguisher|Smoke detector
Panne d'ascenseur|Coupure d'électricité|Broken lift|Power cut
Fuite d'eau|Lavabo bouché|Water leak|Blocked sink
Eau chaude|Eau froide|Hot water|Cold water
Déménagement|Emménagement|Moving out|Moving in
Voisin bruyant|Voisin fêtard|Noisy neighbour|Party-loving neighbour
Musique trop forte|Perceuse du dimanche|Loud music|Sunday drilling
Odeur de cuisine|Odeur de poubelle|Cooking smell|Bin smell
Vaisselle sale|Évier plein|Dirty dishes|Full sink
Tour de ménage|Tour de vaisselle|Cleaning rota|Washing-up rota
Livreur perdu|Facteur|Lost delivery driver|Postman
Colis volé|Colis en retard|Stolen parcel|Late parcel
Réception|Bureau du gardien|Reception|Caretaker's office
Tableau d'affichage|Groupe WhatsApp|Notice board|WhatsApp group
Règlement intérieur|Mot dans le hall|House rules|Note in the lobby
Salle de sport|Salle d'étude|Gym|Study room
Jardin partagé|Terrasse commune|Shared garden|Shared terrace
Barbecue|Pique-nique|Barbecue|Picnic
Crémaillère|Fête des voisins|Housewarming|Neighbours' day
Soirée jeux|Soirée film|Game night|Film night
Soirée karaoké|Blind test|Karaoke night|Music quiz
Tournoi de FIFA|Tournoi de ping-pong|FIFA tournament|Table tennis tournament
Atelier cuisine|Repas partagé|Cooking class|Shared meal
Boîte à dons|Troc|Giveaway box|Swap
Boîte à livres|Bibliothèque|Book box|Library
Prêt de sel|Prêt d'œufs|Borrowing salt|Borrowing eggs
Aspirateur partagé|Outils partagés|Shared vacuum|Shared tools
Local poubelles|Local à vélos|Bin room|Bike room
Caméra de surveillance|Vigile|Security camera|Security guard
Double des clés|Serrure|Spare key|Lock
Paillasson|Porte d'entrée|Doormat|Front door
Lit superposé|Canapé-lit|Bunk bed|Sofa bed
Plaque de cuisson|Micro-ondes|Hob|Microwave
Mini-frigo|Glacière|Mini fridge|Cool box
Multiprise|Rallonge|Power strip|Extension lead
Étudiant étranger|Touriste|International student|Tourist
Colocation|Résidence étudiante|Flat-share|Student residence
Chat du quartier|Pigeon du balcon|Local cat|Balcony pigeon`,
    movies: `
Le Parrain|Scarface|The Godfather|Scarface
Matrix|Inception|The Matrix|Inception
Terminator|RoboCop|Terminator|RoboCop
Alien|Predator|Alien|Predator
Retour vers le futur|SOS Fantômes|Back to the Future|Ghostbusters
Forrest Gump|Seul au monde|Forrest Gump|Cast Away
Rocky|Creed|Rocky|Creed
Fast and Furious|Taxi (film)|Fast & Furious|Need for Speed
Mission impossible|James Bond|Mission: Impossible|James Bond
Avengers|Justice League|Avengers|Justice League
Iron Man|Captain America|Iron Man|Captain America
Superman|Wonder Woman|Superman|Wonder Woman
Deadpool|Wolverine|Deadpool|Wolverine
Black Panther|Thor|Black Panther|Thor
Le Joker|Harley Quinn|Joker|Harley Quinn
Twilight|Vampire Diaries|Twilight|The Vampire Diaries
Dune|Interstellar|Dune|Interstellar
Les Dents de la mer|Piranha|Jaws|Piranha
Ça|Chucky|It|Chucky
Scream|Halloween (film)|Scream|Halloween (film)
L'Exorciste|Conjuring|The Exorcist|The Conjuring
Saw|Destination finale|Saw|Final Destination
Maman, j'ai raté l'avion|Le Grinch|Home Alone|The Grinch
Charlie et la chocolaterie|Alice au pays des merveilles|Charlie and the Chocolate Factory|Alice in Wonderland
La La Land|Grease|La La Land|Grease
Intouchables|Bienvenue chez les Ch'tis|The Intouchables|Welcome to the Sticks
Le Dîner de cons|Le Père Noël est une ordure|The Dinner Game|Santa Claus Is a Stinker
Les Visiteurs|Astérix : Mission Cléopâtre|The Visitors|Asterix: Mission Cleopatra
Amélie Poulain|Ratatouille|Amélie|Ratatouille
Le Monde de Nemo|La Petite Sirène|Finding Nemo|The Little Mermaid
Monstres et Cie|Vice-versa|Monsters, Inc.|Inside Out
Là-haut|Wall-E|Up|WALL-E
Aladdin|Hercule|Aladdin|Hercules
Mulan|Pocahontas|Mulan|Pocahontas
Cendrillon|Blanche-Neige|Cinderella|Snow White
La Belle et la Bête|La Belle au bois dormant|Beauty and the Beast|Sleeping Beauty
Vaiana|Encanto|Moana|Encanto
Madagascar|Kung Fu Panda|Madagascar|Kung Fu Panda
Moi, moche et méchant|Les Minions|Despicable Me|Minions
Le Voyage de Chihiro|Mon voisin Totoro|Spirited Away|My Neighbour Totoro
Naruto|One Piece|Naruto|One Piece
Pokémon|Digimon|Pokémon|Digimon
L'Attaque des titans|Demon Slayer|Attack on Titan|Demon Slayer
Bob l'éponge|Les Totally Spies|SpongeBob|Totally Spies
Tom et Jerry|Titi et Grosminet|Tom and Jerry|Tweety and Sylvester
Scooby-Doo|La Famille Addams|Scooby-Doo|The Addams Family
The Walking Dead|The Last of Us|The Walking Dead|The Last of Us
Grey's Anatomy|Dr House|Grey's Anatomy|House
The Office|Brooklyn Nine-Nine|The Office|Brooklyn Nine-Nine
The Big Bang Theory|Malcolm|The Big Bang Theory|Malcolm in the Middle
Kaamelott|Vikings|Kaamelott|Vikings
Gossip Girl|Emily in Paris|Gossip Girl|Emily in Paris
Top Chef|Le Meilleur Pâtissier|Top Chef|Bake Off
The Voice|Star Academy|The Voice|Pop Idol
Les Marseillais|Secret Story|Love Island|Big Brother`,
    christmas: `
Mère Noël|Grand-mère|Mrs Claus|Grandma
Cheminée|Feu de bois|Fireplace|Log fire
Pain d'épices|Biscuit de Noël|Gingerbread|Christmas biscuit
Foie gras|Saumon fumé|Foie gras|Smoked salmon
Marrons chauds|Pommes d'amour|Roasted chestnuts|Toffee apples
Papillote|Chocolats de Noël|Christmas cracker|Christmas chocolates
Marché de Noël|Vide-grenier|Christmas market|Car boot sale
Chant de Noël|Berceuse|Christmas carol|Lullaby
Étoile du sapin|Ange de Noël|Tree star|Christmas angel
Crèche de Noël|Village miniature|Nativity scene|Miniature village
Pull moche|Bonnet de Noël|Ugly jumper|Santa hat
Papier cadeau|Ruban|Wrapping paper|Ribbon
Lettre au Père Noël|Carte de vœux|Letter to Santa|Greetings card
Liste de cadeaux|Liste de courses|Wish list|Shopping list
Pôle Nord|Laponie|North Pole|Lapland
Neige|Verglas|Snow|Black ice
Boule de neige|Bataille d'oreillers|Snowball|Pillow fight
Patin à glace|Luge|Ice skates|Sledge
Film de Noël|Comédie romantique|Christmas film|Romantic comedy
Compte à rebours|Douze coups de minuit|Countdown|Stroke of midnight
Bonnes résolutions|Régime|New Year's resolutions|Diet
Confettis|Serpentins|Confetti|Streamers
Cotillons|Déguisement|Party favours|Costume
Citrouille|Toile d'araignée|Pumpkin|Cobweb
Sorcière|Vampire|Witch|Vampire
Fantôme|Zombie|Ghost|Zombie
Squelette|Momie|Skeleton|Mummy
Bonbons d'Halloween|Œufs en chocolat|Halloween sweets|Chocolate eggs
Lapin de Pâques|Cloches de Pâques|Easter Bunny|Easter bells
Saint-Valentin|Mariage|Valentine's Day|Wedding
Bouquet de fleurs|Boîte de chocolats|Bunch of flowers|Box of chocolates
Bague|Alliance|Ring|Wedding ring
Gâteau d'anniversaire|Pièce montée|Birthday cake|Wedding cake
Bougies d'anniversaire|Cierge magique|Birthday candles|Sparkler
Fête surprise|Enterrement de vie de célibataire|Surprise party|Hen or stag night
Baptême|Baby shower|Christening|Baby shower
Fête des mères|Fête des pères|Mother's Day|Father's Day
Fête de la musique|Festival|World Music Day|Festival
Chandeleur|Mardi gras|Pancake Day|Mardi Gras
Poisson d'avril|Vendredi 13|April Fool's Day|Friday the 13th
Aïd|Ramadan|Eid|Ramadan
Rentrée|Grandes vacances|Back to school|Summer holidays
Remise de diplôme|Bal de promo|Graduation|Prom
Pendaison de crémaillère|Pot de départ|Housewarming|Leaving do`,
    brands: `
Snapchat|BeReal|Snapchat|BeReal
Facebook|LinkedIn|Facebook|LinkedIn
YouTube|Twitch|YouTube|Twitch
Discord|Telegram|Discord|Telegram
Zoom|Skype|Zoom|Skype
Gmail|Outlook|Gmail|Outlook
Google Maps|Waze|Google Maps|Waze
Tinder|Bumble|Tinder|Bumble
Prime Video|Canal+|Prime Video|Sky
Leboncoin|eBay|Gumtree|Craigslist
Shein|Temu|Shein|Temu
Zara|H&M|Zara|H&M
Uniqlo|Primark|Uniqlo|Primark
Levi's|Lacoste|Levi's|Ralph Lauren
Puma|Reebok|Puma|Reebok
Converse|Vans|Converse|Vans
Crocs|Birkenstock|Crocs|Birkenstock
Louis Vuitton|Gucci|Louis Vuitton|Gucci
Chanel|Dior|Chanel|Dior
Rolex|Cartier|Rolex|Cartier
Sephora|L'Oréal|Sephora|L'Oréal
KFC|Popeyes|KFC|Popeyes
Subway|Domino's|Subway|Domino's
Uber Eats|Deliveroo|Uber Eats|Deliveroo
Red Bull|Monster|Red Bull|Monster
Fanta|Orangina|Fanta|Sprite
Oasis|Capri-Sun|Ribena|Capri-Sun
Evian|Perrier|Evian|Perrier
Haribo|Carambar|Haribo|Skittles
Kinder|Milka|Kinder|Milka
Oreo|Prince|Oreo|Digestive
Mars|Snickers|Mars bar|Snickers
Twix|KitKat|Twix|KitKat
M&M's|Smarties|M&M's|Smarties
Pringles|Lay's|Pringles|Doritos
Danone|Yoplait|Danone|Yoplait
Carrefour|Auchan|Tesco|Sainsbury's
Lidl|Aldi|Lidl|Aldi
Monoprix|Franprix|Waitrose|Marks & Spencer
Decathlon|Go Sport|Decathlon|Sports Direct
Fnac|Darty|Waterstones|Currys
Action|Gifi|Poundland|B&M
Tesla|Ferrari|Tesla|Ferrari
Renault|Peugeot|Ford|Vauxhall
BMW|Mercedes|BMW|Mercedes
Porsche|Lamborghini|Porsche|Lamborghini
SNCF|RATP|National Rail|Transport for London
Air France|Ryanair|British Airways|Ryanair
Booking|Airbnb|Booking.com|Airbnb
BlaBlaCar|FlixBus|BlaBlaCar|FlixBus
Nintendo Switch|Game Boy|Nintendo Switch|Game Boy
ChatGPT|Siri|ChatGPT|Siri
AirPods|JBL|AirPods|JBL
GoPro|Polaroid|GoPro|Polaroid
Bic|Post-it|Bic|Post-it
Barbie|Polly Pocket|Barbie|Polly Pocket
PayPal|Lydia|PayPal|Revolut`
  };
  for (const c of W.cats) if (PLUS[c.id]) c.pairs.push(...P(PLUS[c.id]));
  W.cats.push(
    C("countries", "🌍", "Pays & villes", "Countries & cities", P(`
France|Belgique|France|Belgium
Espagne|Portugal|Spain|Portugal
Italie|Grèce|Italy|Greece
Allemagne|Autriche|Germany|Austria
Pays-Bas|Danemark|Netherlands|Denmark
Suède|Norvège|Sweden|Norway
Angleterre|Écosse|England|Scotland
Irlande|Pays de Galles|Ireland|Wales
États-Unis|Canada|United States|Canada
Mexique|Colombie|Mexico|Colombia
Brésil|Argentine|Brazil|Argentina
Cuba|Jamaïque|Cuba|Jamaica
Maroc|Algérie|Morocco|Algeria
Tunisie|Égypte|Tunisia|Egypt
Sénégal|Côte d'Ivoire|Senegal|Ivory Coast
Chine|Japon|China|Japan
Corée du Sud|Corée du Nord|South Korea|North Korea
Thaïlande|Vietnam|Thailand|Vietnam
Inde|Pakistan|India|Pakistan
Australie|Nouvelle-Zélande|Australia|New Zealand
Paris|Londres|Paris|London
Marseille|Nice|Marseille|Nice
Lyon|Bordeaux|Lyon|Bordeaux
Lille|Strasbourg|Lille|Strasbourg
Toulouse|Montpellier|Toulouse|Montpellier
Nantes|Rennes|Nantes|Rennes
Saint-Ouen|Montreuil|Saint-Ouen|Montreuil
Bruxelles|Amsterdam|Brussels|Amsterdam
Rome|Athènes|Rome|Athens
Venise|Florence|Venice|Florence
Barcelone|Madrid|Barcelona|Madrid
Berlin|Vienne|Berlin|Vienna
New York|Chicago|New York|Chicago
Los Angeles|Las Vegas|Los Angeles|Las Vegas
Tokyo|Séoul|Tokyo|Seoul
Dubaï|Doha|Dubai|Doha
Marrakech|Casablanca|Marrakesh|Casablanca
Rio de Janeiro|Buenos Aires|Rio de Janeiro|Buenos Aires
Guadeloupe|Martinique|Guadeloupe|Martinique
La Réunion|Île Maurice|Réunion Island|Mauritius
Bali|Hawaï|Bali|Hawaii`)),
    C("stars", "⭐", "Stars & personnages", "Stars & characters", P(`
Kylian Mbappé|Antoine Griezmann|Kylian Mbappé|Antoine Griezmann
Lionel Messi|Cristiano Ronaldo|Lionel Messi|Cristiano Ronaldo
Zinédine Zidane|Thierry Henry|Zinedine Zidane|Thierry Henry
Pelé|Diego Maradona|Pelé|Diego Maradona
LeBron James|Michael Jordan|LeBron James|Michael Jordan
Tony Parker|Victor Wembanyama|Tony Parker|Victor Wembanyama
Rafael Nadal|Roger Federer|Rafael Nadal|Roger Federer
Teddy Riner|Léon Marchand|Teddy Riner|Léon Marchand
Mohamed Ali|Mike Tyson|Muhammad Ali|Mike Tyson
Beyoncé|Rihanna|Beyoncé|Rihanna
Taylor Swift|Ariana Grande|Taylor Swift|Ariana Grande
Lady Gaga|Katy Perry|Lady Gaga|Katy Perry
Michael Jackson|Prince|Michael Jackson|Prince
Madonna|Britney Spears|Madonna|Britney Spears
Elvis Presley|Johnny Hallyday|Elvis Presley|Johnny Cash
Drake|Eminem|Drake|Eminem
Jay-Z|Snoop Dogg|Jay-Z|Snoop Dogg
Bruno Mars|The Weeknd|Bruno Mars|The Weeknd
Justin Bieber|Harry Styles|Justin Bieber|Harry Styles
Billie Eilish|Dua Lipa|Billie Eilish|Dua Lipa
Aya Nakamura|Angèle|Aya Nakamura|Angèle
Céline Dion|Édith Piaf|Céline Dion|Édith Piaf
Stromae|Orelsan|Stromae|Orelsan
Jul|Soprano|Jul|Soprano
Booba|Kaaris|Booba|Kaaris
Omar Sy|Jamel Debbouze|Omar Sy|Jamel Debbouze
Gad Elmaleh|Kev Adams|Rowan Atkinson|Ricky Gervais
Jean Dujardin|Vincent Cassel|Jean Dujardin|Vincent Cassel
Louis de Funès|Charlie Chaplin|Louis de Funès|Charlie Chaplin
Leonardo DiCaprio|Brad Pitt|Leonardo DiCaprio|Brad Pitt
Tom Cruise|Keanu Reeves|Tom Cruise|Keanu Reeves
Will Smith|Dwayne Johnson|Will Smith|Dwayne Johnson
Angelina Jolie|Scarlett Johansson|Angelina Jolie|Scarlett Johansson
Zendaya|Emma Watson|Zendaya|Emma Watson
Squeezie|Cyprien|MrBeast|PewDiePie
Steve Jobs|Bill Gates|Steve Jobs|Bill Gates
Elon Musk|Jeff Bezos|Elon Musk|Jeff Bezos
Napoléon|Louis XIV|Napoleon|Louis XIV
Jeanne d'Arc|Cléopâtre|Joan of Arc|Cleopatra
Léonard de Vinci|Michel-Ange|Leonardo da Vinci|Michelangelo
Picasso|Van Gogh|Picasso|Van Gogh
Victor Hugo|Molière|Victor Hugo|Shakespeare
Nelson Mandela|Martin Luther King|Nelson Mandela|Martin Luther King
Gandhi|Mère Teresa|Gandhi|Mother Teresa
Charles de Gaulle|Winston Churchill|Charles de Gaulle|Winston Churchill
Neil Armstrong|Thomas Pesquet|Neil Armstrong|Buzz Aldrin
Mario|Sonic|Mario|Sonic
Pikachu|Kirby|Pikachu|Kirby
Lara Croft|Indiana Jones|Lara Croft|Indiana Jones
Mickey|Donald|Mickey Mouse|Donald Duck
Arsène Lupin|Robin des Bois|Arsène Lupin|Robin Hood
Zorro|D'Artagnan|Zorro|D'Artagnan
Dracula|Frankenstein|Dracula|Frankenstein
Peter Pan|Pinocchio|Peter Pan|Pinocchio
Dumbledore|Gandalf|Dumbledore|Gandalf
Dark Vador|Voldemort|Darth Vader|Voldemort
Zeus|Poséidon|Zeus|Poseidon
Thanos|Hulk|Thanos|Hulk`)),
    C("nature", "🌦️", "Nature & météo", "Nature & weather", P(`
Pluie|Grêle|Rain|Hail
Orage|Tempête|Thunderstorm|Storm
Éclair|Tonnerre|Lightning|Thunder
Tornade|Ouragan|Tornado|Hurricane
Brouillard|Nuage|Fog|Cloud
Canicule|Sécheresse|Heatwave|Drought
Arc-en-ciel|Aurore boréale|Rainbow|Northern lights
Soleil|Lune|Sun|Moon
Étoile|Planète|Star|Planet
Lever du soleil|Coucher du soleil|Sunrise|Sunset
Printemps|Été|Spring|Summer
Automne|Hiver|Autumn|Winter
Rose|Tulipe|Rose|Tulip
Tournesol|Marguerite|Sunflower|Daisy
Trèfle|Herbe|Clover|Grass
Palmier|Cocotier|Palm tree|Coconut tree
Feuille|Pétale|Leaf|Petal
Fruit|Légume|Fruit|Vegetable
Caillou|Rocher|Pebble|Rock
Cristal|Diamant|Crystal|Diamond
Or|Argent|Gold|Silver
Lave|Feu|Lava|Fire
Fumée|Vapeur|Smoke|Steam
Vague|Marée|Wave|Tide
Tsunami|Inondation|Tsunami|Flood
Tremblement de terre|Avalanche|Earthquake|Avalanche
Coquillage|Perle|Seashell|Pearl
Toile d'araignée|Ruche|Spider's web|Beehive
Fossile|Dinosaure|Fossil|Dinosaur`)),
    C("clothes", "👕", "Vêtements & mode", "Clothes & fashion", P(`
T-shirt|Débardeur|T-shirt|Tank top
Chemise|Polo|Shirt|Polo shirt
Pull|Sweat à capuche|Jumper|Hoodie
Gilet|Veste|Cardigan|Jacket
Manteau|Doudoune|Coat|Puffer jacket
Blouson en cuir|Veste en jean|Leather jacket|Denim jacket
Costume|Smoking|Suit|Tuxedo
Robe|Jupe|Dress|Skirt
Jean|Pantalon|Jeans|Trousers
Legging|Collants|Leggings|Tights
Jogging|Survêtement|Joggers|Tracksuit
Short|Bermuda|Shorts|Cargo shorts
Pyjama|Peignoir|Pyjamas|Dressing gown
Maillot de bain|Combinaison de plongée|Swimsuit|Wetsuit
Culotte|Caleçon|Knickers|Boxer shorts
Chaussettes|Chaussons|Socks|Slippers
Baskets|Chaussures de foot|Trainers|Football boots
Bottes|Bottes de pluie|Boots|Wellies
Talons aiguilles|Ballerines|Stilettos|Ballet flats
Sandales|Tongs|Sandals|Flip-flops
Bonnet|Cagoule|Beanie|Balaclava
Casquette|Bob|Cap|Bucket hat
Chapeau de paille|Sombrero|Straw hat|Sombrero
Écharpe|Foulard|Scarf|Headscarf
Gants|Moufles|Gloves|Mittens
Cravate|Nœud papillon|Tie|Bow tie
Ceinture|Bretelles|Belt|Braces
Sac à main|Banane (sac)|Handbag|Bumbag
Collier|Bracelet|Necklace|Bracelet
Boucles d'oreilles|Piercing|Earrings|Piercing
Bague|Montre|Ring|Watch
Lunettes de soleil|Masque de ski|Sunglasses|Ski goggles
Tatouage|Henné|Tattoo|Henna
Maquillage|Masque de beauté|Make-up|Face mask
Mascara|Eye-liner|Mascara|Eyeliner
Perruque|Extensions|Wig|Hair extensions
Tresses|Dreadlocks|Braids|Dreadlocks
Barbe|Moustache|Beard|Moustache
Crâne rasé|Calvitie|Shaved head|Baldness
Bouton|Fermeture éclair|Button|Zip
Poche|Capuche|Pocket|Hood
Uniforme|Déguisement|Uniform|Costume
Armure|Gilet pare-balles|Armour|Bulletproof vest`)),
    C("school", "🎓", "École & quotidien", "School & everyday life", P(`
Mathématiques|Physique|Maths|Physics
Histoire|Géographie|History|Geography
Français|Philosophie|French|Philosophy
Anglais|Espagnol|English|Spanish
Musique|Arts plastiques|Music|Art
Devoirs|Révisions|Homework|Revision
Contrôle surprise|Oral|Surprise test|Oral exam
Bac|Brevet|A levels|GCSEs
Examen|Concours|Exam|Competition
Tableau noir|Tableau blanc|Blackboard|Whiteboard
Cartable|Trousse|School bag|Pencil case
Récréation|Pause café|Break time|Coffee break
Délégué|Premier de la classe|Class rep|Top of the class
Heure de colle|Punition|Detention|Punishment
Sortie scolaire|Colonie de vacances|School trip|Summer camp
Stage|Job d'été|Internship|Summer job
CV|Lettre de motivation|CV|Cover letter
Entretien d'embauche|Premier rendez-vous|Job interview|First date
Salaire|Pourboire|Salary|Tip
Grève|Manifestation|Strike|Protest
Télétravail|Visioconférence|Working from home|Video call
Embouteillage|Accident|Traffic jam|Accident
Permis de conduire|Code de la route|Driving licence|Highway code
Avion|Hélicoptère|Plane|Helicopter
Bateau|Sous-marin|Boat|Submarine
Voiture|Camion|Car|Lorry
Réveil|Grasse matinée|Waking up|Lie-in
Sieste|Nuit blanche|Nap|All-nighter
Rêve|Cauchemar|Dream|Nightmare
Petit-déjeuner|Brunch|Breakfast|Brunch
Déjeuner|Dîner|Lunch|Dinner
Rhume|Grippe|Cold|Flu
Mal de tête|Mal de ventre|Headache|Stomach ache
Vaccin|Prise de sang|Vaccine|Blood test
Appel|SMS|Phone call|Text message
Message vocal|Appel vidéo|Voice note|Video chat
Selfie|Photo de groupe|Selfie|Group photo
Mot de passe|Code PIN|Password|PIN code
Virus informatique|Bug|Computer virus|Bug
Blague|Devinette|Joke|Riddle
Secret|Mensonge|Secret|Lie
Rumeur|Ragot|Rumour|Gossip
Dispute|Bagarre|Argument|Fight
Meilleur ami|Âme sœur|Best friend|Soulmate
Frère|Cousin|Brother|Cousin
Mère|Belle-mère|Mother|Mother-in-law
Bisou|Câlin|Kiss|Hug
Rupture|Divorce|Break-up|Divorce
Coup de foudre|Amour secret|Love at first sight|Secret crush
Peur|Stress|Fear|Stress
Colère|Jalousie|Anger|Jealousy
Joie|Fierté|Joy|Pride
Fou rire|Larmes|Giggles|Tears
Loto|Tombola|Lottery|Raffle`))
  );
  W.questions.push(...P(`
Combien de paires de chaussures as-tu ?|Combien de fois as-tu déménagé ?|How many pairs of shoes do you own?|How many times have you moved house?
Combien de langues aimerais-tu parler ?|Combien d'enfants aimerais-tu avoir ?|How many languages would you like to speak?|How many children would you like to have?
Combien de temps passes-tu sous la douche ?|Combien de temps mets-tu à t'endormir ?|How long do you spend in the shower?|How long does it take you to fall asleep?
Combien de réveils mets-tu le matin ?|Combien de fois commandes-tu à manger par mois ?|How many alarms do you set in the morning?|How many times a month do you order food?
Combien d'onglets as-tu ouverts dans ton navigateur ?|Combien de photos prends-tu par semaine ?|How many browser tabs do you have open?|How many photos do you take a week?
À quelle heure te couches-tu ?|À quelle heure es-tu le plus en forme ?|What time do you go to bed?|What time of day are you at your best?
À quel âge as-tu appris à nager ?|À quel âge as-tu arrêté de croire au Père Noël ?|How old were you when you learned to swim?|How old were you when you stopped believing in Santa?
À quel âge est-on vraiment adulte ?|À quel âge aimerais-tu te marier ?|At what age are you really an adult?|At what age would you like to get married?
Combien paierais-tu pour un concert de rêve ?|Combien dépenses-tu en courses par semaine ?|How much would you pay for a dream concert?|How much do you spend on food a week?
Combien coûte ton objet le plus cher ?|Combien voudrais-tu gagner par mois ?|How much did your most expensive object cost?|How much would you like to earn a month?
Quel fruit préfères-tu ?|Quel fruit te représente le mieux ?|What's your favourite fruit?|Which fruit is most like you?
Quel légume détestes-tu ?|Quel légume cuisines-tu le plus ?|Which vegetable do you hate?|Which vegetable do you cook most?
Quelle est ta boisson du matin ?|Quelle est ta boisson de soirée ?|What do you drink in the morning?|What do you drink at a party?
Que mets-tu sur ta pizza ?|Que mets-tu dans ton sandwich ?|What do you put on your pizza?|What do you put in your sandwich?
Quel est ton dessert préféré ?|Quel dessert sais-tu cuisiner ?|What's your favourite dessert?|Which dessert can you make?
Que manges-tu quand tu es triste ?|Que manges-tu devant un film ?|What do you eat when you're sad?|What do you eat while watching a film?
Quel aliment as-tu toujours dans ton frigo ?|Quel aliment emprunterais-tu à un voisin ?|What food is always in your fridge?|What food would you borrow from a neighbour?
Quelle ville aimerais-tu visiter ?|Dans quelle ville ne vivrais-tu jamais ?|Which city would you like to visit?|Which city would you never live in?
Quel moyen de transport préfères-tu ?|Quel moyen de transport te fait peur ?|What's your favourite means of transport?|Which means of transport scares you?
Où passerais-tu des vacances de rêve ?|Où passerais-tu un premier rendez-vous ?|Where would you spend a dream holiday?|Where would you go on a first date?
Où vas-tu quand tu veux être tranquille ?|Où te cacherais-tu pendant un cache-cache ?|Where do you go for peace and quiet?|Where would you hide in a game of hide-and-seek?
Quel objet sauverais-tu d'un incendie ?|Quel objet perds-tu tout le temps ?|Which object would you save from a fire?|Which object do you lose all the time?
Quel objet de ta chambre préfères-tu ?|Quel objet de ta chambre jetterais-tu ?|What's your favourite thing in your room?|What would you throw out of your room?
Quel cadeau aimerais-tu recevoir ?|Quel cadeau offrirais-tu à quelqu'un que tu n'aimes pas ?|What present would you like to get?|What present would you give someone you don't like?
Quel est ton dernier achat ?|Quel achat regrettes-tu ?|What's the last thing you bought?|Which purchase do you regret?
Quelle est ton appli préférée ?|Quelle appli devrais-tu supprimer ?|What's your favourite app?|Which app should you delete?
Quel jeu vidéo préfères-tu ?|À quel jeu vidéo es-tu nul ?|What's your favourite video game?|Which video game are you terrible at?
Quelle série conseilles-tu à tout le monde ?|Quelle série as-tu abandonnée ?|Which series do you recommend to everyone?|Which series did you give up on?
Quel film t'a fait pleurer ?|Quel film t'a fait peur ?|Which film made you cry?|Which film scared you?
Quel personnage de fiction aimerais-tu être ?|Quel personnage de fiction détestes-tu ?|Which fictional character would you like to be?|Which fictional character do you hate?
Avec quelle célébrité dînerais-tu ?|Quelle célébrité te ressemble ?|Which celebrity would you have dinner with?|Which celebrity do you look like?
Quel artiste irais-tu voir en concert ?|Quel artiste ne supportes-tu pas ?|Which artist would you go and see live?|Which artist can't you stand?
Quel sport aimes-tu regarder ?|Quel sport ne feras-tu jamais ?|Which sport do you like watching?|Which sport will you never do?
Quel talent aimerais-tu avoir ?|Quel est ton talent caché ?|Which talent would you like to have?|What's your hidden talent?
Quelle est ta plus grande peur ?|De quoi avais-tu peur enfant ?|What's your biggest fear?|What were you afraid of as a child?
Quelle est ta pire habitude ?|Quelle habitude te dérange chez les autres ?|What's your worst habit?|Which habit bothers you in other people?
Quelle qualité apprécies-tu chez un ami ?|Quelle qualité te manque ?|What quality do you value in a friend?|Which quality do you lack?
Décris-toi en un mot|Décris ton voisin de droite en un mot|Describe yourself in one word|Describe the person on your right in one word
Qui dans le groupe survivrait à une invasion de zombies ?|Qui dans le groupe finira célèbre ?|Who in the group would survive a zombie invasion?|Who in the group will end up famous?
Qui dans le groupe cuisine le mieux ?|Qui dans le groupe est toujours en retard ?|Who in the group is the best cook?|Who in the group is always late?
Quelle matière préférais-tu à l'école ?|En quelle matière étais-tu nul ?|What was your favourite school subject?|Which school subject were you terrible at?
Quel métier ne ferais-tu jamais ?|Quel métier ferais-tu si tu gagnais au loto ?|Which job would you never do?|Which job would you do if you won the lottery?
Quelle corvée détestes-tu ?|Quelle corvée as-tu faite en dernier ?|Which chore do you hate?|Which chore did you do last?
Quel jour de la semaine préfères-tu ?|Quel jour de la semaine fais-tu le ménage ?|What's your favourite day of the week?|Which day do you do the cleaning?
Quel mois préfères-tu ?|Quel mois es-tu le plus fatigué·e ?|What's your favourite month?|Which month are you most tired in?
Quelle fête préfères-tu dans l'année ?|Quelle fête supprimerais-tu ?|What's your favourite celebration of the year?|Which celebration would you scrap?
Que fais-tu en premier le matin ?|Que fais-tu juste avant de dormir ?|What do you do first in the morning?|What do you do just before going to sleep?
Que ferais-tu avec un million d'euros ?|Que ferais-tu s'il te restait un jour à vivre ?|What would you do with a million euros?|What would you do if you had one day left to live?
Que ferais-tu si tu étais invisible ?|Que ferais-tu si tu étais président ?|What would you do if you were invisible?|What would you do if you were president?
Que dis-tu quand tu arrives en retard ?|Que dis-tu quand tu veux partir d'une soirée ?|What do you say when you're late?|What do you say when you want to leave a party?
Quel mot dis-tu trop souvent ?|Quel est ton mot préféré ?|Which word do you say too often?|What's your favourite word?
Quel animal voudrais-tu adopter ?|Quel animal vit sûrement dans la résidence ?|Which animal would you like to adopt?|Which animal surely lives in the residence?
Quel bruit te rend fou ?|Quel bruit t'aide à dormir ?|Which noise drives you mad?|Which noise helps you sleep?
Quelle odeur adores-tu ?|Quelle odeur y a-t-il chez toi en ce moment ?|Which smell do you love?|What does your place smell of right now?
Note ta journée sur 10|Note le rangement de ta chambre sur 10|Rate your day out of 10|Rate how tidy your room is out of 10
Note ton humour sur 10|Note ta patience sur 10|Rate your sense of humour out of 10|Rate your patience out of 10
Note ta danse sur 10|Note ton anglais sur 10|Rate your dancing out of 10|Rate your French out of 10
Quel vêtement portes-tu le plus ?|Quel vêtement n'as-tu jamais osé porter ?|What do you wear most often?|What have you never dared to wear?
À quelle époque aimerais-tu vivre ?|Quelle époque te semble la pire ?|Which era would you like to live in?|Which era seems the worst to you?
Quel est ton souvenir de vacances préféré ?|Quel est ton pire souvenir de voyage ?|What's your favourite holiday memory?|What's your worst travel memory?`));

  /* ----- Mots rigolos : faciles à faire deviner, tirés plus souvent que les autres avec « Au hasard » (fun).
     Les mots -18 (adult) ne sortent que si l'hôte coche la case ou choisit ce thème. ----- */
  const F = (id, emoji, fr, en, t, extra) => Object.assign(C(id, emoji, fr, en, P(t)), extra);
  const FUN = [
    F("body", "💩", "Corps & petits bruits", "Body & funny noises", `
Prout|Rot|Fart|Burp
Caca|Pipi|Poo|Pee
Crotte de nez|Morve|Bogey|Snot
Papier toilette|Lingette|Toilet paper|Wet wipe
Ronflement|Bave|Snoring|Drool
Mauvaise haleine|Pieds qui puent|Bad breath|Smelly feet
Hoquet|Éternuement|Hiccups|Sneeze
Fesses|Ventre|Bum|Belly
Raie des fesses|Nombril|Bum crack|Belly button
Double menton|Bouée|Double chin|Love handles
Poil au nez|Poil aux oreilles|Nose hair|Ear hair
Monosourcil|Moustache|Monobrow|Moustache
Aisselle|Orteil|Armpit|Toe
Diarrhée|Vomi|Diarrhoea|Vomit
Constipation|Indigestion|Constipation|Indigestion
Couche|Pot de bébé|Nappy|Potty
Toilettes bouchées|Toilettes sèches|Blocked toilet|Compost toilet
Brosse à WC|Ventouse|Toilet brush|Plunger
Bouton sur le nez|Verrue|Spot on the nose|Wart
Coup de soleil|Bronzage|Sunburn|Suntan
Chatouilles|Guili-guili|Tickles|Raspberry on the belly
Dentier|Appareil dentaire|False teeth|Braces
Poux|Puces|Lice|Fleas
Transpiration|Auréole|Sweat|Sweat patch
Grimace|Clin d'œil|Funny face|Wink
Gros mot|Insulte|Swear word|Insult
Cérumen|Pellicules|Earwax|Dandruff
Suppositoire|Thermomètre|Suppository|Thermometer
Coussin péteur|Boule puante|Whoopee cushion|Stink bomb
Fuite urinaire|Envie pressante|Little leak|Desperate for the loo
Chauve|Perruque|Bald|Wig
Coupe au bol|Coupe mulet|Bowl cut|Mullet`),
    F("shame", "🙈", "Moments gênants", "Awkward moments", `
Braguette ouverte|Pantalon craqué|Open fly|Split trousers
Râteau|Rupture par SMS|Getting rejected|Breakup by text
Message au mauvais groupe|Appel involontaire|Text to the wrong chat|Pocket call
Ex|Crush|Ex|Crush
Belle-mère|Ex jaloux|Mother-in-law|Jealous ex
Glisser sur une banane|Rater une marche|Slipping on a banana|Missing a step
Persil entre les dents|Rouge à lèvres sur les dents|Spinach in your teeth|Lipstick on your teeth
Étiquette qui dépasse|T-shirt à l'envers|Label sticking out|Inside-out T-shirt
Chaussette trouée|Collant filé|Holey sock|Laddered tights
Porte vitrée|Poteau|Glass door|Lamppost
Selfie raté|Photo d'identité|Failed selfie|Passport photo
Oublier un prénom|Se tromper de prénom|Forgetting a name|Saying the wrong name
Rire à un enterrement|Pleurer à un mariage|Laughing at a funeral|Crying at a wedding
S'endormir au cinéma|S'endormir en cours|Falling asleep at the cinema|Falling asleep in class
Tomber de sa chaise|Tomber du lit|Falling off your chair|Falling out of bed
Parler tout seul|Chanter sous la douche|Talking to yourself|Singing in the shower
Fausse excuse|Mensonge|Fake excuse|Lie
Premier baiser|Premier rendez-vous|First kiss|First date
Lapin (rendez-vous raté)|Retard|Being stood up|Being late
Danse de tonton|Karaoké faux|Dad dancing|Out-of-tune karaoke
Historique internet|Galerie photo|Browser history|Photo gallery
Stalker son ex|Espionner ses voisins|Stalking your ex|Spying on the neighbours
Vieux pseudo|Vieille photo de profil|Old username|Old profile picture
Toilettes sans papier|Toilettes sans verrou|Toilet without paper|Toilet without a lock
Faire semblant de travailler|Faire semblant de dormir|Pretending to work|Pretending to sleep
Radin|Pique-assiette|Cheapskate|Freeloader
Carte refusée|Portefeuille oublié|Card declined|Forgotten wallet
Cadeau pourri|Cadeau recyclé|Rubbish present|Regifted present
Tatouage raté|Coupe de cheveux ratée|Bad tattoo|Bad haircut
Faute de frappe|Correcteur automatique|Typo|Autocorrect
Dragueur lourd|Pot de colle|Sleazy flirt|Clingy person
Câlin gênant|Bise ratée|Awkward hug|Missed cheek kiss`),
    F("party", "🥳", "Soirée & gueule de bois", "Party & hangover", `
Gueule de bois|Trou noir|Hangover|Blackout
Shot|Cocktail|Shot|Cocktail
Tequila|Vodka|Tequila|Vodka
Bière tiède|Vin en brique|Warm beer|Boxed wine
Bière-pong|Jeu à boire|Beer pong|Drinking game
Chenille|Macarena|Conga line|Macarena
Kebab de 4 h du matin|Pizza froide|4 a.m. kebab|Cold pizza
Videur|Barman|Bouncer|Bartender
Boîte de nuit|Boum|Nightclub|School disco
Boule disco|Machine à fumée|Disco ball|Smoke machine
Dernier métro|Uber hors de prix|Last train|Overpriced Uber
Voisin en colère|Police|Angry neighbour|Police
Ami bourré|Ami qui pleure|Drunk friend|Crying friend
Texto bourré|Vocal de 5 minutes|Drunk text|Five-minute voice note
Dormir sur le canapé|Dormir par terre|Sleeping on the sofa|Sleeping on the floor
Doliprane|Grand verre d'eau|Paracetamol|Big glass of water
Soirée pyjama|Soirée déguisée|Pyjama party|Fancy dress party
Enterrement de vie de garçon|Mariage|Stag do|Wedding
Témoin de mariage|DJ de mariage|Best man|Wedding DJ
Slow|Rock|Slow dance|Jive
Twerk|Danse du ventre|Twerking|Belly dancing
Chips molles|Cacahuètes du bar|Stale crisps|Bar peanuts
Glaçon|Paille|Ice cube|Straw
Limbo|Chaises musicales|Limbo|Musical chairs
Action ou vérité|Je n'ai jamais|Truth or dare|Never have I ever
Tournée générale|Addition|Round of drinks|Bill
Bob (qui conduit)|Taxi|Designated driver|Taxi
Playlist pourrie|Enceinte trop forte|Awful playlist|Speaker too loud
Toilettes du bar|Toilettes de chantier|Bar toilets|Portable toilets
Gobelet|Canette|Plastic cup|Can
Ami relou|Tonton bourré|Annoying friend|Drunk uncle
Danser sur la table|Dormir sur la table|Dancing on the table|Sleeping on the table`),
    F("silly", "🤪", "N'importe quoi", "Pure nonsense", `
Slip|Couche-culotte|Underpants|Nappy pants
Claquettes-chaussettes|Crocs|Socks and sliders|Crocs
Banane (sac)|Sac plastique|Bumbag|Plastic bag
Nain de jardin|Flamant en plastique|Garden gnome|Plastic flamingo
Canard en plastique|Bouée licorne|Rubber duck|Unicorn float
Poulet en plastique|Fausse moustache|Rubber chicken|Fake moustache
Tapette à mouches|Raquette électrique|Fly swatter|Electric swatter
Concombre|Cornichon|Cucumber|Gherkin
Pizza ananas|Pizza Nutella|Pineapple pizza|Nutella pizza
Camembert|Roquefort|Camembert|Blue cheese
Escargots à l'ail|Cuisses de grenouille|Garlic snails|Frogs' legs
Zombie|Vampire|Zombie|Vampire
Extraterrestre|Fantôme|Alien|Ghost
Sirène|Licorne|Mermaid|Unicorn
Petite souris|Père Noël|Tooth fairy|Father Christmas
Pigeon|Rat|Pigeon|Rat
Cafard|Moustique|Cockroach|Mosquito
Chat obèse|Chihuahua|Fat cat|Chihuahua
Mamie|Papi|Grandma|Grandpa
Mamie gangster|Papi motard|Gangster grandma|Biker grandpa
Bébé qui hurle|Chien qui aboie|Screaming baby|Barking dog
Trampoline|Château gonflable|Trampoline|Bouncy castle
Toboggan|Balançoire|Slide|Swing
Autotamponneuses|Grand huit|Bumper cars|Roller coaster
Trottinette|Déambulateur|Scooter|Walking frame
Caddie|Brouette|Shopping trolley|Wheelbarrow
Tractopelle|Tondeuse|Digger|Lawnmower
Karaté|Danse classique|Karate|Ballet
Bagarre de polochons|Bataille d'eau|Pillow fight|Water fight
Tarte à la crème|Peau de banane|Custard pie|Banana skin
Télé-réalité|Télé-achat|Reality TV|Teleshopping
Horoscope|Voyante|Horoscope|Fortune teller
Slip de bain|Short de bain|Swimming trunks|Board shorts
Bob Ricard|Casquette à hélice|Bucket hat|Propeller cap
Nudiste|Exhibitionniste|Nudist|Streaker
Superman|Homme en collants|Superman|Man in tights
Perroquet|Belle-mère bavarde|Parrot|Chatty mother-in-law
Aspirateur|Trompette|Vacuum cleaner|Trumpet`)
  ].map((k) => Object.assign(k, { fun: true }));
  const ADULT = F("adult", "🔞", "Coquin (-18)", "Naughty (18+)", `
Préservatif|Pilule|Condom|The pill
String|Boxer|Thong|Boxers
Porte-jarretelles|Bas résille|Suspenders|Fishnets
Strip-tease|Pole dance|Striptease|Pole dancing
Menottes|Fouet|Handcuffs|Whip
Sextoy|Menottes en fourrure|Sex toy|Fluffy handcuffs
Vibromasseur|Brosse à dents électrique|Vibrator|Electric toothbrush
Lubrifiant|Huile de massage|Lube|Massage oil
Kamasutra|Yoga|Kama Sutra|Yoga
Levrette|Missionnaire|Doggy style|Missionary
Coup d'un soir|Sexfriend|One-night stand|Friend with benefits
Plan à trois|Échangisme|Threesome|Swinging
Sexto|Nude|Sext|Nude
Film porno|Film romantique|Porn film|Romantic film
Orgasme|Fou rire|Orgasm|Giggling fit
Simuler|Mentir|Faking it|Lying
Gémissement|Cri|Moan|Scream
Préliminaires|Apéro|Foreplay|Starters
Éjaculation|Bouchon de champagne|Ejaculation|Champagne cork
Érection|Tour Eiffel|Erection|Eiffel Tower
Viagra|Café|Viagra|Coffee
Suçon|Bleu|Love bite|Bruise
Fessée|Claque|Spanking|Slap
Sex-shop|Magasin de jouets|Sex shop|Toy shop
Love hotel|Camping|Love hotel|Campsite
Soutien-gorge|Nuisette|Bra|Nightie
Amant dans le placard|Voisin indiscret|Lover in the wardrobe|Nosy neighbour
Infidélité|Couple libre|Cheating|Open relationship
Strip-poker|Action ou vérité|Strip poker|Truth or dare
Bain de minuit|Plage nudiste|Skinny dipping|Nudist beach
Jacuzzi à deux|Douche à deux|Hot tub for two|Shower for two
Sexe dans la voiture|Sexe à la plage|Car sex|Beach sex
Lit qui grince|Voisins bruyants|Creaky bed|Noisy neighbours
Panne sexuelle|Panne de voiture|Bedroom breakdown|Car breakdown
Test de grossesse|Test de dépistage|Pregnancy test|STI test
Gynécologue|Dentiste|Gynaecologist|Dentist
Seins|Fesses|Boobs|Bum
Zizi|Zézette|Willy|Fanny
Testicules|Noisettes|Testicles|Nuts
Épilation du maillot|Épilation du torse|Bikini wax|Chest wax
Tinder|Speed dating|Tinder|Speed dating
Infirmière sexy|Pompier sexy|Sexy nurse|Sexy firefighter
Chippendale|Danseuse de cabaret|Male stripper|Cabaret dancer
Talons aiguilles|Cuissardes|Stilettos|Thigh-high boots
Chantilly|Chocolat fondu|Whipped cream|Melted chocolate
Bandeau sur les yeux|Cravate|Blindfold|Tie
Jeu de rôle|Déguisement|Role play|Costume
Walk of shame|Gueule de bois|Walk of shame|Hangover
Abstinence|Régime|Abstinence|Diet
Première fois|Premier baiser|First time|First kiss`, { adult: true });
  W.cats = [...FUN, ...W.cats, ADULT];

  W.questions.push(...P(`
Combien de minutes passes-tu aux toilettes ?|Combien de minutes dure ta douche ?|How many minutes do you spend on the toilet?|How many minutes does your shower last?
Quelle est ton excuse préférée pour ne pas sortir ?|Quelle est ton excuse préférée quand tu es en retard ?|What's your favourite excuse for not going out?|What's your favourite excuse when you're late?
Que cries-tu quand tu te cognes l'orteil ?|Que cries-tu devant un match ?|What do you shout when you stub your toe?|What do you shout when watching a match?
Combien de jours peux-tu porter le même jean ?|Combien de jours tiendrais-tu sans te laver ?|How many days can you wear the same jeans?|How many days would you last without washing?
Que ferais-tu avec un clone de toi ?|Que ferais-tu avec un majordome ?|What would you do with a clone of yourself?|What would you do with a butler?
Quel serait ton nom de catcheur ?|Quel serait ton nom de DJ ?|What would your wrestler name be?|What would your DJ name be?
Que manges-tu en cachette ?|Que manges-tu à 4 h du matin ?|What do you eat in secret?|What do you eat at 4 a.m.?
Quel animal ronfle comme toi ?|Quel animal danse comme toi ?|Which animal snores like you?|Which animal dances like you?
Qui dans le groupe pète et accuse le chien ?|Qui dans le groupe finit la soirée sur la table ?|Who in the group farts and blames the dog?|Who in the group ends the night on the table?
Qui dans le groupe tiendrait le moins longtemps en prison ?|Qui dans le groupe se ferait virer de Koh-Lanta en premier ?|Who in the group would last the least time in prison?|Who in the group would be voted off Survivor first?
Note ton odeur après le sport sur 10|Note ton niveau de drague sur 10|Rate your smell after sport out of 10|Rate your flirting skills out of 10
Que dirait ton chat s'il parlait ?|Que dirait ton lit s'il parlait ?|What would your cat say if it could talk?|What would your bed say if it could talk?
Quel objet lancerais-tu sur ton voisin ?|Quel objet offrirais-tu à ton ex ?|What would you throw at your neighbour?|What would you give your ex?
Quel est ton pire achat après minuit ?|Quel est ton pire cadeau reçu ?|What's your worst after-midnight purchase?|What's the worst present you've received?
Que fais-tu quand personne ne te regarde ?|Que fais-tu dans un ascenseur vide ?|What do you do when nobody's watching?|What do you do in an empty lift?
Quel mot décrit ta tête au réveil ?|Quel mot décrit ta tête en soirée ?|Which word describes your face when you wake up?|Which word describes your face at a party?
Combien de verres avant de danser ?|Combien de verres avant d'appeler ton ex ?|How many drinks before you dance?|How many drinks before you call your ex?
Quelle chanson as-tu honte d'aimer ?|Quelle chanson mets-tu pour faire partir les invités ?|Which song are you ashamed to love?|Which song do you play to make guests leave?`));
  // questions -18 : mêmes règles que les mots -18
  W.adultQuestions = P(`
Où as-tu fait l'amour de plus insolite ?|Où as-tu dormi de plus insolite ?|Where's the strangest place you've had sex?|Where's the strangest place you've slept?
Combien de temps durent tes préliminaires ?|Combien de temps mets-tu à te préparer pour sortir ?|How long does your foreplay last?|How long do you take to get ready to go out?
Quelle partie du corps regardes-tu en premier ?|Quelle partie de ton corps préfères-tu ?|Which body part do you look at first?|Which part of your body do you like best?
Quelle tenue te fait craquer chez l'autre ?|Quelle tenue portes-tu pour dormir ?|Which outfit on someone else drives you wild?|What do you wear to sleep?
Note ton dernier coup d'un soir sur 10|Note ton dernier restaurant sur 10|Rate your last one-night stand out of 10|Rate your last restaurant out of 10
Que dis-tu juste après l'amour ?|Que dis-tu en sortant de table ?|What do you say right after sex?|What do you say when you leave the table?
Quel accessoire mettrais-tu dans la chambre ?|Quel accessoire emporterais-tu en vacances ?|Which accessory would you bring to the bedroom?|Which accessory would you take on holiday?
Quel métier te fait fantasmer ?|Quel métier te fait peur ?|Which job is your fantasy?|Which job scares you?
Quelle musique mets-tu pour une nuit torride ?|Quelle musique mets-tu pour faire le ménage ?|What music do you play for a steamy night?|What music do you play when cleaning?
Combien de rendez-vous avant de passer au lit ?|Combien de rendez-vous avant de présenter tes parents ?|How many dates before going to bed together?|How many dates before meeting the parents?
Qui dans le groupe a le tiroir le plus coquin ?|Qui dans le groupe a le frigo le plus vide ?|Who in the group has the naughtiest drawer?|Who in the group has the emptiest fridge?
Quel surnom donnes-tu au lit ?|Quel surnom te donnait ta mère ?|Which nickname do you use in bed?|Which nickname did your mum give you?`);
})();
