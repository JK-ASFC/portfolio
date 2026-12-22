/* Affichage : thème clair / sombre / auto et taille du texte, appliqués avant l'affichage (pas de flash). */
(function () {
  "use strict";
  var d = document.documentElement, get = function (k, def) { try { return localStorage.getItem(k) || def; } catch (e) { return def; } };
  function apply() {
    var th = get("leone.theme", "light"), tx = get("leone.text", "normal");
    d.setAttribute("data-theme", /^(light|dark|auto)$/.test(th) ? th : "light");
    d.setAttribute("data-text", /^(normal|lg|xl)$/.test(tx) ? tx : "normal");
    d.setAttribute("data-contrast", get("leone.contrast", "normal") === "high" ? "high" : "normal");
    d.setAttribute("data-motion", get("leone.motion", "normal") === "reduce" ? "reduce" : "normal");
    var dark = th === "dark" || (th === "auto" && window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", dark ? "#0d0b26" : "#14123a");
  }
  window.LEONE_THEME = {
    get: function () { return { theme: get("leone.theme", "light"), text: get("leone.text", "normal"), contrast: get("leone.contrast", "normal"), motion: get("leone.motion", "normal") }; },
    set: function (k, v) { try { localStorage.setItem("leone." + k, v); } catch (e) { /* ignore */ } apply(); }
  };
  apply();
  if (window.matchMedia) try { matchMedia("(prefers-color-scheme: dark)").addEventListener("change", apply); } catch (e) { /* ancien navigateur */ }
})();
