/* Repris d'AniGame (github.com/JK-ASFC/anigame), adapté à LEONE. */
const C = window.CONTENUS;
const suivant = Tel.pioche(C.quiPourrait, "pourrait");

function carte() {
  const q = suivant();
  Tel.ecran(`<div class="pousse"><div class="carte vive centre" style="width:100%"><div class="moyen">${Tel.esc(q)}</div></div>
    <p class="doux centre">Réfléchissez en silence… Au signal, tout le monde pointe du doigt la personne de son choix en même temps.</p></div>
    <button class="b xl" id="go">👉 3, 2, 1… pointez !</button>
    <button class="b gris" id="passe">⏭️ Autre question</button>`);
  Tel.$("#passe").onclick = carte;
  Tel.$("#go").onclick = () => Tel.troisDeuxUn(Tel.$("#jeu"), () => {
    Tel.vibrer(200);
    Tel.ecran(`<div class="pousse"><div style="font-size:7rem">👉</div><div class="grand">Pointez !</div>
      <p class="doux centre">La personne la plus désignée a 15 secondes pour se défendre… ou assumer 😎</p></div>
      <button class="b xl" id="next">Question suivante ➜</button>`);
    Tel.$("#next").onclick = carte;
  }, "👉");
}
Tel.ecranAllume();
carte();
