/* LEONE — 🙋 Je n'ai jamais : les phrases, partagées par le jeu en ligne (js/salon-party.js) et la page à un seul téléphone (boite/jamais.html).
   Chaque ligne : « suite de la phrase FR | suite EN ». Rien d'humiliant ni d'intime : on joue entre voisins. */
window.LEONE_JAMAIS = (() => {
  const T = {
    doux: ["😇", "Tout doux", "Easy", `pris l'avion|taken a plane
dormi sous une tente|slept in a tent
fait de ski|been skiing
monté à cheval|ridden a horse
chanté sous la douche|sung in the shower
vu une étoile filante|seen a shooting star
pleuré devant un dessin animé|cried at a cartoon
eu de plâtre|had a cast
gagné de médaille ou de coupe|won a medal or a trophy
grimpé dans un arbre|climbed a tree
dormi plus de 12 heures d'affilée|slept more than 12 hours straight
eu d'animal de compagnie|had a pet
appris un instrument de musique|learned a musical instrument
nagé dans un lac|swum in a lake
fait de crêpes sans aide|made pancakes on my own
lu un livre en une seule journée|read a whole book in one day
construit un bonhomme de neige|built a snowman
gardé un ticket de cinéma en souvenir|kept a cinema ticket as a souvenir
planté quelque chose qui a vraiment poussé|planted something that actually grew
écrit une lettre à la main à un ami|written a friend a letter by hand
fait un puzzle de plus de 500 pièces|finished a puzzle of more than 500 pieces
regardé le lever du soleil exprès|got up on purpose to see the sunrise
eu de surnom bizarre|had a weird nickname
fait de spectacle sur scène|performed on stage
fait de bonhomme de neige qui tenait debout|built a snowman that actually stood up
vu un arc-en-ciel double|seen a double rainbow
caressé un animal sauvage|stroked a wild animal
gagné à une tombola|won a raffle
appris à faire du vélo avant 6 ans|learned to ride a bike before I was 6
eu peur du noir|been afraid of the dark
cru au Père Noël après 10 ans|believed in Santa after I was 10
eu un ami imaginaire|had an imaginary friend
collectionné quelque chose|collected something
tenu un journal intime|kept a diary
gardé ma peluche d'enfance|kept my childhood teddy
fait de patin à glace sans tomber|ice-skated without falling over
su siffler avec les doigts|been able to whistle with my fingers
fait la roue|done a cartwheel
attrapé un poisson|caught a fish
vu une baleine ou un dauphin en vrai|seen a whale or a dolphin in real life
tricoté quelque chose|knitted something
gagné une partie d'échecs|won a game of chess
fini un Rubik's Cube|solved a Rubik's Cube
fait de bénévolat|volunteered
donné mon sang|given blood
planté un arbre|planted a tree
passé une journée entière en pyjama|spent a whole day in pyjamas
dormi à la belle étoile|slept under the stars
fait un vœu en soufflant une bougie|made a wish blowing out a candle
envoyé une bouteille à la mer|sent a message in a bottle
monté sur scène pour chanter|gone on stage to sing
eu un poisson rouge|had a goldfish
fait de trampoline à l'âge adulte|been on a trampoline as an adult
rencontré quelqu'un qui porte mon nom complet|met someone with my exact full name`],
    resid: ["🏠", "À la résidence", "In the residence", `oublié mon linge à la laverie|forgotten my washing in the laundry room
rétréci un vêtement au lavage|shrunk something in the wash
mis une casserole à brûler|burnt a saucepan
mangé des pâtes trois jours de suite|eaten pasta three days in a row
attendu que le couloir soit vide pour sortir|waited for the corridor to be empty before going out
fait semblant de ne pas être là quand on a frappé|pretended not to be in when someone knocked
croisé un voisin en pyjama|run into a neighbour in my pyjamas
oublié le prénom d'un voisin qui connaît le mien|forgotten the name of a neighbour who knows mine
claqué ma porte avec la clé à l'intérieur|locked myself out
pris l'ascenseur pour un seul étage|taken the lift for just one floor
raté le bon étage en sortant de l'ascenseur|got out of the lift on the wrong floor
cuisiné à 2 heures du matin|cooked at 2 am
prêté du sel à un voisin|lent salt to a neighbour
gardé une assiette d'un voisin trop longtemps|kept a neighbour's plate for too long
déclenché une alarme en cuisinant|set off an alarm while cooking
monté un meuble avec des pièces en trop à la fin|built furniture and had parts left over
dansé dans la cuisine commune|danced in the shared kitchen
perdu une chaussette à la machine|lost a sock in the washing machine
repoussé une lessive jusqu'à ne plus rien avoir à mettre|put off laundry until I had nothing left to wear
dormi avec du bruit et sans rien oser dire|put up with noise without daring to say anything
fait la fête la veille d'un examen|partied the night before an exam
reçu un colis dont j'avais oublié l'existence|received a parcel I'd forgotten about
regardé un film entier sans suivre l'histoire|watched a whole film without following the story
dormi pendant une soirée ciné|fallen asleep during film night
pris la dernière machine libre en courant|run to grab the last free washing machine
sorti le linge de quelqu'un d'autre de la machine|taken someone else's laundry out of the machine
demandé le mot de passe du Wi-Fi le premier jour|asked for the Wi-Fi password on day one
entendu une conversation à travers le mur|heard a conversation through the wall
chanté en croyant être seul à l'étage|sung thinking I was alone on the floor
fait semblant d'attendre un appel pour éviter une discussion|pretended to be waiting for a call to avoid a chat
laissé de la vaisselle « à tremper » plusieurs jours|left the dishes “to soak” for days
mangé dans une casserole pour éviter de laver une assiette|eaten from the pan to avoid washing a plate
dîné de céréales|had cereal for dinner
senti le plat d'un voisin et rêvé d'être invité|smelt a neighbour's cooking and dreamt of being invited
frappé à la mauvaise porte|knocked on the wrong door
essayé d'ouvrir une chambre qui n'était pas la mienne|tried to open a room that wasn't mine
utilisé un sèche-cheveux pour sécher un vêtement|used a hairdryer to dry clothes
gardé un carton vide « au cas où »|kept an empty box “just in case”
descendu les poubelles en chaussons|taken the bins down in slippers
emprunté quelque chose et oublié de le rendre|borrowed something and forgotten to return it
trouvé un trésor laissé en libre-service|found a treasure left out for free
mis le chauffage et ouvert la fenêtre en même temps|had the heating on with the window open
raté une soirée de la résidence parce que je dormais|missed a residence party because I was asleep
fait connaissance avec quelqu'un dans l'ascenseur|got to know someone in the lift
oublié un plat dans le frigo jusqu'à avoir peur de l'ouvrir|left food in the fridge until I was scared to open it
fait le ménage juste avant une visite|cleaned up only because someone was coming
caché de désordre dans un placard|hidden mess in a cupboard
dansé avec un balai|danced with a broom
été réveillé par une alarme incendie|been woken by a fire alarm
regardé par la fenêtre pour savoir qui faisait du bruit|looked out of the window to see who was being noisy
pris l'escalier pour éviter quelqu'un|taken the stairs to avoid someone
porté mes courses en un seul voyage pour l'honneur|carried all my shopping in one trip for the glory`],
    table: ["🍕", "À table", "Food", `mangé d'escargots|eaten snails
goûté de fromage qui sent très fort|tried a really smelly cheese
mangé un dessert avant le plat|eaten dessert before the main course
fini le plat de quelqu'un d'autre sans demander|finished someone else's food without asking
mangé de pizza froide au petit-déjeuner|had cold pizza for breakfast
confondu le sel et le sucre|mixed up salt and sugar
aimé les olives|liked olives
commandé un plat sans savoir ce que c'était|ordered a dish without knowing what it was
mangé quelque chose tombé par terre|eaten something that fell on the floor
dit que c'était bon alors que non|said it was good when it wasn't
mangé un pot de glace entier|eaten a whole tub of ice cream
mis de l'ananas sur une pizza|put pineapple on a pizza
raté des pâtes|ruined pasta
goûté d'insecte|tasted an insect
pleuré en coupant des oignons|cried while chopping onions
menti sur le nombre de biscuits mangés|lied about how many biscuits I ate
mangé un piment par défi|eaten a chilli for a dare
trempé une tartine salée dans un chocolat chaud|dipped savoury toast in hot chocolate
suivi une recette à la lettre|followed a recipe to the letter
fait mon propre pain|made my own bread
mangé de sushis|eaten sushi
bu de lait périmé|drunk expired milk
mangé de cuisses de grenouille|eaten frogs' legs
goûté de nourriture pour animaux|tasted pet food
brûlé un plat au point de le jeter|burnt a dish so badly I threw it away
commandé à manger deux fois dans la même journée|ordered food twice in one day
fait déborder l'eau des pâtes|let the pasta water boil over
léché le couvercle d'un yaourt|licked a yoghurt lid
trempé des frites dans un milk-shake|dipped chips in a milkshake
mangé une raclette en été|had raclette in summer
fini un paquet de gâteaux dans la voiture ou le métro|finished a pack of biscuits before getting home
fait semblant d'aimer un plat chez des amis|pretended to like a dish at a friend's
mangé avec des baguettes sans rien faire tomber|eaten with chopsticks without dropping anything
goûté une soupe avec une fourchette|tried to eat soup with a fork
retiré tous les cornichons d'un burger|picked all the gherkins out of a burger
mangé la pâte crue d'un gâteau|eaten raw cake dough
caché un aliment dans ma serviette|hidden food in my napkin
mangé cinq repas dans une journée|eaten five meals in one day
bu plus de cinq cafés en une journée|drunk more than five coffees in one day
raté la toute première crêpe|messed up the very first pancake
ouvert une boîte de conserve sans ouvre-boîte|opened a tin without a tin opener
mangé un kebab à 4 h du matin|eaten a kebab at 4 am
goûté de durian|tasted durian
mangé un bonbon trouvé dans une poche|eaten a sweet found in a pocket
mis de ketchup sur des pâtes|put ketchup on pasta
cuisiné pour plus de dix personnes|cooked for more than ten people
fait un gâteau qui n'a pas gonflé|baked a cake that didn't rise
dit « je n'ai plus faim » puis repris du dessert|said “I'm full” then had more dessert`],
    voyage: ["✈️", "Voyage", "Travel", `raté un train ou un avion|missed a train or a plane
quitté l'Europe|left Europe
visité la tour Eiffel|been up the Eiffel Tower
voyagé en solo|travelled alone
perdu ma valise|lost my suitcase
dormi dans une gare ou un aéroport|slept in a station or an airport
pris le métro dans le mauvais sens|taken the metro the wrong way
fait semblant de comprendre une langue|pretended to understand a language
fait de stop|hitchhiked
vécu dans un autre pays|lived in another country
vu la neige|seen snow
vu la mer|seen the sea
fait plus de 10 heures de route|been on the road for more than 10 hours
demandé mon chemin pour me perdre quand même|asked for directions and got lost anyway
eu le mal de mer|been seasick
nagé dans deux océans différents|swum in two different oceans
fait de camping sous la pluie|camped in the rain
rapporté un souvenir ridicule|brought back a ridiculous souvenir
mangé dans un fast-food à l'étranger|eaten fast food abroad
oublié mon passeport ou ma carte d'identité|forgotten my passport or ID
voyagé en première classe|travelled first class
pris un avion de nuit|taken a night flight
eu peur en avion|been scared on a plane
applaudi à l'atterrissage|clapped when the plane landed
raté mon arrêt parce que je dormais|missed my stop because I was asleep
fini au terminus sans le vouloir|ended up at the last stop by accident
pris un taxi pour cinq minutes de marche|taken a taxi for a five-minute walk
pris un coup de soleil en forme de lunettes|got a sunburn in the shape of sunglasses
vu une aurore boréale|seen the northern lights
vu un volcan|seen a volcano
visité les catacombes de Paris|visited the Paris catacombs
été à Disneyland|been to Disneyland
dormi dans un train|slept on a train
dormi dans une auberge de jeunesse|slept in a hostel
fait de croisière|been on a cruise
conduit à gauche|driven on the left
marché plus de 30 km en une journée|walked more than 30 km in one day
fait un voyage organisé la veille|gone on a trip booked the day before
perdu quelqu'un pendant un voyage|lost someone on a trip
emporté beaucoup trop de vêtements|packed far too many clothes
porté trois pulls pour éviter de payer une valise|worn three jumpers to avoid paying for luggage
mangé quelque chose sans savoir ce que c'était, à l'étranger|eaten a mystery food abroad
parlé avec les mains pendant tout un voyage|talked with my hands for a whole trip
rapporté de sable dans ma valise|brought sand home in my suitcase
envoyé une carte postale arrivée après moi|sent a postcard that arrived after I did
été contrôlé sans ticket valable|been checked without a valid ticket
traversé une frontière à pied|crossed a border on foot
fait un selfie devant un monument très connu|taken a selfie at a very famous landmark`],
    gaffe: ["😳", "Petites gaffes", "Oops", `envoyé un message à la mauvaise personne|sent a message to the wrong person
appelé un prof « papa » ou « maman »|called a teacher “mum” or “dad”
salué quelqu'un qui ne me saluait pas|waved back at someone who wasn't waving at me
oublié l'anniversaire d'un ami proche|forgotten a close friend's birthday
poussé une porte où il était écrit « tirer »|pushed a door that said “pull”
cherché mon téléphone alors que je l'avais en main|looked for my phone while holding it
ri au pire moment|laughed at the worst possible moment
parlé à un inconnu en croyant le connaître|talked to a stranger thinking I knew them
mis un vêtement à l'envers toute la journée|worn something inside out all day
liké une très vieille photo par erreur|liked a very old photo by accident
fait semblant d'avoir vu un film|pretended I'd seen a film
regardé la fin d'une série avant le début|watched the end of a series before the beginning
regardé un épisode sans attendre la personne avec qui je suivais la série|watched an episode without the person I was following the series with
répondu « toi aussi » à « bon appétit » au serveur|answered “you too” when a waiter said “enjoy your meal”
glissé devant tout le monde|slipped in front of everyone
parlé dans mon sommeil|talked in my sleep
eu un fou rire pendant un cours|had a giggling fit in class
dit « on se voit bientôt » sans le penser|said “see you soon” without meaning it
perdu mes clés plus de deux fois dans la même année|lost my keys more than twice in one year
parlé en visio avec le micro coupé|talked on a video call with my mic off
cassé quelque chose et rangé les morceaux en silence|broken something and quietly tidied away the pieces
pris un fou rire tout seul devant mon téléphone|burst out laughing alone at my phone
tombé dans l'escalier devant du monde|fallen down the stairs in front of people
foncé dans une porte vitrée|walked into a glass door
renversé un verre sur quelqu'un|spilt a drink on someone
fait tomber mon téléphone dans l'eau|dropped my phone in water
fait tomber mon téléphone sur mon visage|dropped my phone on my face
envoyé une capture d'écran à la personne concernée|sent a screenshot to the person in it
parlé de quelqu'un qui était juste derrière moi|talked about someone who was right behind me
oublié le prénom de quelqu'un au moment de le présenter|forgotten someone's name while introducing them
appelé mon ou ma partenaire par un mauvais prénom|called my partner by the wrong name
demandé « c'est pour quand ? » à quelqu'un qui n'était pas enceinte|asked “when is it due?” to someone who wasn't pregnant
ri à une blague que je n'avais pas comprise|laughed at a joke I didn't get
fait répéter quelqu'un trois fois puis dit « oui »|made someone repeat three times, then said “yes”
marché avec du papier toilette sous la chaussure|walked around with toilet paper on my shoe
passé une journée avec la braguette ouverte|spent a day with my fly open
porté deux chaussures différentes|worn two different shoes
mis mes lentilles ou mes lunettes et continué à les chercher|kept looking for glasses I was already wearing
raté une marche qui n'existait pas|missed a step that didn't exist
dit « bonne nuit » à midi|said “good night” at noon
répondu à une question posée à quelqu'un d'autre|answered a question meant for someone else
applaudi au mauvais moment|clapped at the wrong time
éteint mon réveil et dormi trois heures de plus|turned off my alarm and slept three more hours
été en cours ou au travail un jour férié|turned up to class or work on a public holiday
oublié une réunion ou un examen|forgotten a meeting or an exam
sonné chez quelqu'un le mauvais jour|turned up at someone's place on the wrong day
cassé un objet dans un magasin|broken something in a shop
essayé un vêtement et été coincé dedans|got stuck in clothes I was trying on
envoyé un mail sans la pièce jointe|sent an email without the attachment
signé un mail pro avec un cœur ou « bisous »|signed a work email with a heart or a kiss`],
    fete: ["🎉", "Soirée", "Party", `chanté au karaoké|sung karaoke
dansé sur une table|danced on a table
fait de nuit blanche|stayed up all night
été la dernière personne à quitter la fête|been the last to leave a party
porté un déguisement ridicule|worn a ridiculous costume
inventé une excuse pour partir tôt|made up an excuse to leave early
fait de concert au premier rang|been in the front row at a concert
fait la fête un lundi|partied on a Monday
triché à un jeu de société|cheated at a board game
boudé après avoir perdu à un jeu|sulked after losing a game
dansé sans musique|danced without music
perdu ma voix après une soirée|lost my voice after a night out
fait une surprise d'anniversaire|thrown a surprise birthday party
pleuré de rire en soirée|cried laughing at a party
oublié de prendre une seule photo|forgotten to take a single photo
inventé des pas de danse en faisant semblant de les connaître|made up dance moves and pretended to know them
rencontré un ami proche en soirée|met a close friend at a party
été au bal ou à une boum avec des chaussures qui font mal|gone dancing in shoes that hurt
eu une célébrité dans la même pièce que moi|been in the same room as a celebrity
regardé le feu d'artifice du 14 juillet|watched the 14 July fireworks
fait le DJ en soirée|been the DJ at a party
lancé une chenille|started a conga line
perdu un ami pendant une soirée|lost a friend during a night out
perdu ma veste en soirée|lost my jacket at a party
dormi sur un canapé inconnu|slept on a stranger's sofa
rentré à pied parce qu'il n'y avait plus de métro|walked home because there was no metro left
vu le soleil se lever après une fête|seen the sunrise after a party
fait la fête en semaine puis assuré le lendemain|partied on a weeknight and managed the next day
annulé une sortie pour rester au lit|cancelled a night out to stay in bed
été à une fête sans connaître personne|been to a party without knowing anyone
été invité à un mariage d'inconnus|been invited to strangers' wedding
attrapé le bouquet de la mariée|caught the bride's bouquet
fait un discours en public|given a speech in public
gagné un concours de déguisement|won a costume contest
chanté toute la soirée sur les mauvaises paroles|sung the wrong lyrics all night
pleuré sur une chanson en soirée|cried to a song at a party
fait un karaoké sans une goutte d'alcool|done karaoke completely sober
passé une soirée entière dans la cuisine|spent a whole party in the kitchen
raté le décompte du Nouvel An|missed the New Year countdown
passé le Nouvel An au lit|spent New Year's Eve in bed
fait un concours de danse|been in a dance battle
été à un festival sous la pluie|been to a festival in the rain
rencontré l'artiste après un concert|met the artist after a concert
joué à un jeu de société jusqu'au matin|played a board game until morning
quitté une soirée sans dire au revoir|left a party without saying goodbye
raconté la même anecdote deux fois à la même personne|told the same story twice to the same person`],
    tel: ["📱", "Téléphone & internet", "Phone & internet", `stalké quelqu'un jusqu'à ses photos d'il y a cinq ans|stalked someone back to their photos from five years ago
passé plus de huit heures sur mon téléphone en un jour|spent more than eight hours on my phone in a day
supprimé une photo parce qu'elle n'avait pas assez de likes|deleted a photo because it didn't get enough likes
créé un faux compte|made a fake account
utilisé le mot de passe de quelqu'un pour une série|used someone else's password for a series
écrit un long message puis tout effacé|written a long message then deleted it all
quitté un groupe de discussion sans rien dire|left a group chat without a word
mis une conversation en silencieux pour un an|muted a chat for a year
fait semblant de ne pas avoir vu un message|pretended not to have seen a message
écouté un vocal en accéléré|listened to a voice note at double speed
envoyé un vocal de plus de cinq minutes|sent a voice note longer than five minutes
pris mon téléphone aux toilettes|taken my phone to the toilet
paniqué parce que j'avais perdu mon téléphone cinq minutes|panicked because I lost my phone for five minutes
fait plus de dix selfies pour en garder un|taken more than ten selfies to keep one
filmé un TikTok en public|filmed a TikTok in public
cru à une fausse information|believed fake news
cliqué sur une publicité et acheté l'objet|clicked an ad and bought the thing
acheté quelque chose en ligne à 3 h du matin|bought something online at 3 am
cherché mon propre nom sur Internet|searched for my own name online
cherché mes symptômes et cru que j'allais mourir|looked up my symptoms and thought I was dying
regardé une série en accéléré|watched a series at double speed
fini une série en une nuit|finished a series in one night
demandé à une IA d'écrire un message à ma place|asked an AI to write a message for me
oublié le mot de passe que je venais de changer|forgotten a password I'd just changed
gardé plus de 5 000 mails non lus|had more than 5,000 unread emails
cassé l'écran de mon téléphone|cracked my phone screen
continué à utiliser un écran cassé pendant des mois|used a cracked screen for months
répondu « mdr » sans rire|replied “lol” without laughing`],
    ecole: ["🎓", "École & travail", "School & work", `triché à un contrôle|cheated in a test
été exclu d'un cours|been sent out of class
séché un cours|skipped a class
dormi en cours|slept in class
fait un devoir dans le bus|done homework on the bus
rendu un travail à 23 h 59|handed in work at 11:59 pm
inventé une excuse pour un devoir oublié|made up an excuse for forgotten homework
imité la signature d'un parent|forged a parent's signature
eu zéro à un contrôle|got zero in a test
eu la meilleure note de la classe|got the best mark in the class
été délégué de classe|been class rep
eu peur d'un prof|been scared of a teacher
pleuré à cause d'une note|cried over a mark
révisé toute la nuit|revised all night
changé d'orientation|changed courses or careers
fait une présentation sans l'avoir préparée|given a presentation without preparing
fait tout le travail de groupe tout seul|done all the group work alone
laissé les autres faire tout le travail de groupe|let the others do all the group work
menti sur mon CV|lied on my CV
raté un entretien d'embauche|messed up a job interview
démissionné|quit a job
fait semblant de travailler|pretended to be working
regardé une série au travail ou en cours|watched a series at work or in class
été en visio en pantalon de pyjama|been on a video call in pyjama bottoms
partagé mon écran au mauvais moment|shared my screen at the wrong moment
pris un café juste pour faire une pause|had a coffee just for the break
volé un stylo à la banque ou au bureau|taken a pen from the bank or the office
appelé mon chef « maman » ou « papa »|called my boss “mum” or “dad”`],
    amour: ["💘", "Cœur (tout public)", "Love (family friendly)", `écrit une lettre d'amour|written a love letter
reçu une lettre d'amour|received a love letter
offert de fleurs|given someone flowers
eu un coup de foudre|fallen in love at first sight
eu le cœur brisé|had my heart broken
eu un crush sur un prof|had a crush on a teacher
eu un crush sur un personnage de dessin animé|had a crush on a cartoon character
rougi en croisant quelqu'un|blushed when passing someone
changé de chemin pour croiser quelqu'un|changed my route to bump into someone
fait semblant d'aimer un sport ou un groupe pour plaire|pretended to like a sport or band to impress someone
été à un rendez-vous catastrophique|been on a disastrous date
posé un lapin|stood someone up
attendu quelqu'un qui n'est jamais venu|waited for someone who never came
été à un rendez-vous arrangé par des amis|been on a date set up by friends
utilisé une appli de rencontre|used a dating app
revu un ex par hasard au pire moment|run into an ex at the worst moment
relu d'anciens messages en souriant|reread old messages with a smile
fêté la Saint-Valentin entre amis|celebrated Valentine's Day with friends
dit « je t'aime » en premier|said “I love you” first
été amoureux de deux personnes en même temps|been in love with two people at once
gardé un secret amoureux pendant des années|kept a love secret for years
dansé un slow|slow-danced
demandé à un ami de se renseigner pour moi|asked a friend to find out for me
appris une recette pour impressionner quelqu'un|learned a recipe to impress someone`]
  };
  const themes = Object.entries(T).map(([id, [emoji, fr, en, txt]]) => ({ id, emoji, fr, en, cards: txt.split("\n").map((l) => l.split("|")) }));
  const get = (id) => themes.find((t) => t.id === id);
  /** phrase complète d'une carte « thème:numéro » */
  const say = (id, i, fr) => { const c = (get(id) || themes[0]).cards[i] || themes[0].cards[0]; return fr ? `Je n'ai jamais ${c[0]}` : `Never have I ever ${c[1]}`; };
  return { themes, say };
})();
