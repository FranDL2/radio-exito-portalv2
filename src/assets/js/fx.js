/* fx.js — efectos de movimiento: aura del cursor + luz sobre tarjetas, texto escalonado
   (stagger-text), palabra que gira (flip-fade-text), métricas con dígitos rodantes
   (stats-counter + animated-number) y vista previa que sigue al cursor (cursor-card).
   Curvas y tiempos tomados de los componentes de Vengeance UI. Todo respeta "reducir movimiento". */
(function () {
  "use strict";
  var RE = window.RE, html = document.documentElement;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  function reduced() { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
  var SPOT = ".card, .btn, .sponsor-card, .widget, .about-card, .program, .pillar, .local-strip, .stat, .faq-q, .testimonial";

  /* --- Aura + luz que sigue al cursor ----------------------------------------- */
  function initAura() {
    if (!fine || reduced()) return;
    var a = document.createElement("div");
    a.className = "aura"; a.setAttribute("aria-hidden", "true");
    document.body.appendChild(a);
    var tx = 0, ty = 0, x = 0, y = 0, on = false, raf = 0;
    function loop() {
      x += (tx - x) * 0.14; y += (ty - y) * 0.14;
      a.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(loop) : 0;
    }
    document.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      tx = e.clientX; ty = e.clientY;
      if (!on) { on = true; x = tx; y = ty; a.classList.add("on"); }
      if (!raf) raf = requestAnimationFrame(loop);
      var t = e.target.closest && e.target.closest(SPOT);
      if (t) { var r = t.getBoundingClientRect(); t.style.setProperty("--mx", (e.clientX - r.left) + "px"); t.style.setProperty("--my", (e.clientY - r.top) + "px"); }
    }, { passive: true });
    document.documentElement.addEventListener("mouseleave", function () { on = false; a.classList.remove("on"); });
  }

  /* --- Texto escalonado: palabras que suben desde una máscara ------------------ */
  var stIO = null;
  function initStagger() {
    if (stIO) { stIO.disconnect(); stIO = null; }
    var els = document.querySelectorAll("[data-stagger]:not(.st-ready)");
    els.forEach(function (el) {
      if (reduced()) { el.classList.add("st-ready", "is-in"); return; }
      var text = el.textContent.trim().replace(/\s+/g, " "), words = text.split(" ");
      el.textContent = "";
      var sr = document.createElement("span"); sr.className = "visually-hidden"; sr.textContent = text; el.appendChild(sr);
      var vis = document.createElement("span"); vis.setAttribute("aria-hidden", "true");
      words.forEach(function (w, i) {
        var o = document.createElement("span"); o.className = "st-w";
        var n = document.createElement("span"); n.className = "st-i"; n.style.setProperty("--i", i);
        n.textContent = w + (i < words.length - 1 ? "\u00a0" : "");
        o.appendChild(n); vis.appendChild(o);
      });
      el.appendChild(vis);
      // Si la intro está en pantalla, el texto del hero espera a que termine
      var sd = parseInt(el.getAttribute("data-sd") || "0", 10) + (html.classList.contains("intro-on") ? 3400 : 0);
      if (sd) el.style.setProperty("--sd", sd + "ms");
      el.classList.add("st-ready");
    });
    var pending = document.querySelectorAll("[data-stagger].st-ready:not(.is-in)");
    if (!pending.length) return;
    stIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); stIO.unobserve(en.target); } });
    }, { threshold: 0.3 });
    pending.forEach(function (el) { stIO.observe(el); });
  }

  /* --- Palabra que gira (flip-fade-text) / Eslogan fade-slide loop ---------------- */
  function initFlip() {
    document.querySelectorAll("[data-flip]").forEach(function (el) {
      if (el.__flip) return; el.__flip = true;
      var words = el.getAttribute("data-flip").split("|");
      if (reduced()) return;
      if (words.length >= 2) {
        /* Modo flip original: rota entre varias palabras */
        el.textContent = "";
        var spans = words.map(function (w, wi) {
          var s = document.createElement("span"); s.className = "flip-w"; s.setAttribute("aria-hidden", "true");
          w.split("").forEach(function (ch) { var l = document.createElement("span"); l.className = "flip-l"; l.textContent = ch; s.appendChild(l); });
          if (wi) s.style.visibility = "hidden";
          el.appendChild(s); return s;
        });
        var IN = [{ transform: "rotateX(90deg) translateY(20px)", opacity: 0, filter: "blur(8px)" }, { transform: "none", opacity: 1, filter: "blur(0px)" }];
        var OUT = [{ transform: "none", opacity: 1, filter: "blur(0px)" }, { transform: "rotateX(-90deg) translateY(-20px)", opacity: 0, filter: "blur(8px)" }];
        function run(w, kf, dur, step, ease) {
          return Promise.all(Array.prototype.map.call(w.children, function (l, i) {
            return l.animate(kf, { duration: dur, delay: i * step, easing: ease, fill: "both" }).finished;
          }));
        }
        var cur = 0;
        function tick() {
          if (!el.isConnected) return;
          if (document.hidden) { setTimeout(tick, 600); return; }
          var out = spans[cur], nx = (cur + 1) % spans.length;
          run(out, OUT, 400, 50, "ease-in").then(function () {
            out.style.visibility = "hidden";
            Array.prototype.forEach.call(out.children, function (l) { l.getAnimations().forEach(function (an) { an.cancel(); }); });
            spans[nx].style.visibility = "visible"; cur = nx;
            return run(spans[nx], IN, 600, 70, "cubic-bezier(0.2, 0.65, 0.3, 0.9)");
          }).then(function () { setTimeout(tick, 2500); });
        }
        setTimeout(tick, 2500);
      } else {
        /* Modo eslogan único: fade + slide sutil en bucle (sin rotar palabras) */
        var text = words[0];
        el.textContent = "";
        var s = document.createElement("span");
        s.className = "flip-w";
        s.setAttribute("aria-hidden", "true");
        s.textContent = text;
        el.appendChild(s);
        function loop() {
          if (!el.isConnected) return;
          if (document.hidden) { setTimeout(loop, 600); return; }
          s.animate([
            { opacity: 1, transform: "translateY(0)", filter: "blur(0)" },
            { opacity: 0.35, transform: "translateY(-6px)", filter: "blur(4px)" },
            { opacity: 1, transform: "translateY(0)", filter: "blur(0)" }
          ], { duration: 3500, easing: "cubic-bezier(0.2, 0.65, 0.3, 0.9)", fill: "forwards" }).finished
            .then(function () { setTimeout(loop, 500); });
        }
        loop();
      }
    });
  }

  /* --- Métricas: los dígitos ruedan hasta el valor al entrar en pantalla ------------- */
  var statIO = null;
  function initStats() {
    if (statIO) { statIO.disconnect(); statIO = null; }
    var els = document.querySelectorAll("[data-stat]:not(.od-ready):not([data-stat-id='tiempo-aire'])");
    els.forEach(function (el) {
      var val = String(el.getAttribute("data-stat")), suf = el.getAttribute("data-suffix") || "";
      el.classList.add("od-ready"); el.textContent = "";
      var sr = document.createElement("span"); sr.className = "visually-hidden"; sr.textContent = val + suf; el.appendChild(sr);
      var wrap = document.createElement("span"); wrap.className = "od"; wrap.setAttribute("aria-hidden", "true");
      val.split("").forEach(function (ch) {
        if (!/\d/.test(ch)) { wrap.appendChild(document.createTextNode(ch)); return; }
        var col = document.createElement("span"); col.className = "od-col";
        var strip = document.createElement("span"); strip.className = "od-strip"; strip.style.setProperty("--d", ch); strip.setAttribute("data-final", ch);
        for (var d = 0; d < 10; d++) { var s = document.createElement("span"); s.textContent = d; strip.appendChild(s); }
        col.appendChild(strip); wrap.appendChild(col);
      });
      if (suf) { var sx = document.createElement("span"); sx.className = "stat-suffix"; sx.textContent = suf; wrap.appendChild(sx); }
      el.appendChild(wrap);
    });
    if (reduced() || !els.length) return;
    // Sin animar, el valor final ya está visible (nunca se muestra 0 si el efecto no corre).
    statIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        statIO.unobserve(en.target);
        en.target.querySelectorAll(".od-strip").forEach(function (st, i) {
          st.style.transition = "none"; st.style.setProperty("--d", "0"); void st.offsetWidth;
          st.style.transition = ""; st.style.setProperty("--t", (1.2 + i * 0.3) + "s");
          st.style.setProperty("--d", st.getAttribute("data-final"));
        });
      });
    }, { rootMargin: "0px 0px -100px 0px" });
    document.querySelectorAll("[data-stat].od-ready").forEach(function (el) { statIO.observe(el); });
  }

  /* --- Vista previa que sigue al cursor (cursor-card): resumen de la noticia ------------ */
  function initPreview() {
    if (!fine || reduced()) return;
    var box = null, cur = null, tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    function ensure() {
      if (box) return;
      box = document.createElement("div"); box.className = "cursor-preview"; box.setAttribute("aria-hidden", "true");
      box.innerHTML = '<div class="cp-in"></div>'; document.body.appendChild(box);
    }
    function loop() {
      x += (tx - x) * 0.2; y += (ty - y) * 0.2;   // resorte suave (stiffness 300 / damping 25 del original)
      box.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.4 ? requestAnimationFrame(loop) : 0;
    }
    function place(e) {
      var h = box.offsetHeight || 160;
      tx = Math.max(8, Math.min(e.clientX - 120, window.innerWidth - 248));
      ty = e.clientY + 20 + h > window.innerHeight - 8 ? e.clientY - h - 20 : e.clientY + 20;
      if (!raf) raf = requestAnimationFrame(loop);
    }
    document.addEventListener("pointerover", function (e) {
      var card = e.target.closest && e.target.closest(".card[data-preview]");
      if (!card || card === cur || e.pointerType === "touch") return;
      cur = card; ensure();
      var img = card.getAttribute("data-preview-img"), inner = box.firstChild;
      inner.innerHTML = "";
      if (img) { var im = document.createElement("img"); im.src = img; im.alt = ""; inner.appendChild(im); }
      var p = document.createElement("p"); p.textContent = card.getAttribute("data-preview"); inner.appendChild(p);
      place(e); x = tx; y = ty; box.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      box.classList.add("is-on");
    });
    document.addEventListener("pointermove", function (e) { if (cur) place(e); }, { passive: true });
    document.addEventListener("pointerout", function (e) {
      if (cur && !(e.relatedTarget && cur.contains(e.relatedTarget))) { cur = null; if (box) box.classList.remove("is-on"); }
    });
  }

  RE.register("fx", {
    init: function () { html.classList.add("fx-ready"); initAura(); initPreview(); },
    page: function () {
      initStagger(); initFlip(); initStats();
    }
  });
})();
