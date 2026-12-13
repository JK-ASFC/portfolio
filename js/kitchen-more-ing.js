/* LEONE — 🍳 Cuisine : ingrédients supplémentaires (même format que js/kitchen-data.js).
   Ce fichier et les js/kitchen-more-*.js se chargent AVANT js/kitchen-data.js. */
window.LEONE_KITCHEN_EXTRA = window.LEONE_KITCHEN_EXTRA || { ing: "", recipes: [] };
window.LEONE_KITCHEN_EXTRA.ing += `
peche|Pêche|🍑|p|0.6|fru|
cerise|Cerises|🍒|g|10|fru|
pasteque|Pastèque|🍉|p|4|fru|
melon|Melon|🍈|p|2.5|fru|
abricot|Abricots|🍑|g|5|fru|
fruitsrouges|Fruits rouges surgelés|🍓|g|7|fru|
compote|Compote de pommes|🍎|g|3|fru|
passion|Fruit de la passion|🟣|p|0.8|fru|
grenade|Grenade|🔴|p|1.5|fru|
clementine|Clémentine|🍊|p|0.25|fru|
pamplemousse|Pamplemousse|🍊|p|0.8|fru|
figue|Figue|🟣|p|0.6|fru|
pistache|Pistaches|🟢|g|25|epi|noi
cajou|Noix de cajou|🌰|g|20|epi|noi
beurrecac|Beurre de cacahuète|🥜|g|8|epi|ara
chia|Graines de chia|⚫|g|15|epi|
pignon|Pignons de pin|🌰|g|40|epi|
curcuma|Curcuma|🟡|cc|0.1|con|
cardamome|Cardamome|🟢|cc|0.2|con|
agave|Sirop d'agave|🍯|cs|0.3|suc|
laitconc|Lait concentré sucré|🥛|g|6|suc|anim lai
chocblanc|Chocolat blanc|🍫|g|10|suc|anim lai soj
guimauve|Guimauves|☁️|g|8|suc|anim
paindepice|Pain d'épices (tranche)|🍞|p|0.3|suc|glu
ricotta|Ricotta|🧀|g|9|cre|anim lai
chevrefrais|Chèvre frais|🧀|g|14|cre|anim lai
fromblanc|Fromage blanc|🥛|g|3|cre|anim lai
chou|Chou blanc|🥬|p|1.5|leg|
chourouge|Chou rouge|🥬|p|1.5|leg|
fenouil|Fenouil|🌿|p|1.2|leg|
asperge|Asperges|🌱|g|8|leg|
endive|Endives|🥬|g|3|leg|
panais|Panais|🥕|g|3|leg|
artichaut|Cœurs d'artichaut (boîte)|🌱|g|8|epi|
tomsech|Tomates séchées|🍅|g|18|epi|
capres|Câpres|🟢|g|15|epi|
anchois|Anchois|🐟|g|30|poi|fish poi
jamboncru|Jambon cru (tranche)|🥓|p|0.8|via|meat
saucisson|Saucisson|🥓|g|18|via|meat
steak|Steak de bœuf|🥩|g|18|via|meat
poissonpane|Poisson pané|🐟|p|0.6|poi|fish poi glu
calamar|Calamars|🦑|g|14|poi|fish mol
stjacques|Noix de Saint-Jacques|🐚|g|45|poi|fish mol
huitre|Huître|🦪|p|0.8|poi|fish mol
pita|Pain pita|🫓|p|0.4|fec|glu
blinis|Blinis|🥞|p|0.15|fec|glu lai oeu
vermicelle|Vermicelles de riz|🍜|g|6|fec|
galetteriz|Galette de riz (feuille)|⚪|p|0.1|fec|
paincomplet|Pain complet (tranche)|🍞|p|0.15|fec|glu
cornflakes|Corn-flakes|🥣|g|4|fec|
quinoa|Quinoa|🌾|g|6|fec|
haricotb|Haricots blancs (boîte)|🫘|g|2.5|fec|
patesable|Pâte sablée|🥧|p|1.5|fec|glu lai oeu
brick|Feuille de brick|🥟|p|0.25|fec|glu
agar|Agar-agar (sachet)|⚪|p|0.5|epi|
jusananas|Jus d'ananas|🧃|ml|2.5|boi|
jusraisin|Jus de raisin|🧃|ml|2.5|boi|
matcha|Thé matcha|🍵|cc|0.4|boi|
infusion|Infusion (sachet)|🌼|p|0.1|boi|
tonic|Tonic|🫧|ml|2|boi|
gingerbeer|Ginger beer|🫧|ml|3|boi|
cola|Cola|🥤|ml|1.2|boi|
amer|Apéritif amer à l'orange|🍊|ml|15|boi|
gin|Gin|🍸|ml|25|boi|
vodka|Vodka|🍸|ml|20|boi|
biere|Bière|🍺|ml|3|boi|glu
`;
