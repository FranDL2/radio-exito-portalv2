/* reveal.js — entrada progresiva de los elementos [data-reveal] al aparecer en
   pantalla. Sólo se ocultan si este script arrancó (clase reveal-ready). */
(function () {
  "use strict";
  var RE = window.RE;
  var io = null;

  RE.register("reveal", {
    init: function () { document.documentElement.classList.add("reveal-ready"); },
    page: function () {
      if (io) { io.disconnect(); io = null; }
      var els = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]:not(.is-in)"));
      if (!els.length) return;
      var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce || !("IntersectionObserver" in window)) {
        els.forEach(function (el) { el.classList.add("is-in"); });
        return;
      }
      io = new IntersectionObserver(function (entries) {
        var visible = entries.filter(function (en) { return en.isIntersecting; });
        visible.forEach(function (en, i) {
          en.target.style.setProperty("--rd", Math.min(i, 5) * 70 + "ms");
          en.target.classList.add("is-in");
          io.unobserve(en.target);
        });
      }, { threshold: 0.08, rootMargin: "0px 0px -4% 0px" });
      els.forEach(function (el) { io.observe(el); });
    }
  });
})();
