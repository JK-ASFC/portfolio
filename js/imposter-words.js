/* LEONE — L'Imposteur : banque de mots (FR / EN).
   Chaque paire = [mot des civils, mot proche (Undercover)] en français puis en anglais.
   Les questions : [question des civils, question de l'imposteur] (réponses compatibles, pour bluffer).
   La même banque est copiée dans supabase.sql (table imp_words) par tools/imposter-sql.js
   pour les parties en ligne : le serveur tire le mot, personne ne le voit à l'avance. */
(function () {
  "use strict";
  const C = (id, emoji, fr, en, pairs) => ({ id, emoji, fr, en, pairs });
  window.LEONE_IMP_WORDS = {
    cats: [
      C("food", "🍕", "Bouffe", "Food", [
        ["Pizza", "Tarte flambée", "Pizza", "Flatbread"], ["Sushi", "Maki", "Sushi", "Poke bowl"], ["Crêpe", "Gaufre", "Pancake", "Waffle"],
        ["Tacos", "Burrito", "Taco", "Burrito"], ["Raclette", "Fondue", "Raclette", "Fondue"], ["Burger", "Hot-dog", "Burger", "Hot dog"],
        ["Croissant", "Pain au chocolat", "Croissant", "Brioche"], ["Spaghetti", "Lasagnes", "Spaghetti", "Lasagna"], ["Glace", "Sorbet", "Ice cream", "Sorbet"],
        ["Frites", "Chips", "Fries", "Crisps"], ["Couscous", "Tajine", "Couscous", "Tagine"], ["Kebab", "Shawarma", "Kebab", "Shawarma"],
        ["Pop-corn", "Chips", "Popcorn", "Nachos"], ["Chocolat chaud", "Café", "Hot chocolate", "Coffee"], ["Baguette", "Pain de mie", "Baguette", "Sliced bread"],
        ["Ramen", "Pho", "Ramen", "Pho"], ["Omelette", "Œuf au plat", "Omelette", "Fried egg"], ["Paella", "Risotto", "Paella", "Risotto"],
        ["Nutella", "Confiture", "Nutella", "Jam"], ["Barbe à papa", "Chamallow", "Cotton candy", "Marshmallow"], ["Fromage", "Yaourt", "Cheese", "Yogurt"],
        ["Banane", "Mangue", "Banana", "Mango"], ["Fraise", "Framboise", "Strawberry", "Raspberry"], ["Citron", "Orange", "Lemon", "Orange"]
      ]),
      C("places", "📍", "Lieux", "Places", [
        ["Plage", "Piscine", "Beach", "Swimming pool"], ["Cinéma", "Théâtre", "Cinema", "Theatre"], ["Hôpital", "Pharmacie", "Hospital", "Pharmacy"],
        ["Aéroport", "Gare", "Airport", "Train station"], ["Bibliothèque", "Librairie", "Library", "Bookshop"], ["Supermarché", "Marché", "Supermarket", "Market"],
        ["Prison", "Commissariat", "Prison", "Police station"], ["Château", "Palais", "Castle", "Palace"], ["Zoo", "Ferme", "Zoo", "Farm"],
        ["Stade", "Gymnase", "Stadium", "Gym"], ["Boulangerie", "Pâtisserie", "Bakery", "Cake shop"], ["Fête foraine", "Parc d'attractions", "Funfair", "Theme park"],
        ["Désert", "Savane", "Desert", "Savanna"], ["Volcan", "Montagne", "Volcano", "Mountain"], ["Igloo", "Chalet", "Igloo", "Chalet"],
        ["Station de ski", "Patinoire", "Ski resort", "Ice rink"], ["Musée", "Galerie d'art", "Museum", "Art gallery"], ["Camping", "Auberge de jeunesse", "Campsite", "Hostel"],
        ["Discothèque", "Bar", "Nightclub", "Bar"], ["Laverie", "Pressing", "Laundromat", "Dry cleaner"], ["Bureau", "Salle de classe", "Office", "Classroom"],
        ["Église", "Cathédrale", "Church", "Cathedral"], ["Île", "Presqu'île", "Island", "Peninsula"], ["Restaurant", "Cantine", "Restaurant", "Canteen"]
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
        ["Lapin", "Hamster", "Rabbit", "Hamster"], ["Pingouin", "Manchot", "Penguin", "Puffin"], ["Crocodile", "Alligator", "Crocodile", "Alligator"], ["Papillon", "Libellule", "Butterfly", "Dragonfly"],
        ["Singe", "Gorille", "Monkey", "Gorilla"], ["Vache", "Chèvre", "Cow", "Goat"], ["Hibou", "Chouette", "Owl", "Bat"], ["Éléphant", "Rhinocéros", "Elephant", "Rhino"],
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
        ["Escalade", "Randonnée", "Climbing", "Hiking"], ["Danse", "Zumba", "Dancing", "Zumba"], ["Pétanque", "Mölkky", "Pétanque", "Mölkky"],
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
        ["Friends", "How I Met Your Mother", "Friends", "How I Met Your Mother"], ["Stranger Things", "Mercredi", "Stranger Things", "Wednesday"], ["Squid Game", "Alice in Borderland", "Squid Game", "Alice in Borderland"],
        ["La Casa de Papel", "Lupin", "Money Heist", "Lupin"], ["Shrek", "L'Âge de glace", "Shrek", "Ice Age"], ["Les Simpson", "Les Griffin", "The Simpsons", "Family Guy"],
        ["Toy Story", "Cars", "Toy Story", "Cars"], ["Jurassic Park", "King Kong", "Jurassic Park", "King Kong"], ["Pirates des Caraïbes", "Indiana Jones", "Pirates of the Caribbean", "Indiana Jones"],
        ["Game of Thrones", "The Witcher", "Game of Thrones", "The Witcher"], ["Le Loup-Garou (émission)", "Koh-Lanta", "Werewolf (TV show)", "Survivor"], ["Barbie", "Oppenheimer", "Barbie", "Oppenheimer"]
      ]),
      C("christmas", "🎄", "Noël & fêtes", "Christmas & holidays", [
        ["Père Noël", "Lutin", "Santa Claus", "Elf"], ["Sapin", "Houx", "Christmas tree", "Holly"], ["Bûche", "Galette des rois", "Yule log", "King cake"],
        ["Cadeau", "Chaussette", "Present", "Stocking"], ["Renne", "Traîneau", "Reindeer", "Sleigh"], ["Bonhomme de neige", "Igloo", "Snowman", "Igloo"],
        ["Réveillon", "Nouvel an", "Christmas Eve", "New Year's Eve"], ["Champagne", "Vin chaud", "Champagne", "Mulled wine"], ["Guirlande", "Boule de Noël", "Tinsel", "Bauble"],
        ["Halloween", "Carnaval", "Halloween", "Carnival"], ["Feu d'artifice", "Pétard", "Fireworks", "Firecracker"], ["Pâques", "Chasse aux œufs", "Easter", "Egg hunt"]
      ]),
      C("brands", "🏷️", "Marques & apps", "Brands & apps", [
        ["Instagram", "TikTok", "Instagram", "TikTok"], ["WhatsApp", "Messenger", "WhatsApp", "Messenger"], ["Netflix", "Disney+", "Netflix", "Disney+"],
        ["McDonald's", "Burger King", "McDonald's", "Burger King"], ["Coca-Cola", "Pepsi", "Coca-Cola", "Pepsi"], ["Nike", "Adidas", "Nike", "Adidas"],
        ["Apple", "Samsung", "Apple", "Samsung"], ["Google", "Wikipédia", "Google", "Wikipedia"], ["Spotify", "Deezer", "Spotify", "Apple Music"],
        ["Uber", "Taxi", "Uber", "Taxi"], ["Amazon", "Vinted", "Amazon", "eBay"], ["Lego", "Playmobil", "Lego", "Playmobil"],
        ["PlayStation", "Xbox", "PlayStation", "Xbox"], ["IKEA", "Leroy Merlin", "IKEA", "B&Q"], ["Starbucks", "Costa", "Starbucks", "Costa"]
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
})();
