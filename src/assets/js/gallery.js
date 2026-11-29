/* gallery.js — carrusel horizontal y lightbox para las fotos de "Nuestro recorrido".
   Las fotos se cargan desde src/_data/galeria.json (o desde /admin). */
(function () {
  "use strict";
  var RE = window.RE;
  var lb = null, items = [], index = 0, lastFocus = null, reduce = false;

  function build() {
    lb = document.createElement("div");
    lb.className = "lightbox";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "Galería de fotos ampliada");
    lb.innerHTML =
      '<div class="lb-backdrop" data-lb-close></div>' +
      '<figure class="lb-stage"><img class="lb-img" alt="">' +
      '<figcaption class="lb-cap"><strong class="lb-title"></strong><span class="lb-date"></span><p class="lb-desc"></p></figcaption></figure>' +
      '<div class="lb-count" aria-live="polite"></div>' +
      '<button class="lb-btn lb-close" type="button" aria-label="Cerrar"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '<button class="lb-btn lb-prev" type="button" aria-label="Foto anterior"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>' +
      '<button class="lb-btn lb-next" type="button" aria-label="Foto siguiente"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>';
    document.body.appendChild(lb);

    lb.addEventListener("click", function (e) {
      if (e.target.closest("[data-lb-close], .lb-close")) close();
      else if (e.target.closest(".lb-prev")) go(-1);
      else if (e.target.closest(".lb-next")) go(1);
    });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("is-open")) return;
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "Tab") {
        var f = lb.querySelectorAll(".lb-btn:not([hidden])");
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    // Deslizar con el dedo
    var x0 = null;
    var stage = lb.querySelector(".lb-stage");
    stage.addEventListener("pointerdown", function (e) { x0 = e.clientX; });
    stage.addEventListener("pointerup", function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
    });
  }

  function show(i, dir, originRect) {
    index = (i + items.length) % items.length;
    var it = items[index];
    var img = lb.querySelector(".lb-img");
    img.classList.remove("is-flip");
    img.style.transform = "";
    img.onload = function () {
      img.onload = null;
      if (reduce) return;
      if (originRect) { flipFrom(img, originRect); }
      else if (dir && img.animate) {
        img.animate([{ opacity: 0, transform: "translateX(" + (dir * 28) + "px)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
      }
    };
    img.alt = it.alt;
    img.src = it.src;
    lb.querySelector(".lb-title").textContent = it.title;
    lb.querySelector(".lb-date").textContent = it.date;
    lb.querySelector(".lb-desc").textContent = it.desc;
    lb.querySelector(".lb-desc").hidden = !it.desc;
    lb.querySelector(".lb-count").textContent = items.length > 1 ? (index + 1) + " / " + items.length : "";
    lb.querySelector(".lb-prev").hidden = lb.querySelector(".lb-next").hidden = items.length < 2;
    [index - 1, index + 1].forEach(function (n) { var p = items[(n + items.length) % items.length]; if (p) new Image().src = p.src; });
  }

  // La foto "crece" desde la miniatura que se tocó
  function flipFrom(img, r0) {
    var r1 = img.getBoundingClientRect();
    if (!r1.width) return;
    var dx = (r0.left + r0.width / 2) - (r1.left + r1.width / 2);
    var dy = (r0.top + r0.height / 2) - (r1.top + r1.height / 2);
    var s = Math.min(r0.width / r1.width, r0.height / r1.height);
    img.style.transform = "translate(" + dx + "px," + dy + "px) scale(" + s + ")";
    void img.offsetWidth;
    img.classList.add("is-flip");
    img.style.transform = "none";
  }

  function go(d) { if (items.length > 1) show(index + d, d); }

  function open(list, i, origin) {
    if (!lb) build();
    reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    items = list; lastFocus = document.activeElement;
    lb.classList.add("is-open");
    document.documentElement.classList.add("lightbox-open");
    show(i, 0, origin ? origin.getBoundingClientRect() : null);
    lb.querySelector(".lb-close").focus({ preventScroll: true });
  }
  function close() {
    lb.classList.remove("is-open");
    document.documentElement.classList.remove("lightbox-open");
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function initGallery(g) {
    var track = g.querySelector(".gallery-track");
    var prev = g.querySelector("[data-gallery-prev]");
    var next = g.querySelector("[data-gallery-next]");
    var count = g.querySelector("[data-gallery-count]");
    var slides = Array.prototype.slice.call(track.querySelectorAll(".gallery-slide"));

    function step() { return slides[0] ? slides[0].getBoundingClientRect().width + 14 : 300; }
    function update() {
      var max = track.scrollWidth - track.clientWidth;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max - 2;
      var i = Math.min(slides.length - 1, Math.round(track.scrollLeft / step()));
      count.textContent = slides.length ? (i + 1) + " de " + slides.length : "";
    }
    prev.addEventListener("click", function () { track.scrollBy({ left: -step(), behavior: "smooth" }); });
    next.addEventListener("click", function () { track.scrollBy({ left: step(), behavior: "smooth" }); });
    track.addEventListener("scroll", function () { window.requestAnimationFrame(update); }, { passive: true });
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); next.click(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); prev.click(); }
    });
    if ("ResizeObserver" in window) new ResizeObserver(update).observe(track); // al desplegar la tarjeta cambia el tamaño
    update();

    var list = slides.map(function (s) {
      var b = s.querySelector(".gallery-open");
      return { src: b.getAttribute("data-lb-src"), alt: b.getAttribute("data-lb-alt") || "", title: b.getAttribute("data-lb-title") || "", date: b.getAttribute("data-lb-date") || "", desc: b.getAttribute("data-lb-desc") || "" };
    });
    slides.forEach(function (s, i) {
      var b = s.querySelector(".gallery-open");
      b.addEventListener("click", function () { open(list, i, b.querySelector("img")); });
    });
  }

  RE.register("gallery", {
    page: function () {
      if (lb) { lb.classList.remove("is-open"); document.documentElement.classList.remove("lightbox-open"); } // Atrás con el lightbox abierto
      document.querySelectorAll("[data-gallery]").forEach(initGallery);
    }
  });
})();
