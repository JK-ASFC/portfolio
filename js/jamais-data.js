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
fait de spectacle sur scène|performed on stage`],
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
dormi pendant une soirée ciné|fallen asleep during film night`],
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
fait mon propre pain|made my own bread`],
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
oublié mon passeport ou ma carte d'identité|forgotten my passport or ID`],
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
pris un fou rire tout seul devant mon téléphone|burst out laughing alone at my phone`],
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
regardé le feu d'artifice du 14 juillet|watched the 14 July fireworks`]
  };
  const themes = Object.entries(T).map(([id, [emoji, fr, en, txt]]) => ({ id, emoji, fr, en, cards: txt.split("\n").map((l) => l.split("|")) }));
  const get = (id) => themes.find((t) => t.id === id);
  /** phrase complète d'une carte « thème:numéro » */
  const say = (id, i, fr) => { const c = (get(id) || themes[0]).cards[i] || themes[0].cards[0]; return fr ? `Je n'ai jamais ${c[0]}` : `Never have I ever ${c[1]}`; };
  return { themes, say };
})();
