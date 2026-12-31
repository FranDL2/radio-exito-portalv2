/* navigation.js — navegación parcial (el audio nunca se corta), marcado de la
   sección activa, indicador deslizante del menú principal y estado del header.
   Mejora progresiva: sin JavaScript cada enlace es una página completa. */
(function () {
  "use strict";
  var RE = window.RE;
  var main, header, nav, indicator;

  function shouldBypass(link, e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return true;
    if (link.target === "_blank" || link.hasAttribute("download") || link.hasAttribute("data-no-router")) return true;
    if (link.origin !== window.location.origin) return true;
    var path = link.pathname;
    if (/^\/admin(\/|$)/.test(path) || /\.(xml|json|webmanifest|pdf|zip|jpg|jpeg|png|webp|svg)$/i.test(path)) return true;
    if (link.hash && path === window.location.pathname && link.search === window.location.search) return true;
    return false;
  }

  function onClick(e) {
    var link = e.target.closest("a[href]");
    if (!link || shouldBypass(link, e)) return;
    e.preventDefault();
    navigate(link.href, true);
  }

  function navigate(url, push) {
    if (RE.menu) RE.menu.close(true);
    if (RE.searchbox) RE.searchbox.close(true);
    fetch(url, { credentials: "same-origin" })
      .then(function (res) {
        var type = res.headers.get("content-type") || "";
        if (!res.ok || type.indexOf("text/html") === -1) throw new Error("no-html");
        return res.text();
      })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, "text/html");
        var next = doc.getElementById("main-content");
        if (!next) throw new Error("sin-main");
        main.innerHTML = next.innerHTML;
        if (typeof window.RE_hydrateShare === 'function') window.RE_hydrateShare();
        document.title = doc.title;
        syncHead(doc);
        markActive(url);
        if (push) history.pushState({ reUrl: url }, doc.title, url);
        window.scrollTo(0, 0);
        main.setAttribute("tabindex", "-1");
        main.focus({ preventScroll: true });
        // Entrada suave del contenido nuevo
        main.classList.remove("page-enter");
        void main.offsetWidth;
        main.classList.add("page-enter");
        RE.runPage();
      })
      .catch(function () { window.location.href = url; });
  }
  RE.navigate = navigate;

  function syncHead(doc) {
    [['meta[name="description"]', "content"], ['link[rel="canonical"]', "href"]].forEach(function (pair) {
      var a = doc.querySelector(pair[0]), b = document.querySelector(pair[0]);
      if (a && b) b.setAttribute(pair[1], a.getAttribute(pair[1]));
    });
  }

  // Sección "padre" de cada página (una noticia pertenece a Noticias, etc.)
  function groupOf(path) {
    if (path.indexOf("/noticias/") === 0 || path.indexOf("/seccion/") === 0) return "/noticias/";
    if (path.indexOf("/programacion/") === 0) return "/programacion.html";
    if (path === "/equipo.html") return "/nosotros.html";
    return null;
  }

  function markActive(url) {
    var path = new URL(url, window.location.origin).pathname;
    var group = groupOf(path);
    document.querySelectorAll(".main-nav a, .menu-links a").forEach(function (a) {
      var p = new URL(a.href, window.location.origin).pathname;
      if (p === path) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
      if (a.classList.contains("nav-link")) {
        if (group && p === group && p !== path) a.setAttribute("data-current", "group"); else a.removeAttribute("data-current");
      }
    });
    closeSub();
    placeIndicator();
  }

  /* Indicador deslizante: sigue al cursor/foco y vuelve a la sección activa */
  function currentLink() {
    return nav && (nav.querySelector('.nav-link[aria-current="page"]') || nav.querySelector(".nav-link[data-current]"));
  }
  function placeIndicator(target) {
    if (!nav || !indicator) return;
    var el = target || currentLink();
    if (!el) { nav.style.setProperty("--o", "0"); return; }
    var r = el.getBoundingClientRect(), n = nav.getBoundingClientRect();
    nav.style.setProperty("--x", Math.round(r.left - n.left) + "px");
    nav.style.setProperty("--w", Math.round(r.width) + "px");
    nav.style.setProperty("--o", "1");
  }

  /* Submenú de Noticias: se abre con el mouse/foco (CSS) y con el botón ▾ (teclado y táctil) */
  function closeSub() {
    document.querySelectorAll(".has-sub.is-open").forEach(function (h) {
      h.classList.remove("is-open");
      var b = h.querySelector(".nav-sub-toggle");
      if (b) b.setAttribute("aria-expanded", "false");
    });
  }

  RE.register("navigation", {
    init: function () {
      main = document.getElementById("main-content");
      header = document.querySelector("[data-header]");
      nav = document.querySelector("[data-nav]");
      indicator = nav && nav.querySelector(".nav-indicator");
      if (!main) return;
      history.replaceState({ reUrl: window.location.href }, document.title, window.location.href);
      document.addEventListener("click", onClick);
      window.addEventListener("popstate", function (e) {
        if (e.state && e.state.reUrl) navigate(e.state.reUrl, false);
      });

      if (nav) {
        nav.querySelectorAll(".nav-link").forEach(function (a) {
          a.addEventListener("pointerenter", function () { placeIndicator(a); });
          a.addEventListener("focus", function () { placeIndicator(a); });
          a.addEventListener("blur", function () { placeIndicator(); });
        });
        nav.addEventListener("pointerleave", function () { placeIndicator(); });
        nav.querySelectorAll(".nav-sub-toggle").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var host = btn.closest(".has-sub"), open = !host.classList.contains("is-open");
            closeSub();
            host.classList.toggle("is-open", open);
            btn.setAttribute("aria-expanded", String(open));
          });
        });
        document.addEventListener("pointerdown", function (e) { if (!e.target.closest(".has-sub")) closeSub(); });
        document.addEventListener("keydown", function (e) {
          if (e.key !== "Escape") return;
          var open = document.querySelector(".has-sub.is-open");
          if (open) { var b = open.querySelector(".nav-sub-toggle"); closeSub(); if (b) b.focus(); }
        });
        // Primera posición sin animar (evita que "viaje" desde 0 al cargar)
        if (indicator) {
          indicator.style.transition = "none";
          placeIndicator();
          void indicator.offsetWidth;
          indicator.style.transition = "";
        }
        window.addEventListener("resize", function () { placeIndicator(); });
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { placeIndicator(); });
      }

      // Header: borde sutil cuando la página se desplazó
      if (header) {
        var ticking = false;
        var onScroll = function () {
          if (ticking) return;
          ticking = true;
          requestAnimationFrame(function () {
            header.classList.toggle("is-scrolled", window.scrollY > 8);
            ticking = false;
          });
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
      }
    }
  });
})();
