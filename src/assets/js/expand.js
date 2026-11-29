/* expand.js — botones [data-expand] que despliegan/pliegan un panel .expand
   (tarjetas de Nosotros, fichas de programas, secciones del menú).
   [data-expand-single] en un contenedor = una sola abierta a la vez. */
(function () {
  "use strict";
  var RE = window.RE;
  var root = document.documentElement;

  function panelOf(btn) { return document.getElementById(btn.getAttribute("aria-controls")); }

  function set(btn, open, opts) {
    var panel = panelOf(btn);
    if (!panel) return;
    opts = opts || {};
    btn.setAttribute("aria-expanded", String(open));
    panel.classList.toggle("is-open", open);
    if (open) panel.removeAttribute("inert"); else panel.setAttribute("inert", "");
    var card = btn.closest(".about-card, .program");
    if (card) card.classList.toggle("is-open", open);

    if (open) {
      var group = btn.closest("[data-expand-single]");
      if (group) {
        group.querySelectorAll("[data-expand][aria-expanded='true']").forEach(function (other) {
          if (other !== btn) set(other, false, { quiet: true });
        });
      }
      if (card && card.classList.contains("about-card") && !opts.quiet) reveal(card);
    }
  }

  // Si la tarjeta quedó parcialmente fuera de la vista (o tapada por el header), la acomoda
  function reveal(card) {
    window.setTimeout(function () {
      var top = card.getBoundingClientRect().top;
      if (top < 72 || top > window.innerHeight * 0.55) {
        window.scrollTo({ top: window.scrollY + top - 76, behavior: "smooth" });
      }
    }, 460);
  }

  function openFromHash() {
    var id = decodeURIComponent((window.location.hash || "").slice(1));
    if (!id) return;
    var card = document.getElementById(id);
    var btn = card && card.querySelector("[data-expand]");
    if (btn && card.classList.contains("about-card")) set(btn, true);
  }

  RE.expand = { set: set };

  function sweep() {
    document.querySelectorAll(".expand").forEach(function (p) {
      if (!p.classList.contains("is-open")) p.setAttribute("inert", "");
    });
  }

  RE.register("expand", {
    init: function () {
      root.classList.add("expand-ready");
      document.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-expand]");
        if (btn) set(btn, btn.getAttribute("aria-expanded") !== "true");
      });
      window.addEventListener("hashchange", openFromHash);
    },
    page: function () {
      sweep();
      openFromHash();
    }
  });
})();
