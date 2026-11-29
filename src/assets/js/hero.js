/* hero.js — el dial de FM "sintoniza" una sola vez al cargar: la aguja viaja
   desde el extremo de la banda hasta la frecuencia de la emisora. */
(function () {
  "use strict";
  var RE = window.RE;
  var token = 0;

  function ease(t) { return 1 - Math.pow(1 - t, 4); }

  RE.register("dial", {
    page: function () {
      var my = ++token;
      document.querySelectorAll("[data-dial]").forEach(function (dial) {
        var target = parseFloat(dial.getAttribute("data-freq"));
        var out = dial.querySelector("[data-dial-readout]");
        if (isNaN(target) || !out) { dial.style.setProperty("--p", "1"); return; }
        var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduce) { dial.style.setProperty("--p", "1"); out.textContent = target.toFixed(1); return; }
        var DURATION = 1700, DELAY = 250, start = null;
        out.textContent = "88.0";
        function frame(ts) {
          if (my !== token || !dial.isConnected) return;
          if (start === null) start = ts;
          var t = Math.min(Math.max((ts - start - DELAY) / DURATION, 0), 1);
          var p = ease(t);
          dial.style.setProperty("--p", p.toFixed(4));
          out.textContent = (88 + (target - 88) * p).toFixed(1);
          if (t < 1) requestAnimationFrame(frame);
          else { dial.style.setProperty("--p", "1"); out.textContent = target.toFixed(1); }
        }
        requestAnimationFrame(frame);
      });
    }
  });
})();
