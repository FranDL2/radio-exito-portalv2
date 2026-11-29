/* theme.js — selector de tema: oscuro / claro / según el sistema.
   El script anti-parpadeo vive en el <head> de base.njk; acá sólo se gestionan
   los botones ([data-theme-toggle]: header y menú) y se mantiene todo sincronizado.
   Por defecto el sitio abre en oscuro; quien ya eligió un tema conserva su elección. */
(function () {
  "use strict";
  var KEY = "radioexito-theme";
  var ORDER = ["dark", "light", "system"];
  var NAMES = { dark: "Oscuro", light: "Claro", system: "Automático" };
  var SVG = {
    dark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/></svg>',
    light: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    system: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>'
  };
  var LABELS = {
    dark: "Tema oscuro. Tocar para cambiar a claro.",
    light: "Tema claro. Tocar para cambiar a automático (según el dispositivo).",
    system: "Tema automático. Tocar para cambiar a oscuro."
  };

  function getMode() {
    try { return localStorage.getItem(KEY) || "dark"; } catch (e) { return "dark"; }
  }
  function systemLight() {
    return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches);
  }
  function apply(mode) {
    var effective = mode === "system" ? (systemLight() ? "light" : "dark") : mode;
    document.documentElement.setAttribute("data-theme", effective);
    document.documentElement.setAttribute("data-theme-mode", mode);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", effective === "light" ? "#f5f4f1" : "#0d0d0e");
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      var icon = btn.querySelector(".theme-toggle-icon");
      var text = btn.querySelector(".theme-toggle-text");
      if (icon) icon.innerHTML = SVG[mode];
      if (text) text.textContent = "Tema: " + NAMES[mode];
      btn.setAttribute("aria-label", LABELS[mode]);
      btn.setAttribute("title", LABELS[mode]);
    });
  }
  function cycle() {
    var next = ORDER[(ORDER.indexOf(getMode()) + 1) % ORDER.length];
    try { localStorage.setItem(KEY, next); } catch (e) { /* no persiste */ }
    apply(next);
  }

  window.RE.register("theme", {
    init: function () {
      apply(getMode());
      document.addEventListener("click", function (e) {
        if (e.target.closest("[data-theme-toggle]")) cycle();
      });
      if (window.matchMedia) {
        var mq = window.matchMedia("(prefers-color-scheme: light)");
        var onChange = function () { if (getMode() === "system") apply("system"); };
        if (mq.addEventListener) mq.addEventListener("change", onChange);
        else if (mq.addListener) mq.addListener(onChange);
      }
    }
  });
})();
