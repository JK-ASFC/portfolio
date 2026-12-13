/* LEONE — 🍳 Cuisine : base d'ingrédients et de recettes (recettes originales, petit budget).
   Ingrédient : "id|Nom|emoji|unité|prix|rayon|drapeaux"
     unité : g (prix au kg), ml (prix au litre), p (prix à la pièce), cs / cc (prix par cuillère), x (à volonté, sans quantité)
     rayon : leg, fru, via, poi, cre, fec, epi, con, suc, boi
     drapeaux : staple (placard : sel, huile…), meat, fish, anim (œuf, lait, miel…),
                allergènes : glu cru oeu poi ara soj lai noi cel mou ses sul lup mol
   Prix : indicatifs (supermarché, France), pour estimer le coût d'une recette.
   Recette : { id, n: nom, e: emoji, c: catégorie, o: [fêtes], t: minutes, d: difficulté 1-3, s: portions,
               i: "ingrédient:quantité ingrédient:quantité …" (pour s portions), st: [étapes], tip?: astuce } */
(function () {
  "use strict";
  const ING = `
tomate|Tomates|🍅|g|3|leg|
tomcer|Tomates cerises|🍅|g|6|leg|
oignon|Oignon|🧅|p|0.25|leg|
oignonr|Oignon rouge|🧅|p|0.35|leg|
ail|Gousse d'ail|🧄|p|0.08|leg|
echalote|Échalote|🧅|p|0.3|leg|
carotte|Carottes|🥕|g|1.5|leg|
pdt|Pommes de terre|🥔|g|1.6|leg|
courgette|Courgette|🥒|g|2.5|leg|
aubergine|Aubergine|🍆|g|3|leg|
poivron|Poivron|🫑|p|0.9|leg|
champi|Champignons de Paris|🍄|g|5|leg|
epinard|Épinards|🥬|g|4|leg|
salade|Salade verte|🥬|p|1|leg|
concombre|Concombre|🥒|p|0.9|leg|
brocoli|Brocoli|🥦|g|3|leg|
choufleur|Chou-fleur|🥦|p|2|leg|
poireau|Poireau|🥬|p|0.8|leg|
potiron|Potiron / butternut|🎃|g|2|leg|
patdouce|Patate douce|🍠|g|3|leg|
avocat|Avocat|🥑|p|1|leg|
citron|Citron|🍋|p|0.5|fru|
citronv|Citron vert|🍋|p|0.4|fru|
mais|Maïs (boîte)|🌽|g|4|epi|
petitpois|Petits pois surgelés|🫛|g|3|leg|
haricotv|Haricots verts|🫛|g|4|leg|
radis|Radis (botte)|🌱|p|1.2|leg|
celeri|Céleri branche|🥬|p|1.5|leg|cel
betterave|Betterave cuite|🔴|g|3|leg|
persil|Persil (bouquet)|🌿|p|0.9|leg|
basilic|Basilic (bouquet)|🌿|p|1.2|leg|
coriandre|Coriandre (bouquet)|🌿|p|0.9|leg|
menthe|Menthe (bouquet)|🌿|p|1|leg|
ciboulette|Ciboulette|🌿|p|1|leg|
gingembre|Gingembre frais|🫚|g|8|leg|
piment|Piment|🌶️|p|0.3|leg|
olive|Olives|🫒|g|10|epi|
cornichon|Cornichons|🥒|g|6|epi|sul
tomconc|Concentré de tomate|🥫|g|6|epi|
tompel|Tomates pelées (boîte)|🥫|g|2.5|epi|
passata|Coulis de tomate|🥫|ml|2.5|epi|
pomme|Pomme|🍎|p|0.4|fru|
poire|Poire|🍐|p|0.5|fru|
banane|Banane|🍌|p|0.25|fru|
orange|Orange|🍊|p|0.5|fru|
fraise|Fraises|🍓|g|8|fru|
framboise|Framboises|🍓|g|15|fru|
myrtille|Myrtilles|🫐|g|15|fru|
mangue|Mangue|🥭|p|1.5|fru|
ananas|Ananas|🍍|p|2|fru|
kiwi|Kiwi|🥝|p|0.35|fru|
raisin|Raisin|🍇|g|4|fru|
datte|Dattes|🌴|g|8|fru|
raisec|Raisins secs|🍇|g|6|epi|sul
coco|Noix de coco râpée|🥥|g|8|epi|
laitcoco|Lait de coco|🥥|ml|4|epi|
cranberry|Cranberries séchées|🔴|g|12|epi|
marron|Marrons cuits|🌰|g|12|epi|
poulet|Blanc de poulet|🍗|g|11|via|meat
cuisse|Cuisses de poulet|🍗|g|6|via|meat
hache|Bœuf haché|🥩|g|11|via|meat
boeuf|Bœuf à braiser|🥩|g|14|via|meat
porc|Échine de porc|🥓|g|9|via|meat
lardon|Lardons|🥓|g|10|via|meat
jambon|Jambon blanc (tranche)|🍖|p|0.6|via|meat
chorizo|Chorizo|🌭|g|15|via|meat
saucisse|Saucisse|🌭|p|0.7|via|meat
merguez|Merguez|🌭|p|0.7|via|meat
dinde|Filet de dinde|🦃|g|12|via|meat
dindeent|Rôti de dinde|🦃|g|11|via|meat
agneau|Épaule d'agneau|🍖|g|16|via|meat
canard|Magret de canard|🦆|g|25|via|meat
foiegras|Foie gras|🦆|g|70|via|meat
thon|Thon en boîte|🐟|g|14|poi|fish poi
saumon|Pavé de saumon|🐟|g|22|poi|fish poi
saumonf|Saumon fumé|🐟|g|35|poi|fish poi
cabillaud|Cabillaud / colin|🐟|g|16|poi|fish poi
crevette|Crevettes cuites|🦐|g|18|poi|fish cru
moule|Moules|🦪|g|5|poi|fish mol
surimi|Surimi|🦀|g|8|poi|fish poi oeu glu
sardine|Sardines (boîte)|🐟|g|12|poi|fish poi
oeuf|Œuf|🥚|p|0.3|cre|anim oeu
lait|Lait|🥛|ml|1.1|cre|anim lai
beurre|Beurre|🧈|g|10|cre|anim lai
creme|Crème fraîche épaisse|🥛|ml|5|cre|anim lai
cremel|Crème liquide|🥛|ml|4|cre|anim lai
yaourt|Yaourt nature|🥛|p|0.3|cre|anim lai
grec|Yaourt à la grecque|🥛|g|5|cre|anim lai
fromfrais|Fromage frais (type carré)|🧀|g|9|cre|anim lai
mozza|Mozzarella|🧀|g|9|cre|anim lai
emmental|Emmental râpé|🧀|g|9|cre|anim lai
parmesan|Parmesan|🧀|g|20|cre|anim lai
chevre|Bûche de chèvre|🧀|g|14|cre|anim lai
feta|Feta|🧀|g|12|cre|anim lai
mascarpone|Mascarpone|🧀|g|10|cre|anim lai
cheddar|Cheddar|🧀|g|12|cre|anim lai
reblochon|Reblochon|🧀|p|5|cre|anim lai
raclette|Fromage à raclette|🧀|g|14|cre|anim lai
laitveg|Boisson végétale (avoine)|🥛|ml|1.8|cre|glu
creveg|Crème végétale (soja)|🥛|ml|5|cre|soj
tofu|Tofu ferme|⬜|g|9|cre|soj
pates|Pâtes|🍝|g|1.6|fec|glu
spaghetti|Spaghetti|🍝|g|1.6|fec|glu
lasagne|Feuilles de lasagne|🍝|g|3|fec|glu
riz|Riz|🍚|g|2|fec|
rizrond|Riz rond|🍚|g|3|fec|
semoule|Semoule|🥣|g|2|fec|glu
boulgour|Boulgour|🥣|g|3|fec|glu
lentille|Lentilles|🟤|g|3|fec|
lentcorail|Lentilles corail|🟠|g|4|fec|
poischiche|Pois chiches (boîte)|🫘|g|2.5|fec|
haricotr|Haricots rouges (boîte)|🫘|g|2.5|fec|
pain|Baguette|🥖|p|1|fec|glu
painmie|Pain de mie (tranche)|🍞|p|0.12|fec|glu lai
brioche|Brioche (tranche)|🍞|p|0.25|fec|glu lai oeu
tortilla|Tortilla de blé|🌯|p|0.3|fec|glu
nachos|Chips de maïs (nachos)|🌽|g|8|fec|
pateb|Pâte brisée|🥧|p|1.2|fec|glu lai
patef|Pâte feuilletée|🥐|p|1.3|fec|glu lai
patepizza|Pâte à pizza|🍕|p|1.5|fec|glu
nouilles|Nouilles de riz|🍜|g|5|fec|
gnocchi|Gnocchis|🥔|g|4|fec|glu
painburger|Pain à burger|🍔|p|0.4|fec|glu ses
chapelure|Chapelure|🍞|g|4|fec|glu
farine|Farine de blé|🌾|g|1|fec|glu staple
sarrasin|Farine de sarrasin|🌾|g|4|fec|
maizena|Maïzena|🌽|g|4|fec|
flocons|Flocons d'avoine|🥣|g|2.5|fec|glu
huile|Huile d'olive|🫒|cs|0.12|con|staple
huilen|Huile neutre|🛢️|cs|0.05|con|staple
sel|Sel|🧂|x|0|con|staple
poivre|Poivre|🧂|x|0|con|staple
sucre|Sucre|🍬|g|1.2|suc|staple
sucreg|Sucre glace|🍬|g|3|suc|
cassonade|Cassonade|🍬|g|3|suc|
vanille|Sucre vanillé (sachet)|🍦|p|0.15|suc|
levure|Levure chimique (sachet)|🧁|p|0.15|suc|
levureb|Levure de boulanger (sachet)|🧁|p|0.4|suc|
miel|Miel|🍯|cs|0.2|suc|anim
sirerable|Sirop d'érable|🍁|cs|0.4|suc|
choco|Chocolat noir|🍫|g|10|suc|lai soj
chocolait|Chocolat au lait|🍫|g|9|suc|lai soj
cacao|Cacao en poudre|🍫|g|12|suc|
pateatart|Pâte à tartiner|🍫|g|7|suc|lai noi soj
confiture|Confiture|🍓|g|5|suc|
amande|Poudre d'amande|🌰|g|15|epi|noi
amandee|Amandes entières|🌰|g|15|epi|noi
noix|Cerneaux de noix|🌰|g|20|epi|noi
noisette|Noisettes|🌰|g|18|epi|noi
cacahuete|Cacahuètes|🥜|g|8|epi|ara
sesame|Graines de sésame|⚪|g|10|epi|ses
tahini|Tahini (crème de sésame)|⚪|cs|0.3|epi|ses
biscuit|Biscuits secs (petits-beurre)|🍪|g|6|suc|glu lai
speculoos|Spéculoos|🍪|g|7|suc|glu soj
boudoir|Biscuits à la cuillère|🍪|g|8|suc|glu oeu
mais_pop|Maïs à pop-corn|🍿|g|5|epi|
bouillon|Bouillon cube|🧊|p|0.15|con|cel
moutarde|Moutarde|🟡|cc|0.05|con|mou
mayo|Mayonnaise|🥚|cs|0.1|con|anim oeu mou
ketchup|Ketchup|🍅|cs|0.08|con|
soja|Sauce soja|🥢|cs|0.15|con|soj glu
vinaigre|Vinaigre|🍶|cs|0.03|con|sul staple
balsam|Vinaigre balsamique|🍶|cs|0.08|con|sul
vinblanc|Vin blanc|🍷|ml|6|boi|sul
vinrouge|Vin rouge|🍷|ml|6|boi|sul
cidre|Cidre|🍏|ml|3|boi|sul
cremant|Crémant / mousseux|🥂|ml|10|boi|sul
cassis|Crème de cassis|🍇|ml|15|boi|
rhum|Rhum|🥃|ml|20|boi|
pesto|Pesto|🌿|g|12|con|anim lai noi
curry|Curry en poudre|🍛|cc|0.1|con|
paprika|Paprika|🌶️|cc|0.1|con|
cumin|Cumin|🟤|cc|0.1|con|
ras|Ras el hanout|🟤|cc|0.12|con|
cannelle|Cannelle|🟤|cc|0.1|con|
muscade|Muscade|🟤|cc|0.1|con|
epices4|Mélange pain d'épices|🟤|cc|0.15|con|
herbes|Herbes de Provence|🌿|cc|0.08|con|
garni|Bouquet garni|🌿|p|0.3|con|
harissa|Harissa|🌶️|cc|0.1|con|
eaugaz|Eau gazeuse|🫧|ml|0.5|boi|
jusorange|Jus d'orange|🧃|ml|2|boi|
juspomme|Jus de pomme|🧃|ml|1.8|boi|
the|Thé (sachet)|🍵|p|0.1|boi|
cafe|Café (dose / tasse)|☕|p|0.2|boi|
sirop|Sirop (grenadine, menthe…)|🍹|ml|4|boi|
limonade|Limonade|🫧|ml|1.5|boi|
glace|Glace vanille|🍨|ml|5|cre|anim lai oeu
`;

  // [id, nom, emoji, catégorie, fêtes, minutes, difficulté, portions, ingrédients, étapes, astuce]
  const R = [
    /* ---------------- 🥂 APÉRO ---------------- */
    ["houmous", "Houmous maison", "🫘", "apero", ["ramadan"], 10, 1, 4, "poischiche:400 tahini:2 citron:1 ail:1 cumin:1 huile:3 sel:0",
      ["Égoutte les pois chiches et garde un peu du jus de la boîte.", "Mixe-les avec le tahini, le jus du citron, l'ail, le cumin et 2 cs d'huile.", "Ajoute 3 à 4 cs du jus des pois chiches jusqu'à obtenir une crème lisse. Sale.", "Sers avec un filet d'huile, du paprika et du pain ou des bâtonnets de carotte."], "Sans tahini : remplace-le par 1 cs de beurre de cacahuète ou plus d'huile."],
    ["guacamole", "Guacamole", "🥑", "apero", ["cine", "ete"], 10, 1, 4, "avocat:3 citronv:1 tomate:150 oignonr:0.5 coriandre:0.5 piment:0.5 sel:0",
      ["Écrase la chair des avocats à la fourchette avec le jus du citron vert.", "Ajoute la tomate, l'oignon rouge et la coriandre hachés finement, et un peu de piment.", "Sale, mélange et sers tout de suite avec des chips de maïs."], "Garde le noyau dans le bol : le guacamole noircit moins vite."],
    ["tzatziki", "Tzatziki", "🥒", "apero", ["ete"], 10, 1, 4, "grec:400 concombre:1 ail:1 menthe:0.5 citron:0.5 huile:1 sel:0",
      ["Râpe le concombre, sale-le et laisse-le dégorger 10 min, puis presse-le bien.", "Mélange le yaourt, le concombre, l'ail écrasé, la menthe ciselée et un peu de citron.", "Ajoute un filet d'huile d'olive et garde au frais jusqu'au service."]],
    ["rillettes-thon", "Rillettes de thon", "🐟", "apero", ["nouvelan"], 5, 1, 4, "thon:280 fromfrais:150 citron:0.5 ciboulette:0.5 poivre:0",
      ["Égoutte le thon et émiette-le.", "Mélange avec le fromage frais, le jus de citron et la ciboulette ciselée. Poivre.", "Garde 30 min au frais et sers sur du pain grillé."]],
    ["momies", "Momies feuilletées", "🧟", "apero", ["halloween", "anniv"], 30, 1, 6, "patef:1 saucisse:6 moutarde:2 oeuf:1",
      ["Préchauffe le four à 200 °C.", "Coupe la pâte feuilletée en fines lanières.", "Tartine les saucisses d'un peu de moutarde et enroule les lanières autour en laissant un espace pour le visage.", "Dore à l'œuf battu et enfourne 20 min.", "Ajoute deux petits yeux (moutarde ou ketchup) avant de servir."], "Version végé : avec des saucisses végétales."],
    ["nachos", "Nachos gratinés", "🧀", "apero", ["cine"], 15, 1, 4, "nachos:200 cheddar:150 tomate:150 haricotr:200 piment:0.5 creme:100",
      ["Préchauffe le four à 200 °C.", "Étale les chips de maïs dans un plat, ajoute les haricots rouges égouttés et la tomate en dés.", "Couvre de cheddar râpé et de piment.", "Gratine 8 min et sers avec la crème."]],
    ["gougeres", "Gougères au fromage", "🧀", "apero", ["nouvelan", "noel"], 45, 2, 6, "farine:150 beurre:80 oeuf:4 emmental:100 lait:125 sel:0 muscade:0.5",
      ["Préchauffe le four à 200 °C.", "Fais chauffer 125 ml d'eau, le lait, le beurre et une pincée de sel.", "Hors du feu, verse la farine d'un coup et remue jusqu'à obtenir une boule. Dessèche-la 1 min sur le feu.", "Ajoute les œufs un par un en mélangeant bien, puis le fromage et la muscade.", "Forme des petits tas sur une plaque et enfourne 25 min sans ouvrir le four."]],
    ["bruschetta", "Bruschetta tomate basilic", "🍅", "apero", ["ete"], 15, 1, 4, "pain:1 tomate:300 ail:1 basilic:0.5 huile:3 sel:0",
      ["Coupe la baguette en tranches et fais-les griller.", "Frotte-les avec la gousse d'ail.", "Garnis de tomates en dés mélangées avec le basilic, l'huile et le sel."]],
    ["toasts-saumon", "Toasts saumon fumé", "🐟", "apero", ["noel", "nouvelan"], 10, 1, 6, "painmie:6 saumonf:150 fromfrais:150 citron:0.5 ciboulette:0.5",
      ["Toaste le pain de mie et coupe-le en triangles.", "Tartine de fromage frais citronné.", "Ajoute un morceau de saumon fumé et de la ciboulette."]],
    ["verrines", "Verrines avocat crevettes", "🦐", "apero", ["noel", "nouvelan"], 15, 1, 6, "avocat:2 crevette:200 citronv:1 tomate:150 fromfrais:100 sel:0",
      ["Écrase les avocats avec le jus de citron vert et sale.", "Répartis dans des verrines, ajoute la tomate en petits dés.", "Termine par une cuillère de fromage frais et les crevettes."]],
    ["mozza-brochettes", "Brochettes tomate mozza", "🍡", "apero", ["ete", "anniv"], 10, 1, 6, "tomcer:250 mozza:200 basilic:0.5 balsam:2 huile:2",
      ["Pique sur des cure-dents une tomate cerise, une feuille de basilic et une boule de mozzarella.", "Arrose d'huile et de vinaigre balsamique juste avant de servir."]],
    ["popcorn", "Pop-corn maison", "🍿", "apero", ["cine", "halloween"], 10, 1, 4, "mais_pop:100 huilen:2 sucre:30 sel:0",
      ["Fais chauffer l'huile dans une grande casserole avec 3 grains de maïs.", "Quand ils éclatent, ajoute le reste et couvre.", "Secoue la casserole régulièrement ; coupe le feu quand ça n'éclate presque plus.", "Sale ou sucre (ou les deux pour la version salé-sucré)."]],
    ["cake-sale", "Cake salé olives jambon", "🥖", "apero", ["anniv", "ete"], 55, 1, 8, "farine:200 oeuf:3 lait:100 huile:6 levure:1 jambon:4 olive:100 emmental:100 sel:0",
      ["Préchauffe le four à 180 °C.", "Mélange la farine, la levure et les œufs, puis le lait et l'huile.", "Ajoute le jambon en dés, les olives et le fromage.", "Verse dans un moule à cake beurré et enfourne 45 min."], "Remplace le jambon par des tomates séchées et de la feta pour une version végé."],
    ["oeufs-mimosa", "Œufs mimosa", "🥚", "apero", ["paques"], 20, 1, 6, "oeuf:6 mayo:3 ciboulette:0.5 sel:0",
      ["Fais cuire les œufs 10 min dans l'eau bouillante, puis refroidis-les.", "Écale-les, coupe-les en deux et retire les jaunes.", "Mélange les jaunes avec la mayonnaise, garnis les blancs.", "Parsème de ciboulette."]],
    ["mini-pizzas", "Mini-pizzas", "🍕", "apero", ["anniv", "cine"], 25, 1, 6, "patepizza:1 passata:150 mozza:125 jambon:2 olive:50 herbes:1",
      ["Préchauffe le four à 220 °C.", "Découpe des ronds dans la pâte à pizza avec un verre.", "Garnis de coulis, de mozzarella, de jambon et d'olives, puis d'herbes.", "Enfourne 12 min."]],
    ["dattes-farcies", "Dattes farcies aux amandes", "🌴", "apero", ["ramadan", "noel"], 15, 1, 6, "datte:250 amande:60 miel:1 cannelle:0.5",
      ["Ouvre les dattes et retire le noyau.", "Mélange la poudre d'amande, le miel et la cannelle pour former une pâte.", "Farcis les dattes avec cette pâte."]],
    ["chips-patdouce", "Chips de patate douce", "🍠", "apero", ["thanksgiving", "cine"], 35, 1, 4, "patdouce:500 huile:2 paprika:1 sel:0",
      ["Préchauffe le four à 180 °C.", "Coupe la patate douce en tranches très fines.", "Mélange avec l'huile, le paprika et le sel, étale sur une plaque sans superposer.", "Enfourne 25 min en retournant à mi-cuisson."]],

    /* ---------------- 🥗 ENTRÉES ---------------- */
    ["chevre-chaud", "Salade de chèvre chaud", "🥗", "entree", [], 15, 1, 4, "salade:1 chevre:200 pain:0.5 miel:2 noix:40 huile:3 vinaigre:1 moutarde:1",
      ["Préchauffe le four en position grill.", "Pose une rondelle de chèvre sur chaque tranche de pain, ajoute un filet de miel.", "Passe sous le grill 5 min.", "Sers sur la salade assaisonnée de vinaigrette et de noix."]],
    ["veloute-potiron", "Velouté de potiron", "🎃", "entree", ["halloween", "thanksgiving"], 35, 1, 4, "potiron:1000 pdt:200 oignon:1 bouillon:1 creme:100 muscade:0.5 sel:0",
      ["Coupe le potiron, la pomme de terre et l'oignon en morceaux.", "Couvre d'eau avec le bouillon et fais cuire 25 min.", "Mixe avec la crème et la muscade. Sale et poivre."], "Halloween : sers-le dans le potiron évidé avec une araignée de crème."],
    ["soupe-poireaux", "Soupe poireaux pommes de terre", "🥣", "entree", [], 35, 1, 4, "poireau:3 pdt:400 oignon:1 bouillon:1 beurre:20 sel:0",
      ["Émince les poireaux et l'oignon, fais-les revenir dans le beurre.", "Ajoute les pommes de terre en dés, 1 L d'eau et le bouillon.", "Cuis 25 min puis mixe."]],
    ["taboule", "Taboulé", "🥗", "entree", ["ete", "ramadan"], 20, 1, 4, "semoule:200 tomate:300 concombre:0.5 menthe:1 persil:1 citron:2 huile:4 sel:0",
      ["Verse 200 ml d'eau bouillante salée sur la semoule, couvre 5 min puis égrène.", "Ajoute les tomates et le concombre en petits dés, la menthe et le persil hachés.", "Arrose de jus de citron et d'huile, mélange et laisse 1 h au frais."]],
    ["carottes-rapees", "Carottes râpées vinaigrette", "🥕", "entree", [], 10, 1, 4, "carotte:500 citron:1 huile:3 moutarde:1 persil:0.5 sel:0",
      ["Râpe les carottes.", "Mélange le jus de citron, la moutarde, l'huile et le sel.", "Assaisonne et ajoute le persil."]],
    ["salade-lentilles", "Salade de lentilles", "🟤", "entree", [], 30, 1, 4, "lentille:250 echalote:1 carotte:150 persil:0.5 moutarde:1 vinaigre:2 huile:3 sel:0",
      ["Cuis les lentilles 20 min dans l'eau non salée avec la carotte en dés.", "Égoutte et laisse tiédir.", "Ajoute l'échalote hachée, la vinaigrette moutarde et le persil."]],
    ["gaspacho", "Gaspacho", "🍅", "entree", ["ete"], 15, 1, 4, "tomate:800 concombre:0.5 poivron:1 ail:1 huile:3 vinaigre:1 pain:0.25 sel:0",
      ["Coupe tous les légumes en morceaux.", "Mixe-les avec le pain, l'ail, l'huile et le vinaigre jusqu'à obtenir une soupe lisse.", "Sale et sers bien frais."]],
    ["chorba", "Chorba express", "🍲", "entree", ["ramadan"], 45, 1, 6, "agneau:300 oignon:1 tomate:300 tomconc:30 poischiche:200 lentcorail:60 coriandre:1 ras:1 cannelle:0.5 sel:0",
      ["Fais revenir l'agneau en petits morceaux avec l'oignon haché.", "Ajoute les tomates, le concentré, les épices et 1,5 L d'eau.", "Laisse cuire 30 min, puis ajoute les lentilles corail et les pois chiches 15 min.", "Termine avec la coriandre ciselée et un trait de citron."]],
    ["betterave-feta", "Salade betterave feta", "🔴", "entree", [], 10, 1, 4, "betterave:400 feta:150 noix:40 balsam:2 huile:2 menthe:0.5",
      ["Coupe la betterave en dés et émiette la feta.", "Ajoute les noix et la menthe.", "Assaisonne d'huile et de vinaigre balsamique."]],
    ["foie-gras-toasts", "Toasts de foie gras", "🦆", "entree", ["noel", "nouvelan"], 10, 1, 6, "foiegras:200 pain:1 confiture:60 sel:0",
      ["Coupe la baguette en tranches fines et fais-les griller.", "Pose une tranche de foie gras bien froid.", "Ajoute un peu de confiture (figue ou oignon) et une pincée de fleur de sel."]],
    ["veloute-champi", "Velouté de champignons", "🍄", "entree", [], 30, 1, 4, "champi:500 oignon:1 pdt:150 bouillon:1 cremel:100 beurre:15 sel:0",
      ["Fais revenir l'oignon et les champignons émincés dans le beurre.", "Ajoute la pomme de terre, 800 ml d'eau et le bouillon ; cuis 20 min.", "Mixe avec la crème."]],
    ["salade-grecque", "Salade grecque", "🥗", "entree", ["ete"], 15, 1, 4, "tomate:400 concombre:1 oignonr:0.5 feta:200 olive:80 huile:3 herbes:1",
      ["Coupe les tomates et le concombre en gros dés, émince l'oignon.", "Ajoute les olives et la feta en cubes.", "Arrose d'huile et d'herbes."]],
    ["soupe-oignon", "Soupe à l'oignon gratinée", "🧅", "entree", ["nouvelan"], 50, 2, 4, "oignon:5 beurre:40 farine:20 bouillon:2 pain:0.5 emmental:120 vinblanc:100",
      ["Émince les oignons et fais-les dorer 20 min dans le beurre.", "Saupoudre de farine, mouille avec le vin blanc puis 1 L d'eau et les bouillons ; cuis 20 min.", "Verse dans des bols, ajoute une tranche de pain et du fromage.", "Gratine 5 min au four."]],
    ["oeufs-cocotte", "Œufs cocotte", "🥚", "entree", ["paques"], 15, 1, 4, "oeuf:4 cremel:100 jambon:1 ciboulette:0.5 sel:0",
      ["Préchauffe le four à 180 °C.", "Mets 1 cs de crème et un peu de jambon dans 4 ramequins, casse un œuf par-dessus.", "Fais cuire 10 min au bain-marie dans le four.", "Sale, poivre, ajoute la ciboulette."]],

    /* ---------------- 🍝 PLATS ---------------- */
    ["carbonara", "Pâtes carbonara", "🍝", "plat", [], 20, 1, 4, "spaghetti:400 lardon:200 oeuf:3 parmesan:60 poivre:0",
      ["Fais cuire les pâtes dans l'eau bouillante salée.", "Fais dorer les lardons à la poêle sans matière grasse.", "Bats les œufs avec le parmesan et beaucoup de poivre.", "Égoutte les pâtes en gardant un peu d'eau, mélange hors du feu avec les lardons puis les œufs, en ajoutant un peu d'eau de cuisson pour une sauce crémeuse."], "La vraie recette se fait sans crème : c'est l'œuf qui fait la sauce."],
    ["pates-tomate", "Pâtes sauce tomate basilic", "🍅", "plat", [], 20, 1, 4, "pates:400 tompel:400 ail:2 basilic:0.5 huile:3 sucre:5 sel:0",
      ["Fais revenir l'ail dans l'huile, ajoute les tomates écrasées et une pincée de sucre.", "Laisse mijoter 15 min pendant la cuisson des pâtes.", "Mélange avec les pâtes et le basilic frais."]],
    ["pates-pesto", "Pâtes au pesto et tomates cerises", "🌿", "plat", [], 15, 1, 4, "pates:400 pesto:150 tomcer:250 parmesan:40",
      ["Fais cuire les pâtes.", "Coupe les tomates cerises en deux.", "Mélange les pâtes égouttées avec le pesto, les tomates et le parmesan."]],
    ["one-pot", "One-pot pasta", "🍝", "plat", [], 20, 1, 4, "pates:350 tomcer:250 oignon:1 ail:2 epinard:100 bouillon:1 cremel:100 parmesan:40",
      ["Mets dans une grande poêle les pâtes crues, les tomates, l'oignon émincé, l'ail et le bouillon émietté.", "Couvre de 900 ml d'eau et cuis 12 min en remuant souvent.", "Ajoute les épinards, la crème et le parmesan, mélange 1 min."]],
    ["bolognaise", "Spaghetti bolognaise", "🍝", "plat", [], 40, 1, 4, "spaghetti:400 hache:400 oignon:1 carotte:100 tompel:400 tomconc:30 ail:1 herbes:1 huile:2",
      ["Fais revenir l'oignon et la carotte hachés dans l'huile.", "Ajoute la viande et fais-la dorer.", "Ajoute les tomates, le concentré, l'ail et les herbes ; laisse mijoter 25 min.", "Sers sur les spaghetti cuits."]],
    ["lasagnes", "Lasagnes", "🍝", "plat", ["anniv"], 75, 2, 6, "lasagne:300 hache:500 oignon:1 tompel:800 beurre:50 farine:50 lait:600 emmental:150 muscade:0.5",
      ["Prépare une bolognaise : oignon, viande et tomates mijotés 20 min.", "Béchamel : fais fondre le beurre, ajoute la farine puis le lait en fouettant jusqu'à ce que ça épaississe. Muscade, sel.", "Dans un plat, alterne feuilles de lasagne, sauce bolognaise et béchamel.", "Termine par la béchamel et le fromage ; cuis 40 min à 180 °C."]],
    ["gratin-pates", "Gratin de pâtes", "🧀", "plat", [], 30, 1, 4, "pates:350 jambon:4 cremel:200 emmental:120 sel:0",
      ["Fais cuire les pâtes et égoutte-les.", "Mélange avec le jambon en dés et la crème.", "Verse dans un plat, couvre de fromage et gratine 15 min à 200 °C."]],
    ["risotto", "Risotto aux champignons", "🍄", "plat", ["stvalentin"], 35, 2, 4, "rizrond:300 champi:300 oignon:1 vinblanc:100 bouillon:2 parmesan:60 beurre:30",
      ["Prépare 1 L de bouillon chaud.", "Fais revenir l'oignon dans la moitié du beurre, ajoute le riz et nacre-le 2 min.", "Verse le vin, puis le bouillon louche par louche en remuant, pendant 18 min.", "Pendant ce temps, poêle les champignons.", "Hors du feu, ajoute les champignons, le reste du beurre et le parmesan."]],
    ["riz-cantonais", "Riz cantonais", "🍚", "plat", [], 25, 1, 4, "riz:300 oeuf:3 jambon:3 petitpois:150 oignon:1 soja:3 huilen:2",
      ["Fais cuire le riz la veille si possible (il sera meilleur).", "Fais une omelette fine, coupe-la en lanières.", "Fais sauter l'oignon, les petits pois et le jambon en dés.", "Ajoute le riz, l'omelette et la sauce soja ; saute 3 min."]],
    ["poulet-curry", "Poulet curry coco", "🍛", "plat", [], 35, 1, 4, "poulet:600 laitcoco:400 oignon:1 curry:2 tomconc:20 riz:300 coriandre:0.5 huilen:2",
      ["Fais cuire le riz.", "Fais revenir l'oignon puis le poulet en morceaux dans l'huile.", "Ajoute le curry, le concentré de tomate puis le lait de coco ; laisse mijoter 15 min.", "Sers avec le riz et la coriandre."]],
    ["poulet-basquaise", "Poulet basquaise", "🫑", "plat", [], 50, 1, 4, "cuisse:1000 poivron:3 oignon:2 tompel:400 ail:2 paprika:1 huile:2 riz:300",
      ["Fais dorer les cuisses de poulet dans l'huile, réserve.", "Fais revenir les poivrons et les oignons émincés.", "Ajoute les tomates, l'ail, le paprika et le poulet ; couvre et cuis 35 min.", "Sers avec du riz."]],
    ["poulet-roti", "Cuisses de poulet rôties et pommes de terre", "🍗", "plat", [], 60, 1, 4, "cuisse:1000 pdt:800 ail:4 herbes:2 huile:3 sel:0",
      ["Préchauffe le four à 200 °C.", "Mets les pommes de terre en quartiers et les cuisses dans un plat.", "Ajoute l'ail en chemise, les herbes, l'huile, sel et poivre.", "Enfourne 50 min en arrosant à mi-cuisson."]],
    ["chili", "Chili con carne", "🌶️", "plat", ["cine"], 45, 1, 6, "hache:500 haricotr:500 tompel:800 oignon:1 poivron:1 cumin:2 paprika:1 piment:1 riz:400",
      ["Fais revenir l'oignon et le poivron, puis la viande.", "Ajoute les épices, les tomates et les haricots égouttés.", "Laisse mijoter 30 min.", "Sers avec du riz (et un peu de crème)."]],
    ["chili-sin", "Chili sin carne", "🌶️", "plat", [], 40, 1, 4, "haricotr:500 lentcorail:100 tompel:800 oignon:1 poivron:1 mais:150 cumin:2 paprika:1 riz:300 huile:2",
      ["Fais revenir l'oignon et le poivron dans l'huile.", "Ajoute les épices, les tomates, les lentilles corail et 200 ml d'eau ; cuis 15 min.", "Ajoute les haricots et le maïs, cuis encore 10 min.", "Sers avec du riz."]],
    ["dahl", "Dahl de lentilles corail", "🟠", "plat", [], 30, 1, 4, "lentcorail:250 laitcoco:400 tompel:400 oignon:1 ail:2 gingembre:15 curry:2 riz:300 huilen:2",
      ["Fais revenir l'oignon, l'ail et le gingembre dans l'huile, ajoute le curry.", "Ajoute les lentilles, les tomates, le lait de coco et 300 ml d'eau.", "Laisse cuire 20 min en remuant. Sers avec du riz."]],
    ["curry-poischiche", "Curry de pois chiches et épinards", "🫘", "plat", [], 25, 1, 4, "poischiche:500 epinard:200 laitcoco:400 oignon:1 curry:2 tomconc:20 riz:300 huilen:2",
      ["Fais cuire le riz.", "Fais revenir l'oignon, ajoute le curry et le concentré.", "Ajoute les pois chiches et le lait de coco ; 10 min.", "Ajoute les épinards jusqu'à ce qu'ils fondent."]],
    ["couscous", "Couscous poulet merguez", "🥘", "plat", ["ramadan"], 75, 2, 6, "cuisse:800 merguez:6 semoule:500 carotte:400 courgette:400 poischiche:300 oignon:2 tomconc:40 ras:2 huile:3",
      ["Fais dorer le poulet et l'oignon dans un faitout avec l'huile.", "Ajoute le concentré, le ras el hanout, les carottes et 2 L d'eau ; cuis 30 min.", "Ajoute les courgettes et les pois chiches 20 min.", "Grille les merguez à part.", "Prépare la semoule avec de l'eau bouillante et un filet d'huile, puis sers le tout."]],
    ["tajine", "Tajine de poulet citron olives", "🫒", "plat", ["ramadan"], 60, 2, 4, "cuisse:1000 oignon:2 citron:1 olive:120 ail:2 gingembre:10 ras:2 coriandre:1 huile:3",
      ["Fais revenir l'oignon et le poulet dans l'huile.", "Ajoute l'ail, le gingembre, les épices et 300 ml d'eau.", "Couvre et laisse mijoter 40 min.", "Ajoute le citron en quartiers et les olives 10 min avant la fin, puis la coriandre."]],
    ["hachis", "Hachis parmentier", "🥔", "plat", [], 60, 1, 6, "pdt:1200 hache:500 oignon:1 lait:200 beurre:40 emmental:80 sel:0",
      ["Fais cuire les pommes de terre et écrase-les avec le lait et le beurre.", "Fais revenir l'oignon et la viande.", "Mets la viande dans un plat, couvre de purée et de fromage.", "Gratine 20 min à 200 °C."]],
    ["gratin-dauphinois", "Gratin dauphinois", "🥔", "plat", ["noel"], 75, 1, 6, "pdt:1200 cremel:400 lait:300 ail:1 muscade:0.5 beurre:20 sel:0",
      ["Préchauffe le four à 160 °C.", "Coupe les pommes de terre en rondelles fines.", "Fais chauffer le lait et la crème avec l'ail, le sel et la muscade, puis ajoute les pommes de terre 10 min.", "Verse dans un plat beurré et enfourne 1 h."]],
    ["tartiflette", "Tartiflette", "🧀", "plat", ["nouvelan"], 60, 1, 4, "pdt:1000 lardon:200 oignon:2 reblochon:1 creme:100 vinblanc:50",
      ["Fais cuire les pommes de terre et coupe-les en rondelles.", "Fais revenir les lardons et les oignons, déglace au vin blanc.", "Mélange avec les pommes de terre et la crème dans un plat.", "Pose le reblochon coupé en deux, croûte en haut, et enfourne 25 min à 200 °C."]],
    ["raclette", "Soirée raclette", "🧀", "plat", ["nouvelan"], 30, 1, 6, "raclette:1200 pdt:1500 jambon:12 cornichon:150 salade:1",
      ["Fais cuire les pommes de terre en robe des champs 25 min.", "Dispose le fromage, la charcuterie et les cornichons.", "Chacun fait fondre son fromage dans l'appareil à raclette."], "Compte environ 200 g de fromage par personne."],
    ["croque", "Croque-monsieur", "🥪", "plat", [], 15, 1, 4, "painmie:8 jambon:4 emmental:120 beurre:20 creme:60",
      ["Beurre les tranches de pain.", "Garnis de jambon et de fromage, referme.", "Ajoute un peu de crème et de fromage dessus.", "Cuis 10 min au four à 200 °C ou à la poêle."]],
    ["quiche", "Quiche lorraine", "🥧", "plat", [], 50, 1, 6, "pateb:1 lardon:200 oeuf:3 cremel:200 lait:200 muscade:0.5",
      ["Préchauffe le four à 180 °C et étale la pâte dans un moule.", "Fais revenir les lardons.", "Bats les œufs avec la crème, le lait et la muscade.", "Répartis les lardons sur la pâte, verse l'appareil et cuis 35 min."]],
    ["pizza", "Pizza maison", "🍕", "plat", ["cine", "anniv"], 30, 1, 4, "patepizza:2 passata:250 mozza:250 jambon:3 champi:150 olive:60 herbes:1",
      ["Préchauffe le four à 240 °C.", "Étale la pâte, couvre de coulis de tomate.", "Ajoute la mozzarella, le jambon, les champignons et les olives.", "Enfourne 12 à 15 min."]],
    ["burger", "Burgers maison", "🍔", "plat", ["cine", "ete"], 25, 1, 4, "painburger:4 hache:500 cheddar:4 tomate:150 salade:0.5 oignonr:0.5 ketchup:2 mayo:2",
      ["Forme 4 steaks avec la viande, sale et poivre.", "Fais-les cuire à la poêle, ajoute le cheddar sur la fin.", "Toaste les pains.", "Monte les burgers avec la salade, la tomate, l'oignon et les sauces."], "Version végé : galettes de pois chiches écrasés, oignon et chapelure."],
    ["wraps", "Wraps poulet crudités", "🌯", "plat", ["ete"], 20, 1, 4, "tortilla:4 poulet:400 salade:0.5 tomate:150 grec:150 citron:0.5 paprika:1",
      ["Coupe le poulet en lanières et fais-le dorer avec le paprika.", "Mélange le yaourt et le citron pour la sauce.", "Garnis les tortillas de salade, tomate, poulet et sauce, puis roule-les."]],
    ["fajitas", "Fajitas au poulet", "🌮", "plat", ["cine"], 25, 1, 4, "tortilla:8 poulet:500 poivron:2 oignon:1 cumin:1 paprika:1 citronv:1 creme:100 huile:2",
      ["Coupe le poulet, les poivrons et l'oignon en lanières.", "Fais-les sauter avec les épices et l'huile.", "Arrose de citron vert.", "Sers dans les tortillas chaudes avec la crème."]],
    ["omelette", "Omelette aux champignons", "🍳", "plat", [], 15, 1, 2, "oeuf:5 champi:150 beurre:15 ciboulette:0.5 sel:0",
      ["Fais sauter les champignons émincés dans le beurre.", "Bats les œufs avec le sel, le poivre et la ciboulette.", "Verse sur les champignons et laisse prendre à feu moyen.", "Plie l'omelette et sers."]],
    ["shakshuka", "Shakshuka", "🍳", "plat", [], 25, 1, 4, "oeuf:6 tompel:800 poivron:1 oignon:1 ail:2 cumin:1 paprika:1 coriandre:0.5 huile:2",
      ["Fais revenir l'oignon et le poivron, puis l'ail et les épices.", "Ajoute les tomates et laisse mijoter 10 min.", "Creuse des puits, casse-y les œufs, couvre et cuis 6 min.", "Parsème de coriandre et sers avec du pain."]],
    ["saumon-papillote", "Saumon en papillote", "🐟", "plat", [], 25, 1, 4, "saumon:600 citron:1 courgette:300 huile:2 sel:0",
      ["Préchauffe le four à 200 °C.", "Sur 4 feuilles de papier cuisson, pose des rondelles de courgette, un pavé de saumon et une rondelle de citron.", "Arrose d'huile, sale, poivre et ferme les papillotes.", "Enfourne 15 min."]],
    ["poisson-riz", "Cabillaud citron et riz", "🐟", "plat", [], 25, 1, 4, "cabillaud:600 riz:300 citron:1 beurre:30 persil:0.5 sel:0",
      ["Fais cuire le riz.", "Fais cuire le poisson 4 min de chaque côté dans le beurre.", "Arrose de jus de citron et de persil, sers avec le riz."]],
    ["moules", "Moules marinières", "🦪", "plat", ["ete"], 25, 1, 4, "moule:2000 echalote:2 vinblanc:200 beurre:30 persil:1",
      ["Lave les moules.", "Fais revenir les échalotes dans le beurre, ajoute le vin.", "Ajoute les moules, couvre et cuis 6 à 8 min en secouant.", "Parsème de persil (jette celles qui ne se sont pas ouvertes)."]],
    ["gnocchi", "Gnocchis poêlés tomates épinards", "🥔", "plat", [], 15, 1, 4, "gnocchi:800 tomcer:250 epinard:150 ail:1 parmesan:40 huile:2",
      ["Fais dorer les gnocchis à la poêle dans l'huile 8 min.", "Ajoute l'ail, les tomates coupées et les épinards.", "Termine avec le parmesan."]],
    ["ratatouille", "Ratatouille", "🍆", "plat", ["ete"], 60, 1, 6, "aubergine:500 courgette:500 poivron:2 tomate:600 oignon:2 ail:3 herbes:2 huile:4",
      ["Coupe tous les légumes en dés.", "Fais revenir chaque légume séparément dans un peu d'huile.", "Réunis-les avec l'ail et les herbes, couvre et laisse mijoter 40 min."]],
    ["wok", "Wok de nouilles aux légumes", "🍜", "plat", [], 20, 1, 4, "nouilles:300 carotte:200 brocoli:300 poivron:1 soja:4 gingembre:10 ail:2 sesame:15 huilen:2",
      ["Fais tremper les nouilles de riz dans l'eau chaude.", "Saute les légumes en lanières dans l'huile très chaude avec l'ail et le gingembre.", "Ajoute les nouilles égouttées et la sauce soja, saute 2 min.", "Parsème de sésame."]],
    ["crepes-salees", "Crêpes jambon fromage", "🥞", "plat", ["chandeleur"], 30, 1, 4, "farine:250 oeuf:3 lait:500 jambon:4 emmental:150 beurre:20",
      ["Mélange la farine, les œufs puis le lait pour une pâte lisse. Laisse reposer si tu as le temps.", "Fais cuire les crêpes dans une poêle beurrée.", "Garnis d'une tranche de jambon et de fromage, plie et laisse fondre 1 min."]],
    ["galettes", "Galettes complètes (sarrasin)", "🥞", "plat", ["chandeleur"], 35, 2, 4, "sarrasin:250 oeuf:5 jambon:4 emmental:150 beurre:30 sel:0",
      ["Mélange la farine de sarrasin, une pincée de sel, 1 œuf et 550 ml d'eau ; laisse reposer 1 h.", "Fais cuire une galette dans une poêle beurrée.", "Ajoute jambon, fromage et casse un œuf au centre.", "Replie les bords et laisse cuire jusqu'à ce que le blanc soit pris."], "Le sarrasin ne contient pas de gluten, mais vérifie l'étiquette (traces possibles)."],
    ["dinde-rotie", "Rôti de dinde aux marrons", "🦃", "plat", ["noel", "thanksgiving"], 90, 2, 6, "dindeent:1200 marron:300 oignon:2 beurre:40 bouillon:1 herbes:1",
      ["Préchauffe le four à 180 °C.", "Mets le rôti dans un plat avec le beurre, les oignons en quartiers et les herbes.", "Verse 200 ml de bouillon et enfourne 1 h 15 en arrosant souvent.", "Ajoute les marrons 20 min avant la fin."]],
    ["magret", "Magret de canard au miel", "🦆", "plat", ["stvalentin", "noel"], 30, 2, 2, "canard:400 miel:2 balsam:1 pdt:500 sel:0",
      ["Quadrille la peau du magret au couteau.", "Fais-le cuire côté peau 8 min à feu moyen en vidant la graisse, puis 4 min côté chair.", "Laisse reposer 5 min sous du papier alu.", "Déglace la poêle avec le miel et le balsamique ; fais dorer les pommes de terre dans la graisse de canard."]],
    ["mac-cheese", "Mac and cheese", "🧀", "plat", ["thanksgiving", "cine"], 30, 1, 4, "pates:350 cheddar:200 lait:400 beurre:30 farine:30 chapelure:30",
      ["Fais cuire les pâtes.", "Fais fondre le beurre, ajoute la farine puis le lait en fouettant ; ajoute le cheddar.", "Mélange avec les pâtes, verse dans un plat, couvre de chapelure.", "Gratine 15 min à 200 °C."]],
    ["puree-patdouce", "Purée de patate douce", "🍠", "plat", ["thanksgiving"], 30, 1, 4, "patdouce:1000 beurre:40 sirerable:1 cannelle:0.5 sel:0",
      ["Épluche et coupe les patates douces, cuis-les 20 min à l'eau.", "Écrase-les avec le beurre, le sirop d'érable et la cannelle. Sale."]],
    ["haricots-amandes", "Haricots verts aux amandes", "🫛", "plat", ["thanksgiving", "noel"], 20, 1, 4, "haricotv:600 amandee:50 beurre:30 ail:1 sel:0",
      ["Fais cuire les haricots 8 min à l'eau salée.", "Fais dorer les amandes effilées dans le beurre avec l'ail.", "Mélange avec les haricots."]],
    ["brochettes", "Brochettes barbecue", "🍢", "plat", ["ete"], 30, 1, 4, "poulet:600 poivron:2 oignonr:1 courgette:300 huile:3 paprika:1 citron:1",
      ["Coupe le poulet et les légumes en morceaux.", "Fais mariner avec l'huile, le paprika et le citron 15 min.", "Monte les brochettes et fais-les griller 12 min en les retournant."]],
    ["bourguignon", "Bœuf bourguignon", "🍷", "plat", ["nouvelan"], 180, 2, 6, "boeuf:1200 lardon:150 carotte:400 oignon:2 champi:250 vinrouge:750 farine:30 garni:1 huile:2",
      ["Fais dorer la viande en morceaux dans l'huile, puis les lardons et les oignons.", "Saupoudre de farine, mouille avec le vin, ajoute les carottes et le bouquet garni.", "Laisse mijoter à couvert 2 h 30 à feu doux.", "Ajoute les champignons 20 min avant la fin."], "Encore meilleur réchauffé le lendemain."],
    ["gratin-courgettes", "Gratin de courgettes", "🥒", "plat", ["ete"], 45, 1, 4, "courgette:1000 oeuf:2 cremel:200 emmental:100 ail:1 sel:0",
      ["Coupe les courgettes en rondelles et fais-les revenir 10 min.", "Mets-les dans un plat.", "Bats les œufs avec la crème et l'ail, verse dessus.", "Couvre de fromage et enfourne 25 min à 180 °C."]],
    ["tortilla-esp", "Tortilla espagnole", "🍳", "plat", [], 40, 2, 4, "pdt:700 oignon:1 oeuf:6 huile:6 sel:0",
      ["Coupe les pommes de terre en fines tranches et fais-les cuire doucement 20 min dans l'huile avec l'oignon.", "Bats les œufs, ajoute les pommes de terre égouttées et sale.", "Verse dans la poêle et cuis à feu doux 8 min.", "Retourne la tortilla à l'aide d'une assiette et cuis encore 4 min."]],
    ["pates-thon", "Pâtes thon tomate (spécial fin de mois)", "🐟", "plat", [], 20, 1, 4, "pates:400 thon:140 passata:400 oignon:1 herbes:1 huile:2",
      ["Fais cuire les pâtes.", "Fais revenir l'oignon dans l'huile, ajoute le coulis et les herbes.", "Ajoute le thon émietté et mélange avec les pâtes."]],
    ["agneau-paques", "Épaule d'agneau aux herbes", "🐑", "plat", ["paques", "ramadan"], 150, 2, 6, "agneau:1500 ail:6 herbes:2 pdt:1000 huile:3 sel:0",
      ["Préchauffe le four à 160 °C.", "Pique l'épaule de gousses d'ail, frotte-la d'huile et d'herbes.", "Entoure-la de pommes de terre et ajoute 200 ml d'eau.", "Cuis 2 h en arrosant ; la viande doit se détacher toute seule."]],
    ["tofu-saute", "Tofu sauté sauce soja", "⬜", "plat", [], 20, 1, 4, "tofu:400 brocoli:400 soja:4 sirerable:1 ail:2 sesame:15 riz:300 huilen:2 maizena:10",
      ["Fais cuire le riz.", "Coupe le tofu en cubes, roule-le dans la maïzena et fais-le dorer dans l'huile.", "Ajoute le brocoli en petits bouquets et l'ail.", "Ajoute la sauce soja et le sirop, nappe bien, parsème de sésame."]],

    /* ---------------- 🍰 DESSERTS ---------------- */
    ["crepes", "Crêpes", "🥞", "dessert", ["chandeleur", "mardigras"], 30, 1, 6, "farine:250 oeuf:4 lait:500 sucre:30 beurre:30 vanille:1",
      ["Mets la farine dans un saladier, creuse un puits et ajoute les œufs et le sucre.", "Verse le lait petit à petit en fouettant, puis le beurre fondu.", "Laisse reposer 30 min si possible.", "Fais cuire les crêpes dans une poêle légèrement beurrée, 1 min de chaque côté."], "Garniture : pâte à tartiner, sucre-citron, confiture ou banane."],
    ["gaufres", "Gaufres", "🧇", "dessert", ["mardigras", "chandeleur"], 30, 1, 6, "farine:250 oeuf:3 lait:400 beurre:80 sucre:40 levure:1",
      ["Mélange la farine, le sucre et la levure.", "Ajoute les œufs, le lait puis le beurre fondu.", "Fais cuire dans le gaufrier bien chaud."]],
    ["bugnes", "Bugnes (beignets de Mardi gras)", "🍩", "dessert", ["mardigras"], 60, 2, 6, "farine:300 oeuf:2 beurre:50 sucre:40 levure:1 lait:50 huilen:20 sucreg:30",
      ["Mélange la farine, la levure, le sucre, les œufs, le beurre mou et le lait : pâte souple.", "Laisse reposer 30 min, puis étale finement.", "Découpe des losanges, fends-les au centre.", "Fais-les frire quelques secondes dans l'huile chaude et saupoudre de sucre glace."]],
    ["galette-rois", "Galette des rois frangipane", "👑", "dessert", ["galette"], 60, 2, 8, "patef:2 amande:125 beurre:100 sucre:100 oeuf:3 rhum:10",
      ["Préchauffe le four à 200 °C.", "Mélange le beurre mou, le sucre, la poudre d'amande, 2 œufs et le rhum.", "Étale la crème sur une pâte en laissant 2 cm au bord, glisse la fève.", "Couvre avec la 2e pâte, soude les bords, dore avec le dernier œuf et dessine des motifs.", "Enfourne 30 min."], "N'oublie pas la fève (et la couronne) !"],
    ["galette-pommes", "Galette des rois aux pommes", "🍎", "dessert", ["galette"], 55, 2, 8, "patef:2 pomme:4 beurre:30 sucre:60 cannelle:1 oeuf:1",
      ["Fais compoter les pommes en dés avec le beurre, le sucre et la cannelle 10 min.", "Étale la compote sur une pâte, ajoute la fève.", "Couvre avec la 2e pâte, dore à l'œuf.", "Enfourne 30 min à 200 °C."]],
    ["buche", "Bûche de Noël au chocolat", "🎄", "dessert", ["noel"], 60, 3, 8, "oeuf:4 sucre:120 farine:100 choco:200 cremel:300 sucreg:20",
      ["Préchauffe le four à 200 °C.", "Biscuit : fouette les œufs et le sucre jusqu'à ce que ça blanchisse, ajoute la farine. Étale sur une plaque et cuis 8 min.", "Roule le biscuit chaud dans un torchon humide.", "Ganache : verse la crème chaude sur le chocolat, mélange, laisse refroidir puis fouette.", "Déroule le biscuit, garnis de ganache, roule et couvre le reste ; dessine des stries à la fourchette."]],
    ["truffes", "Truffes au chocolat", "🍫", "dessert", ["noel"], 30, 1, 20, "choco:200 cremel:100 beurre:20 cacao:30",
      ["Fais chauffer la crème, verse-la sur le chocolat et ajoute le beurre.", "Mélange et laisse durcir 2 h au frais.", "Forme des boules et roule-les dans le cacao."]],
    ["sables-noel", "Sablés de Noël à la cannelle", "⭐", "dessert", ["noel"], 40, 1, 20, "farine:250 beurre:125 sucre:100 oeuf:1 cannelle:2 epices4:1",
      ["Mélange la farine, le sucre et les épices, puis le beurre en morceaux du bout des doigts.", "Ajoute l'œuf et forme une boule ; repos 30 min au frais.", "Étale et découpe des étoiles et des sapins.", "Cuis 10 min à 180 °C."]],
    ["mendiants", "Mendiants", "🍫", "dessert", ["noel"], 20, 1, 15, "choco:200 amandee:40 noisette:40 raisec:30 cranberry:30",
      ["Fais fondre le chocolat au bain-marie.", "Dépose des petits ronds sur du papier cuisson.", "Ajoute les fruits secs sur chaque rond et laisse durcir."]],
    ["mousse-choco", "Mousse au chocolat", "🍫", "dessert", ["stvalentin"], 20, 1, 6, "choco:200 oeuf:6 sucre:20",
      ["Fais fondre le chocolat.", "Sépare les blancs des jaunes ; mélange les jaunes au chocolat.", "Monte les blancs en neige ferme avec le sucre.", "Incorpore-les délicatement au chocolat. 3 h au frais."]],
    ["tiramisu", "Tiramisu", "☕", "dessert", ["anniv"], 30, 2, 6, "mascarpone:250 oeuf:3 sucre:70 boudoir:200 cafe:3 cacao:15",
      ["Prépare 300 ml de café et laisse refroidir.", "Fouette les jaunes et le sucre, ajoute le mascarpone.", "Monte les blancs en neige et incorpore-les.", "Alterne biscuits trempés dans le café et crème. Saupoudre de cacao et garde 6 h au frais."]],
    ["fondant", "Fondant au chocolat", "🍫", "dessert", ["stvalentin", "anniv"], 35, 1, 6, "choco:200 beurre:150 sucre:120 oeuf:4 farine:50",
      ["Préchauffe le four à 180 °C.", "Fais fondre le chocolat et le beurre.", "Ajoute le sucre, les œufs un à un puis la farine.", "Cuis 20 min : le cœur doit rester fondant."]],
    ["gateau-yaourt", "Gâteau au yaourt (gâteau d'anniversaire)", "🎂", "dessert", ["anniv"], 45, 1, 8, "yaourt:1 farine:300 sucre:200 oeuf:3 huilen:6 levure:1 vanille:1",
      ["Préchauffe le four à 180 °C.", "Utilise le pot de yaourt comme mesure : 1 yaourt, 2 pots de sucre, 3 pots de farine, ½ pot d'huile.", "Ajoute les œufs, la levure et la vanille, mélange.", "Cuis 35 min dans un moule beurré."], "Pour l'anniversaire : nappe de chocolat fondu et ajoute des bougies 🕯️."],
    ["cookies", "Cookies", "🍪", "dessert", ["cine", "anniv"], 25, 1, 15, "farine:250 beurre:125 cassonade:150 oeuf:1 choco:150 levure:0.5",
      ["Préchauffe le four à 180 °C.", "Mélange le beurre mou et la cassonade, puis l'œuf.", "Ajoute la farine, la levure et le chocolat en morceaux.", "Forme des boules espacées et cuis 10 min (ils durcissent en refroidissant)."]],
    ["brownie", "Brownie", "🟫", "dessert", ["cine", "anniv"], 40, 1, 10, "choco:200 beurre:150 sucre:150 oeuf:3 farine:80 noix:80",
      ["Préchauffe le four à 180 °C.", "Fais fondre le chocolat et le beurre.", "Ajoute le sucre, les œufs, la farine et les noix.", "Cuis 25 min dans un moule carré."]],
    ["crumble", "Crumble aux pommes", "🍎", "dessert", ["thanksgiving"], 45, 1, 6, "pomme:6 farine:150 beurre:100 cassonade:100 cannelle:1",
      ["Préchauffe le four à 180 °C.", "Coupe les pommes en dés dans un plat, ajoute la cannelle.", "Sable du bout des doigts la farine, le beurre et la cassonade.", "Couvre les pommes et cuis 30 min."]],
    ["tarte-pommes", "Tarte aux pommes", "🥧", "dessert", [], 50, 1, 8, "pateb:1 pomme:5 sucre:50 beurre:20 vanille:1",
      ["Préchauffe le four à 180 °C.", "Étale la pâte dans un moule.", "Dispose les pommes en fines lamelles en rosace.", "Saupoudre de sucre, parsème de beurre et cuis 35 min."]],
    ["pumpkin-pie", "Tarte au potiron (pumpkin pie)", "🎃", "dessert", ["thanksgiving", "halloween"], 70, 2, 8, "pateb:1 potiron:600 oeuf:2 cremel:150 cassonade:120 cannelle:1 epices4:1",
      ["Cuis le potiron à la vapeur 20 min et mixe-le en purée.", "Mélange avec les œufs, la crème, la cassonade et les épices.", "Verse sur la pâte et cuis 45 min à 180 °C.", "Laisse refroidir avant de servir."]],
    ["riz-lait", "Riz au lait", "🍚", "dessert", [], 45, 1, 6, "rizrond:150 lait:1000 sucre:80 vanille:1 cannelle:0.5",
      ["Porte le lait à ébullition avec la vanille.", "Ajoute le riz et laisse cuire 35 min à feu très doux en remuant.", "Ajoute le sucre en fin de cuisson et saupoudre de cannelle."]],
    ["banana-bread", "Banana bread", "🍌", "dessert", [], 60, 1, 8, "banane:3 farine:250 sucre:100 oeuf:2 beurre:80 levure:1",
      ["Préchauffe le four à 180 °C.", "Écrase les bananes bien mûres.", "Mélange avec le beurre fondu, le sucre et les œufs, puis la farine et la levure.", "Cuis 50 min dans un moule à cake."], "Parfait pour les bananes trop mûres : zéro gaspillage."],
    ["nids-paques", "Nids de Pâques en chocolat", "🐣", "dessert", ["paques"], 20, 1, 10, "choco:150 flocons:100 coco:30 chocolait:100",
      ["Fais fondre le chocolat noir.", "Mélange avec les flocons d'avoine et la noix de coco.", "Forme des petits nids dans des caissettes et creuse le centre.", "Garnis de petits œufs ou de chocolat au lait fondu en boules."]],
    ["rochers-coco", "Rochers à la noix de coco", "🥥", "dessert", ["paques", "anniv"], 25, 1, 15, "coco:200 sucre:100 oeuf:3",
      ["Préchauffe le four à 180 °C.", "Mélange la noix de coco, le sucre et les blancs d'œufs.", "Forme des petites pyramides sur une plaque.", "Cuis 15 min jusqu'à ce qu'ils soient dorés."]],
    ["salade-fruits", "Salade de fruits", "🍓", "dessert", ["ete"], 15, 1, 6, "ananas:1 kiwi:3 orange:2 banane:2 fraise:250 menthe:0.5 sucre:20",
      ["Coupe tous les fruits en morceaux.", "Mélange avec le jus des oranges, le sucre et la menthe ciselée.", "Garde au frais."]],
    ["fondue-choco", "Fondue au chocolat", "🍫", "dessert", ["nouvelan", "anniv"], 20, 1, 6, "choco:300 cremel:200 banane:3 fraise:300 ananas:1",
      ["Coupe les fruits en morceaux.", "Fais chauffer la crème et ajoute le chocolat.", "Mélange et garde au chaud ; trempe les fruits avec des piques."]],
    ["pommes-four", "Pommes au four cannelle", "🍎", "dessert", ["halloween"], 40, 1, 4, "pomme:4 beurre:20 cassonade:40 cannelle:1 raisec:30",
      ["Préchauffe le four à 180 °C.", "Évide les pommes, remplis-les de cassonade, cannelle et raisins secs.", "Pose un peu de beurre sur chacune et cuis 30 min."]],
    ["muffins", "Muffins aux myrtilles", "🧁", "dessert", [], 35, 1, 12, "farine:250 sucre:120 oeuf:2 lait:150 beurre:80 levure:1 myrtille:150",
      ["Préchauffe le four à 180 °C.", "Mélange la farine, la levure et le sucre.", "Ajoute les œufs, le lait et le beurre fondu sans trop mélanger.", "Ajoute les myrtilles et remplis des moules aux 2/3. Cuis 20 min."]],
    ["cheesecake", "Cheesecake sans cuisson", "🍰", "dessert", ["anniv"], 25, 1, 8, "speculoos:200 beurre:80 fromfrais:400 cremel:200 sucre:80 citron:1",
      ["Écrase les biscuits et mélange avec le beurre fondu ; tasse au fond d'un moule.", "Fouette la crème bien froide en chantilly.", "Mélange le fromage frais, le sucre et le jus du citron, puis la chantilly.", "Verse sur le biscuit et garde 6 h au frais."]],
    ["pain-perdu", "Pain perdu", "🍞", "petitdej", [], 15, 1, 4, "pain:1 oeuf:3 lait:250 sucre:40 beurre:30 cannelle:0.5",
      ["Coupe le pain rassis en tranches.", "Bats les œufs avec le lait, le sucre et la cannelle.", "Trempe les tranches et fais-les dorer dans le beurre."], "La meilleure façon d'utiliser le pain d'hier."],
    ["fraises-choco", "Fraises au chocolat", "🍓", "dessert", ["stvalentin"], 15, 1, 2, "fraise:250 choco:100",
      ["Fais fondre le chocolat.", "Trempe les fraises à moitié et pose-les sur du papier cuisson.", "Laisse durcir 20 min au frais."]],

    /* ---------------- 🍹 BOISSONS ---------------- */
    ["vin-chaud", "Vin chaud", "🍷", "boisson", ["noel"], 20, 1, 6, "vinrouge:750 orange:1 sucre:80 cannelle:2 epices4:1",
      ["Mets le vin, l'orange en rondelles, le sucre et les épices dans une casserole.", "Fais chauffer doucement 15 min sans faire bouillir.", "Filtre et sers chaud."], "Version sans alcool : avec du jus de raisin."],
    ["choco-chaud", "Chocolat chaud maison", "☕", "boisson", ["noel", "galette"], 10, 1, 4, "lait:800 choco:120 sucre:20 cannelle:0.5",
      ["Fais chauffer le lait.", "Ajoute le chocolat en morceaux et le sucre, fouette jusqu'à ce qu'il fonde.", "Saupoudre de cannelle."]],
    ["smoothie", "Smoothie banane fraise", "🍓", "boisson", ["ete"], 5, 1, 2, "banane:1 fraise:200 yaourt:1 lait:200 miel:1",
      ["Mets tout dans le blender.", "Mixe jusqu'à ce que ce soit lisse et sers bien frais."]],
    ["citronnade", "Citronnade maison", "🍋", "boisson", ["ete"], 10, 1, 6, "citron:4 sucre:120 menthe:0.5 eaugaz:1000",
      ["Presse les citrons.", "Mélange le jus avec le sucre jusqu'à ce qu'il fonde.", "Ajoute l'eau gazeuse, la menthe et des glaçons."]],
    ["the-glace", "Thé glacé maison", "🍵", "boisson", ["ete"], 10, 1, 6, "the:3 citron:1 sucre:60 menthe:0.5",
      ["Fais infuser le thé 5 min dans 1 L d'eau chaude.", "Ajoute le sucre et le jus de citron, laisse refroidir.", "Sers avec des glaçons et de la menthe."]],
    ["lait-poule", "Lait de poule (eggnog)", "🥛", "boisson", ["thanksgiving", "noel"], 15, 2, 4, "lait:500 cremel:150 oeuf:3 sucre:60 muscade:0.5 cannelle:0.5",
      ["Fouette les jaunes d'œufs avec le sucre.", "Fais chauffer le lait et la crème, verse sur les jaunes en fouettant.", "Remets sur feu doux en remuant jusqu'à ce que ça épaississe légèrement (sans bouillir).", "Sers frais avec la muscade."]],
    ["virgin-mojito", "Virgin mojito", "🍹", "boisson", ["anniv", "nouvelan", "ete"], 10, 1, 4, "citronv:2 menthe:1 sucre:40 eaugaz:800",
      ["Écrase la menthe, le citron vert en quartiers et le sucre dans les verres.", "Ajoute des glaçons et complète d'eau gazeuse."]],
    ["punch", "Punch sans alcool", "🍹", "boisson", ["anniv"], 10, 1, 8, "jusorange:1000 ananas:0.5 sirop:100 limonade:500 orange:1",
      ["Mélange le jus d'orange, le sirop et des morceaux d'ananas.", "Ajoute la limonade au dernier moment et des rondelles d'orange."]],
    ["kir-royal", "Kir royal", "🥂", "boisson", ["nouvelan", "noel"], 5, 1, 6, "cremant:750 cassis:60",
      ["Verse 1 cc de crème de cassis au fond de chaque flûte.", "Complète avec le crémant bien frais."], "L'abus d'alcool est dangereux pour la santé : à consommer avec modération."],
    ["lait-dattes", "Lait aux dattes", "🌴", "boisson", ["ramadan"], 10, 1, 4, "datte:120 lait:800 cannelle:0.5",
      ["Dénoyaute les dattes.", "Mixe-les avec le lait jusqu'à ce que ce soit lisse.", "Ajoute la cannelle et sers frais."]],
    ["cafe-glace", "Café glacé", "☕", "boisson", ["ete"], 5, 1, 2, "cafe:2 lait:200 sucre:20",
      ["Prépare le café et sucre-le.", "Verse sur beaucoup de glaçons et complète avec le lait froid."]],
    ["chai", "Chaï latte épicé", "🍵", "boisson", ["noel", "thanksgiving"], 10, 1, 2, "the:2 lait:400 cannelle:0.5 gingembre:5 miel:2",
      ["Fais chauffer le lait avec la cannelle et le gingembre râpé.", "Ajoute le thé et laisse infuser 4 min.", "Filtre et sucre au miel."]],

    /* ---------------- 🥣 PETIT-DÉJ & GOÛTER ---------------- */
    ["pancakes", "Pancakes", "🥞", "petitdej", ["thanksgiving"], 25, 1, 4, "farine:200 oeuf:2 lait:250 sucre:30 levure:1 beurre:30 sirerable:4",
      ["Mélange la farine, le sucre et la levure.", "Ajoute les œufs, le lait et le beurre fondu.", "Verse des petites louches dans une poêle chaude, retourne quand des bulles apparaissent.", "Sers avec du sirop d'érable."]],
    ["porridge", "Porridge banane cannelle", "🥣", "petitdej", [], 10, 1, 2, "flocons:100 lait:400 banane:1 miel:1 cannelle:0.5",
      ["Fais chauffer les flocons et le lait 5 min en remuant.", "Ajoute la banane en rondelles, le miel et la cannelle."]],
    ["overnight", "Overnight oats", "🫙", "petitdej", [], 5, 1, 2, "flocons:100 lait:200 grec:150 myrtille:100 miel:1",
      ["Mélange les flocons, le lait et le yaourt dans un bocal.", "Laisse toute la nuit au frigo.", "Le matin, ajoute les fruits et le miel."]],
    ["granola", "Granola maison", "🥣", "petitdej", [], 35, 1, 10, "flocons:300 miel:4 huilen:3 noisette:80 raisec:60 cannelle:1",
      ["Préchauffe le four à 160 °C.", "Mélange les flocons, les noisettes concassées, la cannelle, le miel et l'huile.", "Étale sur une plaque et cuis 20 min en remuant à mi-cuisson.", "Ajoute les raisins secs une fois refroidi."]],
    ["tartines", "Tartines avocat œuf", "🥑", "petitdej", [], 10, 1, 2, "pain:0.5 avocat:1 oeuf:2 citron:0.5 sel:0",
      ["Fais griller le pain.", "Écrase l'avocat avec le citron et le sel.", "Fais cuire les œufs au plat ou mollets et pose-les sur les tartines."]]
  ];

  // recettes et ingrédients supplémentaires (js/kitchen-more-*.js, chargés avant ce fichier)
  const X = window.LEONE_KITCHEN_EXTRA || { ing: "", recipes: [] };
  R.push(...X.recipes);
  const ingredients = {};
  (ING.trim() + "\n" + X.ing.trim()).trim().split("\n").filter((l) => l.trim()).forEach((line) => {
    const [id, name, emoji, unit, price, group, flags = ""] = line.split("|");
    const f = flags.split(/\s+/).filter(Boolean);
    ingredients[id] = { id, name, emoji, unit, price: +price, group, staple: f.includes("staple"), meat: f.includes("meat"), fish: f.includes("fish"),
      // lait, œuf, poisson, crustacés, mollusques = produit animal (pas vegan), même en traces
      anim: f.some((x) => ["anim", "meat", "fish", "lai", "oeu", "poi", "cru", "mol"].includes(x)), allergens: f.filter((x) => /^(glu|cru|oeu|poi|ara|soj|lai|noi|cel|mou|ses|sul|lup|mol)$/.test(x)) };
  });
  // une recette peut porter sa version anglaise à la suite : [..., astuce, nom EN, [étapes EN], astuce EN]
  const recipes = R.map(([id, n, e, c, o, t, d, s, i, st, tip, enN, enSt, enTip]) => ({
    id, name: n, emoji: e, cat: c, occ: o, time: t, diff: d, serves: s, steps: st, tip: tip || "",
    en: enN ? { name: enN, steps: enSt || [], tip: enTip || "" } : undefined,
    items: i.split(/\s+/).map((x) => { const [k, q] = x.split(":"); return { id: k, qty: +q }; }).filter((x) => ingredients[x.id])
  }));
  // versions anglaises : window.LEONE_KITCHEN_EN = { id: [nom, [étapes], astuce] }, window.LEONE_KITCHEN_EN_ING = { id: "name" }
  const EN = window.LEONE_KITCHEN_EN || {}, ENI = window.LEONE_KITCHEN_EN_ING || {};
  Object.values(ingredients).forEach((g) => { if (ENI[g.id]) g.en = ENI[g.id]; });
  recipes.forEach((r) => { const e = EN[r.id]; if (e) r.en = { name: e[0], steps: e[1] || [], tip: e[2] || "" }; });
  window.LEONE_KITCHEN_DATA = { ingredients, recipes };
})();
