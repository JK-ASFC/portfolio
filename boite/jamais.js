/* LEONE · Boîte à Jeux : Je n'ai jamais, à un seul téléphone. Phrases : ../js/jamais-data.js */
(() => {
  const J = window.LEONE_JAMAIS; let l = "fr"; try { l = localStorage.getItem("leone.lang") || "fr"; } catch (e) { }
  const fr = l === "fr" || l.startsWith("gcf"), t = (a, b) => (fr ? a : b), nom = th => `${th.emoji} ${fr ? th.fr : th.en}`;
  document.documentElement.lang = fr ? "fr" : "en"; document.title = t("Je n'ai jamais · LEONE", "Never have I ever · LEONE");
  Tel.$("#titre").textContent = "🙋 " + t("Je n'ai jamais", "Never have I ever"); Tel.$("#ret").textContent = t("Boîte à Jeux", "Game box"); Tel.$("#dlgT").textContent = "🙋 " + t("Règles", "Rules"); Tel.$("#dlgOk").textContent = t("Compris !", "Got it!");
  const REGLES = t(["Quelqu'un lit la phrase à voix haute.", "Tous ceux qui l'ont DÉJÀ fait lèvent la main. Avec les 10 doigts : ils baissent un doigt.", "Raconte ton histoire si tu en as envie. Personne n'est obligé de répondre.", "Avec les doigts, la dernière personne à en avoir gagne."],
    ["Someone reads the sentence out loud.", "Everyone who HAS done it raises a hand. With the 10 fingers: they put one down.", "Tell your story if you feel like it. Nobody has to answer.", "With fingers, the last person with any left wins."]);
  Tel.$("#dlgR").innerHTML = REGLES.map(r => `<li>${Tel.esc(r)}</li>`).join("");
  let choix = new Set(["doux", "resid", "table"]), doigts = false, tirer, nb = 0, joueurs = [];
  const mains = n => "🖐️".repeat(Math.floor(n / 5)) + ["", "☝️", "✌️", "🤟", "🖖"][n % 5];

  function accueil() {
    const ed = Tel.editeurJoueurs(2);
    Tel.ecran(`<div class="carte vive"><h2>🙋 ${t("Je n'ai jamais…", "Never have I ever…")}</h2><p>${t("Une phrase s'affiche : ceux qui l'ont déjà fait se dénoncent !", "A sentence shows up: whoever has done it owns up!")}</p></div>
      <div class="champ"><span>🗂️ ${t("Thèmes", "Themes")}</span><div class="puces" id="th">${J.themes.map(x => `<button type="button" class="puce" data-th="${x.id}" aria-pressed="${choix.has(x.id)}">${nom(x)}</button>`).join("")}</div></div>
      <label class="puce" style="display:flex;gap:.6rem;align-items:center"><input type="checkbox" id="dg" ${doigts ? "checked" : ""}> 🖐️ ${t("Compter les 10 doigts", "Count the 10 fingers")}</label>
      <div id="ed" ${doigts ? "" : "hidden"}>${ed.html}</div>
      <button class="b xl" id="go">${t("C'est parti !", "Let's go!")}</button><button class="b gris" data-regles>📖 ${t("Règles", "Rules")}</button>`);
    document.querySelectorAll("[data-th]").forEach(b => b.onclick = () => { const k = b.dataset.th; if (choix.has(k)) { if (choix.size > 1) choix.delete(k); } else choix.add(k); b.setAttribute("aria-pressed", choix.has(k)); });
    Tel.$("#dg").onchange = e => { doigts = e.target.checked; Tel.$("#ed").hidden = !doigts; };
    Tel.$("#go").onclick = () => {
      if (doigts) { const j = ed.lire(); if (!j) return; joueurs = j.map(n => ({ n, d: 10 })); }
      tirer = Tel.pioche(J.themes.filter(x => choix.has(x.id)).flatMap(x => x.cards.map((_, i) => [x.id, i])), "jamais"); nb = 0; Tel.ecranAllume(); carte();
    };
  }
  function carte() {
    const [th, i] = tirer(); nb++; const fait = new Set(), x = J.themes.find(y => y.id === th), vifs = joueurs.filter(j => j.d > 0);
    Tel.ecran(`<p class="doux centre">${nom(x)} · ${t("carte", "card")} ${nb}</p><div class="pousse"><div class="carte vive centre" style="width:100%"><div class="moyen">${Tel.esc(J.say(th, i, fr))}</div></div></div>
      ${doigts ? `<p class="doux centre">${t("Touche ceux qui l'ont déjà fait :", "Tap whoever has done it:")}</p><div class="puces" id="js">${joueurs.map((j, k) => `<button type="button" class="puce" data-j="${k}" aria-pressed="false" ${j.d ? "" : "disabled"}>${Tel.esc(j.n)} ${j.d ? mains(j.d) : "💀"}</button>`).join("")}</div>` : ""}
      <button class="b xl" id="suiv">➡️ ${t("Carte suivante", "Next card")}</button><button class="b gris" id="fin">🏁 ${t("Terminer", "Finish")}</button>`);
    document.querySelectorAll("[data-j]").forEach(b => b.onclick = () => { const k = +b.dataset.j; if (fait.has(k)) fait.delete(k); else fait.add(k); b.setAttribute("aria-pressed", fait.has(k)); Tel.son("tic"); });
    const compter = () => fait.forEach(k => joueurs[k].d--);
    Tel.$("#suiv").onclick = () => { compter(); Tel.son("tic"); if (doigts && joueurs.filter(j => j.d > 0).length < Math.min(2, vifs.length)) return resultats(); carte(); };
    Tel.$("#fin").onclick = () => { if (!doigts) return accueil(); compter(); resultats(); };
  }
  function resultats() {
    Tel.son("victoire"); const tri = [...joueurs].sort((a, b) => b.d - a.d), haut = tri.filter(j => j.d === tri[0].d);
    Tel.ecran(`<div class="pousse"><div style="font-size:4rem">😇</div><div class="grand">${haut.map(j => Tel.esc(j.n)).join(" & ")}</div><p class="doux">${t("Le plus sage de la soirée", "The most innocent tonight")}</p></div>
      <ul class="liste-resultats">${tri.map(j => `<li><span>${Tel.esc(j.n)}</span><span>${j.d ? mains(j.d) + " " + j.d : "💀"}</span></li>`).join("")}</ul><button class="b xl" id="re">🔁 ${t("Rejouer", "Play again")}</button>`);
    Tel.$("#re").onclick = accueil;
  }
  accueil();
})();
