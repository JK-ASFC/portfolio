/* Repris d'AniGame (github.com/JK-ASFC/anigame), adapté à LEONE. */
const C = window.CONTENUS;
const suivant = Tel.pioche(C.tuPreferes, "preferes");

function carte() {
  const [a, b] = suivant(); let va = 0, vb = 0;
  Tel.ecran(`<p class="centre doux" style="margin:0">Tu préfères…</p>
    <button class="b xl bleu" id="a" style="flex:1;flex-direction:column;font-size:1.5rem;line-height:1.25">${Tel.esc(a)}<small id="na" style="font-size:1rem;opacity:.85">0 vote</small></button>
    <div class="centre" style="font-family:var(--title);font-size:1.4rem;margin:-.4rem 0">OU</div>
    <button class="b xl rose" id="b" style="flex:1;flex-direction:column;font-size:1.5rem;line-height:1.25">${Tel.esc(b)}<small id="nb" style="font-size:1rem;opacity:.85">0 vote</small></button>
    <div class="ligne"><button class="b gris" id="res">📊 Résultat</button><button class="b" id="next">Suivant ➜</button></div>
    <p class="doux centre" style="margin:0;font-size:.9rem">Chacun vote en touchant sa réponse, ou tout le monde se place à gauche ou à droite de la salle.</p>`);
  const maj = () => { Tel.$("#na").textContent = va + (va > 1 ? " votes" : " vote"); Tel.$("#nb").textContent = vb + (vb > 1 ? " votes" : " vote"); };
  Tel.$("#a").onclick = () => { va++; Tel.son("tic"); Tel.vibrer(20); maj(); };
  Tel.$("#b").onclick = () => { vb++; Tel.son("tic"); Tel.vibrer(20); maj(); };
  Tel.$("#next").onclick = carte;
  Tel.$("#res").onclick = () => {
    const t = va + vb || 1, pa = Math.round(va / t * 100), pb = 100 - pa;
    Tel.son("victoire");
    Tel.ecran(`<div class="carte"><p class="doux">Résultat</p>
      <p><b>${Tel.esc(a)}</b></p><div style="height:46px;border-radius:12px;background:var(--carte2);overflow:hidden"><div style="height:100%;width:${va + vb ? pa : 0}%;background:var(--bleu);display:grid;place-items:center;font-weight:800">${va + vb ? pa + " %" : ""}</div></div>
      <p><b>${Tel.esc(b)}</b></p><div style="height:46px;border-radius:12px;background:var(--carte2);overflow:hidden"><div style="height:100%;width:${va + vb ? pb : 0}%;background:var(--rose);display:grid;place-items:center;font-weight:800">${va + vb ? pb + " %" : ""}</div></div>
      <p class="doux">Les minoritaires expliquent leur choix en 20 secondes ! 🎤</p></div>
      <button class="b xl" id="next">Question suivante ➜</button>`);
    Tel.$("#next").onclick = carte;
  };
}
Tel.ecranAllume();
carte();
