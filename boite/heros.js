/* LEONE · Boîte à Jeux : Crée ton Avenger. Un entretien guidé (questions écrites à l'avance, aucune IA ni envoi en ligne)
   qui donne une fiche de héros à partager ; un texte à copier pour continuer avec une vraie IA ; des scènes d'impro. */
(() => {
  let l = "fr"; try { l = localStorage.getItem("leone.lang") || "fr"; } catch (e) { }
  const fr = l === "fr" || l.startsWith("gcf"), t = (a, b) => (fr ? a : b), o = fr ? 0 : 1, { $, esc } = Tel, LS = "leone.heros";
  const L = (s) => s.trim().split("\n").map((x) => x.split("|")[o]);
  // famille : [emoji, nom, couleur, 4 pouvoirs, noms de héros]
  const F = [
    ["⚡", ["Foudre", "Lightning"], "#ffc93c", ["Lancer des éclairs avec les doigts;Recharger tous les téléphones du quartier;Courir aussi vite que la foudre;Couper le courant d'un claquement de doigts", "Shoot lightning from the fingertips;Charge every phone in the area;Run as fast as lightning;Cut the power with a snap"], ["Voltage;Éclair;Tonnerre;Ampère;Néon", "Voltage;Flash Bolt;Thunderclap;Ampere;Neon"]],
    ["🔥", ["Feu", "Fire"], "#ff5a1f", ["Créer des flammes sans se brûler;Traverser un incendie en baskets;Réchauffer n'importe quel plat d'un regard;Voler en laissant une traînée de feu", "Create flames without getting burnt;Walk through fire in trainers;Reheat any dish with one look;Fly leaving a trail of fire"], ["Braise;Phénix;Magma;Comète;Tison", "Ember;Phoenix;Magma;Comet;Cinder"]],
    ["❄️", ["Glace", "Ice"], "#5ccfff", ["Geler l'eau d'un souffle;Créer un toboggan de glace;Ralentir tout ce qui bouge;Faire tomber la neige en plein mois d'août", "Freeze water with one breath;Build an ice slide;Slow down anything that moves;Make it snow in August"], ["Blizzard;Givre;Polaris;Zéro Absolu;Banquise", "Blizzard;Frost;Polaris;Absolute Zero;Iceberg"]],
    ["🌑", ["Ombre", "Shadow"], "#9a63ff", ["Disparaître dans le noir;Passer d'une ombre à l'autre;Donner vie à son ombre;Entendre les secrets de la nuit", "Vanish in the dark;Step from shadow to shadow;Bring your own shadow to life;Hear the secrets of the night"], ["Éclipse;Minuit;Nocturne;Mirage;Crépuscule", "Eclipse;Midnight;Nocturne;Mirage;Dusk"]],
    ["🧠", ["Esprit", "Mind"], "#ff6fb1", ["Lire les pensées;Déplacer les objets sans les toucher;Faire oublier les dix dernières secondes;Créer des illusions parfaites", "Read minds;Move objects without touching them;Erase the last ten seconds from memory;Create perfect illusions"], ["Synapse;Oracle;Écho;Psyché;Télépathe", "Synapse;Oracle;Echo;Psyche;Mindwave"]],
    ["💪", ["Force", "Strength"], "#ff4d4d", ["Soulever un bus d'une main;Sauter par-dessus un immeuble;Avoir une peau indestructible;Ouvrir n'importe quel bocal", "Lift a bus with one hand;Jump over a building;Have unbreakable skin;Open any jar"], ["Titan;Colosse;Granit;Séisme;Rempart", "Titan;Boulder;Granite;Quake;Rampart"]],
    ["🐾", ["Animal", "Animal"], "#ff8c2b", ["Parler à tous les animaux;Retomber toujours sur ses pattes;Voir la nuit comme en plein jour;Se transformer en animal pendant une heure", "Talk to every animal;Always land on your feet;See at night as if it were day;Turn into an animal for an hour"], ["Panthère Bleue;Griffe;Renard;Instinct;Faucon Blanc", "Blue Panther;Claw;Fox;Instinct;White Hawk"]],
    ["⏳", ["Temps", "Time"], "#ffd02b", ["Arrêter le temps dix secondes;Revenir une minute en arrière;Voir ce qui va se passer juste après;Vieillir ou rajeunir les objets", "Stop time for ten seconds;Go back one minute;See what is about to happen;Age objects or make them new"], ["Chronos;Paradoxe;Tic-Tac;Sablier;Horizon", "Chronos;Paradox;Tick-Tock;Hourglass;Horizon"]],
    ["🌿", ["Nature", "Nature"], "#33c26b", ["Faire pousser une forêt en une minute;Parler aux plantes;Commander à la pluie et au vent;Guérir avec des fleurs", "Grow a forest in a minute;Talk to plants;Command rain and wind;Heal with flowers"], ["Sève;Racine;Gaïa;Mousson;Séquoia", "Sap;Root;Gaia;Monsoon;Sequoia"]],
    ["🛠️", ["Technologie", "Technology"], "#2f8df5", ["Construire un robot avec trois fourchettes;Contrôler toutes les machines;Porter une armure qui se plie dans une poche;Avoir le Wi-Fi partout", "Build a robot out of three forks;Control every machine;Wear armour that folds into a pocket;Have Wi-Fi everywhere"], ["Pixel;Turbine;Circuit;Prototype;Octet", "Pixel;Turbine;Circuit;Prototype;Megabyte"]],
    ["🎵", ["Son", "Sound"], "#ff4f8b", ["Briser le verre d'une seule note;Faire danser ses ennemis;Voler sur les ondes sonores;Imiter toutes les voix", "Shatter glass with a single note;Make enemies dance;Fly on sound waves;Mimic any voice"], ["Décibel;Résonance;Basse;Crescendo;Larsen", "Decibel;Resonance;Bassline;Crescendo;Feedback"]],
    ["🔮", ["Magie", "Magic"], "#c08bff", ["Ouvrir des portails dorés;Transformer un objet en un autre;Lancer un sort de chance;Créer un bouclier de lumière", "Open golden portals;Turn one object into another;Cast a luck spell;Create a shield of light"], ["Arcane;Sortilège;Talisman;Comète Rose;Alchimie", "Arcane;Hex;Talisman;Pink Comet;Alchemy"]]
  ];
  const E = [
    { k: "qui", q: ["Bonjour. Ici Léo, l'assistant de la base. J'ouvre ton dossier. Comment t'appelles-tu dans la vie normale ?", "Hello. This is Leo, the base assistant. I'm opening your file. What's your name in normal life?"], ph: ["Prénom ou pseudo", "First name or nickname"], max: 24 },
    { k: "jour", q: ["Et le jour, quand personne n'a besoin d'être sauvé, tu fais quoi ?", "And by day, when nobody needs saving, what do you do?"], ph: ["ex. étudie la chimie", "e.g. studies chemistry"], c: L(`étudie jusqu'à pas d'heure|studies until all hours
travaille en cuisine|works in a kitchen
répare tout ce qui casse|fixes everything that breaks
livre des repas à vélo|delivers meals by bike
fait de la musique|plays music
code en buvant du café|codes while drinking coffee
dort beaucoup trop|sleeps far too much
garde des enfants intenables|looks after unruly kids`) },
    { k: "choc", q: ["Un soir, tout a basculé. Que s'est-il passé ?", "One evening, everything changed. What happened?"], ph: ["ex. une comète est tombée sur le toit", "e.g. a comet crashed on the roof"], c: L(`une machine de la laverie a explosé en mille étincelles|a washing machine exploded in a thousand sparks
une météorite est tombée sur le toit|a meteorite crashed on the roof
l'ascenseur s'est ouvert sur une autre dimension|the lift opened onto another dimension
un chat errant a renversé une fiole brillante|a stray cat knocked over a glowing vial
un plat oublié au fond du frigo s'est mis à briller|a forgotten dish at the back of the fridge started to glow
un vieux livre s'est ouvert tout seul|an old book opened by itself
la foudre est tombée sur l'antenne|lightning struck the aerial
un inconnu a laissé une bague et a disparu|a stranger left a ring and vanished`) },
    { k: "fam", q: ["Je détecte une énergie inhabituelle… De quelle famille vient ton pouvoir ?", "I'm detecting unusual energy… Which family does your power come from?"], fam: 1 },
    { k: "pouv", q: ["Intéressant. Et concrètement, ton pouvoir principal ?", "Interesting. And your main power is…?"], ph: ["Ou décris le tien", "Or describe your own"], pouv: 1 },
    { k: "faille", q: ["Tout le monde a une faille. Je te promets de garder le secret. C'est quoi, la tienne ?", "Everyone has a weakness. I promise to keep it secret. What's yours?"], ph: ["ex. l'odeur du poisson", "e.g. the smell of fish"], c: L(`le manque de sommeil|lack of sleep
l'eau froide|cold water
les chatons|kittens
les mensonges|lies
le lundi matin|Monday mornings
la musique trop forte|music that's too loud
la faim|hunger
les compliments|compliments`) },
    { k: "but", q: ["Et pourquoi tu te bats ? Pour…", "And what do you fight for? To…"], ph: ["ex. rendre le monde plus drôle", "e.g. make the world funnier"], c: L(`protéger ses amis|protect friends
réparer une vieille erreur|make up for an old mistake
défendre ceux que personne n'écoute|defend those nobody listens to
empêcher que ça recommence|stop it happening again
retrouver une personne disparue|find someone who disappeared
protéger la résidence|protect the residence
la gloire, et surtout le goûter|win glory, and mostly snacks`) },
    { k: "tenue", q: ["Passons à l'atelier costume. On part sur quoi ?", "Now, the costume workshop. What are we going for?"], ph: ["Ou décris ta tenue", "Or describe your outfit"], c: L(`une armure légère et brillante|light, shiny armour
une longue cape qui flotte même sans vent|a long cape that flows even without wind
un sweat à capuche renforcé|a reinforced hoodie
un manteau couvert de symboles|a coat covered in symbols
une combinaison noire aux lignes lumineuses|a black suit with glowing lines
un kimono futuriste|a futuristic kimono
un bleu de travail customisé|customised overalls`) },
    { k: "detail", q: ["Et le détail que tout le monde retient ?", "And the detail everyone remembers?"], ph: ["ex. des gants dorés", "e.g. golden gloves"], c: L(`un masque à moitié cassé|a half-broken mask
des yeux qui brillent dans le noir|eyes that glow in the dark
des gants lumineux|glowing gloves
des baskets qui laissent une traînée colorée|trainers that leave a coloured trail
un casque avec des oreilles|a helmet with ears
un sac à dos sans fond|a bottomless backpack
une mèche de cheveux qui change de couleur|a streak of hair that changes colour`) },
    { k: "ennemi", q: ["Mauvaise nouvelle : quelqu'un te cherche déjà. Qui est ton pire ennemi ?", "Bad news: someone is already after you. Who's your worst enemy?"], ph: ["Nom de l'ennemi", "Enemy's name"], c: L(`le Baron Décibel|Baron Decibel
le Docteur Loyer|Doctor Rent
la Comtesse Poussière|Countess Dust
le Professeur Lundi|Professor Monday
le Voleur de Chaussettes|the Sock Thief
l'Ombre du 7e étage|the Shadow of the 7th Floor
son propre clone, en plus poli|an evil twin with better manners`) },
    { k: "cri", q: ["Quand tu arrives au combat, tu dis quoi ?", "When you arrive for battle, what do you say?"], ph: ["Ta phrase culte", "Your catchphrase"], c: L(`Pas ce soir !|Not tonight!
Quelqu'un a commandé un miracle ?|Did someone order a miracle?
Je vous laisse trois secondes.|I'll give you three seconds.
J'espère que vous avez une bonne assurance.|I hope you have good insurance.
Désolé du retard, il y avait du monde dans l'ascenseur.|Sorry I'm late, the lift was full.
On éteint la lumière en sortant.|Lights out when we leave.`) },
    { k: "nom", q: ["Dernière étape : le nom qui fera trembler les méchants.", "Last step: the name that will make villains tremble."], ph: ["Ou invente le tien", "Or make up your own"], nom: 1, max: 28 }
  ];
  const IMPRO = L(`Présente ton héros en 30 secondes, comme dans une bande-annonce.|Introduce your hero in 30 seconds, like a film trailer.
Ton héros passe un entretien d'embauche pour entrer chez les Avengers. Un autre joueur est le recruteur.|Your hero has a job interview to join the Avengers. Another player is the recruiter.
Raconte le jour où tu as découvert ton pouvoir… au pire moment possible.|Tell us about the day you discovered your power… at the worst possible moment.
Deux héros se disputent la dernière part de pizza, avec leurs pouvoirs.|Two heroes fight over the last slice of pizza, using their powers.
Ton héros est coincé dans l'ascenseur avec son pire ennemi.|Your hero is stuck in a lift with their worst enemy.
Appelle ta famille pour expliquer pourquoi tu as détruit un pont.|Call your family to explain why you destroyed a bridge.
Ton pouvoir tombe en panne en plein combat. Improvise.|Your power fails in the middle of a fight. Improvise.
Fais une publicité pour un produit utilisé par ton héros.|Advertise a product your hero uses.
Ton héros fait ses courses en costume et veut rester discret.|Your hero goes shopping in costume and tries to stay discreet.
Conférence de presse : les autres posent des questions gênantes.|Press conference: the others ask awkward questions.
Ton héros essaie de draguer sans révéler son identité secrète.|Your hero tries to flirt without revealing their secret identity.
Le méchant propose un marché. Le groupe vote : accepter ou refuser ?|The villain offers a deal. The group votes: accept or refuse?
Ton héros a un rhume, et son pouvoir s'active à chaque éternuement.|Your hero has a cold, and their power goes off with every sneeze.
Réunion d'équipe : qui a laissé la base dans cet état ?|Team meeting: who left the base in this state?
Entraîne un héros débutant qui comprend tout de travers.|Train a rookie hero who gets everything wrong.
Ton costume a rétréci au lavage. La mission commence dans deux minutes.|Your costume shrank in the wash. The mission starts in two minutes.
Fais ton discours de victoire, mais tu as oublié le nom de la ville.|Give your victory speech, but you've forgotten the city's name.
Deux héros découvrent qu'ils ont exactement le même nom.|Two heroes discover they have exactly the same name.
Ton ennemi t'invite à son anniversaire. Tu y vas ?|Your enemy invites you to their birthday party. Do you go?
Rejoue la scène finale de ton film, au ralenti.|Act out the final scene of your film in slow motion.
Ton héros prend sa retraite. Fais tes adieux.|Your hero is retiring. Say goodbye.
Tout le groupe : sauvez la planète en une minute, chacun avec son pouvoir.|Whole group: save the planet in one minute, each using your own power.
Le journal télévisé raconte ta mission ratée.|The TV news reports on your failed mission.
Ton héros se confie à un psy, qui est en fait le méchant.|Your hero talks to a therapist, who is actually the villain.`);
  document.documentElement.lang = fr ? "fr" : "en"; document.title = t("Crée ton Avenger · LEONE", "Create your own Avenger · LEONE");
  $("#titre").textContent = "🦸‍♀️ " + t("Héros", "Hero"); $("#ret").textContent = t("Boîte à Jeux", "Game box"); $("#dlgT").textContent = "🦸‍♀️ " + t("Règles", "Rules"); $("#dlgOk").textContent = t("Compris !", "Got it!");
  $("#dlgR").innerHTML = t(["Léo te pose 12 questions : choisis une réponse, écris la tienne, ou laisse le hasard décider.", "À la fin, tu reçois ta fiche de héros : pouvoir, histoire, costume, ennemi et nom.", "Enregistre-la en image, puis passe le téléphone au suivant.", "Ensemble : tirez des scènes d'impro et jouez vos héros !", "Tout reste sur ce téléphone, rien n'est envoyé."], ["Leo asks you 12 questions: pick an answer, write your own, or leave it to chance.", "At the end you get your hero sheet: power, story, costume, enemy and name.", "Save it as a picture, then pass the phone on.", "Together: draw improv scenes and play your heroes!", "Everything stays on this phone, nothing is sent."]).map((x) => `<li>${esc(x)}</li>`).join("");

  const lire = () => { try { const e = JSON.parse(localStorage.getItem(LS) || "[]"); return Array.isArray(e) ? e.filter((h) => h && h.nom && F[h.fam]) : []; } catch (e) { return []; } }, garder = (e) => { try { localStorage.setItem(LS, JSON.stringify(e.slice(-30))); } catch (x) { } };
  const maj = (s) => s.charAt(0).toUpperCase() + s.slice(1), point = (s) => (/[.!?…]$/.test(s) ? s : s + ".");
  let R = {}, n = 0, noms = [], scene = null;
  function proposer() { const b = Tel.melanger(F[R.fam][4][o].split(";")), T = fr ? [(x) => x, (x) => "Captain " + x, (x) => "Docteur " + x, (x) => "Agent " + x, (x) => "Super " + x] : [(x) => x, (x) => "Captain " + x, (x) => "Doctor " + x, (x) => "Agent " + x, (x) => "Super " + x]; return b.map((x, i) => T[i](x)); }
  function accueil() {
    const G = lire();
    Tel.ecran(`<div class="pousse"><div style="font-size:4.5rem">🦸‍♀️</div><div class="moyen">${t("Crée ton Avenger", "Create your own Avenger")}</div><p class="doux centre">${t("Pouvoir, histoire, costume, nom : Léo te pose les bonnes questions.", "Power, story, costume, name: Leo asks the right questions.")}</p>
      <button class="b xl" id="go">🎙️ ${t("Commencer l'entretien", "Start the interview")}</button><button class="b violet" id="imp">🎭 ${t("Scènes d'impro", "Improv scenes")}</button><button class="b gris" id="ia">🤖 ${t("Avec une vraie IA", "With a real AI")}</button><a class="b gris" href="avenger.html">🦸 ${t("Quel Avenger es-tu ?", "Which Avenger are you?")}</a></div>
      ${G.length ? `<div class="carte"><h2>👥 ${t("Les héros de ce téléphone", "Heroes on this phone")}</h2><div class="puces">${G.map((h, i) => `<button type="button" class="puce" data-h="${i}">${F[h.fam][0]} ${esc(h.nom)}</button>`).join("")}</div></div>` : ""}`);
    $("#go").onclick = () => { R = {}; n = 0; noms = []; etape(); }; $("#imp").onclick = impro; $("#ia").onclick = () => ia(null);
    document.querySelectorAll("[data-h]").forEach((b) => b.onclick = () => fiche(G[+b.dataset.h], +b.dataset.h));
  }
  function etape() {
    const e = E[n]; if (e.nom && !noms.length) noms = proposer();
    const ch = e.fam ? F.map((f) => `${f[0]} ${f[1][o]}`) : e.pouv ? F[R.fam][3][o].split(";") : e.nom ? noms : e.c || [];
    Tel.ecran(`<div class="av-barre"><i style="width:${(n / E.length) * 100}%"></i></div><p class="doux">🎙️ Léo · ${n + 1} / ${E.length}</p><div class="he-b">${esc(e.q[o])}</div>
      <div class="puces">${ch.map((x, i) => `<button type="button" class="puce" data-c="${i}">${esc(maj(x))}</button>`).join("")}</div>
      ${e.fam ? "" : `<form class="he-l" id="fo"><input type="text" id="tx" maxlength="${e.max || 90}" autocomplete="off" placeholder="${esc(e.ph[o])}" aria-label="${esc(e.ph[o])}" value="${esc(typeof R[e.k] === "string" && !ch.includes(R[e.k]) ? R[e.k] : "")}"><button class="b ok">OK</button></form>`}
      ${ch.length ? `<button class="b gris" id="de">🎲 ${e.nom ? t("D'autres noms", "More names") : t("Au hasard", "Surprise me")}</button>` : ""}<button class="puce" id="prec">← ${t("Retour", "Back")}</button>`);
    window.scrollTo(0, 0);
    const suite = (v) => { if (e.k === "fam" && R.fam !== v) { delete R.pouv; noms = []; } R[e.k] = v; Tel.son("tic"); if (++n < E.length) return etape(); const G = [...lire(), R]; garder(G); Tel.son("victoire"); Tel.vibrer([60, 40, 120]); fiche(R, lire().length - 1); };
    document.querySelectorAll("[data-c]").forEach((b) => b.onclick = () => suite(e.fam ? +b.dataset.c : ch[+b.dataset.c]));
    if ($("#fo")) $("#fo").onsubmit = (ev) => { ev.preventDefault(); const v = $("#tx").value.trim(); if (v) suite(v); else $("#tx").focus(); };
    if ($("#de")) $("#de").onclick = () => { if (e.nom) { noms = proposer(); return etape(); } const i = Math.floor(Math.random() * ch.length); suite(e.fam ? i : ch[i]); };
    $("#prec").onclick = () => { if (n) { n--; etape(); } else accueil(); };
  }
  const histoire = (h) => fr ? `Le jour, ${h.qui} ${h.jour}. Mais un soir, ${point(h.choc)} Au réveil, plus rien n'était pareil. Depuis, ${h.nom} se bat pour ${point(h.but.replace(/^pour /i, ""))}` : `By day, ${h.qui} ${h.jour}. But one evening, ${point(h.choc)} By morning, nothing was the same. Ever since, ${h.nom} has fought to ${point(h.but.replace(/^to /i, ""))}`;
  const lignes = (h) => [[t("Pouvoir", "Power"), h.pouv], [t("Costume", "Costume"), `${h.tenue}${t(", avec ", ", with ")}${h.detail}`], [t("Faille", "Weakness"), h.faille], [t("Ennemi juré", "Arch-enemy"), h.ennemi]].map(([a, b]) => [a, maj(b)]);
  /* fiche dessinée : 1080 px de large, hauteur selon le texte */
  function dessiner(h) {
    const f = F[h.fam], W = 1080, M = 80, c = document.createElement("canvas"), g = c.getContext("2d"), T = '"Audiowide", "Space Grotesk", sans-serif', S = '"Space Grotesk", system-ui, sans-serif';
    const couper = (s, font, w) => { g.font = font; const out = []; let li = ""; for (let m of String(s).split(/\s+/)) { while (g.measureText(m).width > w) { let k = m.length - 1; while (k > 1 && g.measureText(m.slice(0, k)).width > w) k--; if (li) { out.push(li); li = ""; } out.push(m.slice(0, k)); m = m.slice(k); } const x = li ? li + " " + m : m; if (g.measureText(x).width > w) { out.push(li); li = m; } else li = x; } if (li) out.push(li); return out; };
    const P = (reel) => {
      let y = 90; const ecrire = (s, font, h2, coul, centre) => { for (const x of couper(s, font, W - 2 * M)) { y += h2; if (reel) { g.font = font; g.fillStyle = coul; g.textAlign = centre ? "center" : "left"; g.fillText(x, centre ? W / 2 : M, y); } } };
      y += 130; if (reel) { g.font = `150px ${S}`; g.textAlign = "center"; g.fillStyle = "#fff"; g.fillText(f[0], W / 2, y); } y += 30;
      const nl = h.nom.length > 16 ? 72 : 92; ecrire(h.nom, `${nl}px ${T}`, nl * 1.15, f[2], true); y += 14; ecrire(`« ${h.cri} »`, `600 40px ${S}`, 54, "#fffaf0", true); y += 40;
      ecrire(histoire(h), `500 38px ${S}`, 54, "#fffaf0"); y += 30;
      for (const [a, b] of lignes(h)) { y += 22; ecrire(a.toUpperCase(), `700 28px ${S}`, 36, f[2]); ecrire(b, `600 38px ${S}`, 50, "#fffaf0"); }
      y += 70; if (reel) { g.font = `28px ${T}`; g.textAlign = "center"; g.fillStyle = "#b9b4dc"; g.fillText("LEONE · " + t("Crée ton Avenger", "Create your own Avenger"), W / 2, y); } return y + 60;
    };
    c.width = W; c.height = 100; const H = Math.max(1350, Math.ceil(P(false))); c.height = H;
    const d = g.createLinearGradient(0, 0, W, H); d.addColorStop(0, "#2d2869"); d.addColorStop(1, "#14123a"); g.fillStyle = d; g.fillRect(0, 0, W, H);
    const r = g.createRadialGradient(W / 2, 170, 20, W / 2, 170, 620); r.addColorStop(0, f[2] + "66"); r.addColorStop(1, f[2] + "00"); g.fillStyle = r; g.fillRect(0, 0, W, H); g.strokeStyle = f[2]; g.lineWidth = 10; g.strokeRect(28, 28, W - 56, H - 56); P(true); return c;
  }
  async function fiche(h, idx) {
    Tel.ecran(`<img class="he-f" id="im" alt="${esc(`${h.nom}. ${histoire(h)} ${lignes(h).map((x) => x.join(t(" : ", ": "))).join(". ")}`)}">
      <button class="b xl" id="part">📤 ${t("Partager ma fiche", "Share my sheet")}</button><button class="b" id="dl">💾 ${t("Enregistrer l'image", "Save the picture")}</button><button class="b violet" id="imp">🎭 ${t("Jouer mon héros (impro)", "Play my hero (improv)")}</button><button class="b gris" id="ia">🤖 ${t("Continuer avec une vraie IA", "Continue with a real AI")}</button><button class="b gris" id="re">➡️ ${t("Joueur suivant", "Next player")}</button><button class="puce" id="sup">🗑️ ${t("Supprimer ce héros", "Delete this hero")}</button>`);
    window.scrollTo(0, 0); let blob = null; const nomf = "avenger-" + (h.nom.normalize("NFD").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "leone") + ".png";
    $("#re").onclick = accueil; $("#imp").onclick = impro; $("#ia").onclick = () => ia(h); $("#sup").onclick = () => { if (!confirm(t("Supprimer ce héros ?", "Delete this hero?"))) return; const G = lire(); G.splice(idx, 1); garder(G); accueil(); };
    const dl = () => { if (!blob) return; const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nomf; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }; $("#dl").onclick = dl;
    $("#part").onclick = async () => { if (!blob) return; const file = new File([blob], nomf, { type: "image/png" }); try { if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], text: t(`Voici ${h.nom} ! Et toi, quel héros es-tu ?`, `Meet ${h.nom}! What about your hero?`) }); else dl(); } catch (e) { } };
    try { await Promise.all([document.fonts.load('92px "Audiowide"'), document.fonts.load('600 38px "Space Grotesk"')]); } catch (e) { }
    const c = dessiner(h); if ($("#im")) $("#im").src = c.toDataURL("image/png"); c.toBlob((b) => (blob = b), "image/png");
  }
  function impro() {
    scene = scene || Tel.pioche(IMPRO, "heros." + (fr ? "fr" : "en")); const G = lire(), q = G.length ? Tel.hasard(G) : null;
    Tel.ecran(`<p class="doux centre">🎭 ${t("Scène d'impro", "Improv scene")}</p><div class="pousse"><div class="carte vive centre" style="width:100%"><b style="font-size:1.5rem;line-height:1.35">${esc(scene())}</b></div>${q ? `<p class="centre">${t("Au tour de", "Up next:")} <b>${F[q.fam][0]} ${esc(q.nom)}</b> (${esc(q.qui)})</p>` : ""}</div><button class="b xl" id="su">🎲 ${t("Autre scène", "Another scene")}</button><button class="b gris" id="re">🏠 ${t("Retour", "Back")}</button>`);
    $("#su").onclick = impro; $("#re").onclick = accueil;
  }
  function ia(h) {
    const p = h ? t(`Voici mon super-héros, imaginé pour une soirée entre voisins.\nNom : ${h.nom}\nHistoire : ${histoire(h)}\n${lignes(h).map((x) => x.join(" : ")).join("\n")}\nPhrase culte : ${h.cri}\n\nPose-moi 5 questions, une par une, pour l'approfondir. Ensuite, écris son histoire complète, puis une scène de combat contre son ennemi. Reste drôle et tout public.`, `Here is my superhero, made up for a party with my neighbours.\nName: ${h.nom}\nStory: ${histoire(h)}\n${lignes(h).map((x) => x.join(": ")).join("\n")}\nCatchphrase: ${h.cri}\n\nAsk me 5 questions, one at a time, to develop them. Then write their full story and a fight scene against their enemy. Keep it funny and family friendly.`)
      : t("Tu es Léo, l'assistant d'une base de super-héros. Aide-moi à créer mon propre Avenger pour une soirée entre voisins. Pose-moi une dizaine de questions, une seule à la fois, en rebondissant sur mes réponses, pour définir mes pouvoirs et leurs limites, mon origine, mon apparence, mon ennemi et mon nom de héros. À la fin, donne-moi une fiche complète et une phrase culte. Reste drôle et tout public.", "You are Leo, the assistant of a superhero base. Help me create my own Avenger for a party with my neighbours. Ask me about ten questions, one at a time, building on my answers, to define my powers and their limits, my origin story, my appearance, my enemy and my hero name. At the end, give me a full sheet and a catchphrase. Keep it funny and family friendly.");
    Tel.ecran(`<h2>🤖 ${t("Avec une vraie IA", "With a real AI")}</h2><p>${t("Copie ce texte, puis colle-le dans l'IA de ton choix (Claude, ChatGPT, Gemini…). Elle te posera les questions.", "Copy this text, then paste it into the AI of your choice (Claude, ChatGPT, Gemini…). It will ask you the questions.")}</p><textarea id="pr" rows="12" readonly aria-label="${t("Texte à copier", "Text to copy")}">${esc(p)}</textarea><button class="b xl" id="co">📋 ${t("Copier le texte", "Copy the text")}</button><button class="b gris" id="re">🏠 ${t("Retour", "Back")}</button>`);
    window.scrollTo(0, 0); $("#re").onclick = accueil; $("#co").onclick = async () => { try { await navigator.clipboard.writeText(p); } catch (e) { $("#pr").select(); document.execCommand("copy"); } $("#co").textContent = "✅ " + t("Copié !", "Copied!"); };
  }
  accueil();
})();
