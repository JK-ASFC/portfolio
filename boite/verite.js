/* LEONE · Boîte à Jeux : Action ou vérité 18+, en crescendo, à un seul téléphone.
   Chaque niveau a ses cartes, toutes modifiables (gardées sur ce téléphone) ; sans carte, le groupe pose la question à l'oral. {x} = un autre joueur. */
(() => {
  let l = "fr"; try { l = localStorage.getItem("leone.lang") || "fr"; } catch (e) { }
  const fr = l === "fr" || l.startsWith("gcf"), t = (a, b) => (fr ? a : b), { $, esc } = Tel, CLE = "leone.verite";
  const L = `
# 🙂|Échauffement|Warm-up
V|Quel est ton plus gros moment de honte cette année ?|What was your most embarrassing moment this year?
V|Quel est le mensonge le plus bête que tu aies raconté ?|What's the silliest lie you've ever told?
V|Quelle appli te fait perdre le plus de temps ?|Which app wastes most of your time?
V|Quel est ton talent le plus inutile ?|What's your most useless talent?
V|Quel message regrettes-tu d'avoir envoyé ?|Which message do you regret sending?
V|Qui ici ferait le pire colocataire, et pourquoi ?|Who here would make the worst flatmate, and why?
V|Quelle est ta pire habitude quand tu es seul chez toi ?|What's your worst habit when you're home alone?
V|Qui était ton premier crush célèbre ?|Who was your first celebrity crush?
A|Imite {x} jusqu'à ce que quelqu'un devine.|Impersonate {x} until someone guesses.
A|Fais une déclaration d'amour à l'objet le plus proche.|Declare your love to the nearest object.
A|Danse 20 secondes sans musique.|Dance for 20 seconds without music.
A|Parle avec un accent jusqu'à ton prochain tour.|Speak with an accent until your next turn.
A|Montre la dernière photo de ta galerie (ou passe).|Show the last photo in your gallery (or skip).
A|Fais le défilé de mode le plus sérieux possible.|Do the most serious catwalk you can.
A|Chante le refrain que {x} choisit.|Sing the chorus {x} picks.
A|Laisse {x} te recoiffer.|Let {x} redo your hair.
# 😏|Taquin|Cheeky
V|Quel est ton pire rencard ?|What was your worst date?
V|Qu'est-ce qui te fait craquer tout de suite chez quelqu'un ?|What makes you fall for someone straight away?
V|As-tu déjà « liké » une vieille photo par accident ? De qui ?|Have you ever liked an old photo by accident? Whose?
V|Quelle est ta meilleure technique de drague ?|What's your best chat-up technique?
V|As-tu déjà eu un crush sur un ou une amie ?|Have you ever had a crush on a friend?
V|Quel est ton plus gros « red flag » ?|What's your biggest red flag?
V|Combien de temps attends-tu avant de répondre pour ne pas paraître pressé ?|How long do you wait before replying so you don't look keen?
V|Quel compliment t'a le plus marqué ?|Which compliment has stayed with you most?
A|Regarde {x} dans les yeux 30 secondes sans rire.|Look {x} in the eyes for 30 seconds without laughing.
A|Fais ta meilleure phrase d'accroche à {x}.|Use your best chat-up line on {x}.
A|Lis ton dernier message reçu avec une voix très séduisante.|Read out the last message you received in a very seductive voice.
A|Fais un compliment sincère à chaque personne ici.|Give everyone here a sincere compliment.
A|Danse un slow de 30 secondes avec {x}, si {x} est d'accord.|Slow dance with {x} for 30 seconds, if {x} agrees.
A|Rejoue ton premier rendez-vous raté avec {x}.|Act out your worst first date with {x}.
A|Mange quelque chose de la façon la plus sensuelle possible.|Eat something as sensually as you can.
A|Décris {x} comme une annonce de site de rencontre.|Describe {x} as a dating-app profile.
# 🔥|Chaud|Hot
V|Quel est l'endroit le plus insolite où tu as embrassé quelqu'un ?|What's the most unusual place you've kissed someone?
V|Qui ici a le plus de charme selon toi ?|Who here do you find the most charming?
V|Quel est ton plus grand turn-off ?|What's your biggest turn-off?
V|As-tu déjà embrassé quelqu'un que tu n'aurais pas dû ?|Have you ever kissed someone you shouldn't have?
V|Quelle partie du corps regardes-tu en premier ?|Which part of the body do you notice first?
V|Quel est le message le plus osé que tu aies envoyé ?|What's the boldest message you've ever sent?
V|As-tu déjà eu une aventure de vacances ? Raconte.|Have you ever had a holiday fling? Tell us.
V|Qu'est-ce qu'un parfum ou une voix peut te faire faire ?|What can a scent or a voice make you do?
A|Masse les épaules de {x} une minute, si {x} est d'accord.|Massage {x}'s shoulders for a minute, if {x} agrees.
A|Chuchote à l'oreille de {x} quelque chose qui fait rougir.|Whisper something in {x}'s ear that makes them blush.
A|Fais un bisou sur la joue de {x}, si {x} est d'accord.|Kiss {x} on the cheek, if {x} agrees.
A|Enlève un accessoire ou une chaussette avec beaucoup de style.|Take off an accessory or a sock with a lot of style.
A|Danse de la façon la plus sexy possible pendant 30 secondes.|Dance as sexily as you can for 30 seconds.
A|Reste collé à {x} jusqu'à ton prochain tour, si {x} est d'accord.|Stay side by side with {x} until your next turn, if {x} agrees.
A|Fais défiler tes emojis récents et explique le plus suspect.|Show your recent emojis and explain the most suspicious one.
A|Dis à {x} ce qui te plaît le plus chez iel.|Tell {x} what you like most about them.
# 🌶️|Très chaud|Very hot
V|Quel est ton fantasme le plus avouable ?|What's the fantasy you can admit to?
V|Lumière allumée ou éteinte ? Justifie.|Lights on or off? Explain.
V|Quel est ton pire fou rire au mauvais moment ?|When did you get the giggles at the worst intimate moment?
V|As-tu déjà eu une relation sans lendemain ? Bonne idée ?|Have you ever had a one-night stand? Good idea?
V|Quelle chanson mettrais-tu pour l'ambiance ?|Which song would you put on to set the mood?
V|Quelle est ta zone la plus sensible ?|Where are you most sensitive?
V|Quel est l'endroit le plus risqué où tu as été coquin ?|What's the riskiest place you've been naughty?
V|Avec qui ici partirais-tu en week-end en amoureux ?|Who here would you take on a romantic weekend?
A|Embrasse {x} où {x} le décide, si vous êtes d'accord tous les deux.|Kiss {x} wherever {x} chooses, if you both agree.
A|Souffle doucement dans le cou de {x}, si {x} est d'accord.|Blow softly on {x}'s neck, if {x} agrees.
A|Raconte ta soirée idéale à deux, sans rien censurer.|Describe your ideal night for two, uncensored.
A|Fais un lap dance de 20 secondes à {x}, si {x} est d'accord.|Give {x} a 20-second lap dance, if {x} agrees.
A|Laisse {x} dessiner du doigt un mot dans ton dos : devine-le.|Let {x} trace a word on your back with a finger: guess it.
A|Mime ta position préférée avec un coussin.|Mime your favourite position with a cushion.
A|Enlève un vêtement de ton choix, ou passe.|Take off one item of clothing of your choice, or skip.
A|Joue avec {x} la scène d'amour la plus exagérée du cinéma.|Act out cinema's most over-the-top love scene with {x}.
# 💣|Sans filtre|No filter`;
  const NIV = []; L.trim().split("\n").forEach(x => { if (x[0] === "#") { const [e, f, a] = x.slice(2).split("|"); NIV.push({ e, n: fr ? f : a, V: [], A: [] }); } else { const [k, f, a] = x.split("|"); NIV[NIV.length - 1][k].push(fr ? f : a); } });
  // paquets en plus : [a;b;c] donne une carte par choix
  const ouvrir = s => { const m = s.match(/^(.*?)\s*\[(.*?)\]\s*(.*)$/); return m ? m[2].split(";").map(c => `${m[1]}${/[(«“]$|^$/.test(m[1]) ? "" : " "}${c.trim()}${!m[3] || /^[.,):;'’]/.test(m[3]) || (!fr && /^[?!]/.test(m[3])) ? "" : " "}${m[3]}`) : [s]; };
  (window.VERITE_CARTES || []).forEach((s, n) => s.trim().split("\n").forEach(x => { const [k, f, a] = x.split("|"); ouvrir(fr ? f : a).map(c => (/[.?!…)»”]$/.test(c) ? c : c + ".")).forEach(c => { if (!NIV[n][k].includes(c)) NIV[n][k].push(c); }); }));
  let perso = {}; try { perso = JSON.parse(localStorage.getItem(CLE)) || {}; } catch (e) { }
  const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(perso)); } catch (e) { } }, id = (n, k) => k + n, cartes = (n, k) => (Array.isArray(perso[id(n, k)]) ? perso[id(n, k)] : NIV[n][k]);
  document.documentElement.lang = fr ? "fr" : "en"; document.title = t("Action ou vérité 18+ · LEONE", "Truth or dare 18+ · LEONE");
  $("#titre").textContent = "🌶️ " + t("Action ou vérité 18+", "Truth or dare 18+"); $("#ret").textContent = t("Boîte à Jeux", "Game box"); $("#dlgT").textContent = "🌶️ " + t("Règles", "Rules"); $("#dlgOk").textContent = t("Compris !", "Got it!");
  $("#dlgR").innerHTML = t(["Chacun son tour choisit Action ou Vérité.", "Le jeu monte tout seul en température, du plus sage au plus chaud. Vous pouvez aussi monter ou redescendre à la main.", "Toutes les cartes se modifient dans « Choisir les questions et actions ». Un niveau sans carte se joue à l'oral.", "On peut toujours passer, sans se justifier. Une action à deux se fait seulement si les deux sont d'accord.", "Ni photo ni vidéo, et ce qui se dit ici reste ici."],
    ["Take turns choosing truth or dare.", "The game heats up by itself, from mild to hottest. You can also go up or down by hand.", "Every card can be changed in “Choose the truths and dares”. A level with no cards is played out loud.", "You can always skip, no reason needed. A dare for two only happens if both agree.", "No photos or videos, and what's said here stays here."]).map(r => `<li>${esc(r)}</li>`).join("");
  let mode = perso.mode === "oral" ? "oral" : "cartes", rythme = [1, 2, 3].includes(perso.rythme) ? perso.rythme : 2, majeur = false, J = [], tour = 0, niv = 0, depuis = 0, pio = {};

  function accueil() {
    if (!majeur) { Tel.ecran(`<div class="pousse"><div style="font-size:4rem">🔞</div><div class="moyen centre">${t("Ce jeu est réservé aux adultes.", "This game is for adults only.")}</div><p class="doux centre">${t("Tout le monde autour de la table a 18 ans ou plus, et a envie de jouer ?", "Is everyone around the table 18 or over, and happy to play?")}</p></div><button class="b xl" id="oui">${t("Oui, tout le monde", "Yes, everyone")}</button><a class="b gris" href="../index.html#/boite">${t("Non, un autre jeu", "No, another game")}</a>`); $("#oui").onclick = () => { majeur = true; accueil(); }; return; }
    const ed = Tel.editeurJoueurs(2), P = (k, v, x, a) => `<button type="button" class="puce" data-${k}="${v}" aria-pressed="${a}">${x}</button>`;
    Tel.ecran(`${ed.html}
      <div class="champ"><span>🃏 ${t("Questions et actions", "Truths and dares")}</span><div class="puces">${P("m", "cartes", t("Avec les cartes", "With cards"), mode === "cartes")}${P("m", "oral", t("Tout à l'oral", "All out loud"), mode === "oral")}</div></div>
      <div class="champ"><span>🌡️ ${t("Ça monte tous les…", "It heats up every…")}</span><div class="puces">${[1, 2, 3].map(n => P("r", n, n === 1 ? t("1 tour de table", "1 round") : t(`${n} tours`, `${n} rounds`), rythme === n)).join("")}</div></div>
      <button class="b gris" id="choix">✍️ ${t("Choisir les questions et actions", "Choose the truths and dares")}</button><button class="b xl" id="go">${t("C'est parti !", "Let's go!")}</button><button class="b gris" data-regles>📖 ${t("Règles", "Rules")}</button>`);
    const groupe = (k, f) => document.querySelectorAll(`[data-${k}]`).forEach(b => b.onclick = () => { document.querySelectorAll(`[data-${k}]`).forEach(x => x.setAttribute("aria-pressed", x === b)); f(b.dataset[k]); garder(); });
    groupe("m", v => { mode = perso.mode = v; }); groupe("r", v => { rythme = perso.rythme = +v; }); $("#choix").onclick = () => editer(0);
    $("#joueurs").oninput = e => { try { localStorage.setItem("leone.boite.joueurs", JSON.stringify(e.target.value.split(/[\n,;]+/).map(s => s.trim()).filter(Boolean))); } catch (x) { } };
    $("#go").onclick = () => { const j = ed.lire(); if (!j) return; J = Tel.melanger(j).map(n => ({ n, ok: 0, non: 0 })); tour = niv = depuis = 0; pio = {}; Tel.ecranAllume(); choisir(); };
  }
  function editer(n) {
    Tel.ecran(`<div class="puces">${NIV.map((x, i) => `<button type="button" class="puce" data-n="${i}" aria-pressed="${i === n}">${x.e} ${esc(x.n)}</button>`).join("")}</div>
      <p class="doux">${t("Une carte par ligne. Écris {x} pour le nom d'un autre joueur. Case vide = posé à l'oral. Gardé sur ce téléphone.", "One card per line. Write {x} for another player's name. Empty box = asked out loud. Kept on this phone.")}</p>
      ${[["V", "🗣️", t("Vérités", "Truths")], ["A", "🎬", t("Actions", "Dares")]].map(([k, e, x]) => `<label class="champ"><span>${e} ${x}</span><textarea id="t${k}" rows="9">${esc(cartes(n, k).join("\n"))}</textarea></label>`).join("")}
      <button class="b xl" id="ok">✅ ${t("Terminé", "Done")}</button><button class="b gris" id="raz">↺ ${t("Remettre les cartes d'origine de ce niveau", "Restore this level's original cards")}</button>`);
    const lire = () => { for (const k of ["V", "A"]) { const v = $("#t" + k).value.split("\n").map(x => x.trim().slice(0, 220)).filter(Boolean).slice(0, 400); if (v.join("\n") === NIV[n][k].join("\n")) delete perso[id(n, k)]; else perso[id(n, k)] = v; } garder(); };
    document.querySelectorAll("textarea").forEach(x => x.oninput = lire); document.querySelectorAll("[data-n]").forEach(b => b.onclick = () => editer(+b.dataset.n));
    $("#ok").onclick = accueil; $("#raz").onclick = () => { if (!confirm(t("Effacer tes changements sur ce niveau ?", "Erase your changes to this level?"))) return; delete perso[id(n, "V")]; delete perso[id(n, "A")]; garder(); editer(n); };
  }
  const tete = () => `<div class="temp" role="img" aria-label="${esc(NIV[niv].n)}">${NIV.map((x, i) => `<i class="${i <= niv ? "on" : ""}">${x.e}</i>`).join("")}</div><p class="doux centre">${esc(NIV[niv].n)}</p>`;
  function choisir(monte) {
    const j = J[tour % J.length];
    Tel.ecran(`${tete()}${monte ? `<p class="centre moyen">🌡️ ${t("Ça monte !", "It's heating up!")}</p>` : ""}<div class="pousse"><p class="doux">${t("Au tour de", "It's the turn of")}</p><div class="grand">${esc(j.n)}</div></div>
      <button class="b xl" data-k="V">🗣️ ${t("Vérité", "Truth")}</button><button class="b xl" data-k="A">🎬 ${t("Action", "Dare")}</button><button class="b gris" data-k="?">🎲 ${t("Au hasard", "Surprise me")}</button>
      <div class="duo"><button class="b gris" id="bas" ${niv ? "" : "disabled"}>❄️ ${t("Plus sage", "Milder")}</button><button class="b gris" id="haut" ${niv < NIV.length - 1 ? "" : "disabled"}>🔥 ${t("Plus chaud", "Hotter")}</button></div><button class="b gris" id="fin">🏁 ${t("Terminer", "Finish")}</button>`);
    if (monte) Tel.son("ok"); document.querySelectorAll("[data-k]").forEach(b => b.onclick = () => carte(b.dataset.k === "?" ? Tel.hasard(["V", "A"]) : b.dataset.k));
    $("#bas").onclick = () => { niv--; depuis = 0; choisir(); }; $("#haut").onclick = () => { niv++; depuis = 0; choisir(); }; $("#fin").onclick = fin;
  }
  function carte(k) {
    const j = J[tour % J.length], autres = J.filter(x => x !== j), x = Tel.hasard(autres).n, liste = mode === "oral" ? [] : cartes(niv, k), cle = id(niv, k); if (liste.length && !pio[cle]) pio[cle] = Tel.pioche(liste, "verite." + cle);
    const brut = liste.length ? pio[cle]() : "", duo = k === "A" && niv > 0 && /\{x\}/i.test(brut) && !/d'accord|agree/.test(brut);
    const nom = k === "V" ? t("Vérité", "Truth") : t("Action", "Dare"), texte = liste.length ? brut.replace(/\{x\}/gi, x) : k === "V" ? t(`${x} pose la question de son choix à ${j.n}.`, `${x} asks ${j.n} any question.`) : t(`${x} donne une action de son choix à ${j.n}.`, `${x} gives ${j.n} any dare.`);
    Tel.ecran(`${tete()}<div class="pousse"><p class="doux">${k === "V" ? "🗣️" : "🎬"} ${nom} · ${esc(j.n)}</p><div class="carte vive centre" style="width:100%"><div class="moyen">${esc(texte)}</div></div>${duo ? `<p class="doux centre">🤝 ${t(`Seulement si ${esc(x)} est d'accord. Sinon, autre carte !`, `Only if ${esc(x)} agrees. Otherwise, pick another card!`)}</p>` : ""}</div>
      <button class="b xl" id="ok">✅ ${t("C'est fait", "Done")}</button><div class="duo"><button class="b gris" id="autre">🔄 ${liste.length ? t("Autre carte", "Another card") : t("Quelqu'un d'autre", "Someone else")}</button><button class="b gris" id="non">🙅 ${t("Je passe", "Skip")}</button></div>`);
    const suite = c => { j[c]++; Tel.son(c === "ok" ? "ok" : "tic"); tour++; depuis++; const m = depuis >= rythme * J.length && niv < NIV.length - 1; if (m) { niv++; depuis = 0; } choisir(m); };
    $("#ok").onclick = () => suite("ok"); $("#non").onclick = () => suite("non"); $("#autre").onclick = () => carte(k);
  }
  function fin() {
    const tri = [...J].sort((a, b) => b.ok - a.ok); Tel.son("victoire");
    Tel.ecran(`<div class="pousse"><div style="font-size:4rem">😈</div><div class="grand">${tri.filter(x => x.ok === tri[0].ok).map(x => esc(x.n)).join(" & ")}</div><p class="doux">${t("Le plus courageux de la soirée", "The bravest tonight")}</p></div><ul class="liste-resultats">${tri.map(x => `<li><span>${esc(x.n)}</span><span>✅ ${x.ok} · 🙅 ${x.non}</span></li>`).join("")}</ul><button class="b xl" id="re">🔁 ${t("Rejouer", "Play again")}</button>`); $("#re").onclick = accueil;
  }
  accueil();
})();
