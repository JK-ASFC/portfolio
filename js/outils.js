/* LEONE — petits outils : 🎤 dictée (LEONE_VOICE) et 🔳 QR code de la page affichée (tout bouton [data-pageqr]). */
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

  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-pageqr]"); if (!b) return;
    const lang = document.documentElement.lang || "fr", fr = lang === "fr" || lang.startsWith("gcf"), url = location.href, esc = (s) => String(s).replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));
    let svg; try { svg = LEONE_QR.svg(url, { dark: "#14123a", light: "#fff", label: "QR" }); } catch (x) { return; }
    const h = [...document.querySelectorAll(".view:not([hidden]) h1")].find((x) => x.offsetParent), d = document.createElement("dialog"); d.className = "pq";
    d.innerHTML = `<h2>${esc(h ? h.textContent.trim() : "LEONE")}</h2>${svg}<p>${fr ? "Fais scanner ce code pour ouvrir cette page." : "Let someone scan this code to open this page."}</p><div class="btn-row"><button type="button" class="btn btn-primary" data-s>📤 ${fr ? "Partager le lien" : "Share the link"}</button><button type="button" class="btn" data-x>${fr ? "Fermer" : "Close"}</button></div>`;
    document.body.appendChild(d); d.addEventListener("close", () => d.remove());
    d.onclick = async (e) => { if (e.target === d || e.target.closest("[data-x]")) return d.close(); const s = e.target.closest("[data-s]"); if (s) try { if (navigator.share) await navigator.share({ url }); else { await navigator.clipboard.writeText(url); s.textContent = fr ? "Copié ✓" : "Copied ✓"; } } catch (x) { /* annulé */ } };
    d.showModal();
  });
})();
