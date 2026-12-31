/* dynamic.js — aplica sobre el sitio estático lo que se edita en /admin (guardado en KV):
   noticias, sponsors, banner, programación, textos de Nosotros, streaming y reseñas.
   Si todavía no se editó nada (o la API no responde), el sitio queda tal como se generó. */
(function () {
  "use strict";
  var RE = window.RE, data = null, ready = null, streamDone = false;
  var esc = function (s) { return RE.escapeHtml(s == null ? "" : s); };
  var CATS = window.RE_CATS || [];
  function catName(slug) { var c = CATS.filter(function (x) { return x.slug === slug; })[0]; return c ? c.nombre : slug; }
  function initials(t) { var w = String(t || "").trim().split(/\s+/).filter(function (x) { return x.length > 2 || /^[A-ZÁÉÍÓÚÑ]/.test(x); }); return w.slice(0, 2).map(function (x) { return x.charAt(0); }).join("").toUpperCase(); }
  var PLACEHOLDER = '<span class="placeholder" aria-hidden="true"><svg viewBox="0 0 120 64" width="120" height="64"><rect x="10" y="22" width="12" height="22" rx="6"/><rect x="31" y="12" width="12" height="40" rx="6"/><rect x="52" y="2" width="12" height="60" rx="6" class="hi"/><rect x="73" y="14" width="12" height="36" rx="6"/><rect x="94" y="24" width="12" height="18" rx="6"/></svg></span>';
  var ARROW = '<svg class="arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var fmt = new Intl.DateTimeFormat("es-AR", { timeZone: "America/Argentina/Buenos_Aires", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

  /* --- Noticias ------------------------------------------------------------ */
  function cleanPreview(t) {
    if (!t) return "";
    var s = String(t).replace(/^copete\s*:?\s*/i, "").replace(/^noti[^\s]*\s*/i, "").trim();
    return s.length > 180 ? s.slice(0, 177) + "…" : s;
  }
  function shareLink(label, href) {
    return '<span class="m-share-link" role="link" tabindex="0" data-share="' + esc(href) + '" aria-label="Compartir en ' + label + '">' + label + '</span>';
  }
  function mobileExtras(n) {
    var url = new URL(n.url, location.origin).href, u = encodeURIComponent(url), t = encodeURIComponent(n.title);
    return (n.resumen ? '<p class="mobile-only-excerpt">' + esc(cleanPreview(n.resumen)) + '</p>' : "") +
      '<div class="mobile-only-share"><span>Compartir:</span>' +
      shareLink("Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + u) +
      shareLink("X", "https://twitter.com/intent/tweet?text=" + t + "&url=" + u) +
      shareLink("WhatsApp", "https://api.whatsapp.com/send?text=" + t + "%20" + u) +
      '</div>';
  }
  function onShare(e) {
    var el = e.target.closest && e.target.closest(".m-share-link");
    if (!el || (e.type === "keydown" && e.key !== "Enter")) return;
    e.preventDefault(); e.stopPropagation();
    window.open(el.getAttribute("data-share"), "_blank", "noopener,noreferrer");
  }
  window.addEventListener("click", onShare, true);
  window.addEventListener("keydown", onShare, true);
  function card(n, size, mobile) {
    var img = n.imagen ? '<img src="' + esc(n.imagen) + '" alt="' + esc(n.title) + '" width="640" height="400" loading="' + (size === "lead" ? "eager" : "lazy") + '" decoding="async">' : PLACEHOLDER;
    var preview = "";
    var previewImg = "";
    return '<a class="card' + (size ? " card-" + size : "") + '" href="' + esc(n.url) + '" data-cat="' + esc(n.categoria) + '"' + preview + previewImg + ' data-reveal>' +
      '<div class="card-media">' + img + '</div><div class="card-body"><span class="card-tag-row">' + (n.ultimaHora ? '<span class="tag-live"><span class="live-dot" aria-hidden="true"></span>Última hora</span>' : "") + '<span class="card-tag">' + esc(catName(n.categoria)) + '</span></span>' +
      '<h3>' + esc(n.title) + '</h3>' + (n.resumen ? '<p class="card-excerpt-grid">' + esc(cleanPreview(n.resumen)) + '</p>' : '') + '<time class="card-date smart-date" datetime="' + esc(n.fecha) + '">' + esc(fmt.format(new Date(n.fecha))) + '</time>' + (mobile ? mobileExtras(n) : "") + '</div></a>';

  }
  window.RE_CARD = card;
  window.RE_AFTER = after;
  function after() { RE.runModule("reveal"); if (RE.content) RE.content.smartDates(); }

  function news() {
    var list = data.news; if (!Array.isArray(list) || !list.length) return;

    // 1. Grilla asimétrica (#asymmetric-grid): Lead story (col 1) + 2 stacked stories (col 2)
    var asym = document.querySelector("#asymmetric-grid");
    if (asym) {
      var lead = list.filter(function (n) { return n.ultimaHora; })[0] || list[0];
      var rest = list.filter(function (n) { return n !== lead; });
      var stacked = rest.slice(0, 2);

      // Col 1: Lead story (tarjeta unificada sin hueco)
      var leadStory = asym.querySelector(".lead-story");
      if (leadStory) {
        var preview = "";
        var previewImg = "";
        var tagRow = '<span class="card-tag-row">';
        if (lead.ultimaHora) tagRow += '<span class="tag-live"><span class="live-dot" aria-hidden="true"></span>Última hora</span>';
        tagRow += '<span class="card-tag">' + esc(catName(lead.categoria)) + '</span></span>';
        var imgHtml = lead.imagen ? '<img src="' + esc(lead.imagen) + '" alt="' + esc(lead.title) + '" width="800" height="450" loading="eager" fetchpriority="high" decoding="async">' : PLACEHOLDER;
        leadStory.innerHTML = '<a class="card card-lead news-card-hover" href="' + esc(lead.url) + '" data-cat="' + esc(lead.categoria) + '"' + preview + previewImg + ' data-reveal>' +
          '<div class="lead-media">' + imgHtml + '</div>' +
          '<div class="lead-content">' +
            tagRow + '<h2>' + esc(lead.title) + '</h2>' + (lead.resumen ? '<p class="lead-excerpt">' + esc(String(lead.resumen).replace(/^copete\s*:?\s*/i, "").trim()) + '</p>' : '') + '<time class="smart-date" datetime="' + esc(lead.fecha) + '">' + esc(fmt.format(new Date(lead.fecha))) + '</time>' + mobileExtras(lead) +
          '</div>' +
          '</a>';
      }

      // Col 2: 2 stacked stories
      var stackedContainer = asym.querySelector(".stacked-stories");
      if (stackedContainer && stacked.length >= 1) {
        stackedContainer.innerHTML = stacked.map(function (n) {
          var img = n.imagen ? '<img src="' + esc(n.imagen) + '" alt="' + esc(n.title) + '" width="400" height="225" loading="lazy" decoding="async">' : PLACEHOLDER;
          var preview = "";
          var previewImg = "";
          return '<a class="card card-stacked" href="' + esc(n.url) + '" data-cat="' + esc(n.categoria) + '"' + preview + previewImg + ' data-reveal>' +
            '<div class="stacked-media">' + img + '</div>' +
            '<div class="stacked-content"><span class="card-tag-row"><span class="card-tag">' + esc(catName(n.categoria)) + '</span></span><h3>' + esc(n.title) + '</h3>' + '<time class="smart-date" datetime="' + esc(n.fecha) + '">' + esc(fmt.format(new Date(n.fecha))) + '</time>' + mobileExtras(n) + '</div>' +
            '</a>';
        }).join("");
      }
    }

    // 2. Featured news grid 3x4 = 12 cards (#featured-news-grid)
    var fg = document.querySelector("#featured-news-grid");
    if (fg) {
      var destList = list.filter(function (n) { return n.destacada; });
      var recent = list.filter(function (n) { return !n.destacada; });
      var combined = destList.concat(recent).slice(0, 24);
      if (combined.length) {
        fg.innerHTML = combined.map(function (n) { return card(n, "", true); }).join("");
      }
    }

    var dest = document.querySelector(".most-read-list");
    if (dest) dest.innerHTML = list.filter(function (n) { return n.destacada; }).slice(0, 5).map(function (n, i) { return '<li><span class="num">' + (i + 1) + '</span><a href="' + esc(n.url) + '">' + esc(n.title) + '</a></li>'; }).join("");
    var grid = document.querySelector("[data-filter-grid]"), chips = document.querySelector("[data-filters]");
    if (grid && chips) {
      grid.innerHTML = list.map(function (n) { return card(n); }).join("");
      chips.innerHTML = '<a class="chip" href="/noticias/" data-filter="todas" aria-current="true">Todas <span class="chip-count">' + list.length + '</span></a>' +
        (Array.isArray(data.categorias) && data.categorias.length ? data.categorias : CATS).map(function (c) { var slug = c.slug || c.id; var nombre = c.nombre || c.name || slug; var k = list.filter(function (n) { return n.categoria === slug; }).length; return '<a class="chip" href="/seccion/' + esc(slug) + '/" data-filter="' + esc(slug) + '">' + esc(nombre) + ' <span class="chip-count">' + k + '</span></a>'; }).join("");
      RE.runModule("filters");
    }
    var m = /^\/seccion\/([^/]+)\//.exec(location.pathname), sg = m && document.querySelector(".portal-main .news-grid");
    if (sg) {
var mine = list.filter(function (n) { return n.categoria === m[1] || (n.categoriasExtras || []).indexOf(m[1]) !== -1; });
      sg.innerHTML = typeof window.RE_CARD === "function" ? mine.map(function (n) { return window.RE_CARD(n); }).join("") : sg.innerHTML;
      var lead = document.querySelector(".section-head-inline .lead");
      if (lead) lead.textContent = mine.length ? mine.length + (mine.length === 1 ? " noticia" : " noticias") + " en esta sección, más recientes primero." : "Noticias de " + catName(m[1]) + ".";
    }
    after();
  }

  /* --- Nota creada o editada desde el panel (/noticia/?s=...) ------------------------ */
  function embedFrame(tipo, raw) {
  var u; try { u = new URL(raw); } catch (e) { return ""; }
  if (!/^https?:$/.test(u.protocol)) return "";
  var h = u.hostname.replace(/^(www|m)\./, ""), p = u.pathname, m, src = "", alto = 0, q;
  var YT = ["www", "youtube", "com"].join("."), TW = ["platform", "twitter", "com"].join("."), FB = ["www", "facebook", "com"].join("."), IG = ["www", "instagram", "com"].join("."), TT = ["www", "tiktok", "com"].join("."), SP = ["open", "spotify", "com"].join("."), SC = ["w", "soundcloud", "com"].join("."), GM = ["maps", "google", "com"].join(".");
  if (tipo === "youtube") { m = h === "youtu.be" ? /^\/([\w-]{11})/.exec(p) : h === "youtube.com" && (/^\/(?:shorts|live|embed)\/([\w-]{11})/.exec(p) || /^([\w-]{11})$/.exec(u.searchParams.get("v") || "")); if (m) src = "https://" + YT + "/embed/" + m[1]; }
  else if (tipo === "x") { m = /^(x|twitter)\.com$/.test(h) && /\/status\/(\d+)/.exec(p); if (m) { src = "https://" + TW + "/embed/Tweet.html?id=" + m[1]; alto = 600; } }
  else if (tipo === "facebook") { if (h === "facebook.com" || h === "fb.watch") { src = "https://" + FB + "/plugins/" + (h === "fb.watch" || /\/(videos|watch|reel)\b/.test(p) ? "video" : "post") + ".php?show_text=true&width=500&href=" + encodeURIComponent(u.href); alto = 600; } }
  else if (tipo === "instagram") { m = h === "instagram.com" && /\/(p|reel|tv)\/([\w-]+)/.exec(p); if (m) { src = "https://" + IG + "/" + m[1] + "/" + m[2] + "/embed"; alto = 640; } }
  else if (tipo === "tiktok") { m = h === "tiktok.com" && /\/video\/(\d+)/.exec(p); if (m) { src = "https://" + TT + "/embed/v2/" + m[1]; alto = 740; } }
  else if (tipo === "spotify") { m = h === SP && /\/(track|album|playlist|episode|show|artist)\/(\w+)/.exec(p); if (m) { src = "https://" + SP + "/embed/" + m[1] + "/" + m[2]; alto = /track|episode/.test(m[1]) ? 152 : 352; } }
  else if (tipo === "soundcloud") { if (h === "soundcloud.com") { src = "https://" + SC + "/player/?url=" + encodeURIComponent(u.href); alto = 166; } }
  else if (/^(maps\.)?google\.[a-z.]+$/.test(h)) {
    if (p.indexOf("/maps/embed") === 0) src = u.href;
    else {
      m = /!3d(-?[\d.]+)!4d(-?[\d.]+)/.exec(u.href); q = m && m[1] + "," + m[2];
      if (!q && (m = /\/maps\/(?:place|search)\/([^/@]+)/.exec(p))) try { q = decodeURIComponent(m[1].replace(/\+/g, " ")); } catch (e) {}
      q = q || u.searchParams.get("q") || u.searchParams.get("query") || ((m = /@(-?[\d.]+,-?[\d.]+)/.exec(p)) && m[1]);
      if (q) src = "https://" + GM + "/maps?output=embed&q=" + encodeURIComponent(q);
    }
    alto = 400;
  }
  if (!src) return "";
  return '<div class="embed embed-' + tipo + '"><iframe src="' + esc(src) + '" title="' + tipo + '"' + (alto ? ' height="' + alto + '"' : "") + ' loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>';
}
function embeds(html) {
  var T = "youtube|x|facebook|instagram|tiktok|spotify|soundcloud|maps", t = document.createElement("textarea");
  return String(html || "")
    .replace(new RegExp("<p[^>]*>(?:\\s|&nbsp;)*(\\[(" + T + ")\\][\\s\\S]*?\\[/\\2\\])(?:\\s|&nbsp;)*</p>", "gi"), "$1")
    .replace(new RegExp("\\[(" + T + ")\\]([\\s\\S]*?)\\[/\\1\\]", "gi"), function (all, tipo, inner) {
      t.innerHTML = inner.replace(/<[^>]*>/g, ""); var url = t.value.trim();
      return embedFrame(tipo.toLowerCase(), url) || (/^https?:\/\//i.test(url) ? '<p><a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">Ver contenido</a></p>' : all);
    });
}
function article() {
    var box = document.getElementById("dyn-article"); if (!box) return;
    var id = new URLSearchParams(location.search).get("s"), n = (data.news || []).filter(function (x) { return x.id === id; })[0];
    if (!n) { box.innerHTML = '<div class="container list-section"><p class="empty-state">No encontramos esta noticia. <a href="/noticias/">Ver todas las noticias</a>.</p></div>'; return; }
    var url = location.href.split("#")[0], msg = "Mirá esta noticia de " + RE.config.STATION_NAME + ":\n\n" + n.title + "\n\n" + url;
    document.title = n.title + " | " + RE.config.STATION_NAME;
    var related = (data.news || []).filter(function (x) { return x.id !== n.id; }).sort(function (a, b) { return (b.categoria === n.categoria) - (a.categoria === n.categoria); }).slice(0, 3);
    box.innerHTML = '<article data-article data-title="' + esc(n.title) + '"><div class="container article-header"><a class="back-link" href="/seccion/' + esc(n.categoria) + '/">' + esc(catName(n.categoria)) + '</a>' +
      (n.ultimaHora ? '<span class="card-tag-row"><span class="tag-live"><span class="live-dot" aria-hidden="true"></span>Última hora</span></span>' : "") +
      '<h1>' + esc(n.title) + '</h1>' + (n.resumen ? '<p class="article-lead">' + esc(n.resumen) + '</p>' : "") + '<p class="article-meta"><time datetime="' + esc(n.fecha) + '">' + esc(fmt.format(new Date(n.fecha))) + '</time></p>' +
      (n.imagen ? '<img class="article-cover" src="' + esc(n.imagen) + '" alt="' + esc(n.title) + '" width="1200" height="675">' : "") + '</div>' +
      '<div class="container article-body">' + embeds(n.html) +   // ya viene saneado por el servidor
      '<div class="share-card-box"><div class="share-card-head"><strong>¿Te sirvió esta noticia? Compartila</strong><span>Difundí la información de La Cruz y la región</span></div><div class="share-row">' +
      '<a class="share-btn sh-wa" target="_blank" rel="noopener noreferrer" data-no-router href="https://whatsapp.com' + encodeURIComponent(msg) + '"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 00-8.6 15L2 22l5.2-1.4A10 10 0 1012 2zm5.7 14.2c-.3.7-1.4 1.3-2 1.4-.5.1-1.2.2-3.8-.8-3.2-1.3-5.3-4.5-5.5-4.7-.2-.2-1.3-1.7-1.3-3.3s.8-2.3 1.1-2.6c.3-.3.6-.4.8-.4h.6c.2 0 .5 0 .7.5.3.7 1 2.3 1 2.5.1.2.1.4 0 .6-.1.2-.2.3-.4.5l-.5.6c-.2.2-.3.4-.1.7.2.3.9 1.5 2 2.4 1.4 1.2 2.5 1.6 2.9 1.8.3.1.5.1.7-.1.2-.2.8-.9 1-1.2.2-.3.4-.2.7-.1.3.1 1.9.9 2.2 1.1.3.1.5.2.6.3.1.2.1.9-.2 1.6z"/></svg><span>WhatsApp</span></a>' +
      '<a class="share-btn sh-ig" target="_blank" rel="noopener noreferrer" data-no-router href="https://instagram.com" data-copy-ig="1"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg><span>Instagram</span></a>' +
      '<a class="share-btn sh-fb" target="_blank" rel="noopener noreferrer" data-no-router href="https://facebook.com' + encodeURIComponent(url) + '"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M22 12a10 10 0 10-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0022 12z"/></svg><span>Facebook</span></a>' +
      '<a class="share-btn sh-x" target="_blank" rel="noopener noreferrer" data-no-router href="https://twitter.com' + encodeURIComponent(n.title) + '&url=' + encodeURIComponent(url) + '"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M18.9 2H22l-7.6 8.7L23.3 22H16.7l-5.2-6.8L5.5 22H2.4l8.1-9.3L1.1 2h6.8l4.7 6.2L18.9 2zm-1.2 18h1.7L7.4 4h-1.8l12.1 16z"/></svg></a>' +
      '<button class="share-btn sh-copy" type="button" data-copy-link="1"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 012-2h10"/></svg><span>Copiar enlace</span></button>' +
      '</div></div></div>' +
      (related.length ? '<div class="container related"><div class="section-bar"><h2>También te puede interesar</h2></div><div class="news-grid">' + related.map(function (x) { return card(x); }).join("") + '</div></div>' : "") + '</article>';
    after();
  }

  /* --- Banner, sponsors, programación, Nosotros, streaming, reseñas ---------------------- */
  function hero() {
    var h = data.hero, a = document.querySelector("[data-hero]"); if (!h || !a) return;
    if (h.url) a.setAttribute("href", h.url);
    var img = a.querySelector("img"); if (img && h.imagen) { img.src = h.imagen; img.alt = h.titulo || ""; }
  }
  function sponsors() {
    var list = data.sponsors; if (!Array.isArray(list)) return;
    list = list.filter(function (s) { return s.activo !== false && s.imagen; }).sort(function (a, b) { return (a.orden || 0) - (b.orden || 0); });
    var strip = document.querySelector(".sponsor-strip");
    if (!list.length) { if (strip) strip.remove(); return; }
    var items = "";
    for (var rep = 0; rep < 4; rep++) list.forEach(function (s) {
      var inner = '<img src="' + esc(s.imagen) + '" alt="' + (rep ? "" : esc(s.nombre)) + '" height="88" loading="lazy" decoding="async">';
      items += '<li class="marquee-item"' + (rep ? ' aria-hidden="true"' : "") + '>' + (s.url ? '<a class="sponsor-card" href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer sponsored" data-no-router data-sponsor="' + esc(s.nombre) + '"' + (rep ? ' tabindex="-1"' : "") + '>' + inner + '</a>' : '<span class="sponsor-card">' + inner + '</span>') + '</li>';
    });
    if (!strip) {
      var h = document.querySelector(".hero"); if (!h) return;
      h.insertAdjacentHTML("afterend", '<section class="sponsor-strip" aria-label="Auspiciantes y banners comerciales"><div class="container"><div class="strip-head"><span class="strip-title"><i aria-hidden="true"></i>Auspiciantes y banners comerciales</span><span class="strip-hint">Se detiene al apoyar el cursor</span></div></div><div class="marquee"><ul class="marquee-track"></ul></div></section>');
      strip = document.querySelector(".sponsor-strip");
    }
    strip.querySelector(".marquee").style.setProperty("--n", list.length);
    strip.querySelector(".marquee-track").innerHTML = items;
  }
  function schedule() {
    var p = data.programs; if (!Array.isArray(p)) return;
    window.RE_SCHEDULE = p.map(function (x) { return { nombre: x.nombre, conductor: x.conductor, horaInicio: x.horaInicio, horaFin: x.horaFin, dias: x.dias, url: "/programacion.html" }; });
    document.querySelectorAll(".schedule-list").forEach(function (ul, d) {
      var day = ul.getAttribute("data-day"), mine = p.filter(function (x) { return (x.dias || []).indexOf(day) !== -1; }).sort(function (a, b) { return a.horaInicio < b.horaInicio ? -1 : 1; });
      ul.innerHTML = !mine.length ? '<li class="empty-state">Todavía no hay programas cargados para ' + esc(day) + '.</li>' : mine.map(function (x, i) {
        var id = "prog-" + d + "-" + i;
        return '<li class="program" data-program="' + esc(x.nombre) + '"><button class="program-head" type="button" id="' + id + '-b" data-expand aria-expanded="false" aria-controls="' + id + '"><span class="program-time"><b>' + esc(x.horaInicio) + '</b><span>' + esc(x.horaFin) + '</span></span><span class="program-main"><span class="program-name">' + esc(x.nombre) + '</span>' + (x.conductor ? '<span class="program-host">' + esc(x.conductor) + '</span>' : "") + '</span><span class="tag-live program-badge" hidden>Al aire</span><span class="expand-icon" aria-hidden="true"></span></button>' +
          '<div class="expand" id="' + id + '" role="region" aria-labelledby="' + id + '-b"><div class="expand-inner"><div class="program-detail"><div class="program-thumb">' + (x.foto ? '<img src="' + esc(x.foto) + '" alt="' + esc(x.nombre) + '" width="320" height="320" loading="lazy">' : '<span class="monogram" aria-hidden="true">' + esc(initials(x.nombre)) + '</span>') + '</div><div class="program-info">' + (x.descripcion ? '<p>' + esc(x.descripcion) + '</p>' : "") + '<p class="program-meta">' + esc(x.horaInicio) + ' a ' + esc(x.horaFin) + ' · ' + esc((x.dias || []).join(", ")) + '</p><div class="program-actions"><button class="btn btn-primary btn-sm" type="button" data-play-stream>Escuchar en vivo</button></div></div></div></div></div></li>';
      }).join("");
    });
    RE.runModule("expand");
    if (RE.content) RE.content.live();
  }
  function weeklyCount() {
    var p = data.programs; if (!Array.isArray(p)) return;
    var week = ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"];
    var total = p.reduce(function (sum, x) {
      if (x.activo === false) return sum;
      var dias = (x.dias || []).map(function (d) { return String(d).normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase(); });
      return sum + week.filter(function (d) { return dias.indexOf(d) !== -1; }).length;
    }, 0);
    document.querySelectorAll(".stat").forEach(function (stat) {
      var label = stat.querySelector(".stat-label"), num = stat.querySelector(".stat-num");
      if (!label || !num || !/programas\s+semanales/i.test(label.textContent)) return;
      var clean = num.cloneNode(false); // nodo nuevo: una animación de conteo previa ya no lo pisa
      clean.removeAttribute("data-count");
      clean.textContent = total;
      num.replaceWith(clean);
    });
  }
  function nosotros() {
    var n = data.nosotros; if (!n) return;
    document.querySelectorAll("[data-nos]").forEach(function (el) { var v = n[el.getAttribute("data-nos")]; if (v) el.textContent = v; });
    /* Timeline Historia */
    var historiaBody = document.querySelector("#historia .about-body .timeline");
    if (historiaBody && Array.isArray(n.etapas) && n.etapas.length) {
      var tl = n.etapas.map(function (e) {
        return '<article class="tl-item" data-reveal><div class="tl-year">' + esc(e.anio) + '</div><div class="tl-card"><h3>' + esc(e.titulo) + '</h3><p>' + esc(e.descripcion) + '</p>' + (e.imagen ? '<figure class="tl-img"><img src="' + esc(e.imagen) + '" alt="' + esc(e.titulo) + '" width="800" height="450" loading="lazy"></figure>' : "") + '</div></article>';
      }).join("");
      historiaBody.innerHTML = tl;
    } else if (historiaBody && n.historiaVacia) {
      historiaBody.innerHTML = '<p class="empty-state">' + esc(n.historiaVacia) + '</p>';
    }
    /* Gallery Recorrido */
    var galleryTrack = document.querySelector("#recorrido .about-body .gallery-track");
    if (galleryTrack && Array.isArray(n.galeria) && n.galeria.length) {
      var gal = n.galeria.map(function (g) {
        return '<button class="gallery-open" type="button" data-lb-src="' + esc(g.imagen) + '" data-lb-alt="' + esc(g.titulo || "") + '" data-lb-title="' + esc(g.titulo || "") + '" data-lb-date="' + esc(g.fecha || "") + '" data-lb-desc="' + esc(g.descripcion || "") + '" aria-label="Ver imagen: ' + esc(g.titulo || "imagen") + '"><img src="' + esc(g.imagen) + '" alt="' + esc(g.titulo || "") + '" width="600" height="400" loading="lazy"></button>';
      }).join("");
      galleryTrack.innerHTML = gal;
      RE.runModule("gallery");
    } else if (galleryTrack && n.recorridoVacio) {
      galleryTrack.innerHTML = '<p class="empty-state">' + esc(n.recorridoVacio) + '</p>';
    }
    RE.runModule("reveal");
  }
  function stream() {
    if (streamDone || !data.stream) return; streamDone = true;
    var u = data.stream.url || "";
    RE.config.STREAM_URL = u; RE.config.MIXED_CONTENT_BLOCKED = location.protocol === "https:" && u.indexOf("http://") === 0;
    var st = document.getElementById("player-status-text");
    if (!u && st) { st.textContent = "Transmisión en preparación"; st.classList.remove("err"); }
  }
  function team() {
    var list = data.team; if (!Array.isArray(list)) return;
    var grid = document.querySelector(".grid-3.team-grid"); if (!grid) return;
    if (!list.length) { grid.innerHTML = '<p class="empty-state">Todavía no hay integrantes cargados.</p>'; return; }
    var html = list.map(function (t) {
      return '<div class="info-card team-card" data-reveal><div class="team-photo">' + (t.foto ? '<img src="' + esc(t.foto) + '" alt="' + esc(t.nombre) + '" loading="lazy" width="240" height="240">' : '<span class="placeholder" aria-hidden="true">' + esc(initials(t.nombre)) + '</span>') + '</div><div class="team-body"><h3>' + esc(t.nombre) + '</h3><p class="team-role">' + esc(t.rol) + '</p>' + (t.bio ? '<p class="team-bio">' + esc(t.bio) + '</p>' : "") + '</div></div>';
    }).join("");
    grid.innerHTML = html;
    RE.runModule("reveal");
  }
  function reviews() {
    var list = data.reviews, box = document.querySelector("[data-testi]"); if (!Array.isArray(list) || !box) return;
    if (!list.length && box.querySelector(".empty-state")) return;
    function op(t) { var s = Math.min(5, Math.max(1, t.estrellas | 0)); return '<figure class="testimonial"><div class="testimonial-head"><span class="avatar" aria-hidden="true">' + esc(initials(t.nombre)) + '</span><figcaption><strong>' + esc(t.nombre) + '</strong><span>' + esc(t.lugar) + '</span></figcaption></div><span class="stars"><span class="visually-hidden">' + s + ' de 5 estrellas</span><span aria-hidden="true">' + new Array(s + 1).join("★") + '</span></span><blockquote><p>' + esc(t.mensaje) + '</p></blockquote></figure>'; }
    if (!list.length) box.innerHTML = '<p class="empty-state">Todavía no hay mensajes publicados. ¡Sé el primero en dejar el tuyo!</p>';
    else if (list.length >= 6) box.innerHTML = '<div class="testi-cols">' + [0, 1, 2].map(function (c) { var one = list.filter(function (_, i) { return i % 3 === c; }).map(op).join(""); return '<div class="testi-col"><div>' + one + '</div><div aria-hidden="true">' + one + '</div></div>'; }).join("") + '</div>';
    else box.innerHTML = '<div class="testimonials">' + list.map(op).join("") + '</div>';
  }
  function reviewForm() {
    var f = document.querySelector("[data-review-form]"); if (!f || f.__b) return; f.__b = true;
    var st = f.querySelector("[data-review-status]"), btn = f.querySelector("[type=submit]");
    function say(t, s) { st.textContent = t; st.setAttribute("data-state", s); }
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var fd = new FormData(f), body = { nombre: fd.get("nombre"), lugar: fd.get("lugar"), estrellas: fd.get("estrellas"), mensaje: fd.get("mensaje"), web: fd.get("web") };
      if (!String(body.nombre).trim() || !String(body.lugar).trim()) return say("Completá tu nombre y tu barrio o localidad.", "error");
      if (!body.estrellas) return say("Elegí de 1 a 5 estrellas.", "error");
      if (String(body.mensaje).trim().length < 10) return say("Escribí un mensaje un poco más largo (mínimo 10 caracteres).", "error");
      btn.disabled = true; say("Enviando…", "info");
      fetch("/api/resenas", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || "Error"); }); })
        .then(function () { say("¡Gracias! Recibimos tu mensaje. Se publicará cuando lo revise el equipo de la radio.", "success"); f.reset(); })
        .catch(function (err) { say(err.message && err.message !== "Error" ? err.message : "No pudimos enviar tu mensaje. Probá de nuevo más tarde.", "error"); })
        .then(function () { btn.disabled = false; });
    });
  }

  function apply() { if (!data) return; if (Array.isArray(data.news)) data.news = data.news.filter(function (n) { return !(Date.parse(n.fechaPublicacion || n.fecha) > Date.now()); }); stream(); hero(); sponsors(); schedule(); weeklyCount(); nosotros(); team(); reviews(); news(); article(); }

  RE.register("dynamic", {
    init: function () {
      ready = fetch("/api/public", { credentials: "same-origin", cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) { data = j || {}; }).catch(function () { data = {}; });
    },
    page: function () { reviewForm(); if (ready) ready.then(apply); }
  });
})();





/* === SINCRONIZACIÓN DE CATEGORÍAS DINÁMICAS (MANTENIENDO TAPAS DE DIARIOS) === */
(function syncDynamicCategories() {
  function escCat(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function applyCats(cats, newsList) {
    if (!Array.isArray(cats) || !cats.length) return;
    var clean = cats.filter(function (c) { return c && c.slug && c.slug !== "tapas-de-diarios"; });
    if (!clean.length) return;
    window.RE_CATS = clean;

    document.querySelectorAll('a[href="/tapas-de-diarios.html"]').forEach(function (tapasLink) {
      var li = tapasLink.closest("li");
      var ul = li && li.parentElement;
      if (!ul || ul.dataset.catsSynced === "1") return;
      ul.dataset.catsSynced = "1";
      var isDesktop = !!tapasLink.querySelector(".lh");
      ul.innerHTML = clean.map(function (c) {
        var href = "/seccion/" + encodeURIComponent(c.slug) + "/";
        var active = location.pathname === href ? ' aria-current="page"' : "";
        var inner = isDesktop ? '<span class="lh">' + escCat(c.nombre) + '</span>' : escCat(c.nombre);
        return '<li><a href="' + href + '"' + active + '>' + inner + '</a></li>';
      }).join("") +
      '<li><a href="/tapas-de-diarios.html"' + (location.pathname === "/tapas-de-diarios.html" ? ' aria-current="page"' : "") + '>' +
        (isDesktop ? '<span class="lh">Tapas de diarios</span>' : 'Tapas de diarios') +
      '</a></li>';
    });

    document.querySelectorAll('footer a[href="/tapas-de-diarios.html"]').forEach(function (fTapas) {
      var box = fTapas.parentElement;
      if (!box || box.dataset.catsSynced === "1") return;
      box.dataset.catsSynced = "1";
      box.querySelectorAll('a[href^="/seccion/"]').forEach(function (a) { a.remove(); });
      clean.forEach(function (c) {
        var a = document.createElement("a");
        a.href = "/seccion/" + encodeURIComponent(c.slug) + "/";
        a.textContent = c.nombre;
        box.insertBefore(a, fTapas);
      });
    });

    var secGrid = document.getElementById("dyn-sec-grid");
    var secTitle = document.getElementById("dyn-sec-title");
    if (secGrid && secTitle) {
      var m = location.pathname.match(/^\/seccion\/([^\/]+)\/?$/);
      var slug = m ? decodeURIComponent(m[1]) : "";
      var found = clean.filter(function (c) { return c.slug === slug; })[0];
      secTitle.textContent = found ? found.nombre : (slug || "Sección");
      document.title = (found ? found.nombre : slug) + " — Radio Éxito 105.1";
      var items = (newsList || []).filter(function (n) {
        return n && (n.categoria === slug || (Array.isArray(n.categoriasExtras) && n.categoriasExtras.indexOf(slug) !== -1));
      });
      if (!items.length) {
        secGrid.innerHTML = '<p class="muted">Todavía no hay noticias publicadas en esta sección.</p>';
      } else {
        secGrid.innerHTML = items.map(function (n) {
          var href = n.url || ("/noticia/?id=" + encodeURIComponent(n.id));
          var img = n.imagen ? '<img src="' + escCat(n.imagen) + '" alt="" loading="lazy" style="width:100%;height:190px;object-fit:cover">' : '';
          return '<article class="news-card"><a href="' + escCat(href) + '">' + img +
            '<div class="news-card-body"><span class="card-tag">' + escCat(found ? found.nombre : slug) + '</span>' +
            '<h3>' + escCat(n.title || "") + '</h3></div></a></article>';
        }).join("");
      }
    }
  }

  function run() {
    fetch("/api/public", { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (d) {
        if (d && Array.isArray(d.categorias) && d.categorias.length) {
          applyCats(d.categorias, d.news || []);
        } else if (document.getElementById("dyn-sec-grid")) {
          applyCats(window.RE_CATS || [], (d && d.news) || []);
        }
      })
      .catch(function () {});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();

/* === LO MÁS LEÍDO DEL MES Y DEL AÑO === */
(function initMostReadCards() {
  function mrEsc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function articleHref(n) {
    return n.url || ("/noticia/?id=" + encodeURIComponent(n.id));
  }
  function renderCards(el, items) {
    if (!el || !items || !items.length) return;
    el.innerHTML = items.slice(0, 5).map(function (n, idx) {
      var imgSrc = n.imagen || n.image || n.foto || n.cover || "";
      var img = imgSrc
        ? '<img src="' + mrEsc(imgSrc) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">'
        : '<div class="mr-noimg"></div>';
      return '<a class="mr-row" href="' + mrEsc(articleHref(n)) + '">' +
        '<span class="mr-rank">' + (idx + 1) + '</span>' +
        '<div class="mr-pic">' + img + '</div>' +
        '<div class="mr-headline">' + mrEsc(n.title || n.titulo || "") + '</div>' +
      '</a>';
    }).join("");
    el.dataset.mrLoaded = "1";
  }
  function pickTop(news, counts) {
    var byId = {};
    news.forEach(function (n) { if (n && n.id) byId[String(n.id)] = n; });
    var ranked = Object.keys(counts || {})
      .filter(function (id) { return byId[id] && Number(counts[id]) > 0; })
      .sort(function (a, b) { return Number(counts[b]) - Number(counts[a]); })
      .map(function (id) { return byId[id]; });
    var used = new Set(ranked.map(function (n) { return String(n.id); }));
    // Si aún hay menos de 5 noticias con visitas reales, completar con noticias consolidadas (evitando poner top 1 una recién subida con 0 visitas)
    var fallbackPool = news.slice(1).concat(news.slice(0, 1));
    for (var i = 0; i < fallbackPool.length && ranked.length < 5; i++) {
      var item = fallbackPool[i];
      if (item && item.id && !used.has(String(item.id))) {
        used.add(String(item.id));
        ranked.push(item);
      }
    }
    return ranked.slice(0, 5);
  }
  function extractNewsArray(payload) {
    if (Array.isArray(payload)) return payload;
    if (!payload || typeof payload !== "object") return [];
    return payload.news || payload.items || payload.noticias || payload.data || [];
  }
  function getDomFallbackNews() {
    var out = [];
    document.querySelectorAll(".news-card a[href]").forEach(function (a, i) {
      var h3 = a.querySelector("h3");
      var img = a.querySelector("img");
      if (h3) out.push({ id: "dom-" + i, title: h3.textContent.trim(), url: a.getAttribute("href"), imagen: img ? img.getAttribute("src") : "" });
    });
    return out;
  }
  function readCache(k) {
    try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; }
  }
  function writeCache(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }

  var inflight = false;
  function loadMostRead(attempt) {
    var mEl = document.getElementById("mr-month-cards");
    var yEl = document.getElementById("mr-year-cards");
    if (!mEl && !yEl) return;

    // 1. Pintar al instante desde caché local si existe
    var cStats = readCache("re_cache_views") || {};
    var cNews = readCache("re_cache_news") || [];
    if (cNews.length) {
      renderCards(mEl, pickTop(cNews, cStats.monthCounts));
      renderCards(yEl, pickTop(cNews, cStats.yearCounts));
    }

    if (inflight) return;
    inflight = true;

    Promise.all([
      fetch("/api/views", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      fetch("/api/public", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      fetch("/seed.json").then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
    ]).then(function (res) {
      inflight = false;
      var stats = res[0] || cStats || {};
      if (res[0]) writeCache("re_cache_views", res[0]);

      var apiNews = extractNewsArray(res[1]);
      var seedNews = extractNewsArray(res[2]);
      var seen = new Set();
      var allNews = [];
      apiNews.concat(seedNews).forEach(function (n) {
        if (n && n.id && !seen.has(String(n.id))) {
          seen.add(String(n.id));
          allNews.push(n);
        }
      });
      if (allNews.length) writeCache("re_cache_news", allNews);
      else if (cNews.length) allNews = cNews;
      else allNews = getDomFallbackNews();

      var mCur = document.getElementById("mr-month-cards");
      var yCur = document.getElementById("mr-year-cards");
      if (allNews.length) {
        renderCards(mCur, pickTop(allNews, stats.monthCounts));
        renderCards(yCur, pickTop(allNews, stats.yearCounts));
      } else if ((attempt || 0) < 3) {
        setTimeout(function () { loadMostRead((attempt || 0) + 1); }, 1200);
      }
    }).catch(function () {
      inflight = false;
      if ((attempt || 0) < 3) setTimeout(function () { loadMostRead((attempt || 0) + 1); }, 1200);
    });
  }

  function trackViewAndBoot() {
    var params = new URLSearchParams(location.search);
    var curId = params.get("id");
    if (curId && /\/noticia\b/.test(location.pathname)) {
      var key = "viewed_" + curId;
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "1");
        fetch("/api/views", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: curId })
        }).catch(function () {});
      }
    }
    loadMostRead(0);

    // Respaldo para contadores "La radio en números" si quedaron en 0
    setTimeout(function () {
      document.querySelectorAll("[data-count],[data-target]").forEach(function (el) {
        var target = el.getAttribute("data-count") || el.getAttribute("data-target");
        if (target && /^0+$/.test(el.textContent.trim())) {
          el.textContent = target;
        }
      });
    }, 1500);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", trackViewAndBoot);
  else trackViewAndBoot();
  window.addEventListener("pageshow", function () { loadMostRead(0); });
  window.addEventListener("popstate", function () { setTimeout(function () { loadMostRead(0); }, 100); });

  // Observar cambios en el DOM (navegación SPA entre secciones) para disparar carga si aparecen cajas vacías
  if (typeof MutationObserver !== "undefined") {
    var obs = new MutationObserver(function () {
      var m = document.getElementById("mr-month-cards");
      var y = document.getElementById("mr-year-cards");
      if ((m && !m.children.length) || (y && !y.children.length)) {
        loadMostRead(0);
      }
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
  }
})();


/* === REHIDRATACIÓN DE SECCIÓN Y RADIO EN NÚMEROS EN NAVEGACIÓN SPA === */
(function rehydrateSectionAndStats() {
  function runStatsFallback() {
    var ta = document.querySelector(".stat-num.tiempo-aire");
    if (ta && !ta.textContent.trim()) {
      var start = new Date("2020-01-01T00:00:00-03:00");
      var years = Math.max(1, Math.floor((Date.now() - start.getTime()) / (365.25 * 86400000)));
      ta.textContent = "+" + years + (ta.getAttribute("data-suffix") || " años");
    }
    document.querySelectorAll(".stat-num[data-stat]").forEach(function (el) {
      var target = el.getAttribute("data-stat");
      var suf = el.getAttribute("data-suffix") || "";
      var cur = el.textContent.replace(/[^0-9]/g, "");
      if (target && (!cur || cur === "0") && target !== "0") {
        el.textContent = target + suf;
      }
    });
  }

  function ensureSectionCards() {
    var m = /^\/seccion\/([^\/]+)\/?$/.exec(location.pathname);
    var sg = m && document.querySelector(".portal-main .news-grid");
    if (!sg) return;
    var slug = decodeURIComponent(m[1]);

    function paint(list) {
      if (!Array.isArray(list) || !list.length) return;
      var mine = list.filter(function (n) {
        return n && (n.categoria === slug || (Array.isArray(n.categoriasExtras) && n.categoriasExtras.indexOf(slug) !== -1));
      });
      if (!mine.length) return;
      var curCards = sg.querySelectorAll(".card").length;
      if (curCards >= mine.length && sg.dataset.secHydrated === slug) return;
      if (typeof window.RE_CARD !== "function") return;
      sg.dataset.secHydrated = slug;
      var isMob = window.innerWidth <= 768;
      sg.innerHTML = mine.map(function (n) { return window.RE_CARD(n, null, isMob); }).join("");
      if (typeof window.RE_AFTER === "function") window.RE_AFTER();
      var lead = document.querySelector(".section-head-inline .lead");
      if (lead) lead.textContent = mine.length + (mine.length === 1 ? " noticia" : " noticias") + " en esta sección, más recientes primero.";
    }

    try {
      var cached = JSON.parse(localStorage.getItem("re_cache_news") || "null");
      if (Array.isArray(cached) && cached.length) paint(cached);
    } catch (e) {}

    fetch("/api/public", { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && Array.isArray(d.news) && d.news.length) {
          try { localStorage.setItem("re_cache_news", JSON.stringify(d.news)); } catch (e) {}
          paint(d.news);
        }
      })
      .catch(function () {});
  }

  function boot() {
    ensureSectionCards();
    setTimeout(runStatsFallback, 1400);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  window.addEventListener("pageshow", boot);
  window.addEventListener("popstate", function () { setTimeout(boot, 120); });
  if (typeof MutationObserver !== "undefined") {
    var obs = new MutationObserver(function () {
      if (document.querySelector(".portal-main .news-grid")) ensureSectionCards();
      if (document.querySelector(".stats")) setTimeout(runStatsFallback, 1400);
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
  }
})();


/* === GRILLA INTERACTIVA DE PUBLICIDADES EN /publicidad.html === */
(function syncPublicidadesGrid() {
  function escPub(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function paintPubs(list) {
    var band = document.getElementById("pub-ads-band");
    var grid = document.getElementById("pub-ads-grid");
    if (!band || !grid) return;
    var active = (Array.isArray(list) ? list : [])
      .filter(function (s) { return s && s.imagen && s.activo !== false; })
      .sort(function (a, b) { return (a.orden || 0) - (b.orden || 0); });
    if (!active.length) {
      band.hidden = true;
      return;
    }
    band.hidden = false;
    grid.innerHTML = active.map(function (s) {
      var img = '<img src="' + escPub(s.imagen) + '" alt="' + escPub(s.nombre || "Auspiciante") + '" loading="lazy" decoding="async">';
      if (s.url) {
        return '<a class="pub-ad-card" href="' + escPub(s.url) + '" target="_blank" rel="noopener noreferrer" aria-label="' + escPub(s.nombre || "Visitar auspiciante") + '">' + img + '</a>';
      }
      return '<div class="pub-ad-card" aria-label="' + escPub(s.nombre || "Auspiciante") + '">' + img + '</div>';
    }).join("");
  }
  function loadPubs() {
    if (!document.getElementById("pub-ads-grid")) return;
    try {
      var c = JSON.parse(localStorage.getItem("re_cache_publicidades") || "null");
      if (Array.isArray(c) && c.length) paintPubs(c);
    } catch (e) {}
    fetch("/api/public", { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && Array.isArray(d.publicidades)) {
          try { localStorage.setItem("re_cache_publicidades", JSON.stringify(d.publicidades)); } catch (e) {}
          paintPubs(d.publicidades);
        }
      })
      .catch(function () {});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", loadPubs);
  else loadPubs();
  window.addEventListener("pageshow", loadPubs);
  window.addEventListener("popstate", function () { setTimeout(loadPubs, 100); });
  if (typeof MutationObserver !== "undefined") {
    var pObs = new MutationObserver(function () {
      var g = document.getElementById("pub-ads-grid");
      if (g && !g.dataset.pubBound) {
        g.dataset.pubBound = "1";
        loadPubs();
      }
    });
    pObs.observe(document.documentElement, { childList: true, subtree: true });
  }
})();


/* === FORZAR INICIO ARRIBA DEL TODO AL ABRIR NOTICIAS O CAMBIAR DE SECCIÓN === */
(function forceScrollTopOnNav() {
  try {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  } catch (e) {}

  function goTop() {
    if (location.hash) return;
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }

  function scheduleTop() {
    goTop();
    setTimeout(goTop, 60);
    setTimeout(goTop, 180);
  }

  // Interceptar clics en cualquier enlace interno
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a) return;
    var href = a.getAttribute("href") || "";
    if (!href || href.charAt(0) === "#" || a.target === "_blank") return;
    try {
      var u = new URL(href, location.origin);
      if (u.origin === location.origin && u.pathname !== location.pathname) {
        scheduleTop();
      }
    } catch (err) {}
  }, true);

  // Interceptar cambios de ruta SPA (pushState)
  var origPush = history.pushState;
  if (typeof origPush === "function") {
    history.pushState = function () {
      var ret = origPush.apply(this, arguments);
      scheduleTop();
      return ret;
    };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", scheduleTop);
  else scheduleTop();
})();


/* === INTERCALAR PUBLICIDADES ENTRE NOTICIAS (INICIO Y /NOTICIAS/) === */
(function interleavePublicidades() {
  function escAd(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function buildAdCard(s) {
    var title = escAd(s.nombre || "Auspiciante local");
    var img = '<img src="' + escAd(s.imagen) + '" alt="' + title + '" loading="lazy" decoding="async">';
    var media = '<div class="pub-inline-media">' + img + '</div>';
    var rawWa = String(s.whatsapp || "").trim();
    var digits = rawWa.replace(/\D+/g, "");
    var waHref = "";
    if (digits) {
      var intl = digits.indexOf("54") === 0 ? digits : "549" + digits.replace(/^0+/, "");
      waHref = "https://wa.me" + intl + "?text=" + encodeURIComponent("Hola " + (s.nombre || "") + ", vi su publicidad en Radio Éxito 105.1 FM.");
    }
    var targetHref = waHref || s.url || "";
    var foot = rawWa
      ? '<div class="pub-inline-foot"><span>WhatsApp: ' + escAd(rawWa) + '</span><span class="pub-inline-cta">Consultar →</span></div>'
      : (s.url
        ? '<div class="pub-inline-foot"><span>Espacio comercial</span><span class="pub-inline-cta">Consultar →</span></div>'
        : '<div class="pub-inline-foot"><span>Auspiciante en La Cruz</span></div>');
    var body = '<div class="card-body pub-inline-body">' +
      '<div><span class="card-tag-row"><span class="card-tag">Publicidad</span></span>' +
      '<h3>' + title + '</h3>' +
      '<p class="card-excerpt-grid">Comercio y servicio adherido a Radio Éxito 105.1 FM.</p></div>' +
      foot + '</div>';
    if (targetHref) {
      return '<a class="card pub-inline-card" href="' + escAd(targetHref) + '" target="_blank" rel="noopener noreferrer" aria-label="' + title + '">' + media + body + '</a>';
    }
    return '<div class="card pub-inline-card">' + media + body + '</div>';
  }
  function injectIntoGrid(grid, ads) {
    if (!grid || !ads.length) return;
    var newsCards = Array.from(grid.children).filter(function (el) { return !el.classList.contains("pub-inline-card"); });
    if (!newsCards.length) return;
    grid.querySelectorAll(".pub-inline-card").forEach(function (el) { el.remove(); });
    var adIdx = 0;
    for (var i = 2; i < newsCards.length && adIdx < ads.length; i += 3) {
      newsCards[i].insertAdjacentHTML("afterend", buildAdCard(ads[adIdx++]));
    }
    if (adIdx === 0 && ads.length) {
      grid.insertAdjacentHTML("beforeend", buildAdCard(ads[0]));
    }
  }
  function runInterleave(list) {
    var active = (Array.isArray(list) ? list : [])
      .filter(function (s) { return s && s.imagen && s.activo !== false; })
      .sort(function (a, b) { return (a.orden || 0) - (b.orden || 0); });
    if (!active.length) return;
    window.RE_PUB_ADS = active;
    document.querySelectorAll("#featured-news-grid, .featured-news-grid-12, .destacadas-center .news-grid, [data-filter-grid]").forEach(function (g) {
      injectIntoGrid(g, active);
    });
  }
  function boot() {
    try {
      var c = JSON.parse(localStorage.getItem("re_cache_publicidades") || "null");
      if (Array.isArray(c) && c.length) runInterleave(c);
    } catch (e) {}
    fetch("/api/public", { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && Array.isArray(d.publicidades)) {
          try { localStorage.setItem("re_cache_publicidades", JSON.stringify(d.publicidades)); } catch (e) {}
          runInterleave(d.publicidades);
        }
      })
      .catch(function () {});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  window.addEventListener("pageshow", boot);
  window.addEventListener("popstate", function () { setTimeout(boot, 150); });
  if (typeof MutationObserver !== "undefined") {
    var iObs = new MutationObserver(function () {
      if (window.RE_PUB_ADS && window.RE_PUB_ADS.length) {
        document.querySelectorAll("#featured-news-grid, .featured-news-grid-12, .destacadas-center .news-grid, [data-filter-grid]").forEach(function (g) {
          if (g.children.length && !g.querySelector(".pub-inline-card")) {
            injectIntoGrid(g, window.RE_PUB_ADS);
          }
        });
      }
    });
    iObs.observe(document.documentElement, { childList: true, subtree: true });
  }
})();

/* === REPETIR SINTONÍA DIAL 105.1 MHz === */
document.addEventListener("click", function (e) {
  var btn = e.target && e.target.closest ? e.target.closest("[data-dial-replay]") : null;
  if (!btn) return;
  var dial = document.querySelector("[data-dial]");
  if (!dial) return;
  var readout = dial.querySelector("[data-dial-readout]");
  var targetFreq = parseFloat(dial.getAttribute("data-freq") || "105.1") || 105.1;
  dial.style.setProperty("--needle", "0");
  var start = performance.now();
  var dur = 1100;
  function step(now) {
    var t = Math.min(1, (now - start) / dur);
    var ease = 1 - Math.pow(1 - t, 3);
    var cur = 88 + (targetFreq - 88) * ease;
    dial.style.setProperty("--needle", ((cur - 88) / 20).toFixed(4));
    if (readout) readout.textContent = cur.toFixed(1);
    if (t < 1) requestAnimationFrame(step);
    else if (readout) readout.textContent = targetFreq.toFixed(1);
  }
  requestAnimationFrame(step);
});



/* === MARQUESINA EDITORIAL DE AUSPICIANTES (PERSISTENTE EN SPA + EDITABLE EN /ADMIN) === */
(function () {
  var DEF = [
    { nombre: "Yetapa Mates", rubro: "ARTESANÍA REGIONAL", desc: "Identidad litoraleña en cada mate", siglas: "YM", url: "/publicidad.html" },
    { nombre: "La Colorada", rubro: "CARNES & VINOS", desc: "Producción cruceña · Av. Juan Bra...", siglas: "LC", url: "/publicidad.html" },
    { nombre: "Tu marca aquí", rubro: "ESPACIO PUBLICITARIO", desc: "Consultá planes en Radio Éxito 105.1", siglas: "+", url: "/publicidad.html" }
  ];
  window.__RE_ESP_CACHE = window.__RE_ESP_CACHE || null;
  function escH(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function paint(list) {
    var band = document.getElementById("editorial-sponsors-band"), track = document.getElementById("esp-marquee-track");
    if (!band || !track) return;
    var items = Array.isArray(list) ? list.filter(function (x) { return x && x.activo !== false; }) : DEF;
    if (!items.length) { band.style.display = "none"; return; }
    band.style.display = "";
    var html = items.map(function (it) {
      var sg = escH(it.siglas || (it.nombre || "RE").slice(0, 2).toUpperCase());
      var av = it.imagen ? '<img src="' + escH(it.imagen) + '" alt="' + escH(it.nombre || "") + '">' : sg;
      var href = it.url ? escH(it.url) : "/publicidad.html";
      var tg = /^https?:\/\//i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : "";
      return '<a class="esp-card" href="' + href + '"' + tg + '><div class="esp-avatar">' + av + '</div><div class="esp-info"><div class="esp-name">' + escH(it.nombre || "") + '</div><div class="esp-rubro">' + escH(it.rubro || "") + '</div><div class="esp-desc">' + escH(it.desc || "") + '</div></div></a>';
    }).join("");
    if (track.getAttribute("data-rendered") !== String(items.length) || !track.innerHTML) {
      track.innerHTML = html + html;
      track.setAttribute("data-rendered", String(items.length));
    }
  }
  function boot() {
    paint(window.__RE_ESP_CACHE);
    if (!window.__RE_ESP_FETCHING) {
      window.__RE_ESP_FETCHING = true;
      fetch("/api/public").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (d && Array.isArray(d.editorialSponsors)) { window.__RE_ESP_CACHE = d.editorialSponsors; paint(window.__RE_ESP_CACHE); }
      }).catch(function () {}).finally(function () { window.__RE_ESP_FETCHING = false; });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  window.addEventListener("popstate", boot);
  new MutationObserver(function () {
    var t = document.getElementById("esp-marquee-track");
    if (t && !t.innerHTML) paint(window.__RE_ESP_CACHE);
  }).observe(document.documentElement, { childList: true, subtree: true });
})();

document.addEventListener("click", function (e) {
  var ig = e.target.closest("[data-copy-ig]");
  if (ig && navigator.clipboard) {
    navigator.clipboard.writeText(location.href.split("#")[0]);
    var s = ig.querySelector("span");
    if (s) { s.textContent = "Link copiado · IG ✓"; setTimeout(function () { s.textContent = "Instagram"; }, 2200); }
  }
  var cp = e.target.closest("[data-copy-link]");
  if (cp && navigator.clipboard) {
    navigator.clipboard.writeText(location.href.split("#")[0]);
    var s2 = cp.querySelector("span");
    if (s2) { s2.textContent = "¡Copiado! ✓"; setTimeout(function () { s2.textContent = "Copiar enlace"; }, 1800); }
  }
});



/* === GLOBAL_SHARE_HANDLER: ENLACES REALES DE COMPARTIR SIN ABOUT:BLANK#BLOCKED === */
(function initGlobalShare() {
  function copyText(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(txt).catch(function () {});
    }
    var ta = document.createElement("textarea");
    ta.value = txt;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
    return Promise.resolve();
  }

  function getContext(el) {
    var card = el && el.closest ? el.closest(".card") : null;
    var rawUrl = (el && el.getAttribute("data-share-url")) || (card && card.getAttribute("href")) || window.location.href;
    var shareUrl;
    try { shareUrl = new URL(rawUrl, window.location.origin).href; } catch (err) { shareUrl = window.location.href; }
    var h1 = document.querySelector("[data-article] h1, article h1");
    var cardH = card && card.querySelector("h2, h3");
    var shareTitle = (el && el.getAttribute("data-share-title")) || (cardH && cardH.textContent.trim()) || (h1 && h1.textContent.trim()) || document.title;
    return { url: shareUrl, title: shareTitle };
  }

  function hydrateShareLinks(scope) {
    var root = scope || document;
    root.querySelectorAll("a[data-share]").forEach(function (a) {
      var kind = a.getAttribute("data-share");
      var ctx = getContext(a);
      var encUrl = encodeURIComponent(ctx.url);
      var encText = encodeURIComponent(ctx.title + " — Radio Éxito 105.1 FM");
      var encWa = encodeURIComponent(ctx.title + " — Radio Éxito 105.1 FM\n" + ctx.url);

      if (kind === "whatsapp") {
        a.href = "https://whatsapp.com" + encWa;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      } else if (kind === "facebook") {
        a.href = "https://facebook.com" + encUrl;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      } else if (kind === "x" || kind === "twitter") {
        a.href = "https://twitter.com" + encText + "&url=" + encUrl;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      } else if (kind === "instagram") {
        a.href = "https://instagram.com";
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { hydrateShareLinks(document); });
  } else {
    hydrateShareLinks(document);
  }

  document.addEventListener("click", function (e) {
    if (e.target.closest(".share-open, [aria-controls='share-sheet']")) {
      setTimeout(function () { hydrateShareLinks(document); }, 10);
      return;
    }

    var btn = e.target.closest("[data-share]");
    if (!btn) return;
    var kind = btn.getAttribute("data-share");
    var ctx = getContext(btn);

    if (kind === "whatsapp" || kind === "facebook" || kind === "x" || kind === "twitter") {
      hydrateShareLinks(btn.parentElement || document);
      return;
    }

    if (kind === "instagram") {
      copyText(ctx.url);
      var lbl = btn.querySelector(".share-text");
      if (lbl) {
        var prev = lbl.textContent;
        lbl.textContent = "Enlace copiado ✓";
        setTimeout(function () { lbl.textContent = prev; }, 2500);
      }
      if (navigator.share && /Mobi|Android|iPhone/i.test(navigator.userAgent)) {
        e.preventDefault();
        navigator.share({ title: ctx.title, text: ctx.title, url: ctx.url }).catch(function () {});
      }
      return;
    }

    if (kind === "copy") {
      e.preventDefault();
      copyText(ctx.url).then(function () {
        var lbl = btn.querySelector(".share-text") || btn;
        var prev = lbl.textContent;
        lbl.textContent = "¡Enlace copiado! ✓";
        setTimeout(function () { lbl.textContent = prev; }, 2200);
      });
    }
  }, true);
})();
