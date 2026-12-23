/* Repris d'AniGame (github.com/JK-ASFC/anigame), adapté à LEONE. */
const C = window.CONTENUS;
const suivant = Tel.pioche(C.synchro, "synchro");
let serie = 0, record = 0;

function carte() {
  const q = suivant();
  Tel.ecran(`<div class="score-bar"><span>🔥 Série : ${serie}</span><span>🏆 Record : ${record}</span></div>
    <div class="pousse"><p class="doux">Par deux, face à face. Au signal, dites en même temps…</p>
    <div class="carte vive centre" style="width:100%"><div class="grand" style="font-size:clamp(2rem,10vw,3.6rem)">${Tel.esc(q)}</div></div>
    <p class="doux centre">Même mot = point ! Plus vous vous connaissez, plus c'est facile… ou pas 😅</p></div>
    <button class="b xl" id="go">🗣️ 3, 2, 1… dites-le !</button>`);
  Tel.$("#go").onclick = () => Tel.troisDeuxUn(Tel.$("#jeu"), () => {
    Tel.ecran(`<div class="pousse"><div class="grand">Alors ?</div><p class="doux">${Tel.esc(q)}</p></div>
      <div class="ligne"><button class="b xl ko" id="non">❌ Différent</button><button class="b xl ok" id="oui">✅ Synchro !</button></div>`);
    Tel.$("#oui").onclick = () => { serie++; record = Math.max(record, serie); Tel.son("victoire"); Tel.vibrer([80, 40, 80]); carte(); };
    Tel.$("#non").onclick = () => { serie = 0; Tel.son("ko"); Tel.vibrer(200); carte(); };
  }, "🗣️");
}
Tel.ecranAllume();
carte();
