/* LEONE · Boîte à Jeux — 🎱 Bingo de soirée : un animateur tire les numéros, chaque joueur a sa grille. */
const LETTRES = ["B", "I", "N", "G", "O"];
const lettre = (n) => LETTRES[Math.floor((n - 1) / 15)];
const LS_CARTE = "leone.bingo.carte", LS_TIRAGE = "leone.bingo.tirage";
const lire = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };

function accueil() {
  Tel.ecran(`<div class="pousse"><div class="grand">🎱 Bingo</div><p class="doux centre">Qui es-tu ce soir ?</p>
    <button class="b xl" id="j">🧾 Ma carte (joueur)</button><button class="b xl bleu" id="a">🎙️ Tirer les numéros (animateur)</button></div>`);
  Tel.$("#j").onclick = () => joueur(false);
  Tel.$("#a").onclick = animateur;
}
/** 🔳 les joueurs scannent et arrivent directement sur leur grille (bingo.html#carte) */
function invitation() {
  const url = location.href.split("#")[0].split("?")[0] + "#carte";
  let svg; try { svg = LEONE_QR.svg(url, { dark: "#14123a", light: "#fff", label: "QR code du bingo" }); } catch (e) { return ""; }
  return `<div class="carte centre"><div class="bingo-qr">${svg}</div><p class="doux" style="margin:.5rem 0 0">Les joueurs scannent : chacun reçoit sa grille.</p></div>`;
}

/* ---------- Joueur : grille 5×5 (B 1-15, I 16-30, N 31-45, G 46-60, O 61-75), case centrale gratuite ---------- */
function nouvelleCarte() {
  const col = (i) => Tel.melanger(Array.from({ length: 15 }, (_, k) => i * 15 + k + 1)).slice(0, 5);
  const cols = [0, 1, 2, 3, 4].map(col);
  const g = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) g.push(r === 2 && c === 2 ? 0 : cols[c][r]);
  return { g, coche: [12] };
}
function gagne(coche) {
  const s = new Set(coche), L = [];
  for (let i = 0; i < 5; i++) { L.push([0, 1, 2, 3, 4].map((k) => i * 5 + k)); L.push([0, 1, 2, 3, 4].map((k) => k * 5 + i)); }
  L.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20]);
  return L.some((l) => l.every((x) => s.has(x)));
}
function joueur(neuve) {
  let carte = neuve ? null : lire(LS_CARTE, null);
  if (!carte) { carte = nouvelleCarte(); ecrire(LS_CARTE, carte); }
  const dessin = () => {
    const ok = gagne(carte.coche);
    Tel.ecran(`<div class="bingo-tete">${LETTRES.map((l) => `<b>${l}</b>`).join("")}</div>
      <div class="bingo-grille">${carte.g.map((n, i) => `<button type="button" data-i="${i}" class="${carte.coche.includes(i) ? "on" : ""}">${n || "⭐"}</button>`).join("")}</div>
      ${ok ? `<div class="carte vive centre"><div class="grand">BINGO ! 🎉</div><p>Montre ta grille à l'animateur.</p></div>` : `<p class="doux centre">Touche les numéros annoncés pour les cocher.</p>`}
      <button class="b gris" id="n">🔁 Nouvelle carte</button>`);
    if (ok) { Tel.son("victoire"); Tel.vibrer([100, 50, 100, 50, 300]); }
    document.querySelectorAll(".bingo-grille button").forEach((b) => b.onclick = () => {
      const i = +b.dataset.i; if (i === 12) return;
      carte.coche = carte.coche.includes(i) ? carte.coche.filter((x) => x !== i) : [...carte.coche, i];
      ecrire(LS_CARTE, carte); Tel.son("tic"); dessin();
    });
    Tel.$("#n").onclick = () => { if (confirm("Prendre une nouvelle carte ?")) joueur(true); };
  };
  dessin();
}

/* ---------- Animateur : tire les 75 numéros sans répétition ---------- */
function animateur() {
  let t = lire(LS_TIRAGE, null);
  if (!t) { t = { reste: Tel.melanger(Array.from({ length: 75 }, (_, k) => k + 1)), sortis: [] }; ecrire(LS_TIRAGE, t); }
  const dessin = () => {
    const der = t.sortis[t.sortis.length - 1];
    Tel.ecran(`<div class="carte vive centre"><p class="doux" style="margin:0">${t.sortis.length} / 75</p><div class="grand">${der ? `${lettre(der)} ${der}` : "—"}</div></div>
      ${t.sortis.length ? `<details><summary>🔳 QR code pour les joueurs</summary>${invitation()}</details>` : invitation()}
      <button class="b xl" id="tir" ${t.reste.length ? "" : "disabled"}>🎱 Tirer un numéro</button>
      <div class="bingo-sortis">${Array.from({ length: 75 }, (_, k) => k + 1).map((n) => `<span class="${t.sortis.includes(n) ? "on" : ""}">${n}</span>`).join("")}</div>
      <button class="b gris" id="raz">🔁 Nouvelle partie</button>`);
    Tel.$("#tir").onclick = () => {
      const n = t.reste.pop(); t.sortis.push(n); ecrire(LS_TIRAGE, t);
      Tel.son("ok"); Tel.vibrer(60);
      try { const u = new SpeechSynthesisUtterance(`${lettre(n)}, ${n}`); u.lang = "fr-FR"; speechSynthesis.speak(u); } catch (e) { }
      dessin();
    };
    Tel.$("#raz").onclick = () => { if (confirm("Recommencer le tirage ?")) { localStorage.removeItem(LS_TIRAGE); animateur(); } };
  };
  dessin();
}
const st = document.createElement("style");
st.textContent = `.bingo-qr svg{width:min(62vw,260px);height:auto;border-radius:12px;display:block;margin:0 auto}details>summary{cursor:pointer;text-align:center;padding:.5rem}
.bingo-tete,.bingo-grille{display:grid;grid-template-columns:repeat(5,1fr);gap:.4rem}.bingo-tete b{text-align:center;font-family:var(--title);font-size:1.6rem;color:var(--accent)}
.bingo-grille button{aspect-ratio:1;border:0;border-radius:14px;background:var(--carte2);color:var(--texte);font:inherit;font-weight:800;font-size:1.3rem}
.bingo-grille button.on{background:var(--ok);color:#fff;transform:scale(.95)}
.bingo-sortis{display:grid;grid-template-columns:repeat(10,1fr);gap:.25rem}.bingo-sortis span{text-align:center;padding:.25rem 0;border-radius:8px;background:var(--carte);font-size:.85rem;opacity:.5}
.bingo-sortis span.on{background:var(--accent);color:#1a1a1a;opacity:1;font-weight:800}`;
document.head.appendChild(st);
if (location.hash === "#carte") joueur(false); else accueil();
window.addEventListener("hashchange", () => { if (location.hash === "#carte") joueur(false); });
