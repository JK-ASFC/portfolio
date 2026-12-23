/* Repris d'AniGame (github.com/JK-ASFC/anigame), adapté à LEONE. */
const C = window.CONTENUS;
const CATS = Object.keys(C.roue);
const COUL = ["#ff4d4d", "#ffd02b", "#33c26b", "#2f8df5", "#ff6fb1", "#9a63ff", "#ff8c2b"];
const pioches = Object.fromEntries(CATS.map(k => [k, Tel.pioche(C.roue[k], "roue." + k)]));
let angle = 0, tourne = false;

function dessiner(cv) {
  const ctx = cv.getContext("2d"), W = cv.width, r = W / 2, n = CATS.length, part = Math.PI * 2 / n;
  ctx.clearRect(0, 0, W, W);
  ctx.save(); ctx.translate(r, r); ctx.rotate(angle);
  CATS.forEach((k, i) => {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r - 6, i * part, (i + 1) * part); ctx.closePath();
    ctx.fillStyle = COUL[i % COUL.length]; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = "#12141c"; ctx.stroke();
    ctx.save(); ctx.rotate(i * part + part / 2); ctx.textAlign = "right"; ctx.fillStyle = "#12141c";
    ctx.font = `700 ${W * .055}px Fredoka, Nunito, sans-serif`; ctx.fillText(k, r - 22, W * .02); ctx.restore();
  });
  ctx.beginPath(); ctx.arc(0, 0, r * .14, 0, Math.PI * 2); ctx.fillStyle = "#12141c"; ctx.fill();
  ctx.restore();
}

function ecranRoue() {
  Tel.ecran(`<p class="centre doux" style="margin:0">Fais tourner la roue, puis relève le défi ! 🎡</p>
    <div style="position:relative;width:min(88vw,420px);margin:0 auto">
      <div style="position:absolute;left:50%;top:-6px;translate:-50% 0;z-index:2;width:0;height:0;border-left:18px solid transparent;border-right:18px solid transparent;border-top:34px solid #f5f3ee;filter:drop-shadow(0 3px 2px rgba(0,0,0,.4))"></div>
      <canvas id="cv" width="840" height="840" style="width:100%;display:block"></canvas></div>
    <div id="res" class="carte vive centre" style="min-height:120px;display:grid;place-items:center"><p class="doux" style="margin:0">Le défi apparaîtra ici</p></div>
    <button class="b xl" id="go">🎡 Tourner la roue</button>`);
  const cv = Tel.$("#cv"); dessiner(cv);
  Tel.$("#go").onclick = () => {
    if (tourne) return; tourne = true; Tel.$("#go").disabled = true;
    const depart = angle, ajout = Math.PI * 2 * (5 + Math.random() * 3), D = 4200, t0 = performance.now();
    const n = CATS.length, part = Math.PI * 2 / n; let derniere = -1;
    const anim = t => {
      const p = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - p, 4);
      angle = depart + ajout * e; dessiner(cv);
      const secteur = Math.floor(((-angle - Math.PI / 2) % (Math.PI * 2) + Math.PI * 4) % (Math.PI * 2) / part);
      if (secteur !== derniere) { derniere = secteur; Tel.son("tic"); Tel.vibrer(8); }
      if (p < 1) return requestAnimationFrame(anim);
      tourne = false; Tel.$("#go").disabled = false;
      const cat = CATS[secteur], defi = pioches[cat]();
      Tel.son("victoire"); Tel.vibrer(120);
      const res = Tel.$("#res"); res.style.setProperty("--c", COUL[secteur % COUL.length]);
      res.innerHTML = `<div><div style="font-weight:800;opacity:.85">${Tel.esc(cat)}</div><div class="moyen" style="font-size:1.4rem;margin-top:.3rem">${Tel.esc(defi)}</div></div>`;
      res.style.animation = "none"; void res.offsetWidth; res.style.animation = "pop .4s";
    };
    requestAnimationFrame(anim);
  };
}
Tel.ecranAllume();
ecranRoue();
