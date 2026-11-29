/* menu.js — panel de navegación desplegable. Se cierra con el botón, tocando
   fuera del panel, con Escape o al elegir un enlace. Mantiene el foco dentro
   mientras está abierto y lo devuelve al botón al cerrar. */
(function () {
  "use strict";
  var RE = window.RE;
  var toggle, panel, lastFocus;
  var root = document.documentElement;

  function isOpen() { return root.classList.contains("menu-open"); }

  function open() {
    if (isOpen() || !panel) return;
    if (RE.searchbox) RE.searchbox.close(true);
    lastFocus = document.activeElement;
    root.classList.add("menu-open");
    panel.removeAttribute("inert");
    toggle.setAttribute("aria-expanded", "true");
    // En pantallas altas se muestran las secciones de noticias ya desplegadas
    var secBtn = document.getElementById("menu-sections-btn");
    if (secBtn && RE.expand && window.innerHeight >= 780 && window.innerWidth >= 720) RE.expand.set(secBtn, true);
    window.setTimeout(function () {
      var first = panel.querySelector(".menu-close");
      if (first && isOpen()) first.focus({ preventScroll: true });
    }, 60);
  }

  function close(silent) {
    if (!isOpen()) return;
    root.classList.remove("menu-open");
    panel.setAttribute("inert", "");
    toggle.setAttribute("aria-expanded", "false");
    if (!silent && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function trap(e) {
    if (e.key !== "Tab" || !isOpen()) return;
    var items = panel.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])');
    items = Array.prototype.filter.call(items, function (el) { return el.offsetParent !== null && !el.closest("[inert]"); });
    if (!items.length) return;
    var first = items[0], last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
  }

  RE.menu = { open: open, close: close, isOpen: isOpen };

  RE.register("menu", {
    init: function () {
      toggle = document.getElementById("menu-toggle");
      panel = document.getElementById("site-menu");
      if (!toggle || !panel) return;
      toggle.addEventListener("click", function () { if (isOpen()) close(); else open(); });
      document.addEventListener("click", function (e) {
        if (!isOpen()) return;
        if (e.target.closest("[data-menu-close]")) { close(); return; }
        // Elegir un enlace/acción dentro del panel lo cierra (el router navega por su cuenta)
        if (e.target.closest("#site-menu a[href], #site-menu [data-play-stream]")) close(true);
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && isOpen()) { e.preventDefault(); close(); }
        trap(e);
      });
      window.matchMedia("(min-width: 720px)").addEventListener("change", function () {
        // Cambio de modo (panel superior <-> lateral): no dejar estados a medias
        if (isOpen()) close(true);
      });
    }
  });
})();
