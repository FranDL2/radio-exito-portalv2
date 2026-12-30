/* stats.js — métricas animadas en portada: tiempo al aire, audiencia en vivo y mensual */
(function () {
  "use strict";

  var RE = window.RE;

  /* --- Tiempo al aire: desde 20-07-1993 en zona horaria Córdoba --- */
  function calcTiempoAlAire() {
    var ahora = new Date();
    // Usar Intl.DateTimeFormat para obtener la fecha actual en zona horaria Córdoba
    var fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Cordoba", year: "numeric", month: "2-digit", day: "2-digit" });
    var parts = fmt.formatToParts(ahora);
    var hoy = new Date(parts.find(p => p.type === "year").value, parts.find(p => p.type === "month").value - 1, parts.find(p => p.type === "day").value);
    var inicio = new Date(1993, 6, 20); // 20 de julio de 1993 (mes 0-indexed)
    var diff = hoy - inicio;
    if (diff < 0) return { anios: 0, meses: 0, dias: 0 };
    var anios = Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000));
    var resto = diff - anios * 365.25 * 24 * 60 * 60 * 1000;
    var meses = Math.floor(resto / (30.44 * 24 * 60 * 60 * 1000));
    resto -= meses * 30.44 * 24 * 60 * 60 * 1000;
    var dias = Math.floor(resto / (24 * 60 * 60 * 1000));
    return { anios: anios, meses: meses, dias: dias };
  }

  function renderTiempo() {
    var container = document.querySelector('[data-stat-id="tiempo-aire"] .stat-num');
    if (!container) return;
    var t = calcTiempoAlAire();

    // Crear estructura con 3 contadores animados separados
    container.innerHTML = '';
    container.style.display = 'flex';
    container.style.flexDirection = 'column';
    container.style.gap = '4px';
    container.style.alignItems = 'center';

    var items = [
      { value: t.anios, label: 'años' },
      { value: t.meses, label: 'meses' },
      { value: t.dias, label: 'días' }
    ];

    var row = document.createElement('div');
    row.style.display = 'flex';
    row.style.gap = '16px';
    row.style.flexWrap = 'wrap';
    row.style.justifyContent = 'center';

    items.forEach(function(item, index) {
      var wrapper = document.createElement('div');
      wrapper.style.display = 'flex';
      wrapper.style.flexDirection = 'column';
      wrapper.style.alignItems = 'center';
      wrapper.style.gap = '2px';

      var numEl = document.createElement('span');
      numEl.className = 'stat-num-item';
      numEl.style.fontFamily = 'var(--font-display)';
      numEl.style.fontWeight = '800';
      numEl.style.fontSize = 'clamp(2.8rem, 6.4vw, 4.8rem)';
      numEl.style.lineHeight = '1';
      numEl.style.letterSpacing = '-0.04em';
      numEl.style.fontVariantNumeric = 'tabular-nums';
      numEl.style.color = '#F97316';
      numEl.textContent = '0';
      numEl.dataset.target = item.value;

      var labelEl = document.createElement('span');
      labelEl.style.fontSize = '0.85rem';
      labelEl.style.color = 'var(--muted)';
      labelEl.style.whiteSpace = 'nowrap';
      labelEl.textContent = item.label;

      wrapper.appendChild(numEl);
      wrapper.appendChild(labelEl);
      row.appendChild(wrapper);

      // Animar cada número
      setTimeout(function() { animateNumber(numEl, item.value); }, index * 150);
    });

    container.appendChild(row);
  }

  /* --- Animación odómetro para números --- */
  function animateNumber(el, target) {
    var duration = 1400;
    var start = Date.now();
    var from = 0;
    var suffix = el.getAttribute("data-suffix") || "";
    var isInt = Number.isInteger(target);

    function step() {
      var p = Math.min(1, (Date.now() - start) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      var val = Math.floor(from + (target - from) * eased);
      if (isInt) el.textContent = val.toLocaleString("es-AR") + suffix;
      else el.textContent = val + suffix;
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = target.toLocaleString("es-AR") + suffix;
    }
    requestAnimationFrame(step);
  }

  function initOdometer(el, value) {
    if (el.classList.contains("od-ready")) return;
    var str = String(value);
    var html = "";
    for (var i = 0; i < str.length; i++) {
      var d = parseInt(str[i], 10);
      var strip = "";
      for (var n = 0; n <= 9; n++) strip += '<span>' + n + '</span>';
      html += '<span class="od-col" style="--d:' + d + '"><span class="od-strip">' + strip + '</span></span>';
    }
    el.innerHTML = '<span class="od">' + html + '</span>';
    el.classList.add("od-ready");
  }

  /* --- Audiencia: heartbeat cada 25s + registro de visita --- */
  var sessionId = null;
  var heartbeatTimer = null;
  var audienceTimer = null;

  function getSessionId() {
    try {
      var sid = localStorage.getItem("re_device_id");
      if (!sid) {
        sid = Math.random().toString(36).slice(2) + Date.now().toString(36);
        localStorage.setItem("re_device_id", sid);
      }
      return sid;
    } catch (e) {
      return Math.random().toString(36).slice(2) + Date.now().toString(36);
    }
  }

  async function apiAudiencia(method, body) {
    try {
      var res = await fetch("/api/audiencia", {
        method: method,
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: body ? JSON.stringify(body) : undefined
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.json();
    } catch (e) {
      return null;
    }
  }

  async function sendHeartbeat() {
    sessionId = getSessionId();
    var data = await apiAudiencia("POST", { action: "heartbeat", sessionId: sessionId, did: sessionId });
    if (data && typeof data.online === "number") updateOnline(data.online);
  }

  async function registerVisit() {
    var data = await apiAudiencia("POST", { action: "visit", did: getSessionId() });
    if (data && typeof data.monthly === "number") updateMonthly(data.monthly);
  }

  async function fetchAudience() {
    var data = await apiAudiencia("GET");
    if (data) {
      try { localStorage.setItem("re_cache_audience", JSON.stringify({ online: data.online, monthly: data.monthly })); } catch (e) {}
      if (typeof data.online === "number") updateOnline(data.online);
      if (typeof data.monthly === "number") updateMonthly(data.monthly);
    }
  }

  function updateOnline(n) {
    var el = document.querySelector('[data-stat-id="online"] .stat-num');
    if (!el) return;
    animateNumber(el, n);
    el.classList.add("live");
    var pulse = el.querySelector(".live-pulse") || document.createElement("span");
    pulse.className = "live-pulse";
    pulse.setAttribute("aria-hidden", "true");
    if (!el.contains(pulse)) el.appendChild(pulse);
  }

  function updateMonthly(n) {
    var el = document.querySelector('[data-stat-id="mensuales"] .stat-num');
    if (!el) return;
    animateNumber(el, n);
  }

  function startAudience() {
    stopAudience();
    try {
      var cachedAud = JSON.parse(localStorage.getItem("re_cache_audience") || "null");
      if (cachedAud) {
        if (typeof cachedAud.online === "number") updateOnline(cachedAud.online);
        if (typeof cachedAud.monthly === "number") updateMonthly(cachedAud.monthly);
      }
    } catch (e) {}
    fetchAudience();
    registerVisit();
    sendHeartbeat();
    heartbeatTimer = setInterval(sendHeartbeat, 25000);
    audienceTimer = setInterval(fetchAudience, 30000);
  }

  function stopAudience() {
    clearInterval(heartbeatTimer);
    clearInterval(audienceTimer);
  }

  /* --- Init --- */
  function init() {
    renderTiempo();
    setInterval(renderTiempo, 60000);

    var els = document.querySelectorAll('[data-stat-id] .stat-num');
    els.forEach(function (el) {
      var id = el.closest('[data-stat-id]').getAttribute('data-stat-id');
      var val = parseInt(el.getAttribute('data-stat') || "0", 10);
      if (id === "programas") initOdometer(el, val);
    });

    if (document.querySelector('[data-stat-id="online"], [data-stat-id="mensuales"]')) {
      startAudience();
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  RE.Stats = { init: init, stop: stopAudience };
  if (typeof MutationObserver !== "undefined") {
    var stObs = new MutationObserver(function () {
      var box = document.querySelector('[data-stat-id="online"] .stat-num');
      if (box && !box.dataset.reBound) {
        box.dataset.reBound = "1";
        init();
      }
    });
    stObs.observe(document.documentElement, { childList: true, subtree: true });
  }
})();