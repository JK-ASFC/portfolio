/* LEONE · Boîte à Jeux — 🎯 Roue de la soirée : une roue avec tes propres choix (prénoms, films, corvées, gages…). */
const LS = "leone.roue.soiree";
const COUL = ["#ff4d4d", "#ffd02b", "#33c26b", "#2f8df5", "#ff6fb1", "#9a63ff", "#ff8c2b", "#19b5a5", "#c08bff", "#a6e05a"];
const MODELES = {
  "👥 Prénoms": null,
  "🎬 Qui choisit le film ?": null,
  "🧽 Corvées": ["Vaisselle", "Poubelles", "Ranger la salle", "Passer le balai", "Essuyer les tables", "Joker !"],
  "🍕 On mange quoi ?": ["Pizza", "Burger", "Sushi", "Raclette", "Pâtes", "Tacos", "Crêpes", "Kebab"],
  "🤪 Gages": ["Imite un animal", "Chante un refrain", "Danse 10 secondes", "Parle avec un accent", "Raconte une blague", "Fais un compliment à chacun"]
};
let choix = (() => { try { return JSON.parse(localStorage.getItem(LS)) || []; } catch (e) { return []; } })();
if (!choix.length) choix = (() => { try { return JSON.parse(localStorage.getItem("leone.boite.joueurs")) || []; } catch (e) { return []; } })();
let angle = 0, tourne = false;
const sauver = () => { try { localStorage.setItem(LS, JSON.stringify(choix)); } catch (e) { } };

function reglages() {
  Tel.ecran(`<h2 class="centre">🎯 Roue de la soirée</h2>
    <div class="puces">${Object.keys(MODELES).map((k) => `<button type="button" class="puce" data-m="${Tel.esc(k)}">${Tel.esc(k)}</button>`).join("")}</div>
    <label class="champ"><span>Les choix (un par ligne, 2 à 20)</span><textarea id="ch" rows="8" placeholder="Léa&#10;Nathan&#10;Inès">${Tel.esc(choix.join("\n"))}</textarea></label>
    <button class="b xl" id="go">🎯 Faire tourner</button>`);
  document.querySelectorAll("[data-m]").forEach((b) => b.onclick = () => { const l = MODELES[b.dataset.m]; if (l) Tel.$("#ch").value = l.join("\n"); Tel.$("#ch").focus(); });
  Tel.$("#go").onclick = () => {
    const l = Tel.$("#ch").value.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 20);
    if (l.length < 2) { alert("Il faut au moins 2 choix."); return; }
    choix = l; sauver(); roue();
  };
}
function dessiner(cv) {
  const ctx = cv.getContext("2d"), W = cv.width, r = W / 2, n = choix.length, part = Math.PI * 2 / n;
  ctx.clearRect(0, 0, W, W); ctx.save(); ctx.translate(r, r); ctx.rotate(angle);
  choix.forEach((k, i) => {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r - 6, i * part, (i + 1) * part); ctx.closePath();
    ctx.fillStyle = COUL[i % COUL.length]; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = "#12141c"; ctx.stroke();
    ctx.save(); ctx.rotate(i * part + part / 2); ctx.textAlign = "right"; ctx.fillStyle = "#12141c";
    ctx.font = `700 ${Math.max(22, W * (n > 10 ? .035 : .05))}px "Space Grotesk", sans-serif`;
    ctx.fillText(k.length > 16 ? k.slice(0, 15) + "…" : k, r - 20, W * .015); ctx.restore();
  });
  ctx.beginPath(); ctx.arc(0, 0, r * .12, 0, Math.PI * 2); ctx.fillStyle = "#12141c"; ctx.fill(); ctx.restore();
}
function roue() {
  Tel.ecran(`<div style="position:relative;width:min(88vw,420px);margin:0 auto">
      <div style="position:absolute;left:50%;top:-6px;translate:-50% 0;z-index:2;width:0;height:0;border-left:18px solid transparent;border-right:18px solid transparent;border-top:34px solid #f5f3ee"></div>
      <canvas id="cv" width="840" height="840" style="width:100%;display:block"></canvas></div>
    <div id="res" class="carte vive centre" style="min-height:90px;display:grid;place-items:center"><p class="doux" style="margin:0">${choix.length} choix</p></div>
    <button class="b xl" id="go">🎯 Tourner</button>
    <div class="ligne"><button class="b gris" id="ret" disabled>➖ Retirer le gagnant</button><button class="b gris" id="mod">✏️ Modifier</button></div>`);
  const cv = Tel.$("#cv"); dessiner(cv);
  let gagnant = -1;
  Tel.$("#mod").onclick = reglages;
  Tel.$("#ret").onclick = () => { if (gagnant >= 0 && choix.length > 2) { choix.splice(gagnant, 1); roue(); } };
  Tel.$("#go").onclick = () => {
    if (tourne) return; tourne = true; Tel.$("#go").disabled = true;
    const depart = angle, ajout = Math.PI * 2 * (5 + Math.random() * 3), D = 4200, t0 = performance.now(), part = Math.PI * 2 / choix.length;
    let der = -1;
    const anim = (t) => {
      const p = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - p, 4);
      angle = depart + ajout * e; dessiner(cv);
      const sec = Math.floor(((-angle - Math.PI / 2) % (Math.PI * 2) + Math.PI * 4) % (Math.PI * 2) / part);
      if (sec !== der) { der = sec; Tel.son("tic"); Tel.vibrer(8); }
      if (p < 1) return requestAnimationFrame(anim);
      tourne = false; Tel.$("#go").disabled = false; gagnant = sec; Tel.$("#ret").disabled = choix.length <= 2;
      Tel.son("victoire"); Tel.vibrer(120);
      const res = Tel.$("#res"); res.style.setProperty("--c", COUL[sec % COUL.length]);
      res.innerHTML = `<div class="grand" style="font-size:clamp(1.8rem,9vw,3rem)">${Tel.esc(choix[sec])}</div>`;
    };
    requestAnimationFrame(anim);
  };
}
choix.length >= 2 ? roue() : reglages();
