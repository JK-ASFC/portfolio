/* LEONE · Boîte à Jeux — 🟩 Mot du jour : trouve le mot de 5 lettres en 6 essais (même mot pour tous, chaque jour). */
const MOTS = ["ARBRE", "BALLE", "CHIEN", "DANSE", "ECOLE", "FLEUR", "GLACE", "HOTEL", "IMAGE", "JOUER", "LIVRE", "MONDE", "NUAGE", "OCEAN", "PLAGE", "ROUTE", "SALLE", "TABLE", "USINE", "VILLE", "ZEBRE", "AVION", "BOITE", "CARTE", "DOUCE", "FORET", "HERBE", "LAMPE", "NEIGE", "ORAGE", "PIANO", "RADIO", "SUCRE", "TIGRE", "VOILE", "CRAIE", "FROID", "PORTE", "CHAUD", "BLANC", "NOIRE", "ROUGE", "VERTE", "JAUNE", "PLUIE", "FRUIT", "POMME", "POIRE", "MELON", "PECHE", "CREPE", "PATES", "TARTE", "SOUPE", "POULE", "VACHE", "SINGE", "LAPIN", "TRAIN", "METRO", "STADE", "MATCH", "SPORT", "FILMS", "SCENE", "PHOTO", "VIDEO", "JOKER", "REINE", "MAGIE", "GIVRE", "SAPIN", "STYLO", "NOTES", "LEONE", "SEINE", "PARIS", "OUEST", "COEUR", "RIRES", "AMOUR", "LINGE", "SAVON", "CLEFS", "PLAID", "ECRAN", "NAGER", "BOIRE", "CHAMP", "VERRE", "SALON", "TERRE", "CHOSE", "PIECE", "VAGUE", "PLUME", "CORDE", "CLOWN", "GUIDE", "HIVER", "JOURS", "NUITS", "LUNDI", "MARDI", "JEUDI", "VELOS", "DRAPS", "TAPIS", "ROBOT", "PIZZA", "SUSHI", "CAFES", "THEME", "FETES", "JEUNE", "ROYAL", "SUPER", "ORDRE", "LIGNE", "SIGNE", "MOTIF", "TEMPS", "ETAGE", "FUSEE", "ASTRE", "SABLE", "ROCHE", "GALET", "DUNES", "SAULE", "CHENE", "PANDA", "KOALA", "HIBOU", "AIGLE", "CYGNE", "CRABE"]
  .filter((m) => /^[A-Z]{5}$/.test(m));
const jour = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const num = () => { const d = new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 0, 1)) / 864e5); };
// ordre mélangé fixe (identique sur tous les téléphones) : graine simple
function melangeFixe(a) { a = a.slice(); let s = 20261225; for (let i = a.length - 1; i > 0; i--) { s = (s * 1103515245 + 12345) % 2147483648; const k = s % (i + 1); [a[i], a[k]] = [a[k], a[i]]; } return a; }
const ORDRE = melangeFixe([...new Set(MOTS)]);
const MOT = ORDRE[((num() % ORDRE.length) + ORDRE.length) % ORDRE.length];
const LS = "leone.motdujour";
let st = (() => { try { const v = JSON.parse(localStorage.getItem(LS)); return v && v.jour === jour() ? v : null; } catch (e) { return null; } })() || { jour: jour(), essais: [], fini: false };
let saisie = "";
const sauver = () => { try { localStorage.setItem(LS, JSON.stringify(st)); } catch (e) { } };

function couleurs(essai) {
  const r = Array(5).fill("x"), reste = {};
  for (let i = 0; i < 5; i++) { if (essai[i] === MOT[i]) r[i] = "v"; else reste[MOT[i]] = (reste[MOT[i]] || 0) + 1; }
  for (let i = 0; i < 5; i++) if (r[i] !== "v" && reste[essai[i]]) { r[i] = "j"; reste[essai[i]]--; }
  return r;
}
function dessin(msg) {
  const lignes = [];
  for (let l = 0; l < 6; l++) {
    const e = st.essais[l], c = e ? couleurs(e) : null, txt = e || (l === st.essais.length && !st.fini ? saisie.padEnd(5) : "     ");
    lignes.push(`<div class="mj-l">${[...txt].map((ch, i) => `<span class="${c ? c[i] : ""}">${ch.trim()}</span>`).join("")}</div>`);
  }
  const etat = {}, rang = { v: 3, j: 2, x: 1 };
  st.essais.forEach((e) => couleurs(e).forEach((k, i) => { if (!etat[e[i]] || rang[k] > rang[etat[e[i]]]) etat[e[i]] = k; }));
  const clav = ["AZERTYUIOP", "QSDFGHJKLM", "↵WXCVBN⌫"];
  const gagne = st.essais.includes(MOT);
  Tel.ecran(`<p class="centre doux">Mot n° ${num() + 1} · ${6 - st.essais.length} essai(s)</p>
    <div class="mj">${lignes.join("")}</div>
    ${msg ? `<p class="centre" style="font-weight:800">${Tel.esc(msg)}</p>` : ""}
    ${st.fini ? `<div class="carte vive centre"><div class="moyen">${gagne ? "🎉 Bravo !" : `Le mot était ${MOT}`}</div><p>Reviens demain pour un nouveau mot.</p>
      <button class="b" id="share">📤 Partager mon résultat</button></div>` : `<div class="mj-k">${clav.map((r) => `<div>${[...r].map((k) => `<button type="button" data-k="${k}" class="${etat[k] || ""} ${"↵⌫".includes(k) ? "w" : ""}">${k}</button>`).join("")}</div>`).join("")}</div>`}`);
  document.querySelectorAll("[data-k]").forEach((b) => b.onclick = () => touche(b.dataset.k));
  const sh = Tel.$("#share");
  if (sh) sh.onclick = async () => {
    const grille = st.essais.map((e) => couleurs(e).map((k) => ({ v: "🟩", j: "🟨", x: "⬛" }[k])).join("")).join("\n");
    const txt = `🟩 Mot du jour LEONE n° ${num() + 1} : ${gagne ? st.essais.length : "X"}/6\n${grille}`;
    try { if (navigator.share) await navigator.share({ text: txt }); else { await navigator.clipboard.writeText(txt); sh.textContent = "✓ Copié"; } } catch (e) { }
  };
}
function touche(k) {
  if (st.fini) return;
  if (k === "⌫") { saisie = saisie.slice(0, -1); return dessin(); }
  if (k === "↵") {
    if (saisie.length < 5) { Tel.son("ko"); return dessin("Il faut 5 lettres."); }
    st.essais.push(saisie); saisie = "";
    if (st.essais[st.essais.length - 1] === MOT) { st.fini = true; Tel.son("victoire"); Tel.vibrer([80, 40, 200]); }
    else if (st.essais.length >= 6) { st.fini = true; Tel.son("ko"); }
    else Tel.son("bip");
    sauver(); return dessin();
  }
  if (saisie.length < 5) { saisie += k; Tel.son("tic"); }
  dessin();
}
document.addEventListener("keydown", (e) => { const k = e.key.toUpperCase(); if (/^[A-Z]$/.test(k)) touche(k); else if (e.key === "Enter") touche("↵"); else if (e.key === "Backspace") touche("⌫"); });
const css = document.createElement("style");
css.textContent = `.mj{display:grid;gap:.35rem;justify-content:center}.mj-l{display:grid;grid-template-columns:repeat(5,min(15vw,62px));gap:.35rem}
.mj-l span{aspect-ratio:1;display:grid;place-items:center;border:2px solid #3a4058;border-radius:10px;font-family:var(--title);font-size:1.6rem}
.mj-l span.v,.mj-k .v{background:#33c26b;border-color:#33c26b;color:#fff}.mj-l span.j,.mj-k .j{background:#e0b12b;border-color:#e0b12b;color:#1a1a1a}.mj-l span.x,.mj-k .x{background:#3a4058;border-color:#3a4058;opacity:.75}
.mj-k{display:grid;gap:.35rem}.mj-k div{display:flex;gap:.25rem;justify-content:center}.mj-k button{flex:1;max-width:44px;height:52px;border:0;border-radius:8px;background:var(--carte2);color:var(--texte);font:inherit;font-weight:800}
.mj-k button.w{max-width:64px;flex:1.5}`;
document.head.appendChild(css);
dessin();
