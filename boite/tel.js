/* Repris d'AniGame (github.com/JK-ASFC/anigame) et adapté à LEONE. */
/* LEONE · Boîte à Jeux – boîte à outils des jeux sur téléphone */
const Tel = (() => {
  const $ = s => document.querySelector(s);
  const melanger = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
  const hasard = a => a[Math.floor(Math.random() * a.length)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* Pioche sans répétition. Avec une clé, les cartes déjà passées sont retenues sur ce téléphone :
     une carte ne revient que lorsque toute la liste est passée, même après avoir fermé le jeu. */
  function pioche(liste, cle) {
    if (!cle) { let pile = []; return () => { if (!pile.length) pile = melanger(liste); return pile.pop(); }; }
    const LS = "leone.boite.vus." + cle, id = c => { const s = JSON.stringify(c); let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
    let vus = new Set(), dernier = null; try { vus = new Set((localStorage.getItem(LS) || "").split(" ").filter(Boolean)); } catch (e) { }
    return () => {
      let l = liste.filter(c => !vus.has(id(c)));
      if (!l.length) { liste.forEach(c => vus.delete(id(c))); l = liste.length > 1 ? liste.filter(c => c !== dernier) : liste; }
      dernier = hasard(l); vus.add(id(dernier)); try { localStorage.setItem(LS, [...vus].join(" ")); } catch (e) { } return dernier;
    };
  }

  /* Sons générés (pas de fichiers à télécharger) */
  let ctx = null;
  function audio() { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } if (ctx && ctx.state === "suspended") ctx.resume(); return ctx; }
  function son(type = "bip") {
    const c = audio(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain(); o.connect(g); g.connect(c.destination);
    const t = c.currentTime;
    const prof = {
      bip: [880, .12, "sine", .2], tic: [1200, .04, "square", .08], ok: [660, .18, "triangle", .25], ko: [180, .35, "sawtooth", .2],
      buzz: [220, .45, "square", .25], victoire: [523, .5, "triangle", .25]
    }[type] || [880, .1, "sine", .2];
    o.type = prof[2]; o.frequency.setValueAtTime(prof[0], t);
    if (type === "ok") o.frequency.exponentialRampToValueAtTime(990, t + .15);
    if (type === "victoire") { o.frequency.setValueAtTime(523, t); o.frequency.setValueAtTime(659, t + .12); o.frequency.setValueAtTime(784, t + .24); }
    g.gain.setValueAtTime(prof[3], t); g.gain.exponentialRampToValueAtTime(.001, t + prof[1]);
    o.start(t); o.stop(t + prof[1] + .05);
  }
  function boum() {
    const c = audio(); if (!c) return;
    const n = c.sampleRate * 1.2, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.5);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    f.type = "lowpass"; f.frequency.value = 900; g.gain.value = .9;
    s.buffer = buf; s.connect(f); f.connect(g); g.connect(c.destination); s.start();
  }
  const vibrer = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } };

  /* Garder l'écran allumé pendant le jeu */
  let verrou = null;
  async function ecranAllume() { try { if ("wakeLock" in navigator) verrou = await navigator.wakeLock.request("screen"); } catch (e) { } }
  document.addEventListener("visibilitychange", () => { if (verrou && document.visibilityState === "visible") ecranAllume(); });

  /* Chrono : appelle tick(reste) chaque seconde puis fin() */
  function chrono(secondes, tick, fin) {
    let reste = secondes, actif = true;
    tick && tick(reste);
    const id = setInterval(() => { if (!actif) return; reste--; tick && tick(reste); if (reste <= 0) { clearInterval(id); fin && fin(); } }, 1000);
    return { stop() { actif = false; clearInterval(id); }, pause() { actif = false; }, reprendre() { actif = true; }, get reste() { return reste; } };
  }

  /* Compte à rebours 3-2-1 plein écran */
  function troisDeuxUn(zone, apres, texteFin = "GO !") {
    let n = 3;
    const aff = () => { zone.innerHTML = `<div class="decompte">${n > 0 ? n : texteFin}</div>`; son(n > 0 ? "tic" : "ok"); vibrer(n > 0 ? 30 : 120); };
    aff();
    const id = setInterval(() => { n--; aff(); if (n < 0) { clearInterval(id); apres(); } }, 800);
  }

  /* Écran : remplace le contenu de #jeu */
  function ecran(html) { const z = $("#jeu"); z.innerHTML = html; z.scrollTop = 0; return z; }

  /* Joueurs mémorisés entre les jeux (sur ce téléphone) */
  function joueursSauves() { try { return JSON.parse(localStorage.getItem("leone.boite.joueurs") || localStorage.getItem("leone.imp.names") || "[]"); } catch (e) { return []; } }
  function sauverJoueurs(l) { try { localStorage.setItem("leone.boite.joueurs", JSON.stringify(l)); } catch (e) { } }
  /* Petit éditeur de joueurs : renvoie le HTML + une fonction pour lire la liste */
  function editeurJoueurs(min = 2) {
    const l = joueursSauves();
    const html = `<label class="champ"><span>👥 Joueurs (un prénom par ligne)</span>
      <textarea id="joueurs" rows="5" placeholder="Léa&#10;Nathan&#10;Inès">${esc(l.join("\n"))}</textarea></label>`;
    const lire = () => {
      const j = document.getElementById("joueurs").value.split(/[\n,;]+/).map(s => s.trim()).filter(Boolean);
      sauverJoueurs(j);
      if (j.length < min) { alert(`Il faut au moins ${min} joueurs.`); return null; }
      return j;
    };
    return { html, lire };
  }

  /* Compteur +/- : compteur("nb", "Imposteurs", 1, 1, 5) puis lierCompteurs() */
  function compteur(id, label, val, min, max) {
    return `<div class="compteur"><span>${label}</span><div style="display:flex;align-items:center;gap:.4rem">
      <button type="button" data-cpt="${id}" data-d="-1" data-min="${min}" data-max="${max}">−</button><output id="${id}">${val}</output>
      <button type="button" data-cpt="${id}" data-d="1" data-min="${min}" data-max="${max}">+</button></div></div>`;
  }
  function lierCompteurs(change) {
    document.querySelectorAll("[data-cpt]").forEach(b => b.onclick = () => {
      const o = document.getElementById(b.dataset.cpt);
      o.textContent = Math.min(+b.dataset.max, Math.max(+b.dataset.min, +o.textContent + +b.dataset.d));
      change && change(b.dataset.cpt, +o.textContent);
    });
  }
  /* Puces à choix unique : puces("cats", ["a","b"], "a") puis lierPuces("cats", v => ...) */
  function puces(id, liste, actif) {
    return `<div class="puces" id="${id}">${liste.map(k => `<button type="button" class="puce" aria-pressed="${k === actif}" data-v="${esc(k)}">${esc(k)}</button>`).join("")}</div>`;
  }
  function lierPuces(id, change) {
    const z = document.getElementById(id);
    z.querySelectorAll(".puce").forEach(b => b.onclick = () => { z.querySelectorAll(".puce").forEach(x => x.setAttribute("aria-pressed", x === b)); change(b.dataset.v); });
  }

  return { compteur, lierCompteurs, puces, lierPuces, $, melanger, hasard, esc, pioche, son, boum, vibrer, ecranAllume, chrono, troisDeuxUn, ecran, editeurJoueurs };
})();
