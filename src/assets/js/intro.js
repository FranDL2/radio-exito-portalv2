/* intro.js — pantalla de bienvenida con el logo, una vez por sesión (sessionStorage).
   Se puede saltar con un toque o una tecla. El marcado y el "failsafe" están en base.njk y style.css. */
(function () {
  "use strict";
  var RE = window.RE, html = document.documentElement;
  RE.register("intro", {
    init: function () {
      var el = document.getElementById("intro");
      if (!el) return;
      if (!html.classList.contains("intro-on")) { el.remove(); return; }
      try { sessionStorage.setItem("re-intro", "1"); } catch (e) { /* sin sessionStorage: se repite en cada carga */ }
      var timer, finished = false;
      function done() {
        if (finished) return;
        finished = true; clearTimeout(timer);
        el.classList.add("is-leaving");
        setTimeout(function () { el.remove(); html.classList.remove("intro-on"); }, 850);
      }
      requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add("is-playing"); }); });
      timer = setTimeout(done, 3400);
      el.addEventListener("pointerdown", done);
      document.addEventListener("keydown", done, { once: true });
    }
  });
})();
