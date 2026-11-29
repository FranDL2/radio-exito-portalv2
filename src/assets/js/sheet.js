/* sheet.js — hoja modal para compartir (share-sheet). Reutiliza los botones [data-share]
   que ya manejan content.js (WhatsApp, Facebook, X, copiar enlace y compartir nativo). */
(function () {
  "use strict";
  var RE = window.RE, html = document.documentElement, onKey = null;

  RE.register("sheet", {
    page: function () {
      if (onKey) { document.removeEventListener("keydown", onKey); onKey = null; }
      html.classList.remove("sheet-open"); // si se llegó acá con la hoja abierta (botón Atrás), se libera el scroll
      var btn = document.querySelector(".share-open"), sheet = document.getElementById("share-sheet");
      if (!btn || !sheet) return;
      var last = null;

      function open() {
        last = document.activeElement;
        sheet.hidden = false; html.classList.add("sheet-open");
        requestAnimationFrame(function () { requestAnimationFrame(function () { sheet.classList.add("is-open"); }); });
        var first = sheet.querySelector(".share-btn:not([hidden])") || sheet.querySelector(".sheet-x");
        if (first) first.focus({ preventScroll: true });
      }
      function close() {
        sheet.classList.remove("is-open"); html.classList.remove("sheet-open");
        setTimeout(function () { sheet.hidden = true; }, 320);
        if (last && last.focus) last.focus({ preventScroll: true });
      }
      btn.addEventListener("click", open);
      sheet.addEventListener("click", function (e) {
        if (e.target.closest("[data-sheet-close]")) { close(); return; }
        var s = e.target.closest("[data-share]");
        if (!s) return;
        // Se cierra tras compartir; con "copiar" se deja ver el aviso "¡Copiado!" un instante
        setTimeout(close, s.getAttribute("data-share") === "copy" ? 1300 : 250);
      });
      onKey = function (e) {
        if (sheet.hidden) return;
        if (e.key === "Escape") { e.preventDefault(); close(); return; }
        if (e.key !== "Tab") return;
        var f = Array.prototype.filter.call(sheet.querySelectorAll("button, a[href]"), function (n) { return n.offsetParent !== null; });
        if (!f.length) return;
        var a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      };
      document.addEventListener("keydown", onKey);
    }
  });
})();
