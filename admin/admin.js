/* Panel /admin de Radio Éxito — sin dependencias. Habla con /api/auth/* y /api/admin/*. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var app = $("#app"), D = null, tab = "noticias", user = "";
  var DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
  var TABS = [["noticias", "Noticias"], ["sponsors", "Sponsors y banners"], ["marquesina", "Auspiciantes (Franja 2)"], ["publicidades", "Publicidades (sección)"], ["hero", "Banner principal"], ["programas", "Programación"], ["nosotros", "Nosotros"], ["equipo", "Equipo"], ["resenas", "Reseñas"], ["mensajes", "Mensajes"], ["stream", "Streaming"]];

  function api(method, path, body) {
    return fetch(path, { method: method, credentials: "same-origin", headers: { "Content-Type": "application/json", "X-Requested-With": "re-admin" }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || "Error " + r.status); e.status = r.status; throw e; } return j; }); });
  }
  var tt; function toast(msg, bad) { var t = $("#toast"); t.textContent = msg; t.className = "on" + (bad ? " bad" : ""); clearTimeout(tt); tt = setTimeout(function () { t.className = ""; }, 3200); }
  function save(res, value, okMsg) { return api("PUT", "/api/admin/" + res, { value: value }).then(function () { D.kv[res] = value; toast(okMsg || "Guardado ✓"); }).catch(function (e) { if (e.status === 401) return start(); toast(e.message, true); throw e; }); }
  function idOf(u) { return String(u).split("/").filter(Boolean).pop(); }

  /* ---------- Acceso ---------- */
  function loginView(msg) {
    app.innerHTML = '<form class="login" id="lf"><img src="/assets/img/logo-blanco.png" alt="Radio Éxito 105.1"><h2>Panel de administración</h2><label for="em">Correo</label><input id="em" type="email" autocomplete="username" required><label for="pw">Contraseña</label><input id="pw" type="password" autocomplete="current-password" required><p class="err" id="le">' + esc(msg || "") + '</p><button class="btn p" type="submit">Ingresar</button><p class="hint" style="margin-top:14px">La sesión queda guardada 7 días en este dispositivo.</p></form>';
    $("#lf").addEventListener("submit", function (e) {
      e.preventDefault(); var b = $("#lf button"); b.disabled = true;
      api("POST", "/api/auth/login", { email: $("#em").value, password: $("#pw").value }).then(start).catch(function (er) { $("#le").textContent = er.message; b.disabled = false; });
    });
  }
  function start() {
    return api("GET", "/api/auth/me").then(function (m) { user = m.email; return api("GET", "/api/admin/data"); })
      .then(function (d) { D = d; render(); }).catch(function (e) { if (e.status === 401) loginView(); else app.innerHTML = '<p class="boot err">' + esc(e.message) + '</p>'; });
  }
  function render() {
    var pend = ((D.kv.reviews || []).filter(function (r) { return r.estado === "pendiente"; })).length, unread = ((D.kv.contact || []).filter(function (m) { return !m.leido; })).length;
    app.innerHTML = '<div class="top"><img src="/assets/img/logo-blanco.png" alt="Radio Éxito"><strong>Panel</strong><span class="sp"></span><small>' + esc(user) + ' · almacenamiento: ' + esc(D.storage) + '</small><a class="btn sm" href="/" target="_blank" rel="noopener">Ver sitio</a><button class="btn sm" id="out">Salir</button></div>' +
      '<nav class="tabs" role="tablist">' + TABS.map(function (t) { var n = t[0] === "resenas" ? pend : t[0] === "mensajes" ? unread : 0; return '<button role="tab" data-tab="' + t[0] + '" aria-selected="' + (tab === t[0]) + '">' + t[1] + (n ? '<span class="n">' + n + '</span>' : "") + '</button>'; }).join("") + '</nav><div class="wrap" id="view"></div>';
    $("#out").onclick = function () { api("POST", "/api/auth/logout").then(function () { loginView(); }); };
    app.querySelectorAll("[data-tab]").forEach(function (b) { b.onclick = function () { tab = b.dataset.tab; api("GET", "/api/admin/data").then(function (d) { D = d; render(); }).catch(function (e) { if (e.status === 401) loginView(); else toast(e.message, true); }); }; });
    ({ noticias: vNews, sponsors: vSponsors, marquesina: vEditorialSponsors, publicidades: vPublicidades, hero: vHero, programas: vPrograms, nosotros: vNos, equipo: vTeam, resenas: vReviews, mensajes: vMsgs, stream: vStream })[tab]($("#view"));
  }

  /* ---------- Imágenes: subir archivo (se reduce y se guarda) o pegar URL, con vista previa ---------- */
  function shrink(file) {
    return new Promise(function (ok, no) {
      var img = new Image(), u = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(1, 1400 / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
        var q = 0.85, d = c.toDataURL("image/jpeg", q); while (d.length > 1150000 && q > 0.4) { q -= 0.1; d = c.toDataURL("image/jpeg", q); }
        URL.revokeObjectURL(u); ok(d);
      };
      img.onerror = function () { no(new Error("No se pudo leer la imagen.")); }; img.src = u;
    });
  }
  function imageField(root, current, onChange) {
    root.innerHTML = '<label>Imagen</label><div class="row"><input type="file" accept="image/jpeg,image/png,image/webp" class="grow" aria-label="Subir archivo"><span class="hint">o</span><input type="text" inputmode="url" class="grow" placeholder="Pegar enlace https://…" aria-label="URL de la imagen" value="' + esc(/^data:/.test(current) ? "" : current) + '"></div><img class="prev" alt="Vista previa" ' + (current ? 'src="' + esc(current) + '"' : "hidden") + '><p class="hint">Se aceptan JPG, PNG o WebP. Las fotos subidas se reducen automáticamente.</p>';
    var f = $("input[type=file]", root), u = $("input[inputmode=url]", root), p = $(".prev", root);
    function show(v) { if (v) { p.src = v; p.hidden = false; } else p.hidden = true; onChange(v); }
    u.addEventListener("change", function () { show(u.value.trim()); });
    f.addEventListener("change", function () {
      if (!f.files[0]) return; toast("Subiendo imagen…");
      shrink(f.files[0]).then(function (d) { return api("POST", "/api/admin/upload", { dataUrl: d }); }).then(function (r) { u.value = r.url; show(r.url); toast("Imagen subida ✓"); }).catch(function (e) { toast(e.message, true); });
    });
  }

  /* ---------- Noticias ---------- */
  var KW = { "la-cruz": ["la cruz"], "paso-de-los-libres": ["paso de los libres"], "santo-tome": ["santo tomé", "santo tome"], "alvear": ["alvear"], "ciudad-de-corrientes": ["ciudad de corrientes", "capital correntina", "corrientes capital", "municipalidad de corrientes"],
    "interior-provincial": ["interior", "goya", "curuzú", "mercedes", "esquina", "bella vista", "saladas", "ituzaingó", "monte caseros", "mburucuyá", "empedrado", "santa lucía"],
    "politica": ["gobernador", "intendente", "diputad", "senador", "concejal", "legislat", "elecciones", "candidat", "gobierno", "partido"], "economia": ["dólar", "inflación", "precio", "economía", "salario", "tarifa", "impuesto", "banco", "inversión", "empleo", "exportac"],
    "policiales": ["policía", "detenid", "robo", "choque", "homicidio", "allanamiento", "secuestr", "incendio", "femicidio", "accidente", "apresad"], "judiciales": ["juzgado", "fiscal", "tribunal", "juez", "sentencia", "condena", "imputad", "audiencia", "justicia"],
    "deportes": ["fútbol", "partido", "torneo", "campeonato", "gol ", "club", "selección", "básquet", "deportiv", "liga"], "educacion": ["escuela", "docente", "alumnos", "universidad", "clases", "colegio", "ciclo lectivo", "estudiantes", "educación"],
    "consumo": ["consumo", "supermercado", "comercio", "ofertas", "canasta", "defensa del consumidor"] };
  var PLACES = { "la-cruz": 1, "paso-de-los-libres": 1, "santo-tome": 1, "alvear": 1, "ciudad-de-corrientes": 1 };
  function detect(txt) {
    txt = " " + String(txt).toLowerCase() + " "; var best = "", bs = 0;
    Object.keys(KW).forEach(function (c) { var s = 0; KW[c].forEach(function (k) { if (txt.indexOf(k) !== -1) s += PLACES[c] ? 3 : 1; }); if (s > bs) { bs = s; best = c; } });
    return best || "la-cruz";
  }
  function arTime(iso) { var d = iso ? new Date(iso) : new Date(), p = {}; new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d).forEach(function (x) { p[x.type] = x.value; }); return p.year + "-" + p.month + "-" + p.day + "T" + p.hour + ":" + p.minute; }
  function allNews() {
    var kv = D.kv.news || [], map = {};
    D.seed.news.forEach(function (n) { var id = idOf(n.url); map[id] = Object.assign({}, n, { id: id, base: true, estado: "Base" }); });
    kv.forEach(function (o) { if (o.deleted) { if (map[o.id]) map[o.id].eliminada = true; } else map[o.id] = Object.assign({}, map[o.id] || {}, o, { base: !!map[o.id], estado: map[o.id] ? "Editada" : "Nueva" }); });
    return Object.keys(map).map(function (k) { return map[k]; }).filter(function (n) { return !n.eliminada; }).sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; });
  }
  function getCats() {
    var list = Array.isArray(D.kv.categorias) && D.kv.categorias.length ? D.kv.categorias : D.seed.categorias;
    return list.filter(function (c) { return c && c.slug !== "tapas-de-diarios"; });
  }
  function slugifyCat(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);
  }
  var catName = function (s) {
    if (s === "tapas-de-diarios") return "Tapas de diarios";
    var c = getCats().filter(function (x) { return x.slug === s; })[0];
    return c ? c.nombre : s;
  };
  function vNews(v) {
    var list = allNews();
    v.innerHTML = '<div class="bar"><h2 style="margin:0">Noticias <small class="hint">(' + list.length + ')</small></h2><span class="sp"></span><button class="btn p" id="nn">+ Nueva noticia</button></div>' +
      (list.length ? list.map(function (n) { return '<div class="card item row"><img class="thumb" alt="" src="' + esc(n.imagen || "/assets/img/logo-blanco.png") + '"' + (n.imagen ? "" : ' style="object-fit:contain;padding:8px"') + '><div class="grow"><h3>' + esc(n.title) + '</h3><small>' + esc(catName(n.categoria)) + ' · ' + esc(arTime(n.fecha).replace("T", " ")) + '</small><br><span class="tag ' + (n.estado === "Nueva" ? "g" : n.estado === "Editada" ? "a" : "") + '">' + n.estado + '</span>' + (Date.parse(n.fechaPublicacion || n.fecha) > Date.now() ? '<span class="tag r">Programada</span>' : "") + (n.destacada ? '<span class="tag a">Destacada</span>' : "") + (n.ultimaHora ? '<span class="tag r">Última hora</span>' : "") + '<span class="tag" data-views-id="' + esc(n.id) + '" data-views-slug="' + esc(n.slug || "") + '" title="Lectores únicos contados por IP">👁️ Cargando vistas…</span></div><button class="btn sm" data-e="' + esc(n.id) + '">Editar</button><button class="btn sm d" data-x="' + esc(n.id) + '">Eliminar</button></div>'; }).join("") : '<p class="card">No hay noticias. Creá la primera con «Nueva noticia».</p>');
    $("#nn").onclick = function () { editNews(v, null); };
    fetch("/api/views", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (st) {
      var mc = st.monthCounts || {}, yc = st.yearCounts || {};
      v.querySelectorAll("[data-views-id]").forEach(function (el) {
        var id = el.getAttribute("data-views-id");
        var slug = el.getAttribute("data-views-slug");
        var mVal = Number(mc[id] || (slug && mc[slug]) || 0);
        var yVal = Number(yc[id] || (slug && yc[slug]) || 0);
        el.textContent = "👁️ " + mVal + (mVal === 1 ? " lector este mes" : " lectores este mes") + " · " + yVal + " en el año";
      });
    }).catch(function () {});
    v.querySelectorAll("[data-e]").forEach(function (b) { b.onclick = function () { editNews(v, list.filter(function (n) { return n.id === b.dataset.e; })[0]); }; });
    v.querySelectorAll("[data-x]").forEach(function (b) { b.onclick = function () {
      var n = list.filter(function (x) { return x.id === b.dataset.x; })[0]; if (!confirm("¿Eliminar «" + n.title + "»?")) return;
      var kv = (D.kv.news || []).filter(function (o) { return o.id !== n.id; }); if (n.base) kv.push({ id: n.id, deleted: true });
      save("news", kv, "Noticia eliminada").then(function () { render(); }).catch(function () {});
    }; });
  }
  function editNews(v, n) {
    if (!window.CKEDITOR) return toast("No se pudo cargar el editor. Recargá la página.", true);
    var isNew = !n; n = n || { id: "", title: "", resumen: "", categoria: "", fecha: new Date().toISOString(), destacada: false, ultimaHora: false, imagen: "", html: "" };
    var imagen = n.imagen || "", catAuto = !n.categoria;

    v.innerHTML = '<div class="bar"><h2 style="margin:0">' + (isNew ? "Nueva noticia" : "Editar noticia") + '</h2><span class="sp"></span><button class="btn" id="bk">← Volver</button></div><form class="card" id="nf" novalidate>' +
      '<label for="nt">Título</label><input id="nt" type="text" maxlength="200" value="' + esc(n.title) + '" required><label for="nr">Copete</label><textarea id="nr" maxlength="500" style="min-height:70px">' + esc(n.resumen) + '</textarea>' +
      '<div class="g2"><div><label for="nc">Categoría / Sección</label><select id="nc">' + getCats().map(function (c) { return '<option value="' + c.slug + '"' + (c.slug === n.categoria ? " selected" : "") + '>' + esc(c.nombre) + '</option>'; }).join("") + '</select><p class="hint" id="ch">' + (catAuto ? "Detectada automáticamente según el texto. Podés cambiarla." : "") + '</p></div><div><label for="nd">Fecha y hora</label><input id="nd" type="datetime-local" value="' + arTime(n.fecha) + '"></div></div>' +
      '<label class="chk"><input id="ndest" type="checkbox"' + (n.destacada ? " checked" : "") + '> Destacada (aparece en «Noticias destacadas»)</label><label class="chk"><input id="nuh" type="checkbox"' + (n.ultimaHora ? " checked" : "") + '> Marcar como «Última hora»</label><div id="img"></div>' +
      '<label for="ed">Cuerpo de la nota</label><textarea id="ed"></textarea>' +
      '<p class="hint">Colocá el cursor donde quieras insertarlo, tocá el botón y pegá el link</p><div class="row" id="ins" style="flex-wrap:wrap">' +
      [["youtube","YouTube"],["x","Post de X"],["facebook","Post de Facebook"],["instagram","Post de Instagram"],["tiktok","TikTok"],["spotify","Spotify"],["soundcloud","SoundCloud"],["maps","Google Maps"],["hr","Separador"],["caja","Caja destacada"],["img","Subir imagen"]].map(function (b) { return '<button type="button" class="btn sm" data-ins="' + b[0] + '">' + b[1] + '</button>'; }).join("") +
      '</div><input type="file" id="insf" accept="image/jpeg,image/png,image/webp" hidden>' +
      '<div class="editor-footer"><span class="word-count" id="wc">0 palabras · 0 min lectura</span></div>' +
      '<p class="err" id="ne"></p><div class="row"><button class="btn p" type="submit">' + (isNew ? "Publicar" : "Guardar cambios") + '</button>' + (!isNew && n.base && n.estado === "Editada" ? '<button class="btn" type="button" id="rs">Restaurar original</button>' : "") + '</div></form>';
    imageField($("#img"), imagen, function (u) { imagen = u; });
var nc = $("#nc");
nc.parentNode.insertAdjacentHTML("beforeend", '<label>Categorías extras</label><div id="cx"></div><button type="button" class="btn sm" id="cxa">+ Agregar categoría</button>');
function addCat(val) {
  if ($("#cx").children.length >= 3) return;
  var d = document.createElement("div"); d.className = "row";
  d.innerHTML = '<select class="cx grow" aria-label="Categoría extra"><option value="">— Elegir —</option>' + nc.innerHTML + '</select><button type="button" class="btn sm d" aria-label="Quitar">×</button>';
  d.querySelector("select").value = val || "";
  d.querySelector("button").onclick = function () { d.remove(); $("#cxa").hidden = false; };
  $("#cx").appendChild(d); $("#cxa").hidden = $("#cx").children.length >= 3;
}
(n.categoriasExtras || []).forEach(addCat);
$("#cxa").onclick = function () { addCat(); };
nc.parentNode.insertAdjacentHTML("beforeend",
  '<div style="margin-top:12px;padding:10px;border:1px solid rgba(148,163,184,.25);border-radius:10px;background:rgba(148,163,184,.05)">' +
    '<label style="margin:0 0 6px;font-size:12.5px">Administrar secciones / categorías (Tapas de diarios siempre se mantiene)</label>' +
    '<div class="row" style="gap:6px;margin-bottom:8px">' +
      '<input id="new-cat-name" type="text" maxlength="50" placeholder="Nueva categoría (ej: Agro, Turismo...)" style="margin:0;flex:1">' +
      '<button type="button" class="btn sm p" id="btn-add-cat">+ Crear</button>' +
    '</div>' +
    '<div id="cat-chips" style="display:flex;flex-wrap:wrap;gap:6px"></div>' +
  '</div>'
);
function syncCatSelects(selectSlug) {
  var cats = getCats(), curMain = selectSlug || nc.value;
  var opts = cats.map(function (c) { return '<option value="' + esc(c.slug) + '">' + esc(c.nombre) + '</option>'; }).join("");
  nc.innerHTML = opts;
  if (cats.some(function (c) { return c.slug === curMain; })) nc.value = curMain;
  document.querySelectorAll("select.cx").forEach(function (s) {
    var prev = s.value;
    s.innerHTML = '<option value="">— Elegir —</option>' + opts;
    if (cats.some(function (c) { return c.slug === prev; })) s.value = prev;
  });
  var chips = $("#cat-chips");
  if (chips) {
    chips.innerHTML = cats.map(function (c) {
      return '<span style="display:inline-flex;align-items:center;gap:6px;padding:3px 9px;border-radius:999px;font-size:12px;background:rgba(148,163,184,.14)">' +
        esc(c.nombre) +
        '<button type="button" data-del-cat="' + esc(c.slug) + '" title="Quitar categoría" style="background:none;border:0;color:#f87171;font-weight:800;cursor:pointer;padding:0 2px;font-size:14px;line-height:1">×</button>' +
      '</span>';
    }).join("") + '<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;font-size:12px;opacity:.65;border:1px dashed rgba(148,163,184,.35)">Tapas de diarios (fijo)</span>';
    chips.querySelectorAll("[data-del-cat]").forEach(function (btn) {
      btn.onclick = function () {
        var slug = btn.getAttribute("data-del-cat"), current = getCats();
        if (current.length <= 1) return toast("Debe quedar al menos una categoría.", true);
        var target = current.filter(function (x) { return x.slug === slug; })[0];
        if (!target || !confirm("¿Quitar la categoría «" + target.nombre + "» del menú y del panel?")) return;
        var next = current.filter(function (x) { return x.slug !== slug; });
        save("categorias", next, "Categoría eliminada").then(function () { D.kv.categorias = next; syncCatSelects(); }).catch(function () {});
      };
    });
  }
}
syncCatSelects(n.categoria);
$("#btn-add-cat").onclick = function () {
  var inp = $("#new-cat-name"), nombre = inp.value.trim();
  if (!nombre) return;
  var slug = slugifyCat(nombre);
  if (!slug || slug === "tapas-de-diarios") return toast("Nombre no válido.", true);
  var current = getCats().slice();
  if (current.some(function (c) { return c.slug === slug; })) { inp.value = ""; syncCatSelects(slug); return toast("Esa categoría ya existía."); }
  current.push({ nombre: nombre, slug: slug });
  save("categorias", current, "Categoría «" + nombre + "» creada").then(function () { D.kv.categorias = current; inp.value = ""; syncCatSelects(slug); }).catch(function () {});
};

var F = ["pa", "pm", "pd", "ph", "pi"], ini = n.fechaPublicacion || n.fecha, anio = new Date().getFullYear();
function pad(x) { return (x < 10 ? "0" : "") + x; }
function sel(id, label, a, b, names) {
  var o = ""; for (var i = a; i <= b; i++) o += '<option value="' + pad(i) + '">' + (names ? names[i - a] : pad(i)) + '</option>';
  return '<label>' + label + '<select id="' + id + '">' + o + '</select></label>';
}
$("#nd").parentNode.innerHTML = '<label>Fecha y hora de publicación</label><button type="button" class="btn sm" id="pnow">Usar fecha y hora actual</button><div class="row" style="flex-wrap:wrap">' +
  sel("pd", "Día", 1, 31) + sel("pm", "Mes", 1, 12, "Enero Febrero Marzo Abril Mayo Junio Julio Agosto Septiembre Octubre Noviembre Diciembre".split(" ")) +
  sel("pa", "Año", Math.min(2020, +arTime(ini).slice(0, 4)), anio + 5) + sel("ph", "Hora", 0, 23) + sel("pi", "Minuto", 0, 59) + '</div>' +
  '<label class="chk"><input type="radio" name="pmode" id="pya" checked> PUBLICAR AHORA</label><label class="chk"><input type="radio" name="pmode" id="pfut"> PROGRAMAR PARA EL FUTURO</label>';
function setF(iso) { arTime(iso).split(/[-T:]/).forEach(function (x, i) { $("#" + F[i]).value = x; }); }
function getF() {
  var x = F.map(function (f) { return $("#" + f).value; }), dia = x.slice(0, 3).join("-");
  var d = new Date(dia + "T" + x[3] + ":" + x[4] + ":00-03:00");
  return !isNaN(d) && arTime(d.toISOString()).slice(0, 10) === dia ? d : null; // rechaza 31/02, etc.
}
setF(ini);
$("#pfut").checked = Date.parse(n.fechaPublicacion || n.fecha) > Date.now();
$("#pnow").onclick = function () { setF(); $("#pya").checked = true; };

    Object.keys(CKEDITOR.instances).forEach(function (k) { CKEDITOR.instances[k].destroy(true); });
    CKEDITOR.config.versionCheck = false;
    CKEDITOR.addCss(".caja-destacada-nota{background:#FFF3E0;color:#78350F;border-left:4px solid #F97316;padding:12px 16px;margin:12px 0}");
    var listo = false, editor = CKEDITOR.replace("ed", {
      language: "es", height: 360, extraPlugins: "font,colorbutton,justify,panelbutton", allowedContent: true, entities: false, entities_latin: false,
      toolbar: [
        ["Source","Save","NewPage","Preview","Print","Cut","Copy","Paste","PasteText","PasteFromWord","Undo","Redo","Find","Replace","SelectAll","Scayt","Form","Checkbox","Radio","TextField","Textarea","Select","Button","ImageButton","HiddenField"], "/",
        ["Bold","Italic","Underline","Strike","Subscript","Superscript","RemoveFormat","NumberedList","BulletedList","Outdent","Indent","Blockquote","CreateDiv","JustifyLeft","JustifyCenter","JustifyRight","JustifyBlock","BidiLtr","BidiRtl","Link","Unlink","Anchor","Image","Table","HorizontalRule","Smiley","SpecialChar","PageBreak","Iframe"], "/",
        ["Styles","Format","Font","FontSize","TextColor","BGColor","Maximize","ShowBlocks","About"]
      ],
      format_tags: "p;h1;h2;h3;h4",
      font_names: "Arial/Arial, Helvetica, sans-serif;Times New Roman/Times New Roman, Times, serif;Georgia/Georgia, serif;Verdana/Verdana, Geneva, sans-serif;Roboto/Roboto, sans-serif;Tahoma/Tahoma, Geneva, sans-serif",
      fontSize_sizes: "12/12px;14/14px;16/16px;18/18px;20/20px;24/24px;28/28px;32/32px;36/36px",
      contentsCss: CKEDITOR.basePath + "contents.css"
    });
    function texto() { return editor.getData().replace(/<[^>]*>|&nbsp;/g, " ").trim(); }
    function auto() { if (!catAuto) return; var c = detect($("#nt").value + " " + $("#nr").value + " " + (listo ? texto() : "")); $("#nc").value = c; $("#ch").textContent = "Detectada automáticamente: " + catName(c) + ". Podés cambiarla."; }
    function updateWordCount() { var t = texto(), w = t ? t.split(/\s+/).length : 0; $("#wc").textContent = w + " palabras · " + Math.max(1, Math.ceil(w / 200)) + " min lectura"; }
    editor.on("instanceReady", function () { editor.setData(n.html || "", { callback: function () { listo = true; updateWordCount(); auto(); editor.on("change", function () { updateWordCount(); auto(); }); } }); });
    editor.on("save", function (e) { e.cancel(); $("#nf").requestSubmit(); });
    $("#nt").oninput = auto; $("#nr").oninput = auto; $("#nc").onchange = function () { catAuto = false; $("#ch").textContent = ""; };
    function insertar(h) { if (editor.mode !== "wysiwyg") return toast("Salí de la vista «Fuente HTML» para insertar.", true); editor.focus(); editor.insertHtml(h); }
    v.querySelectorAll("[data-ins]").forEach(function (b) { b.onclick = function () {
      var t = b.dataset.ins;
      if (t === "hr") return insertar("<hr>");
      if (t === "caja") return insertar('<div class="caja-destacada-nota">Dato clave...</div>');
      if (t === "img") return $("#insf").click();
      var u = (prompt("Pegá el link de " + b.textContent) || "").trim(); if (!u) return;
      if (!/^https?:\/\//i.test(u)) return toast("El enlace debe empezar con https://", true);
      insertar("<p>[" + t + "]" + esc(u) + "[/" + t + "]</p>");
    }; });
    $("#insf").onchange = function () {
      var f = this.files[0]; if (!f) return; this.value = ""; toast("Subiendo imagen…");
      shrink(f).then(function (d) { return api("POST", "/api/admin/upload", { dataUrl: d }); }).then(function (r) { insertar('<img src="' + esc(r.url) + '" alt="" style="max-width:100%;height:auto;">'); toast("Imagen subida ✓"); }).catch(function (e) { toast(e.message, true); });
    };
    $("#bk").onclick = function () { render(); };
    if ($("#rs")) $("#rs").onclick = function () { save("news", (D.kv.news || []).filter(function (o) { return o.id !== n.id; }), "Versión original restaurada").then(render); };
    $("#nf").onsubmit = function (e) {
      e.preventDefault(); if (!listo) { $("#ne").textContent = "El editor todavía está cargando."; return; } var title = $("#nt").value.trim(); if (title.length < 3) { $("#ne").textContent = "Escribí el título."; return; }
      var id = n.id || (title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90) + "-" + Date.now().toString(36).slice(-4));
var cuando = getF(), futuro = $("#pfut").checked;
if (!cuando) { $("#ne").textContent = "La fecha no es válida."; return; }
if (futuro && cuando <= Date.now()) { $("#ne").textContent = "Para programar, elegí una fecha y hora futuras."; return; }
if (!futuro && cuando > Date.now()) cuando = new Date();
var cat = $("#nc").value, iso = cuando.toISOString();
var extras = Array.from(v.querySelectorAll(".cx")).map(function (s) { return s.value; }).filter(function (c, i, a) { return c && c !== cat && a.indexOf(c) === i; });
var item = { id: id, title: title, resumen: $("#nr").value.trim(), categoria: cat, categoriasExtras: extras, fecha: iso, fechaPublicacion: iso, destacada: $("#ndest").checked, ultimaHora: $("#nuh").checked, imagen: imagen, html: editor.getData() };
var kv = (D.kv.news || []).filter(function (o) { return o.id !== id; }); kv.push(item);
save("news", kv, futuro ? "Noticia programada ✓" : isNew ? "Noticia publicada ✓" : "Cambios guardados ✓").then(render).catch(function (er) { $("#ne").textContent = er.message; });
    };
  }

  /* ---------- Sponsors y banners ---------- */
  function vSponsors(v) {
    var list = JSON.parse(JSON.stringify(D.kv.sponsors || D.seed.sponsors)); list.sort(function (a, b) { return (a.orden || 0) - (b.orden || 0); });
    function draw() {
      v.innerHTML = '<div class="bar"><h2 style="margin:0">Sponsors y banners</h2><span class="sp"></span><button class="btn" id="add">+ Agregar</button><button class="btn p" id="sv">Guardar cambios</button></div><p>La cinta de la portada muestra los activos, en este orden. Sin enlace, el banner se muestra sólo como imagen.</p>' +
        (list.length ? "" : '<p class="card">No hay sponsors cargados. La cinta no se muestra en el sitio.</p>') +
        list.map(function (s, i) { return '<div class="card" data-i="' + i + '"><div class="row"><img class="thumb c" alt="" src="' + esc(s.imagen) + '"><div class="grow"><label>Nombre</label><input type="text" data-f="nombre" value="' + esc(s.nombre) + '"></div><div class="grow"><label>Enlace (opcional)</label><input type="url" data-f="url" value="' + esc(s.url) + '" placeholder="https://…"></div></div><div class="row" style="margin-top:8px"><label class="chk" style="margin:0"><input type="checkbox" data-f="activo"' + (s.activo !== false ? " checked" : "") + '> Activo</label><span class="sp grow"></span><button class="btn sm" data-m="-1"' + (i ? "" : " disabled") + '>↑</button><button class="btn sm" data-m="1"' + (i < list.length - 1 ? "" : " disabled") + '>↓</button><button class="btn sm d" data-d="1">Quitar</button></div></div>'; }).join("") +
        (D.kv.sponsors ? '<p><button class="btn sm" id="rb">Volver a la lista base del sitio</button></p>' : "");
      v.querySelectorAll("[data-i]").forEach(function (c) { var i = +c.dataset.i;
        c.querySelectorAll("[data-f]").forEach(function (inp) { inp.onchange = function () { list[i][inp.dataset.f] = inp.type === "checkbox" ? inp.checked : inp.value.trim(); }; });
        c.querySelectorAll("[data-m]").forEach(function (b) { b.onclick = function () { var j = i + +b.dataset.m, t = list[i]; list[i] = list[j]; list[j] = t; draw(); }; });
        c.querySelector("[data-d]").onclick = function () { list.splice(i, 1); draw(); };
      });
      $("#add").onclick = function () { newSponsor(); };
      $("#sv").onclick = function () { list.forEach(function (s, i) { s.orden = i; }); save("sponsors", list, "Sponsors guardados ✓"); };
      if ($("#rb")) $("#rb").onclick = function () { if (confirm("Se descartan los cambios y vuelve la lista original.")) api("DELETE", "/api/admin/sponsors").then(function () { D.kv.sponsors = null; render(); }); };
    }
    function newSponsor() {
      var box = document.createElement("div"); box.className = "card"; box.innerHTML = '<h3>Nuevo sponsor o banner</h3><label>Nombre</label><input type="text" id="sn"><div id="si"></div><label>Enlace (opcional)</label><input type="url" id="su" placeholder="https://…"><p class="err" id="se"></p><div class="row"><button class="btn p" id="so">Agregar a la lista</button><button class="btn" id="sc">Cancelar</button></div>'; v.prepend(box);
      var img = ""; imageField($("#si", box), "", function (u) { img = u; });
      $("#sc", box).onclick = function () { box.remove(); };
      $("#so", box).onclick = function () { if (!img || !$("#sn", box).value.trim()) { $("#se", box).textContent = "Falta el nombre o la imagen."; return; } list.push({ id: Math.random().toString(16).slice(2, 10), nombre: $("#sn", box).value.trim(), imagen: img, url: $("#su", box).value.trim(), activo: true, posicion: "home" }); draw(); };
    }
    draw();
  }

  /* ---------- Publicidades (sección Publicidad) ---------- */
  function vPublicidades(v) {
    var list = JSON.parse(JSON.stringify(D.kv.publicidades || []));
    list.sort(function (a, b) { return (a.orden || 0) - (b.orden || 0); });
    function draw() {
      v.innerHTML = '<div class="bar"><h2 style="margin:0">Publicidades (sección Publicidad)</h2><span class="sp"></span><button class="btn" id="pub-add">+ Agregar</button><button class="btn p" id="pub-sv">Guardar cambios</button></div><p>Estas imágenes se muestran en 3 columnas centradas dentro de la sección <strong>Publicidad</strong>. Al pasar el cursor se agrandan con brillo y al hacer clic abren la web del auspiciante.</p>' +
        (list.length ? "" : '<p class="card">Todavía no cargaste publicidades para esta sección. Tocá <strong>+ Agregar</strong> para subir la primera.</p>') +
        list.map(function (s, i) {
          return '<div class="card" data-pi="' + i + '"><div class="row"><img class="thumb c" alt="" src="' + esc(s.imagen) + '"><div class="grow"><label>Nombre</label><input type="text" data-pf="nombre" value="' + esc(s.nombre) + '"></div><div class="grow"><label>WhatsApp (opcional)</label><input type="text" data-pf="whatsapp" value="' + esc(s.whatsapp || "") + '" placeholder="Ej: 3794-227809"></div><div class="grow"><label>Enlace web (opcional)</label><input type="url" data-pf="url" value="' + esc(s.url) + '" placeholder="https://…"></div></div><div class="row" style="margin-top:8px"><label class="chk" style="margin:0"><input type="checkbox" data-pf="activo"' + (s.activo !== false ? " checked" : "") + '> Activo</label><span class="sp grow"></span><button class="btn sm" data-pm="-1"' + (i ? "" : " disabled") + '>↑</button><button class="btn sm" data-pm="1"' + (i < list.length - 1 ? "" : " disabled") + '>↓</button><button class="btn sm d" data-pd="1">Quitar</button></div></div>';
        }).join("");
      v.querySelectorAll("[data-pi]").forEach(function (c) {
        var i = +c.dataset.pi;
        c.querySelectorAll("[data-pf]").forEach(function (inp) {
          inp.onchange = function () { list[i][inp.dataset.pf] = inp.type === "checkbox" ? inp.checked : inp.value.trim(); };
        });
        c.querySelectorAll("[data-pm]").forEach(function (b) {
          b.onclick = function () { var j = i + +b.dataset.pm, t = list[i]; list[i] = list[j]; list[j] = t; draw(); };
        });
        c.querySelector("[data-pd]").onclick = function () { list.splice(i, 1); draw(); };
      });
      $("#pub-add").onclick = function () {
        var box = document.createElement("div"); box.className = "card";
        box.innerHTML = '<h3>Nueva publicidad</h3><label>Nombre del auspiciante</label><input type="text" id="psn"><div id="psi"></div><label>Enlace web al hacer clic (opcional)</label><input type="url" id="psu" placeholder="https://…"><p class="err" id="pse"></p><div class="row"><button class="btn p" id="pso">Agregar a la lista</button><button class="btn" id="psc">Cancelar</button></div>';
        v.prepend(box);
        var img = ""; imageField($("#psi", box), "", function (u) { img = u; });
        $("#psc", box).onclick = function () { box.remove(); };
        $("#pso", box).onclick = function () {
          if (!img || !$("#psn", box).value.trim()) { $("#pse", box).textContent = "Falta el nombre o la imagen."; return; }
          list.push({ id: Math.random().toString(16).slice(2, 10), nombre: $("#psn", box).value.trim(), imagen: img, url: $("#psu", box).value.trim(), activo: true });
          draw();
        };
      };
      $("#pub-sv").onclick = function () {
        list.forEach(function (s, i) { s.orden = i; });
        save("publicidades", list, "Publicidades guardadas ✓");
      };
    }
    draw();
  }

  /* ---------- Banner principal ---------- */
  function vHero(v) {
    var h = Object.assign({}, D.seed.hero, D.kv.hero || {}), img = h.imagen;
    v.innerHTML = '<h2>Banner principal (portada)</h2><form class="card" id="hf" novalidate><div id="hi"></div><label for="ht">Título (texto alternativo)</label><input id="ht" type="text" maxlength="200" value="' + esc(h.titulo) + '"><label for="hu">Enlace al hacer clic</label><input id="hu" type="text" value="' + esc(h.url) + '" placeholder="/noticias/ o https://…"><p class="err" id="he"></p><div class="row"><button class="btn p" type="submit">Guardar banner</button>' + (D.kv.hero ? '<button class="btn" type="button" id="hr">Volver al original</button>' : "") + '</div></form>';
    imageField($("#hi"), img, function (u) { img = u; });
    $("#hf").onsubmit = function (e) { e.preventDefault(); if (!img) { $("#he").textContent = "Elegí una imagen."; return; } save("hero", { imagen: img, titulo: $("#ht").value, url: $("#hu").value.trim() || "/noticias/" }, "Banner actualizado ✓"); };
    if ($("#hr")) $("#hr").onclick = function () { api("DELETE", "/api/admin/hero").then(function () { D.kv.hero = null; render(); toast("Banner original restaurado"); }); };
  }

  /* ---------- Programación ---------- */
  function vPrograms(v) {
    var list = JSON.parse(JSON.stringify(D.kv.programs || D.seed.programs));
    function draw() {
      v.innerHTML = '<div class="bar"><h2 style="margin:0">Programación</h2><span class="sp"></span><button class="btn" id="pa">+ Agregar programa</button><button class="btn p" id="ps">Guardar cambios</button></div>' +
        list.map(function (p, i) { return '<div class="card" data-i="' + i + '"><div class="g2"><div><label>Nombre</label><input type="text" data-f="nombre" value="' + esc(p.nombre) + '"></div><div><label>Conducción / Locutores</label><input type="text" data-f="conductor" value="' + esc(p.conductor) + '"></div></div>' +
          '<div class="g2"><div><label>Desde</label><input type="time" data-f="horaInicio" value="' + esc(p.horaInicio) + '"></div><div><label>Hasta</label><input type="time" data-f="horaFin" value="' + esc(p.horaFin) + '"></div></div><label>Días</label><div class="days">' + DIAS.map(function (d) { return '<label><input type="checkbox" data-d="' + d + '"' + ((p.dias || []).indexOf(d) !== -1 ? " checked" : "") + '>' + d.slice(0, 3) + '</label>'; }).join("") + '</div><label>Descripción</label><textarea data-f="descripcion" maxlength="600" style="min-height:60px">' + esc(p.descripcion) + '</textarea><p style="margin:10px 0 0"><button class="btn sm d" data-x="1">Eliminar programa</button></p></div>'; }).join("") +
        (D.kv.programs ? '<p><button class="btn sm" id="pr">Volver a la grilla original</button></p>' : "");
      v.querySelectorAll("[data-i]").forEach(function (c) { var i = +c.dataset.i;
        c.querySelectorAll("[data-f]").forEach(function (x) { x.onchange = function () { list[i][x.dataset.f] = x.value.trim(); }; });
        c.querySelectorAll("[data-d]").forEach(function (x) { x.onchange = function () { list[i].dias = Array.prototype.map.call(c.querySelectorAll("[data-d]:checked"), function (k) { return k.dataset.d; }); }; });
        c.querySelector("[data-x]").onclick = function () { if (confirm("¿Eliminar «" + list[i].nombre + "»?")) { list.splice(i, 1); draw(); } };
      });
      $("#pa").onclick = function () { list.push({ id: Math.random().toString(16).slice(2, 10), nombre: "Nuevo programa", dias: [], horaInicio: "10:00", horaFin: "11:00", conductor: "", descripcion: "" }); draw(); window.scrollTo(0, document.body.scrollHeight); };
      $("#ps").onclick = function () { save("programs", list, "Programación guardada ✓"); };
      if ($("#pr")) $("#pr").onclick = function () { if (confirm("Se descartan los cambios y vuelve la grilla original.")) api("DELETE", "/api/admin/programs").then(function () { D.kv.programs = null; render(); }); };
    }
    draw();
  }

  /* ---------- Nosotros ---------- */
  var NOS = [["titulo", "Quiénes somos — título"], ["resumen", "Quiénes somos — frase corta"], ["intro", "Quiénes somos — presentación", 1], ["historiaTitulo", "Historia — título"], ["historiaResumen", "Historia — frase corta"], ["historiaVacia", "Historia — mensaje mientras no hay etapas", 1], ["recorridoTitulo", "Recorrido — título"], ["recorridoResumen", "Recorrido — frase corta"], ["recorridoVacio", "Recorrido — mensaje mientras no hay fotos", 1], ["misionResumen", "Misión y compromiso — frase corta"], ["misionTitulo", "Misión — título"], ["misionTexto", "Misión — texto", 1], ["visionTitulo", "Visión — título"], ["visionTexto", "Visión — texto (vacío = no se muestra)", 1], ["compromisoTitulo", "Compromiso — título"], ["compromisoTexto", "Compromiso — texto", 1]];
  function vNos(v) {
    var cur = Object.assign({}, D.seed.nosotros, D.kv.nosotros || {});
    v.innerHTML = '<h2>Textos de «Nosotros»</h2><form class="card" id="nf" novalidate>' + NOS.map(function (f) { return '<label for="n-' + f[0] + '">' + f[1] + '</label>' + (f[2] ? '<textarea id="n-' + f[0] + '" name="' + f[0] + '">' : '<input type="text" id="n-' + f[0] + '" name="' + f[0] + '" value="') + esc(cur[f[0]]) + (f[2] ? "</textarea>" : '">'); }).join("") + '<div class="row"><button class="btn p" type="submit">Guardar textos</button>' + (D.kv.nosotros ? '<button class="btn" type="button" id="nr">Volver a los originales</button>' : "") + '</div></form>';
    $("#nf").onsubmit = function (e) { e.preventDefault(); var o = {}; NOS.forEach(function (f) { o[f[0]] = $("#n-" + f[0]).value; }); save("nosotros", o, "Textos guardados ✓"); };
    if ($("#nr")) $("#nr").onclick = function () { api("DELETE", "/api/admin/nosotros").then(function () { D.kv.nosotros = null; render(); }); };
    /* --- Historia: etapas (anio, titulo, descripcion, imagen) --- */
    if (cur.historiaTitulo) v.innerHTML += '<h3>Historia — Etapas (timeline)</h3>';
    var etapas = (cur.etapas || []).slice();
    function drawEtapas() {
      var cont = $("#etapas"); if (!cont) return;
      cont.innerHTML = etapas.map(function (e, i) {
        return '<div class="card" data-i="' + i + '"><div class="row"><div class="grow"><label>Año</label><input type="text" data-f="anio" value="' + esc(e.anio) + '" placeholder="2024"></div><div class="grow"><label>Título</label><input type="text" data-f="titulo" value="' + esc(e.titulo) + '"></div></div><label>Descripción</label><textarea data-f="descripcion" maxlength="2000" style="min-height:60px">' + esc(e.descripcion) + '</textarea><div id="ei-' + i + '" style="margin-top:8px"></div><div class="row" style="margin-top:8px"><span class="sp grow"></span><button class="btn sm" data-m="-1"' + (i ? "" : " disabled") + '>↑</button><button class="btn sm" data-m="1"' + (i < etapas.length - 1 ? "" : " disabled") + '>↓</button><button class="btn sm d" data-d="1">Eliminar</button></div></div>';
      }).join("") || '<p class="card">No hay etapas. Agregá la primera.</p>';
      cont.querySelectorAll("[data-i]").forEach(function (c) { var i = +c.dataset.i;
        c.querySelectorAll("[data-f]").forEach(function (inp) { inp.onchange = function () { etapas[i][inp.dataset.f] = inp.value.trim(); }; });
        c.querySelectorAll("[data-m]").forEach(function (b) { b.onclick = function () { var j = i + +b.dataset.m, t = etapas[i]; etapas[i] = etapas[j]; etapas[j] = t; drawEtapas(); }; });
        c.querySelector("[data-d]").onclick = function () { etapas.splice(i, 1); drawEtapas(); };
        var imgWrap = $("#ei-" + i); imageField(imgWrap, e.imagen, function (u) { etapas[i].imagen = u; });
      });
    }
    v.innerHTML += '<div class="card"><div class="bar"><h3 style="margin:0">Etapas de la historia</h3><span class="sp"></span><button class="btn" id="ae">+ Agregar etapa</button></div><div id="etapas"></div></div>';
    drawEtapas();
    $("#ae").onclick = function () { etapas.push({ anio: "", titulo: "", descripcion: "", imagen: "" }); drawEtapas(); };

    /* --- Recorrido: galería (imagen, titulo, fecha, descripcion) --- */
    if (cur.recorridoTitulo) v.innerHTML += '<h3>Recorrido — Galería</h3>';
    var galeria = (cur.galeria || []).slice();
    function drawGaleria() {
      var cont = $("#galeria"); if (!cont) return;
      cont.innerHTML = galeria.map(function (g, i) {
        return '<div class="card" data-i="' + i + '"><div id="gi-' + i + '"></div><div class="row"><div class="grow"><label>Título</label><input type="text" data-f="titulo" value="' + esc(g.titulo) + '"></div><div class="grow"><label>Fecha</label><input type="text" data-f="fecha" value="' + esc(g.fecha) + '" placeholder="2024-03-15"></div></div><label>Descripción</label><textarea data-f="descripcion" maxlength="1000" style="min-height:60px">' + esc(g.descripcion) + '</textarea><div class="row" style="margin-top:8px"><span class="sp grow"></span><button class="btn sm" data-m="-1"' + (i ? "" : " disabled") + '>↑</button><button class="btn sm" data-m="1"' + (i < galeria.length - 1 ? "" : " disabled") + '>↓</button><button class="btn sm d" data-d="1">Eliminar</button></div></div>';
      }).join("") || '<p class="card">No hay imágenes. Agregá la primera.</p>';
      cont.querySelectorAll("[data-i]").forEach(function (c) { var i = +c.dataset.i;
        c.querySelectorAll("[data-f]").forEach(function (inp) { inp.onchange = function () { galeria[i][inp.dataset.f] = inp.value.trim(); }; });
        c.querySelectorAll("[data-m]").forEach(function (b) { b.onclick = function () { var j = i + +b.dataset.m, t = galeria[i]; galeria[i] = galeria[j]; galeria[j] = t; drawGaleria(); }; });
        c.querySelector("[data-d]").onclick = function () { galeria.splice(i, 1); drawGaleria(); };
        var imgWrap = $("#gi-" + i); imageField(imgWrap, g.imagen, function (u) { galeria[i].imagen = u; });
      });
    }
    v.innerHTML += '<div class="card"><div class="bar"><h3 style="margin:0">Imágenes del recorrido</h3><span class="sp"></span><button class="btn" id="ag">+ Agregar imagen</button></div><div id="galeria"></div></div>';
    drawGaleria();
    $("#ag").onclick = function () { galeria.push({ imagen: "", titulo: "", fecha: "", descripcion: "" }); drawGaleria(); };
    /* Al guardar, se serializan etapas y galeria en el objeto nosotros */
    var form = $("#nf");
    form.onsubmit = function (e) {
      e.preventDefault(); var o = {}; NOS.forEach(function (f) { o[f[0]] = $("#n-" + f[0]).value; });
      o.etapas = etapas.filter(function (e) { return e.anio && e.titulo; });
      o.galeria = galeria.filter(function (g) { return g.imagen; });
      save("nosotros", o, "Textos, historia y galería guardados ✓");
    };
  }

  /* ---------- Reseñas (moderación) ---------- */
  function vReviews(v) {
    var list = D.kv.reviews || [], order = { pendiente: 0, aprobada: 1, rechazada: 2 };
    list.sort(function (a, b) { return order[a.estado] - order[b.estado] || (a.fecha < b.fecha ? 1 : -1); });
    function stars(n) { return new Array(n + 1).join("★") + new Array(6 - n).join("☆"); }
    v.innerHTML = '<div class="bar"><h2 style="margin:0">Reseñas</h2><span class="sp"></span><button class="btn" id="ra">+ Agregar reseña</button></div><p>Las reseñas enviadas por los oyentes llegan como <b>pendientes</b> y sólo se publican cuando las aprobás. Con 6 o más aprobadas, la portada las muestra en columnas animadas.</p>' +
      (list.length ? list.map(function (r, i) { return '<div class="card item" data-i="' + i + '"><div class="row"><div class="grow"><h3>' + esc(r.nombre) + ' <small>· ' + esc(r.lugar) + '</small></h3><span style="color:#f5b400">' + stars(r.estrellas) + '</span> <span class="tag ' + (r.estado === "aprobada" ? "g" : r.estado === "rechazada" ? "r" : "a") + '">' + r.estado + '</span><p style="margin:.5em 0 0;color:var(--t)">' + esc(r.mensaje) + '</p></div><div class="row">' + (r.estado !== "aprobada" ? '<button class="btn sm p" data-s="aprobada">Aprobar</button>' : "") + (r.estado !== "rechazada" ? '<button class="btn sm" data-s="rechazada">Rechazar</button>' : "") + '<button class="btn sm d" data-s="del">Eliminar</button></div></div></div>'; }).join("") : '<p class="card">Todavía no hay reseñas.</p>');
    v.querySelectorAll("[data-i]").forEach(function (c) { var i = +c.dataset.i; c.querySelectorAll("[data-s]").forEach(function (b) { b.onclick = function () {
      var nl = list.slice(); if (b.dataset.s === "del") { if (!confirm("¿Eliminar esta reseña?")) return; nl.splice(i, 1); } else nl[i] = Object.assign({}, nl[i], { estado: b.dataset.s });
      save("reviews", nl, "Listo ✓").then(render).catch(function () {});
    }; }); });
    $("#ra").onclick = function () {
      var box = document.createElement("div"); box.className = "card"; box.innerHTML = '<h3>Agregar reseña (queda aprobada)</h3><p class="hint">Cargá sólo opiniones reales, con permiso de la persona.</p><div class="g2"><div><label>Nombre</label><input type="text" id="an"></div><div><label>Barrio / Localidad</label><input type="text" id="al"></div></div><label>Estrellas</label><select id="as">' + [5, 4, 3, 2, 1].map(function (n) { return '<option>' + n + '</option>'; }).join("") + '</select><label>Mensaje</label><textarea id="am"></textarea><p class="err" id="ae"></p><div class="row"><button class="btn p" id="ao">Agregar</button><button class="btn" id="ac">Cancelar</button></div>'; v.prepend(box);
      $("#ac").onclick = function () { box.remove(); };
      $("#ao").onclick = function () { if ($("#an").value.trim().length < 2 || $("#am").value.trim().length < 10) { $("#ae").textContent = "Completá nombre y un mensaje de al menos 10 caracteres."; return; } save("reviews", list.concat([{ id: Math.random().toString(16).slice(2, 10), nombre: $("#an").value, lugar: $("#al").value || "La Cruz", estrellas: +$("#as").value, mensaje: $("#am").value, estado: "aprobada", fecha: new Date().toISOString() }]), "Reseña agregada ✓").then(render).catch(function () {}); };
    };
  }

  /* ---------- Mensajes de contacto ---------- */
  function vMsgs(v) {
    var list = D.kv.contact || [];
    v.innerHTML = '<h2>Mensajes del formulario de contacto</h2>' + (list.length ? list.map(function (m, i) { return '<div class="card item" data-i="' + i + '"><div class="row"><div class="grow"><h3>' + esc(m.nombre) + ' <small>· <a href="mailto:' + esc(m.email) + '">' + esc(m.email) + '</a> · ' + esc(arTime(m.fecha).replace("T", " ")) + '</small> ' + (m.leido ? "" : '<span class="tag a">Nuevo</span>') + '</h3><p style="color:var(--t);margin:.4em 0 0;white-space:pre-wrap">' + esc(m.mensaje) + '</p></div><div class="row">' + (m.leido ? "" : '<button class="btn sm" data-a="read">Marcar leído</button>') + '<button class="btn sm d" data-a="del">Eliminar</button></div></div></div>'; }).join("") : '<p class="card">No hay mensajes.</p>');
    v.querySelectorAll("[data-i]").forEach(function (c) { var i = +c.dataset.i; c.querySelectorAll("[data-a]").forEach(function (b) { b.onclick = function () { var nl = list.slice(); if (b.dataset.a === "del") nl.splice(i, 1); else nl[i] = Object.assign({}, nl[i], { leido: true }); save("contact", nl, "Listo ✓").then(render).catch(function () {}); }; }); });
  }

  /* ---------- Auspiciantes Marquesina Editorial (Franja 2) ---------- */
  function vEditorialSponsors(v) {
    var list = JSON.parse(JSON.stringify((D.kv && D.kv.editorialSponsors) || [
      { nombre: "Yetapa Mates", rubro: "ARTESANÍA REGIONAL", desc: "Identidad litoraleña en cada mate", siglas: "YM", imagen: "", url: "", activo: true, orden: 0 },
      { nombre: "La Colorada", rubro: "CARNES & VINOS", desc: "Producción cruceña · Av. Juan Bra...", siglas: "LC", imagen: "", url: "", activo: true, orden: 1 },
      { nombre: "Tu marca aquí", rubro: "ESPACIO PUBLICITARIO", desc: "Consultá planes en Radio Éxito 105.1", siglas: "+", imagen: "", url: "", activo: true, orden: 2 }
    ]));
    list.sort(function (a, b) { return (a.orden || 0) - (b.orden || 0); });
    function draw() {
      v.innerHTML = '<div class="bar"><h2 style="margin:0">Auspiciantes (Franja 2 · Marquesina)</h2><span class="sp"></span><button class="btn" id="add-esp">+ Agregar</button><button class="btn p" id="sv-esp">Guardar cambios</button></div><p>Se muestra en la portada debajo de la grilla de noticias 3×8 (antes de La radio en números). Podés usar logo/imagen o iniciales.</p>' +
        (list.length ? "" : '<p class="card">No hay auspiciantes cargados en esta franja.</p>') +
        list.map(function (s, i) {
          return '<div class="card" data-ei="' + i + '">' +
            '<div class="row">' +
              '<div class="grow"><label>Nombre</label><input type="text" data-ef="nombre" value="' + esc(s.nombre || "") + '"></div>' +
              '<div class="grow"><label>Rubro (etiqueta naranja)</label><input type="text" data-ef="rubro" value="' + esc(s.rubro || "") + '" placeholder="Ej: ARTESANÍA REGIONAL"></div>' +
              '<div style="width:90px"><label>Iniciales</label><input type="text" maxlength="3" data-ef="siglas" value="' + esc(s.siglas || "") + '" placeholder="YM"></div>' +
            '</div>' +
            '<div class="row" style="margin-top:8px">' +
              '<div class="grow"><label>Descripción / Dirección</label><input type="text" data-ef="desc" value="' + esc(s.desc || "") + '"></div>' +
              '<div class="grow"><label>Enlace (opcional)</label><input type="url" data-ef="url" value="' + esc(s.url || "") + '" placeholder="https://…"></div>' +
            '</div>' +
            '<div id="esp-img-' + i + '" style="margin-top:8px"></div>' +
            '<div class="row" style="margin-top:8px"><label class="chk" style="margin:0"><input type="checkbox" data-ef="activo"' + (s.activo !== false ? " checked" : "") + '> Activo</label><span class="sp grow"></span><button class="btn sm" data-em="-1"' + (i ? "" : " disabled") + '>↑</button><button class="btn sm" data-em="1"' + (i < list.length - 1 ? "" : " disabled") + '>↓</button><button class="btn sm d" data-ed="1">Quitar</button></div>' +
          '</div>';
        }).join("");
      v.querySelectorAll("[data-ei]").forEach(function (c) {
        var i = +c.dataset.ei;
        c.querySelectorAll("[data-ef]").forEach(function (inp) {
          inp.onchange = function () { list[i][inp.dataset.ef] = inp.type === "checkbox" ? inp.checked : inp.value.trim(); };
        });
        imageField($("#esp-img-" + i), list[i].imagen || "", function (u) { list[i].imagen = u; });
        c.querySelectorAll("[data-em]").forEach(function (b) {
          b.onclick = function () { var d = +b.dataset.em, t = list[i]; list[i] = list[i + d]; list[i + d] = t; draw(); };
        });
        c.querySelector("[data-ed]").onclick = function () { list.splice(i, 1); draw(); };
      });
      $("#add-esp").onclick = function () {
        list.push({ nombre: "Nuevo auspiciante", rubro: "RUBRO COMERCIAL", desc: "La Cruz, Corrientes", siglas: "RE", imagen: "", url: "", activo: true, orden: list.length });
        draw();
      };
      $("#sv-esp").onclick = function () {
        list.forEach(function (s, i) { s.orden = i; });
        save("editorialSponsors", list, "Franja 2 de auspiciantes guardada ✓");
      };
    }
    draw();
  }

  /* ---------- Equipo ---------- */
  function vTeam(v) {
    var cur = D.kv.team || [];
    v.innerHTML = '<div class="bar"><h2 style="margin:0">Equipo</h2><span class="sp"></span><button class="btn p" id="nt">+ Agregar integrante</button></div>' +
      (cur.length ? cur.map(function (t, i) {
        return '<div class="card item row" data-i="' + i + '"><img class="thumb" alt="" src="' + esc(t.foto || "/assets/img/logo-blanco.png") + '"' + (t.foto ? "" : ' style="object-fit:contain;padding:8px"') + '><div class="grow"><h3>' + esc(t.nombre) + '</h3><small>' + esc(t.rol) + '</small><p style="margin:.4em 0 0;color:var(--t)">' + esc(t.bio || "") + '</p></div><button class="btn sm" data-e="' + i + '">Editar</button><button class="btn sm d" data-x="' + i + '">Eliminar</button></div>';
      }).join("") : '<p class="card">No hay integrantes. Agregá el primero.</p>');
    v.querySelectorAll("[data-e]").forEach(function (b) { b.onclick = function () { editTeam(v, +b.dataset.e); }; });
    v.querySelectorAll("[data-x]").forEach(function (b) { b.onclick = function () {
      var i = +b.dataset.x, nm = cur[i].nombre; if (!confirm("¿Eliminar a «" + nm + "»?")) return;
      var nl = cur.slice(); nl.splice(i, 1); save("team", nl, "Integrante eliminado").then(render).catch(function () {});
    }; });
    $("#nt").onclick = function () { editTeam(v, null); };
    function editTeam(v, i) {
      var isNew = i == null, t = isNew ? { id: "", nombre: "", rol: "", bio: "", foto: "", orden: cur.length } : Object.assign({}, cur[i]);
      var foto = t.foto || "";
      v.innerHTML = '<div class="bar"><h2 style="margin:0">' + (isNew ? "Nuevo integrante" : "Editar integrante") + '</h2><span class="sp"></span><button class="btn" id="bk">← Volver</button></div><form class="card" id="tf" novalidate>' +
        '<label for="tn">Nombre</label><input id="tn" type="text" maxlength="80" value="' + esc(t.nombre) + '" required>' +
        '<label for="tr">Rol</label><input id="tr" type="text" maxlength="80" value="' + esc(t.rol) + '" required>' +
        '<label for="tb">Bio</label><textarea id="tb" maxlength="1500" style="min-height:80px">' + esc(t.bio) + '</textarea>' +
        '<div id="tf-img"></div><p class="err" id="te"></p><div class="row"><button class="btn p" type="submit">Guardar</button><button class="btn" type="button" id="tc">Cancelar</button></div></form>';
      imageField($("#tf-img"), foto, function (u) { foto = u; });
      $("#tc").onclick = function () { vTeam(v); };
      $("#tf").onsubmit = function (e) {
        e.preventDefault();
        var n = $("#tn").value.trim(), r = $("#tr").value.trim(), b = $("#tb").value.trim();
        if (!n || !r) { $("#te").textContent = "Nombre y rol son obligatorios."; return; }
        var nl = cur.slice();
        if (isNew) { nl.push({ id: t.id, nombre: n, rol: r, bio: b, foto: foto, orden: nl.length }); }
        else { nl[i] = Object.assign({}, nl[i], { nombre: n, rol: r, bio: b, foto: foto }); }
        nl.sort(function (a, b) { return a.orden - b.orden; });
        save("team", nl, "Integrante guardado ✓").then(render).catch(function () {});
      };
    }
  }

  /* ---------- Streaming ---------- */
  function vStream(v) {
    var cur = D.kv.stream ? D.kv.stream.url : D.seed.stream.url;
    v.innerHTML = '<h2>Streaming en vivo</h2><form class="card" id="sf" novalidate><label for="su">URL del streaming</label><input id="su" type="url" value="' + esc(cur) + '" placeholder="https://…/stream"><p class="hint">Si lo dejás vacío, el reproductor muestra «Transmisión en preparación». Si el sitio usa https, el stream también debería ser https (el navegador bloquea los http).</p><p class="err" id="se"></p><div class="row"><button class="btn p" type="submit">Guardar</button>' + (D.kv.stream ? '<button class="btn" type="button" id="sr">Volver al original</button>' : "") + '</div></form>';
    $("#sf").onsubmit = function (e) { e.preventDefault(); var u = $("#su").value.trim(); if (u && !/^https?:\/\//i.test(u)) { $("#se").textContent = "Debe empezar con http:// o https://"; return; } save("stream", { url: u }, u ? "Streaming actualizado ✓" : "Streaming vacío: se mostrará «Transmisión en preparación»"); };
    if ($("#sr")) $("#sr").onclick = function () { api("DELETE", "/api/admin/stream").then(function () { D.kv.stream = null; render(); }); };
  }

  start();
})();
