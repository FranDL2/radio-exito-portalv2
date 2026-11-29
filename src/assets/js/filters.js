/* filters.js — filtro por categoría en /noticias/ sin recargar la página.
   Sin JavaScript, cada chip es un enlace a la página de esa sección. */
(function () {
  "use strict";
  var RE = window.RE;
  var current = null; // { apply, chips } de la página que se está viendo

  RE.register("filters", {
    init: function () {
      // Atrás/Adelante o cambio manual del #hash: se aplica el filtro sin recargar
      window.addEventListener("hashchange", function () {
        if (!current) return;
        var slug = decodeURIComponent((window.location.hash || "").slice(1)) || "todas";
        var exists = slug === "todas" || current.chips.some(function (c) { return c.getAttribute("data-filter") === slug; });
        if (exists) current.apply(slug, true);
      });
    },
    page: function () {
      current = null;
      var wrap = document.querySelector("[data-filters]");
      var grid = document.querySelector("[data-filter-grid]");
      if (!wrap || !grid) return;
      var chips = Array.prototype.slice.call(wrap.querySelectorAll("[data-filter]"));
      var empty = document.querySelector("[data-filter-empty]");
      var status = document.querySelector("[data-filter-status]");
      var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      function apply(slug, animate) {
        var shown = 0;
        Array.prototype.forEach.call(grid.querySelectorAll(".card"), function (card) {
          var match = slug === "todas" || card.getAttribute("data-cat") === slug;
          card.hidden = !match;
          if (match) {
            if (animate && !reduce && card.animate) {
              card.animate(
                [{ opacity: 0, transform: "translateY(12px) scale(0.985)" }, { opacity: 1, transform: "none" }],
                { duration: 440, delay: Math.min(shown, 8) * 35, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" }
              );
            }
            shown++;
          }
        });
        chips.forEach(function (c) {
          if (c.getAttribute("data-filter") === slug) c.setAttribute("aria-current", "true");
          else c.removeAttribute("aria-current");
        });
        if (empty) empty.hidden = shown !== 0;
        if (status) {
          var label = chips.filter(function (c) { return c.getAttribute("data-filter") === slug; })[0];
          var name = label ? label.firstChild.textContent.trim() : "";
          status.textContent = shown + (shown === 1 ? " noticia" : " noticias") + (slug === "todas" ? "" : " en " + name);
        }
      }

      chips.forEach(function (chip) {
        chip.addEventListener("click", function (e) {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
          e.preventDefault(); // evita que el router navegue a la sección
          var slug = chip.getAttribute("data-filter");
          apply(slug, true);
          try { history.replaceState(history.state, "", slug === "todas" ? window.location.pathname + window.location.search : "#" + slug); } catch (err) { /* ignorar */ }
        });
      });

      current = { apply: apply, chips: chips };
      var fromHash = decodeURIComponent((window.location.hash || "").slice(1));
      if (fromHash && chips.some(function (c) { return c.getAttribute("data-filter") === fromHash; })) apply(fromHash, false);
    }
  });
})();
