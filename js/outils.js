/* LEONE — petits outils : 🎤 dictée (LEONE_VOICE) et 🔳 QR codes.
   [data-pageqr] : la page affichée. [data-invite="#/salon/ABCD"] : une partie précise, en grand, pour que les amis la scannent
   (data-code : code écrit dessous ; data-name : nom du jeu). LEONE_INVITE.btn(c, lien, nom, code) donne le bouton. */
(function () {
  "use strict";
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  /** Écoute une phrase puis appelle onText(texte). btn montre l'état ; un 2e appui arrête. */
  function listen(btn, langTag, onText, onErr) {
    if (rec) { rec.stop(); return; }
    rec = new SR(); rec.lang = langTag; rec.interimResults = false; rec.maxAlternatives = 1;
    btn.classList.add("is-on"); btn.setAttribute("aria-pressed", "true");
    rec.onresult = (e) => { const x = e.results[0] && e.results[0][0]; if (x && x.transcript) onText(x.transcript.trim().replace(/[.?!]$/, "")); };
    rec.onerror = (e) => { if (onErr && e.error !== "aborted") onErr(e.error); };
    rec.onend = () => { rec = null; btn.classList.remove("is-on"); btn.setAttribute("aria-pressed", "false"); };
    try { rec.start(); } catch (x) { rec.onend(); }
  }
  window.LEONE_VOICE = { ok: Boolean(SR), listen };

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));
  const isFr = () => { const l = document.documentElement.lang || "fr"; return l === "fr" || l.startsWith("gcf"); };
  const full = (hash) => location.href.split("#")[0].split("?")[0] + hash;
  const svgOf = (url) => { try { return LEONE_QR.svg(url, { dark: "#14123a", light: "#fff", label: "QR" }); } catch (x) { return ""; } };
  function open(url, title, code, invite) {
    const fr = isFr(), svg = svgOf(url); if (!svg) return;
    const d = document.createElement("dialog"); d.className = `pq ${invite ? "pq-big" : ""}`;
    d.innerHTML = `<h2>${esc(title)}</h2>${svg}${code ? `<strong class="pq-code">${esc(code)}</strong>` : ""}<p>${invite ? (fr ? "Scanne avec l'appareil photo : tu arrives dans la partie, sans compte." : "Scan with your camera: you land in the game, no account needed.") : fr ? "Fais scanner ce code pour ouvrir cette page." : "Let someone scan this code to open this page."}</p><div class="btn-row"><button type="button" class="btn btn-primary" data-s>📤 ${fr ? "Partager le lien" : "Share the link"}</button><button type="button" class="btn" data-x>${fr ? "Fermer" : "Close"}</button></div>`;
    document.body.appendChild(d); d.addEventListener("close", () => d.remove());
    d.onclick = async (e) => { if (e.target === d || e.target.closest("[data-x]")) return d.close(); const s = e.target.closest("[data-s]"); if (s) try { if (navigator.share) await navigator.share({ url }); else { await navigator.clipboard.writeText(url); s.textContent = fr ? "Copié ✓" : "Copied ✓"; } } catch (x) { /* annulé */ } };
    d.showModal();
  }
  const attrs = (hash, name, code) => `data-invite="${esc(hash)}" data-name="${esc(name)}" data-code="${esc(code)}"`;
  window.LEONE_INVITE = {
    /** bouton « QR code » qui montre l'invitation en grand */
    btn: (hash, name, code) => `<button type="button" class="btn btn-sm" ${attrs(hash, name, code)}>🔳 QR code</button>`,
    /** le QR lui-même, à toucher pour l'agrandir */
    img: (hash, name, code) => { const svg = svgOf(full(hash)); return svg && `<button type="button" class="sl-qr" ${attrs(hash, name, code)} aria-label="${isFr() ? "Agrandir le QR code" : "Enlarge the QR code"}">${svg}<small>${isFr() ? "Toucher pour agrandir" : "Tap to enlarge"}</small></button>`; }
  };
  document.addEventListener("click", (ev) => {
    const g = ev.target.closest("[data-invite]"); if (g) return open(full(g.dataset.invite), g.dataset.name || "LEONE", g.dataset.code, true);
    if (!ev.target.closest("[data-pageqr]")) return;
    const h = [...document.querySelectorAll(".view:not([hidden]) h1")].find((x) => x.offsetParent);
    open(location.href, h ? h.textContent.trim() : "LEONE");
  });
})();
