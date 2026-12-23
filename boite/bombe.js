/* Repris d'AniGame (github.com/JK-ASFC/anigame), adapté à LEONE. */
const C = window.CONTENUS;
let mode = "🔤 Syllabes";

function accueil() {
  Tel.ecran(`
    <div class="carte vive"><h2>💣 La bombe à mots</h2><p>La bombe est réglée sur un temps secret. Dis un mot qui correspond à la consigne, appuie sur le bouton et passe vite le téléphone à ton voisin. Celui ou celle qui l'a en main quand ça explose prend un gage !</p></div>
    <div class="champ"><span>🎯 Mode</span>${Tel.puces("mode", ["🔤 Syllabes", "🗂️ Thèmes"], mode)}</div>
    <p class="doux">Syllabes : un mot qui contient la syllabe (ex. « CHA » → « chameau »). Thèmes : un mot du thème, sans répéter ce qui a déjà été dit.</p>
    <button class="b xl ko" id="go">💣 Allumer la mèche</button>`);
  Tel.lierPuces("mode", v => mode = v);
  Tel.$("#go").onclick = () => { Tel.ecranAllume(); Tel.troisDeuxUn(Tel.$("#jeu"), jouer, "🔥"); };
}

function jouer() {
  const syllabe = mode.startsWith("🔤");
  const pioche = Tel.pioche(syllabe ? C.syllabes : C.themesBombe, syllabe ? "syllabes" : "bombe");
  const total = 20 + Math.random() * 40, debut = Date.now();
  let consigne = pioche(), fini = false, tic = null;
  Tel.ecran(`<div class="pousse" id="z" style="border-radius:24px;transition:background .3s">
      <p class="doux">${syllabe ? "Un mot qui contient" : "Un mot pour le thème"}</p>
      <div class="grand" id="c">${Tel.esc(consigne)}</div>
      <div style="font-size:5rem" id="bombe">💣</div></div>
    <button class="b xl ok" id="pass">✅ Mot dit → je passe !</button>`);
  Tel.$("#pass").onclick = () => {
    if (fini) return;
    Tel.son("ok"); Tel.vibrer(30);
    if (syllabe) { consigne = pioche(); Tel.$("#c").textContent = consigne; }
  };
  const boucle = () => {
    if (fini) return;
    const ecoule = (Date.now() - debut) / 1000, p = ecoule / total;
    if (p >= 1) return explosion();
    Tel.son("tic");
    const b = Tel.$("#bombe"); b.style.transform = `scale(${1 + p * .5}) rotate(${(Math.random() - .5) * p * 30}deg)`;
    Tel.$("#z").style.background = `rgba(255,77,77,${p * .45})`;
    tic = setTimeout(boucle, Math.max(110, 900 - p * 800));
  };
  boucle();
  function explosion() {
    fini = true; clearTimeout(tic);
    Tel.boum(); Tel.vibrer([600, 100, 400]);
    Tel.ecran(`<div class="pousse" style="background:var(--ko);border-radius:24px;animation:pop .4s"><div style="font-size:7rem">💥</div><div class="grand">BOOM !</div>
      <p class="moyen" style="font-size:1.3rem">Celui ou celle qui tient le téléphone prend un gage 😈</p></div>
      <div class="ligne"><button class="b gris" id="reg">⚙️ Mode</button><button class="b" id="encore">🔁 Rejouer</button></div>`);
    Tel.$("#reg").onclick = accueil; Tel.$("#encore").onclick = () => Tel.troisDeuxUn(Tel.$("#jeu"), jouer, "🔥");
  }
}
accueil();
