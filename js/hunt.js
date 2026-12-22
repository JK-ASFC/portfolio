/* LEONE — 🗺️ Chasse au trésor dans la résidence, avec des QR codes cachés.
   L'organisateur écrit les indices ; le site crée un code secret par étape et imprime les QR codes.
   Chaque indice est CHIFFRÉ avec le code de l'étape précédente (AES-GCM) : sans avoir scanné le QR,
   impossible de lire la suite, même en fouillant les données publiques (réglage « hunt »).
   La progression reste sur le téléphone du joueur. Lien : #/chasse (ou #/chasse/<code> depuis un QR). */
(function () {
  "use strict";
  const isFr = (c) => c.lang() === "fr" || String(c.lang()).startsWith("gcf");
  const LS_PROG = "leone.hunt.prog.v1", LS_CODES = "leone.hunt.codes.v1";
  const TX = {
    fr: {
      title: "Chasse au trésor", lead: "Trouve les QR codes cachés dans la résidence : chacun débloque l'indice suivant.",
      none: "Pas de chasse au trésor en cours. Reviens bientôt !", start: "🏁 Premier indice", step: "Étape {x} sur {n}",
      found: "🎉 QR code {x} trouvé !", next: "🔎 Indice suivant", wrong: "Ce QR code n'est pas le bon pour cette chasse… ou il faut d'abord trouver les précédents.",
      order: "Il te manque une étape avant celle-ci : reprends l'indice {x}.", finish: "🏆 Bravo, tu as terminé la chasse au trésor !",
      time: "Temps : {x}", prize: "🎁 Le trésor", reset: "Recommencer", scanHint: "Scanne les QR codes avec l'appareil photo de ton téléphone.",
      admT: "⚙️ Organisateurs : créer une chasse", admTitle: "Titre de la chasse", admClues: "Indices (un par ligne, dans l'ordre). L'indice 1 dit où trouver le QR 1, etc.",
      admPrize: "Message final / trésor (facultatif)", admCreate: "Créer et imprimer les QR codes", admPrint: "🖨️ Réimprimer les QR codes",
      admStop: "Arrêter la chasse", admDone: "Chasse créée ✓ Imprime les QR codes maintenant (ils ne sont gardés que sur cet appareil).",
      admNoCodes: "Les codes de cette chasse ne sont pas sur cet appareil : crée une nouvelle chasse pour réimprimer.", admNeed: "Il faut au moins 2 indices.",
      qrLabel: "QR {x} sur {n}", qrHint: "Chasse au trésor LEONE · scanne-moi !"
    },
    en: {
      title: "Treasure hunt", lead: "Find the QR codes hidden around the residence: each one unlocks the next clue.",
      none: "No treasure hunt right now. Check back soon!", start: "🏁 First clue", step: "Step {x} of {n}",
      found: "🎉 QR code {x} found!", next: "🔎 Next clue", wrong: "This QR code isn't right for this hunt… or you need to find the earlier ones first.",
      order: "You've skipped a step: go back to clue {x}.", finish: "🏆 Well done, you finished the treasure hunt!",
      time: "Time: {x}", prize: "🎁 The treasure", reset: "Start again", scanHint: "Scan the QR codes with your phone's camera.",
      admT: "⚙️ Organisers: create a hunt", admTitle: "Hunt title", admClues: "Clues (one per line, in order). Clue 1 says where to find QR 1, and so on.",
      admPrize: "Final message / treasure (optional)", admCreate: "Create and print the QR codes", admPrint: "🖨️ Print the QR codes again",
      admStop: "Stop the hunt", admDone: "Hunt created ✓ Print the QR codes now (they're only kept on this device).",
      admNoCodes: "This hunt's codes aren't on this device: create a new hunt to print again.", admNeed: "You need at least 2 clues.",
      qrLabel: "QR {x} of {n}", qrHint: "LEONE treasure hunt · scan me!"
    }
  };
  const T = (c) => TX[isFr(c) ? "fr" : "en"];
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } };
  const enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = (u8) => btoa(String.fromCharCode(...u8));
  const unb64 = (s) => Uint8Array.from(atob(s), (ch) => ch.charCodeAt(0));
  const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const sha = (s) => crypto.subtle.digest("SHA-256", enc.encode(s));
  const idOf = async (code) => hex(await sha("leone-hunt-id|" + code)).slice(0, 24);
  const keyOf = async (code) => crypto.subtle.importKey("raw", await sha("leone-hunt-key|" + code), "AES-GCM", false, ["encrypt", "decrypt"]);
  async function seal(code, text) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await keyOf(code), enc.encode(text)));
    const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return b64(out);
  }
  async function open(code, blob) {
    const all = unb64(blob);
    return dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(0, 12) }, await keyOf(code), all.slice(12)));
  }
  const newCode = () => hex(crypto.getRandomValues(new Uint8Array(9)).buffer);
  const fmtDur = (ms) => { const s = Math.round(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h} h ${m} min` : `${m} min ${s % 60} s`; };
  const siteUrl = () => location.href.split("#")[0].split("?")[0];

  /* Réglage public « hunt » : { id, title, n, first, ids: [id(code_i)], clues: [seal(code_i, indice i+1)], prize: seal(code_n, trésor) } */
  async function create(c, title, clues, prize) {
    const n = clues.length, codes = Array.from({ length: n }, newCode);
    const ids = await Promise.all(codes.map(idOf));
    const sealed = [];
    for (let i = 0; i < n - 1; i++) sealed.push(await seal(codes[i], clues[i + 1]));
    const hunt = { id: newCode().slice(0, 8), title: title.slice(0, 80), n, first: clues[0], ids, clues: sealed,
      prize: await seal(codes[n - 1], prize || "🏆"), createdAt: new Date().toISOString() };
    await Store.saveSetting("hunt", hunt);
    lsSet(LS_CODES, { id: hunt.id, codes });
    return hunt;
  }

  function printQr(c, hunt) {
    const t = T(c), saved = lsGet(LS_CODES, null);
    if (!saved || saved.id !== hunt.id) { c.toast(t.admNoCodes); return; }
    const w = window.open("", "_blank"); if (!w) return;
    const h = (s) => String(s).replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${h(hunt.title)}</title><style>
@page{size:A4;margin:10mm}body{font-family:system-ui,sans-serif;margin:0}.g{display:grid;grid-template-columns:1fr 1fr;gap:8mm}
.q{border:2px dashed #14123a;border-radius:4mm;padding:5mm;text-align:center;break-inside:avoid}.q svg{width:60mm;height:60mm}
.q b{display:block;font-size:16pt;margin-bottom:2mm}.q small{display:block;margin-top:2mm}</style></head><body><div class="g">
${saved.codes.map((code, i) => `<div class="q"><b>🗺️ ${h(t.qrLabel.replace("{x}", i + 1).replace("{n}", hunt.n))}</b>${LEONE_QR.svg(siteUrl() + "#/chasse/" + code, { dark: "#14123a", light: "#fff" })}<small>${h(TX.fr.qrHint)} · ${h(TX.en.qrHint)}</small></div>`).join("")}
</div></body></html>`);
    w.document.close(); setTimeout(() => { try { w.focus(); w.print(); } catch (x) { /* fermé */ } }, 500);
  }

  async function render(c, code) {
    const t = T(c), e = c.esc, root = c.$("#huntRoot");
    c.$("#huntTitle").textContent = t.title; c.$("#huntLead").textContent = t.lead;
    const [hunt, admin] = await Promise.all([Store.getSetting("hunt", null), Store.isAdmin().catch(() => false)]);
    let prog = lsGet(LS_PROG, null);
    if (!hunt || !hunt.ids) { root.innerHTML = `<div class="empty">${e(t.none)}</div>${admin ? adminHTML(c, null) : ""}`; return bind(c, null); }
    if (!prog || prog.id !== hunt.id) prog = { id: hunt.id, got: [], codes: {}, start: Date.now() };
    let flash = "";
    if (code && /^[0-9a-f]{18}$/.test(code)) {
      const i = hunt.ids.indexOf(await idOf(code));
      if (i < 0) flash = `<p class="notice">❓ ${e(t.wrong)}</p>`;
      else if (i > 0 && !prog.got.includes(i - 1)) flash = `<p class="notice">↩️ ${e(t.order.replace("{x}", prog.got.length + 1))}</p>`;
      else {
        if (!prog.got.includes(i)) { prog.got.push(i); prog.codes[i] = code; if (i === hunt.n - 1) prog.end = Date.now(); }
        flash = `<p class="notice">${e(t.found.replace("{x}", i + 1))}</p>`;
      }
      lsSet(LS_PROG, prog);
      history.replaceState(null, "", "#/chasse"); // le code ne reste pas dans l'adresse
    }
    const last = prog.got.length ? Math.max(...prog.got) : -1;
    let body;
    if (last === hunt.n - 1) {
      let prize = "🏆"; try { prize = await open(prog.codes[last], hunt.prize); } catch (er) { /* ignore */ }
      body = `<div class="panel hunt-end"><h2>${e(t.finish)}</h2><p class="vv-big">${e(t.time.replace("{x}", fmtDur((prog.end || Date.now()) - prog.start)))}</p>
        <h3>${e(t.prize)}</h3><p>${e(prize)}</p><button type="button" class="btn" data-hreset>${e(t.reset)}</button></div>`;
    } else {
      let clue = hunt.first;
      if (last >= 0) { try { clue = await open(prog.codes[last], hunt.clues[last]); } catch (er) { clue = "…"; } }
      body = `<div class="panel"><p class="card-meta">${e(t.step.replace("{x}", last + 2).replace("{n}", hunt.n))}</p>
        <div class="vv-prog"><span style="width:${Math.round(((last + 1) / hunt.n) * 100)}%"></span></div>
        <h2>${e(last >= 0 ? t.next : t.start)}</h2><p class="hunt-clue">${e(clue)}</p><p class="card-meta">📷 ${e(t.scanHint)}</p></div>`;
    }
    root.innerHTML = `<h2>🗺️ ${e(hunt.title)}</h2>${flash}${body}${admin ? adminHTML(c, hunt) : ""}`;
    bind(c, hunt);
  }

  function adminHTML(c, hunt) {
    const t = T(c), e = c.esc;
    return `<details class="panel vv-adm"><summary>${e(t.admT)}</summary>
      ${hunt ? `<div class="btn-row"><button type="button" class="btn" data-hprint>${e(t.admPrint)}</button><button type="button" class="btn btn-danger" data-hstop>${e(t.admStop)}</button></div><hr>` : ""}
      <div class="field"><label for="h_title">${e(t.admTitle)}</label><input id="h_title" maxlength="80"></div>
      <div class="field"><label for="h_clues">${e(t.admClues)}</label><textarea id="h_clues" rows="6"></textarea></div>
      <div class="field"><label for="h_prize">${e(t.admPrize)}</label><input id="h_prize" maxlength="300"></div>
      <button type="button" class="btn btn-primary" data-hcreate>${e(t.admCreate)}</button></details>`;
  }

  function bind(c, hunt) {
    const t = T(c), root = c.$("#huntRoot");
    root.onclick = async (e) => {
      if (e.target.closest("[data-hreset]")) { lsSet(LS_PROG, null); return render(c); }
      if (e.target.closest("[data-hprint]") && hunt) return printQr(c, hunt);
      if (e.target.closest("[data-hstop]") && confirm(t.admStop + " ?")) { await Store.saveSetting("hunt", null); return render(c); }
      if (e.target.closest("[data-hcreate]")) {
        const clues = c.$("#h_clues").value.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 30).map((x) => x.slice(0, 300));
        if (clues.length < 2) { c.toast(t.admNeed); return; }
        const title = c.$("#h_title").value.trim() || t.title, prize = c.$("#h_prize").value.trim();
        if (!c.sensitiveOk(title, prize, clues.join("\n"))) return;
        try { const h = await create(c, title, clues, prize); c.toast(t.admDone); lsSet(LS_PROG, null); await render(c); printQr(c, h); }
        catch (err) { c.toast(c.errMsg(err)); }
      }
    };
  }
  window.LEONE_HUNT = { render };
})();
