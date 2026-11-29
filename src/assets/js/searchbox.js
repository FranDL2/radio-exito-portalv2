/* searchbox.js — buscador del header: el botón de la lupa se expande hacia la
   izquierda hasta convertirse en un campo de texto, con resultados en vivo
   (noticias, programas, secciones y páginas). Se cierra con Escape, con el botón
   ×, o tocando fuera. Atajo: "/" abre el buscador. Sin JavaScript, la lupa es un
   enlace a /buscar.html. */
(function () {
  "use strict";
  var RE = window.RE;
  var root, form, toggle, input, closeBtn, panel, statusEl, header, headerTop;
  var isOpen = false, floatTimer = null, debounce = null, seq = 0, active = -1;

  function measure() {
    var ht = headerTop.getBoundingClientRect();
    var tr = root.getBoundingClientRect();
    var padL = parseFloat(getComputedStyle(headerTop).paddingLeft) || 0;
    var avail = tr.right - ht.left - padL;
    var w = window.innerWidth < 720 ? avail : Math.min(440, avail);
    root.style.setProperty("--hs-w", Math.round(w) + "px");
  }

  function open() {
    if (isOpen) return;
    if (RE.menu) RE.menu.close(true);
    isOpen = true;
    clearTimeout(floatTimer);
    measure();
    root.classList.add("is-floating");
    void root.offsetWidth;                       // el botón ya está "flotando" en su sitio: ahora se expande
    root.classList.add("is-open");
    header.classList.add("is-searching");
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Buscar");
    input.tabIndex = 0; closeBtn.tabIndex = 0;
    input.focus({ preventScroll: true });        // dentro del gesto del usuario (abre el teclado en el celular)
  }

  function close(silent) {
    if (!isOpen) return;
    isOpen = false;
    hidePanel();
    root.classList.remove("is-open");
    header.classList.remove("is-searching");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Abrir buscador");
    input.tabIndex = -1; closeBtn.tabIndex = -1;
    input.value = "";
    floatTimer = setTimeout(function () { root.classList.remove("is-floating"); }, 460);
    if (!silent) toggle.focus({ preventScroll: true });
  }

  function hidePanel() {
    panel.hidden = true; panel.innerHTML = "";
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    active = -1;
  }

  function options() { return panel.querySelectorAll("[role='option'], .hs-all"); }

  function setActive(i) {
    var list = options();
    if (!list.length) return;
    active = (i + list.length) % list.length;
    Array.prototype.forEach.call(list, function (el, n) {
      el.classList.toggle("is-active", n === active);
      el.setAttribute("aria-selected", String(n === active));
    });
    input.setAttribute("aria-activedescendant", list[active].id);
    list[active].scrollIntoView({ block: "nearest" });
  }

  function render(q, out) {
    var results = out.results, tokens = out.tokens;
    active = -1;
    if (!results.length) {
      panel.innerHTML = '<p class="hs-empty" style="--k:0">No encontramos resultados para “' + RE.escapeHtml(q) + '”. Probá con otras palabras.</p>';
      statusEl.textContent = "Sin resultados";
    } else {
      var html = results.slice(0, 6).map(function (r, i) {
        return '<a class="hs-item" role="option" id="hs-opt-' + i + '" style="--k:' + i + '" href="' + RE.escapeHtml(r.url) + '" aria-selected="false">' +
          '<span class="hs-type">' + RE.escapeHtml(r.categoria) + '</span>' +
          '<span class="hs-title">' + RE.search.highlight(r.title, tokens) + '</span>' +
          '<span class="hs-meta">' + RE.escapeHtml(r.date ? r.fecha.replace(/ de (\d{4})$/, " $1") : r.fecha) + '</span></a>';
      }).join("");
      html += '<a class="hs-all" id="hs-opt-all" style="--k:' + Math.min(results.length, 6) + '" role="option" aria-selected="false" href="/buscar.html?q=' + encodeURIComponent(q) + '"><span>Ver todos los resultados (' + results.length + ')</span>' +
        '<svg class="arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>';
      panel.innerHTML = html;
      statusEl.textContent = results.length + (results.length === 1 ? " resultado" : " resultados");
    }
    panel.hidden = false;
    input.setAttribute("aria-expanded", "true");
  }

  function onInput() {
    clearTimeout(debounce);
    var q = input.value.trim();
    if (q.length < 2) { hidePanel(); statusEl.textContent = ""; return; }
    var mine = ++seq;
    debounce = setTimeout(function () {
      RE.search.query(q).then(function (out) {
        if (mine !== seq || !isOpen) return;
        render(q, out);
      }).catch(function () {
        if (mine !== seq) return;
        panel.innerHTML = '<p class="hs-empty">No pudimos buscar en este momento. Probá de nuevo más tarde.</p>';
        panel.hidden = false;
      });
    }, 90);
  }

  function submit() {
    var q = input.value.trim();
    var list = options();
    if (active >= 0 && list[active]) { RE.navigate(list[active].href, true); return; }
    if (q) RE.navigate("/buscar.html?q=" + encodeURIComponent(q), true);
  }

  RE.searchbox = { open: open, close: close };

  RE.register("searchbox", {
    init: function () {
      root = document.querySelector("[data-hsearch]");
      if (!root) return;
      form = root.querySelector("form");
      toggle = root.querySelector(".hsearch-toggle");
      input = root.querySelector(".hsearch-input");
      closeBtn = root.querySelector(".hsearch-close");
      panel = root.querySelector(".hsearch-results");
      statusEl = root.querySelector("[data-hsearch-status]");
      header = document.querySelector("[data-header]");
      headerTop = header.querySelector(".header-top");
      // El filtro "gooey" no se ve bien en Safari: allí los resultados salen igual, sin fusión
      var ua = navigator.userAgent.toLowerCase();
      if ((ua.indexOf("safari") > -1 && ua.indexOf("chrome") === -1 && ua.indexOf("android") === -1 && ua.indexOf("firefox") === -1) || ua.indexOf("crios") > -1) root.classList.add("no-goo");

      toggle.addEventListener("click", function () { if (!isOpen) open(); else submit(); });
      closeBtn.addEventListener("click", function () { close(); });
      form.addEventListener("submit", function (e) { e.preventDefault(); submit(); });
      input.addEventListener("input", onInput);
      input.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown") { e.preventDefault(); if (!panel.hidden) setActive(active + 1); }
        else if (e.key === "ArrowUp") { e.preventDefault(); if (!panel.hidden) setActive(active - 1); }
      });
      panel.addEventListener("click", function () { close(true); }); // el router se encarga de navegar

      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && isOpen) { e.preventDefault(); close(); return; }
        // "/" abre el buscador (si no se está escribiendo en otro campo)
        if (e.key === "/" && !isOpen && !e.metaKey && !e.ctrlKey && !e.altKey) {
          var t = e.target, tag = t && t.tagName;
          if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t && t.isContentEditable)) return;
          e.preventDefault(); open();
        }
      });
      document.addEventListener("pointerdown", function (e) {
        if (isOpen && !root.contains(e.target)) close(true);
      });
      var lastW = window.innerWidth;
      window.addEventListener("resize", function () {
        if (isOpen && window.innerWidth !== lastW) measure();   // el teclado del celular cambia el alto, no el ancho
        lastW = window.innerWidth;
      });
    }
  });
})();
