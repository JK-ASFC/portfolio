/* LEONE · Boîte à Jeux : Quel Avenger es-tu ? 12 questions, un score par héros. Quiz de fans, sans lien avec Marvel.
   Réponse = « fr|en|héros,héros ». Les scores sont ramenés au nombre de fois où chaque héros apparaît. */
(() => {
  let l = "fr"; try { l = localStorage.getItem("leone.lang") || "fr"; } catch (e) { }
  const fr = l === "fr" || l.startsWith("gcf"), t = (a, b) => (fr ? a : b), { $, esc } = Tel, LS = "leone.avenger.equipe";
  // clé: [emoji, nom fr, nom en, portrait fr, portrait en, force fr, force en, faille fr, faille en, duo]
  const H = {
    ic: ["🤖", "Iron Man", "Iron Man", "Tu as une idée à la minute, une réponse à tout et un sens de l'humour qui agace juste ce qu'il faut. Derrière la frime, tu prends soin des tiens.", "An idea a minute, an answer for everything and jokes that annoy just the right amount. Behind the swagger, you look after your people.", "Tout inventer, même à 3 h du matin", "Inventing anything, even at 3 am", "Demander de l'aide", "Asking for help", "sp"],
    cap: ["🛡️", "Captain America", "Captain America", "On peut compter sur toi, point. Tu tiens parole, tu défends les plus petits et tu ranges ton assiette sans qu'on te le demande.", "People can count on you, full stop. You keep your word, stand up for others and wash your plate without being asked.", "Rassembler tout le monde", "Bringing everyone together", "Savoir lâcher prise", "Letting go", "fa"],
    th: ["⚡", "Thor", "Thor", "Tu entres dans une pièce et l'ambiance change. Tu ris fort, tu manges bien et tu te relèves toujours, même après une grosse chute.", "You walk in and the mood changes. You laugh loud, eat well and always get back up, even after a big fall.", "Une énergie qui déborde", "Energy to spare", "La subtilité", "Subtlety", "lo"],
    hu: ["💚", "Hulk", "Hulk", "Très calme… jusqu'à un certain point. Tu réfléchis beaucoup, tu ressens encore plus, et il vaut mieux ne pas toucher à ton plat dans le frigo.", "Very calm… up to a point. You think a lot, feel even more, and nobody should touch your food in the fridge.", "Une force que personne ne soupçonne", "A strength nobody suspects", "Le bruit après 22 h", "Noise after 10 pm", "bw"],
    bw: ["🕷️", "Black Widow", "Black Widow", "Tu observes tout, tu parles peu, et tu sais déjà qui a fini le café. Ta loyauté est rare, mais elle est totale.", "You notice everything, say little, and already know who finished the coffee. Your loyalty is rare but total.", "Le sang-froid", "Staying cool", "Parler de toi", "Talking about yourself", "hk"],
    hk: ["🏹", "Hawkeye", "Hawkeye", "Pas besoin de super-pouvoir quand on vise juste. Tu es précis, drôle sans le vouloir, et la famille passe avant tout.", "Who needs powers when you never miss? You're precise, funny without trying, and family comes first.", "La précision", "Precision", "Croire que tu passes inaperçu", "Thinking nobody notices you", "bw"],
    sp: ["🕸️", "Spider-Man", "Spider-Man", "Tu fais mille choses à la fois, tu arrives en retard, mais tu arrives toujours. Tout le monde t'aime bien, même les voisins.", "You do a thousand things at once and turn up late, but you always turn up. Everyone likes you, even the neighbours.", "Le cœur et les blagues", "Heart and jokes", "Ton agenda", "Your schedule", "ic"],
    bp: ["🐾", "Black Panther", "Black Panther", "Élégance, calme et responsabilité. Tu écoutes avant de décider, et quand tu décides, tout le monde suit.", "Elegance, calm and responsibility. You listen before deciding, and when you decide, everyone follows.", "La sagesse", "Wisdom", "Porter trop de poids à toi seul", "Carrying too much alone", "cm"],
    ds: ["🔮", "Doctor Strange", "Doctor Strange", "Tu as lu la notice, le livre et la suite du livre. Tu as déjà imaginé 14 millions de fins possibles à cette soirée.", "You've read the manual, the book and its sequel. You've already pictured 14 million endings to tonight.", "Toujours un coup d'avance", "Always one move ahead", "Un tout petit peu d'orgueil", "A tiny bit of pride", "wa"],
    wa: ["🌹", "Wanda", "Wanda", "Tu ressens tout très fort. Ton imagination crée des mondes entiers, et tu ferais n'importe quoi pour ceux que tu aimes.", "You feel everything deeply. Your imagination builds whole worlds, and you'd do anything for the ones you love.", "Une imagination sans limite", "Limitless imagination", "Tourner la page", "Moving on", "vi"],
    am: ["🐜", "Ant-Man", "Ant-Man", "Tu trouves une solution bancale à chaque problème, et elle marche. Personne ne sait comment, toi non plus.", "You find a wobbly solution to every problem, and it works. Nobody knows how, including you.", "La débrouille", "Improvising", "Raconter une histoire sans détour", "Getting to the point", "hk"],
    cm: ["🌟", "Captain Marvel", "Captain Marvel", "On t'a dit que c'était impossible, alors tu l'as fait. Tu fonces, tu assumes et tu n'as rien à prouver.", "They said it couldn't be done, so you did it. You charge ahead, own it and have nothing to prove.", "Une détermination totale", "Total determination", "Attendre", "Waiting", "th"],
    fa: ["🦅", "Le Faucon", "Falcon", "Tu prends de la hauteur quand les autres s'énervent. Tu sais écouter, encourager et dire la vérité sans blesser.", "You rise above when others lose their temper. You listen, encourage and tell the truth without hurting.", "L'écoute", "Listening", "Douter de ta place", "Doubting you belong", "cap"],
    vi: ["💎", "Vision", "Vision", "Tu poses les questions que personne n'ose poser. Logique, doux, un peu à part, et plus sensible que tu ne le montres.", "You ask the questions nobody dares to. Logical, gentle, a bit apart, and more sensitive than you show.", "La réflexion", "Clear thinking", "Comprendre le sarcasme", "Getting sarcasm", "wa"],
    lo: ["🐍", "Loki", "Loki", "D'accord, ce n'est pas tout à fait un Avenger. Mais tu as du style, du charme et toujours un plan caché. On t'adore quand même.", "Fine, not exactly an Avenger. But you have style, charm and always a hidden plan. We love you anyway.", "Le charme et la ruse", "Charm and cunning", "Résister à une bêtise", "Resisting mischief", "th"]
  };
  const Q = `L'alarme sonne à 3 h du matin. Que fais-tu ?|The alarm goes off at 3 am. What do you do?
Je compte les gens et j'aide tout le monde à sortir|I count people and help everyone out|cap,fa
Je grogne. Très fort|I growl. Very loudly|hu,th
Je l'ai déjà réparée avec un trombone|I've already fixed it with a paper clip|ic,am
Je sais déjà qui l'a déclenchée|I already know who set it off|bw,ds
C'était peut-être moi… mais personne ne le saura|It may have been me… but nobody will know|lo,sp
J'observe la panique, c'est fascinant|I watch the panic, it's fascinating|vi,bp
Ton rôle dans un travail de groupe ?|Your role in group work?
La personne qui a l'idée folle|The one with the wild idea|ic,wa
La personne qui motive tout le monde|The one who motivates everyone|cap,cm
Je fais ma part, parfaitement, sans bruit|I do my part, perfectly and quietly|hk,bw
Je détends l'atmosphère|I lighten the mood|am,sp
J'ai déjà lu toute la bibliographie|I've read the whole reading list|ds,vi
Je règle les disputes|I settle the arguments|bp,fa
Ton super-pouvoir du quotidien ?|Your everyday superpower?
Finir tous les restes|Finishing all the leftovers|th,hu
Viser la poubelle du premier coup|Hitting the bin first time|hk,fa
Deviner l'humeur des gens|Sensing people's moods|wa,vi
Tenir une semaine avec 10 €|Surviving a week on €10|am,sp
Obtenir ce que je veux avec un sourire|Getting what I want with a smile|lo,bw
Ne jamais abandonner|Never giving up|cm,cap
Que choisis-tu pour ton costume ?|What do you pick for your costume?
De la technologie partout|Technology everywhere|ic,fa
Une cape, évidemment|A cape, obviously|th,ds
Noir, discret, efficace|Black, discreet, efficient|bp,bw
Rouge et un peu magique|Red and slightly magical|wa,vi
Un vieux pantalon confortable|Comfy old trousers|hu,hk
Quelque chose de doré, avec des cornes|Something gold, with horns|lo,cm
Quelqu'un prend ta place au ciné|Someone takes your seat at the cinema
Je prends l'autre place, et je me fais un ami|I take another seat and make a friend|sp,am
Je lui explique le règlement, poliment|I politely explain the rules|cap,vi
Un regard suffit|One look is enough|bw,bp
J'inspire. J'expire. J'inspire…|Breathe in. Breathe out. Breathe in…|hu,wa
Bizarrement, son siège se met à grincer|Strangely, their seat starts to squeak|lo,ds
Je lui demande de bouger, direct|I tell them to move, straight up|cm,th
Ton plat de super-héros ?|Your superhero meal?
Un cheeseburger|A cheeseburger|ic,am
Un énorme plat à partager|A huge dish to share|th,fa
Un plat de famille, recette secrète|A family dish, secret recipe|bp,wa
Un sandwich, vite fait, sur un toit|A quick sandwich on a rooftop|sp,hk
Une salade et une tisane, pour rester calme|A salad and herbal tea, to stay calm|hu,ds
Je n'ai pas vraiment besoin de manger|I don't really need to eat|vi,cm
Ton pire défaut ?|Your worst flaw?
Je veux tout contrôler|I want to control everything|ic,ds
Je fonce sans réfléchir|I rush in without thinking|cm,th
Je garde tout pour moi|I keep everything to myself|bw,hu
Je suis toujours en retard|I'm always late|sp,am
Je suis trop droit|I'm too straight-laced|cap,bp
Je ne sais pas résister à une bonne blague|I can't resist a good prank|lo,hk
Ta soirée idéale ?|Your ideal evening?
Une grande fête avec toute la résidence|A big party with the whole residence|th,ic
Une série sous un plaid|A series under a blanket|wa,vi
Une partie d'échecs ou un bon livre|A game of chess or a good book|ds,bp
Un karaoké raté entre amis|Terrible karaoke with friends|am,fa
Dîner en famille, téléphone éteint|Family dinner, phones off|hk,cap
Une soirée jeux… où je triche un peu|A game night… where I cheat a little|lo,bw
On te confie une mission impossible|You're given an impossible mission
J'y vais. Maintenant|I'm going. Now|cm,cap
Il me faut un atelier et du café|I need a workshop and coffee|ic,hu
J'ai besoin de mon équipe|I need my team|fa,th
J'entre par la fenêtre, je ressors par la porte|In through the window, out through the door|hk,bw
Je n'ai pas de plan, mais ça va marcher|I have no plan, but it'll work|am,sp
Je réfléchis d'abord aux conséquences|First I consider the consequences|vi,bp
Quel objet te ressemble ?|Which object is most like you?
Une vieille boîte à outils|An old toolbox|am,ic
Un journal intime|A diary|wa,bw
Un bouclier|A shield|cap,bp
Une enceinte à fond|A speaker at full blast|th,cm
Un miroir|A mirror|lo,vi
Des bouchons d'oreilles|Earplugs|hu,hk
Que disent tes amis de toi ?|What do your friends say about you?
« Trop gentil, trop bavard »|“Too kind, too chatty”|sp,am
« Toujours là quand il faut »|“Always there when needed”|fa,cap
« On ne sait jamais ce que tu penses »|“We never know what you're thinking”|vi,lo
« Attention quand ça chauffe »|“Watch out when things heat up”|hu,cm
« Tu avais raison, comme d'habitude »|“You were right, as usual”|ds,bp
« Tu ressens tout puissance mille »|“You feel everything times a thousand”|wa,hk
Le monde est sauvé. Et maintenant ?|The world is saved. Now what?
Je dors trois jours|I sleep for three days|hu,hk
Je prépare déjà la prochaine menace|I'm already preparing for the next threat|ds,ic
Je rentre faire mes devoirs|I go home to do my homework|sp,vi
Je m'occupe des miens|I take care of my people|bp,wa
Je décolle voir ce qu'il y a plus loin|I fly off to see what's further out|cm,fa
Je prends tout le mérite|I take all the credit|lo,th`.replace(/ ([»?!:;])/g, "\u00a0$1").replace(/« /g, "«\u00a0").split("\n");
  const QS = []; for (let i = 0; i < Q.length; i += 7) QS.push({ q: Q[i].split("|"), r: Q.slice(i + 1, i + 7).map((x) => { const [f, a, h] = x.split("|"); return { x: fr ? f : a, h: h.split(",") }; }) });
  const total = {}; QS.forEach((q) => q.r.forEach((r) => r.h.forEach((h) => (total[h] = (total[h] || 0) + 1))));
  const nom = (k) => H[k][fr ? 1 : 2];
  document.documentElement.lang = fr ? "fr" : "en"; document.title = t("Quel Avenger es-tu ? · LEONE", "Which Avenger are you? · LEONE");
  $("#titre").textContent = "🦸 " + t("Avenger", "Avenger"); $("#ret").textContent = t("Boîte à Jeux", "Game box"); $("#dlgT").textContent = "🦸 " + t("Règles", "Rules"); $("#dlgOk").textContent = t("Compris !", "Got it!");
  $("#dlgR").innerHTML = t(["Réponds aux 12 questions, au feeling : il n'y a pas de bonne réponse.", "À la fin, découvre ton Avenger, ton point fort et ton duo idéal.", "Ajoute ton prénom à l'équipe et passe le téléphone : qui sera dans la vôtre ?"], ["Answer the 12 questions on instinct: there's no right answer.", "At the end, meet your Avenger, your strength and your ideal partner.", "Add your name to the team and pass the phone: who's on yours?"]).map((x) => `<li>${esc(x)}</li>`).join("");
  const lire = () => { try { const e = JSON.parse(localStorage.getItem(LS) || "[]"); return Array.isArray(e) ? e.filter((x) => x && H[x.h]) : []; } catch (e) { return []; } }, garder = (e) => { try { localStorage.setItem(LS, JSON.stringify(e.slice(-30))); } catch (x) { } };
  let ordre = [], i = 0, rep = [];
  const equipe = () => { const e = lire(); return e.length ? `<div class="carte"><h2>👥 ${t("L'équipe", "The team")}</h2><ul class="liste-resultats">${e.map((x) => `<li><span>${esc(x.n)}</span><span>${H[x.h][0]} ${esc(nom(x.h))}</span></li>`).join("")}</ul></div><button class="b gris" id="vider">🗑️ ${t("Nouvelle équipe", "New team")}</button>` : ""; };
  const lierVider = () => { const v = $("#vider"); if (v) v.onclick = () => { if (confirm(t("Effacer l'équipe ?", "Clear the team?"))) { garder([]); accueil(); } }; };
  function accueil() {
    Tel.ecran(`<div class="pousse"><div class="av-e">🦸</div><div class="moyen">${t("Quel Avenger es-tu ?", "Which Avenger are you?")}</div><p class="doux centre">${t("12 questions, 15 résultats possibles.", "12 questions, 15 possible results.")}</p><button class="b xl" id="go">▶️ ${t("Commencer", "Start")}</button><a class="b violet" href="heros.html">✨ ${t("Crée ton propre Avenger", "Create your own Avenger")}</a></div>${equipe()}`);
    $("#go").onclick = () => { ordre = Tel.melanger(QS).map((q) => ({ q: q.q, r: Tel.melanger(q.r) })); i = 0; rep = []; question(); }; lierVider();
  }
  function question() {
    const q = ordre[i];
    Tel.ecran(`<div class="av-barre"><i style="width:${(i / ordre.length) * 100}%"></i></div><p class="doux centre">${i + 1} / ${ordre.length}</p><div class="carte vive centre"><b style="font-size:1.35rem">${esc(q.q[fr ? 0 : 1])}</b></div>
      ${q.r.map((r, k) => `<button class="b gris av-r" data-r="${k}">${esc(r.x)}</button>`).join("")}${i ? `<button class="puce" id="prec">← ${t("Question précédente", "Previous question")}</button>` : ""}`);
    window.scrollTo(0, 0);
    document.querySelectorAll("[data-r]").forEach((b) => b.onclick = () => { rep[i] = q.r[+b.dataset.r].h; Tel.son("tic"); if (++i < ordre.length) question(); else fin(); });
    if (i) $("#prec").onclick = () => { i--; question(); };
  }
  /* classement : part des apparitions choisies ; égalité départagée au hasard */
  const classer = (r) => { const s = {}; r.flat().forEach((h) => (s[h] = (s[h] || 0) + 1)); return Tel.melanger(Object.keys(H)).map((h) => [h, (s[h] || 0) / total[h]]).sort((a, b) => b[1] - a[1]); };
  function fin() {
    const c = classer(rep), k = c[0][0], h = H[k], o = fr ? 0 : 1, top = c.slice(0, 3), som = top.reduce((a, x) => a + x[1], 0) || 1, url = location.href.split(/[?#]/)[0]; Tel.son("victoire"); Tel.vibrer([60, 40, 120]);
    Tel.ecran(`<p class="doux centre">${t("Tu es…", "You are…")}</p><div class="carte vive centre"><div class="av-e">${h[0]}</div><div class="grand" style="font-size:clamp(1.9rem,9vw,3.4rem)">${esc(nom(k))}</div><p>${esc(h[3 + o])}</p></div>
      <ul class="liste-resultats"><li><span>💪 ${t("Point fort", "Strength")}</span><span>${esc(h[5 + o])}</span></li><li><span>🙈 ${t("Point faible", "Weakness")}</span><span>${esc(h[7 + o])}</span></li><li><span>🤝 ${t("Duo idéal", "Ideal partner")}</span><span>${H[h[9]][0]} ${esc(nom(h[9]))}</span></li><li><span>📊 ${t("Ton mélange", "Your mix")}</span><span>${top.map((x) => `${H[x[0]][0]} ${Math.round((x[1] / som) * 100)} %`).join(" · ")}</span></li></ul>
      <form class="he-l ligne" id="aj"><input type="text" id="pn" maxlength="24" placeholder="${t("Ton prénom", "Your first name")}" aria-label="${t("Ton prénom", "Your first name")}"><button class="b ok">＋ ${t("Équipe", "Team")}</button></form>
      <button class="b" id="part">📤 ${t("Partager mon résultat", "Share my result")}</button><button class="b gris" id="re">🔁 ${t("Joueur suivant", "Next player")}</button><a class="b violet" href="heros.html">✨ ${t("Crée ton propre Avenger", "Create your own Avenger")}</a>`);
    window.scrollTo(0, 0);
    $("#aj").onsubmit = (e) => { e.preventDefault(); const n = $("#pn").value.trim(); if (!n) return $("#pn").focus(); garder([...lire(), { n, h: k }]); accueil(); };
    $("#re").onclick = accueil;
    $("#part").onclick = async () => { const txt = t(`${h[0]} Je suis ${nom(k)} ! Et toi, quel Avenger es-tu ?`, `${h[0]} I'm ${nom(k)}! Which Avenger are you?`); try { if (navigator.share) await navigator.share({ text: txt, url }); else { await navigator.clipboard.writeText(`${txt} ${url}`); $("#part").textContent = "✅ " + t("Copié !", "Copied!"); } } catch (e) { } };
  }
  window.AVENGER = { QS, H, classer };
  accueil();
})();
