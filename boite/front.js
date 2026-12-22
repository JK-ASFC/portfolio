/* Repris d'AniGame (github.com/JK-ASFC/anigame), adapté à LEONE. Inclinaison : incline.js. */
const C = window.CONTENUS;
const TOUT = "🎲 Tout mélangé", simple = s => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
const sansDoublon = l => { const vu = new Set(); return l.filter(m => { const k = simple(m); if (!k || vu.has(k)) return false; vu.add(k); return true; }); };
const THEMES = { [TOUT]: [] };
{ const base = { ...C.mots, "🎭 Mimes & actions": C.actions }; for (const t of new Set([...Object.keys(base), ...Object.keys(FRONT_MOTS)])) THEMES[t] = sansDoublon([...(base[t] || []), ...(FRONT_MOTS[t] || "").split("|").filter(Boolean)]); THEMES[TOUT] = sansDoublon(Object.values(THEMES).flat()); }
const SENS = { "Petit geste": 24, "Normal": 34, "Grand geste": 48 }, CLE = "leone.boite.front";
let cfg = { theme: Object.keys(THEMES)[0], duree: 60, inverse: false, sens: "Normal", mode: "Pencher" };
try { cfg = { ...cfg, ...JSON.parse(localStorage.getItem(CLE) || "{}") }; } catch (e) { }
if (!THEMES[cfg.theme]) cfg.theme = Object.keys(THEMES)[0]; if (!SENS[cfg.sens]) cfg.sens = "Normal";
const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(cfg)); } catch (e) { } };
let capteur = false, suivi = null, repos = 0;

/* Mots déjà passés, gardés sur ce téléphone : un mot ne revient que lorsque tout son thème est passé */
const CLE_VUS = CLE + ".vus"; let vus = new Set();
try { vus = new Set(JSON.parse(localStorage.getItem(CLE_VUS) || "[]")); } catch (e) { }
const nouveaux = t => THEMES[t].filter(m => !vus.has(simple(m)));
const compte = t => { const n = THEMES[t].length, r = nouveaux(t).length; return `${n} mots dans ce thème · ${r === n ? "tous nouveaux" : r + " pas encore passés"}`; };
function piocher(t) {
  let dernier = "";
  return () => {
    let l = nouveaux(t); if (!l.length) { THEMES[t].forEach(m => vus.delete(simple(m))); l = THEMES[t].filter(m => m !== dernier); }
    dernier = Tel.hasard(l); vus.add(simple(dernier)); try { localStorage.setItem(CLE_VUS, JSON.stringify([...vus])); } catch (e) { } return dernier;
  };
}

const PANNE = {
  refus: "L'accès au mouvement est refusé. On joue en touchant l'écran. Pour pencher : ferme l'onglet, rouvre le jeu et choisis « Autoriser ».",
  rien: "Ce navigateur ne donne pas l'inclinaison. On joue en touchant l'écran. Si tu es dans WhatsApp ou Instagram, ouvre le site dans Safari ou Chrome."
};

function accueil() {
  if (suivi) suivi.stop(); Incline.couper(); capteur = false;
  Tel.ecran(`
    <div class="carte vive"><h2>🤳 Sur le front</h2><p>Mets le téléphone sur ton front, écran vers les autres. Ton équipe te fait deviner le mot affiché, sans le dire !</p>
    <p><b>Penche vers le sol</b> = trouvé ✅ · <b>Penche vers le plafond</b> = je passe ⏭️<br>Puis reviens droit : le mot suivant s'affiche.</p></div>
    <div class="champ"><span>🗂️ Thème</span>${Tel.puces("themes", Object.keys(THEMES), cfg.theme)}<p class="doux" id="nb">${compte(cfg.theme)}</p></div>
    <div class="champ"><span>⏱️ Durée</span>${Tel.puces("duree", ["45 s", "60 s", "90 s", "120 s"], cfg.duree + " s")}</div>
    <div class="champ"><span>🎮 Pour répondre</span>${Tel.puces("mode", ["Pencher", "Toucher"], cfg.mode)}</div>
    <div id="opt" ${cfg.mode === "Toucher" ? "hidden" : ""}>
      <div class="champ"><span>📐 Sensibilité</span>${Tel.puces("sens", Object.keys(SENS), cfg.sens)}</div>
      <label class="puce" style="display:flex;gap:.6rem;align-items:center;margin-bottom:.8rem"><input type="checkbox" id="inv" ${cfg.inverse ? "checked" : ""}> Inverser (vers le plafond = trouvé)</label>
      <button class="b gris" id="essai" style="width:100%">🧪 Essayer l'inclinaison</button></div>
    <button class="b xl" id="go">C'est parti !</button>`);
  Tel.lierPuces("themes", v => { cfg.theme = v; garder(); Tel.$("#nb").textContent = compte(v); });
  Tel.lierPuces("duree", v => { cfg.duree = parseInt(v); garder(); });
  Tel.lierPuces("sens", v => { cfg.sens = v; garder(); });
  Tel.lierPuces("mode", v => { cfg.mode = v; garder(); Tel.$("#opt").hidden = v === "Toucher"; });
  Tel.$("#inv").onchange = e => { cfg.inverse = e.target.checked; garder(); };
  Tel.$("#go").onclick = () => preparer(jouer); Tel.$("#essai").onclick = () => preparer(essai);
}

async function preparer(suite) {
  let etat = "ok"; const veut = cfg.mode !== "Toucher" || suite === essai;
  const permis = veut ? Incline.activer() : null; // en premier : l'iPhone n'accepte la demande que dans le clic
  try { await document.documentElement.requestFullscreen(); await screen.orientation.lock("landscape"); } catch (e) { }
  Tel.ecranAllume();
  if (veut) etat = await permis; capteur = veut && etat === "ok";
  if (veut && !capteur) {
    Tel.ecran(`<div class="pousse"><div style="font-size:3rem">📵</div><p class="centre">${Tel.esc(PANNE[etat])}</p></div><button class="b xl" id="ok">Jouer en touchant</button><button class="b gris" id="ret">Retour</button>`);
    Tel.$("#ok").onclick = () => { sortir(); Tel.troisDeuxUn(Tel.$("#jeu"), jouer); }; Tel.$("#ret").onclick = () => { sortir(); accueil(); }; return;
  }
  if (!capteur) return Tel.troisDeuxUn(Tel.$("#jeu"), jouer);
  Tel.ecran(`<div class="pousse"><div style="font-size:3rem">🤳</div><div class="moyen centre">Pose le téléphone sur ton front</div><p class="doux centre">Écran vers les autres, sans bouger : ça démarre tout seul.</p></div>`);
  Incline.attendrePose(r => { repos = r; Tel.vibrer(80); if (suite === essai) essai(); else Tel.troisDeuxUn(Tel.$("#jeu"), jouer); });
}
function sortir() { try { screen.orientation.unlock(); } catch (e) { } try { if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); } catch (e) { } }

/* Écran de jeu : plein écran, toujours droit pour ceux qui regardent, même si la rotation du téléphone est verrouillée */
function scene(html) {
  Tel.ecran(`<div class="fr"><div class="fr-in">${html}</div></div>`);
  const boite = Tel.$(".fr"), dedans = Tel.$(".fr-in"); let rot = 0;
  const poser = () => { if (!dedans.isConnected) return window.removeEventListener("resize", poser); const L = boite.clientWidth, H = boite.clientHeight, tourne = rot % 180 !== 0; dedans.style.width = (tourne ? H : L) + "px"; dedans.style.height = (tourne ? L : H) + "px"; dedans.style.transform = `translate(-50%,-50%) rotate(${rot}deg)`; };
  const redresser = () => { const r = capteur ? Incline.rotation() : 0; if (r != null) rot = r; poser(); };
  window.addEventListener("resize", () => { if (dedans.isConnected) setTimeout(redresser, 120); }); redresser();
  return { boite, dedans, redresser };
}

function essai() {
  const s = scene(`<div class="fr-mot" id="mot">Penche !</div><p class="fr-aide">Vers le sol, puis reviens droit. Ensuite vers le plafond.</p><button class="b gris fr-fin" id="fin">J'ai compris</button>`);
  const mot = Tel.$("#mot"), etat = c => { s.boite.classList.remove("ok", "ko"); if (c) s.boite.classList.add(c); };
  suivi = Incline.suivre({ repos, seuil: SENS[cfg.sens], inverse: cfg.inverse, penche(ok) { etat(ok ? "ok" : "ko"); mot.textContent = ok ? "✅ Trouvé" : "⏭️ Je passe"; Tel.son(ok ? "ok" : "ko"); Tel.vibrer(ok ? 60 : [30, 40, 30]); }, revenu() { etat(""); mot.textContent = "Penche !"; } });
  Tel.$("#fin").onclick = () => { sortir(); accueil(); };
}

function jouer() {
  const suivant = piocher(cfg.theme);
  const res = []; let mot = suivant(), fini = false, attente = false;
  const s = scene(`<span class="fr-t" id="t">${cfg.duree}</span><span class="fr-s" id="sc">✅ 0</span><div class="fr-mot" id="mot">${Tel.esc(mot)}</div>${capteur ? "" : `<div class="fr-deux"><button class="b xl gris" id="pas">⏭️ Passer</button><button class="b xl ok" id="ok">✅ Trouvé</button></div>`}`);
  const elMot = Tel.$("#mot");
  const repondre = ok => {
    if (fini || attente) return; attente = true;
    res.push({ mot, ok }); Tel.son(ok ? "ok" : "ko"); Tel.vibrer(ok ? 60 : [30, 40, 30]);
    s.boite.classList.add(ok ? "ok" : "ko"); elMot.textContent = ok ? "✅ Trouvé !" : "⏭️ Passé";
    Tel.$("#sc").textContent = "✅ " + res.filter(r => r.ok).length;
  };
  const reprendre = () => { if (fini || !attente) return; attente = false; s.boite.classList.remove("ok", "ko"); s.redresser(); mot = suivant(); elMot.textContent = mot; };
  if (capteur) suivi = Incline.suivre({ repos, seuil: SENS[cfg.sens], inverse: cfg.inverse, penche: repondre, revenu: reprendre });
  else ["pas", "ok"].forEach(id => Tel.$("#" + id).onclick = () => { repondre(id === "ok"); setTimeout(reprendre, 450); });
  Tel.chrono(cfg.duree, r => { const t = Tel.$("#t"); if (t) t.textContent = r; if (r <= 5 && r > 0) Tel.son("tic"); }, () => {
    fini = true; if (suivi) suivi.stop(); if (!attente) res.push({ mot, ok: null });
    Tel.son("buzz"); Tel.vibrer([300, 100, 300]); sortir();
    const n = res.filter(r => r.ok).length;
    Tel.ecran(`<div class="carte vive centre"><p>Temps écoulé !</p><div class="grand">${n} ✅</div><p>${n >= 10 ? "Incroyable 🔥" : n >= 6 ? "Bien joué 👏" : "La prochaine sera la bonne 💪"}</p></div>
      <ul class="liste-resultats">${res.map(r => `<li><span>${Tel.esc(r.mot)}</span><span>${r.ok ? "✅" : r.ok === null ? "⌛" : "⏭️"}</span></li>`).join("")}</ul>
      <div class="ligne"><button class="b gris" id="reg">⚙️ Réglages</button><button class="b" id="encore">🔁 Joueur suivant</button></div>`);
    Tel.$("#reg").onclick = accueil;
    Tel.$("#encore").onclick = () => preparer(jouer);
  });
}
accueil();
