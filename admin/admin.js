/* Panel /admin de Radio Éxito — sin dependencias. Habla con /api/auth/* y /api/admin/*. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var app = $("#app"), D = null, tab = "noticias", user = "";
  var DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
  var TABS = [["noticias", "Noticias"], ["sponsors", "Sponsors y banners"], ["hero", "Banner principal"], ["programas", "Programación"], ["nosotros", "Nosotros"], ["equipo", "Equipo"], ["resenas", "Reseñas"], ["mensajes", "Mensajes"], ["stream", "Streaming"]];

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
    ({ noticias: vNews, sponsors: vSponsors, hero: vHero, programas: vPrograms, nosotros: vNos, equipo: vTeam, resenas: vReviews, mensajes: vMsgs, stream: vStream })[tab]($("#view"));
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
  var catName = function (s) { var c = D.seed.categorias.filter(function (x) { return x.slug === s; })[0]; return c ? c.nombre : s; };
  function vNews(v) {
    var list = allNews();
    v.innerHTML = '<div class="bar"><h2 style="margin:0">Noticias <small class="hint">(' + list.length + ')</small></h2><span class="sp"></span><button class="btn p" id="nn">+ Nueva noticia</button></div>' +
      (list.length ? list.map(function (n) { return '<div class="card item row"><img class="thumb" alt="" src="' + esc(n.imagen || "/assets/img/logo-blanco.png") + '"' + (n.imagen ? "" : ' style="object-fit:contain;padding:8px"') + '><div class="grow"><h3>' + esc(n.title) + '</h3><small>' + esc(catName(n.categoria)) + ' · ' + esc(arTime(n.fecha).replace("T", " ")) + '</small><br><span class="tag ' + (n.estado === "Nueva" ? "g" : n.estado === "Editada" ? "a" : "") + '">' + n.estado + '</span>' + (Date.parse(n.fechaPublicacion || n.fecha) > Date.now() ? '<span class="tag r">Programada</span>' : "") + (n.destacada ? '<span class="tag a">Destacada</span>' : "") + (n.ultimaHora ? '<span class="tag r">Última hora</span>' : "") + '</div><button class="btn sm" data-e="' + esc(n.id) + '">Editar</button><button class="btn sm d" data-x="' + esc(n.id) + '">Eliminar</button></div>'; }).join("") : '<p class="card">No hay noticias. Creá la primera con «Nueva noticia».</p>');
    $("#nn").onclick = function () { editNews(v, null); };
    v.querySelectorAll("[data-e]").forEach(function (b) { b.onclick = function () { editNews(v, list.filter(function (n) { return n.id === b.dataset.e; })[0]); }; });
    v.querySelectorAll("[data-x]").forEach(function (b) { b.onclick = function () {
      var n = list.filter(function (x) { return x.id === b.dataset.x; })[0]; if (!confirm("¿Eliminar «" + n.title + "»?")) return;
      var kv = (D.kv.news || []).filter(function (o) { return o.id !== n.id; }); if (n.base) kv.push({ id: n.id, deleted: true });
      save("news", kv, "Noticia eliminada").then(function () { render(); }).catch(function () {});
    }; });
  }
  function editNews(v, n) {
    var isNew = !n; n = n || { id: "", title: "", resumen: "", categoria: "", fecha: new Date().toISOString(), destacada: false, ultimaHora: false, imagen: "", html: "" };
    var imagen = n.imagen || "", catAuto = !n.categoria;

    // Font stacks, sizes, and color presets
    var FONTS = [
      ["system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", "Sans moderna (Sistema)"],
      ["'Merriweather', Georgia, serif", "Merriweather"],
      ["'Playfair Display', Georgia, serif", "Playfair Display"],
      ["'Cormorant Garamond', Georgia, serif", "Cormorant Garamond"],
      ["'Libre Baskerville', Georgia, serif", "Libre Baskerville"],
      ["'Source Serif 4', Georgia, serif", "Source Serif 4"],
      ["'Roboto Slab', Georgia, serif", "Roboto Slab"],
      ["'Instrument Sans', 'Segoe UI', sans-serif", "Instrument Sans"],
      ["'Inter', 'Segoe UI', sans-serif", "Inter"],
      ["'DM Sans', 'Segoe UI', sans-serif", "DM Sans"],
      ["'Montserrat', 'Segoe UI', sans-serif", "Montserrat"],
      ["'Outfit', 'Segoe UI', sans-serif", "Outfit"],
      ["'Plus Jakarta Sans', 'Segoe UI', sans-serif", "Plus Jakarta Sans"],
      ["'Space Grotesk', 'Segoe UI', sans-serif", "Space Grotesk"],
      ["'Bricolage Grotesque', 'Segoe UI', sans-serif", "Bricolage Grotesque"],
      ["'Bebas Neue', 'Arial Black', sans-serif", "Bebas Neue"],
      ["'Anton', 'Arial Black', sans-serif", "Anton"],
      ["'Oswald', 'Arial Black', sans-serif", "Oswald"],
      ["'Permanent Marker', cursive", "Permanent Marker"],
      ["'Fira Code', 'Fira Mono', monospace", "Fira Code"],
      ["'JetBrains Mono', 'Fira Mono', monospace", "JetBrains Mono"],
      ["'Space Mono', 'Fira Mono', monospace", "Space Mono"],
      ["'IBM Plex Mono', 'Fira Mono', monospace", "IBM Plex Mono"]
    ];
    var SIZES = [
      ["0.75rem", "XS (0.75rem)"],
      ["0.875rem", "SM (0.875rem)"],
      ["1rem", "Base (1rem)"],
      ["1.125rem", "LG (1.125rem)"],
      ["1.25rem", "XL (1.25rem)"],
      ["1.5rem", "2XL (1.5rem)"],
      ["2rem", "3XL (2rem)"]
    ];
    var PRESET_COLORS = [
      ["#000000", "Negro"], ["#1F2937", "Gris 900"], ["#374151", "Gris 700"],
      ["#6B7280", "Gris 500"], ["#9CA3AF", "Gris 400"], ["#D1D5DB", "Gris 300"],
      ["#F97316", "Naranja Radio Éxito"], ["#EF4444", "Rojo Urgente"],
      ["#FACC15", "Amarillo"], ["#22C55E", "Verde"], ["#3B82F6", "Azul"], ["#8B5CF6", "Violeta"]
    ];
    var HILITE_COLORS = [
      ["#FFF3E0", "Naranja suave"], ["#FEF9C3", "Amarillo suave"], ["#FEF2F2", "Rojo suave"],
      ["#F0FDF4", "Verde suave"], ["#EFF6FF", "Azul suave"], ["#F5F3FF", "Violeta suave"],
      ["#FDF2F8", "Rosa suave"], ["transparent", "Quitar resaltado"]
    ];

    v.innerHTML = '<div class="bar"><h2 style="margin:0">' + (isNew ? "Nueva noticia" : "Editar noticia") + '</h2><span class="sp"></span><button class="btn" id="bk">← Volver</button></div><form class="card" id="nf" novalidate>' +
      '<label for="nt">Título</label><input id="nt" type="text" maxlength="200" value="' + esc(n.title) + '" required><label for="nr">Copete</label><textarea id="nr" maxlength="500" style="min-height:70px">' + esc(n.resumen) + '</textarea>' +
      '<div class="g2"><div><label for="nc">Categoría / Sección</label><select id="nc">' + D.seed.categorias.map(function (c) { return '<option value="' + c.slug + '"' + (c.slug === n.categoria ? " selected" : "") + '>' + esc(c.nombre) + '</option>'; }).join("") + '</select><p class="hint" id="ch">' + (catAuto ? "Detectada automáticamente según el texto. Podés cambiarla." : "") + '</p></div><div><label for="nd">Fecha y hora</label><input id="nd" type="datetime-local" value="' + arTime(n.fecha) + '"></div></div>' +
      '<label class="chk"><input id="ndest" type="checkbox"' + (n.destacada ? " checked" : "") + '> Destacada (aparece en «Noticias destacadas»)</label><label class="chk"><input id="nuh" type="checkbox"' + (n.ultimaHora ? " checked" : "") + '> Marcar como «Última hora»</label><div id="img"></div>' +
      '<label>Cuerpo de la nota</label><div class="tb" role="toolbar" aria-label="Formato">' +
      // Group 1: Typography
      '<select data-c="fontName" title="Fuente" aria-label="Fuente">' + FONTS.map(function (f) { return '<option value="' + f[0] + '">' + f[1] + '</option>'; }).join("") + '</select>' +
      '<select data-c="fontSize" title="Tamaño" aria-label="Tamaño">' + SIZES.map(function (s) { return '<option value="' + s[0] + '">' + s[1] + '</option>'; }).join("") + '</select>' +
      '<span class="divider" aria-hidden="true"></span>' +
      // Group 2: Basic formats
      '<button type="button" data-c="bold" title="Negrita"><b>N</b></button>' +
      '<button type="button" data-c="italic" title="Cursiva"><i>C</i></button>' +
      '<button type="button" data-c="underline" title="Subrayado"><u>S</u></button>' +
      '<button type="button" data-c="strikeThrough" title="Tachado">S̶</button>' +
      '<button type="button" data-c="uppercase" title="MAYÚSCULAS">AA</button>' +
      '<button type="button" data-c="lowercase" title="minúsculas">aa</button>' +
      '<span class="divider" aria-hidden="true"></span>' +
      // Group 3: Alignment
      '<button type="button" data-c="justifyLeft" title="Alinear izquierda">⬛</button>' +
      '<button type="button" data-c="justifyCenter" title="Centrar">⬜</button>' +
      '<button type="button" data-c="justifyRight" title="Alinear derecha">⬛</button>' +
      '<button type="button" data-c="justifyFull" title="Justificar">☐</button>' +
      '<span class="divider" aria-hidden="true"></span>' +
      // Group 4: Structure
      '<button type="button" data-c="formatBlock" data-value="h2" title="Subtítulo H2">H2</button>' +
      '<button type="button" data-c="formatBlock" data-value="h3" title="Subtítulo H3">H3</button>' +
      '<button type="button" data-c="formatBlock" data-value="blockquote" title="Cita">❝</button>' +
      '<button type="button" data-c="insertUnorderedList" title="Lista con viñetas">•</button>' +
      '<button type="button" data-c="insertOrderedList" title="Lista numerada">1.</button>' +
      '<button type="button" data-c="insertHorizontalRule" title="Línea horizontal">—</button>' +
      '<button type="button" data-c="keyFact" title="Dato Clave">⚡</button>' +
      '<span class="divider" aria-hidden="true"></span>' +
      // Group 5: Color
      '<div style="display:inline-flex;align-items:center;gap:4px"><span class="color-btn" style="background:#F97316" data-color="#F97316" title="Color texto: Naranja"></span><input type="color" data-c="foreColor" title="Color de texto" aria-label="Color de texto"></div>' +
      '<div style="display:inline-flex;align-items:center;gap:4px"><span class="color-btn" style="background:#FFF3E0" data-hilite="#FFF3E0" title="Resaltar: Naranja"></span><input type="color" data-c="hiliteColor" title="Color de resaltado" aria-label="Color de resaltado"></div>' +
      '<span class="divider" aria-hidden="true"></span>' +
      // Group 6: Media
      '<button type="button" data-c="insertImage" title="Insertar imagen">🖼</button>' +
      '<button type="button" data-c="insertYouTube" title="Insertar video de YouTube">▶</button>' +
      '<button type="button" data-c="createLink" title="Enlace">🔗</button>' +
      '<button type="button" data-c="unlink" title="Quitar enlace">🔗̸</button>' +
      '<span class="divider" aria-hidden="true"></span>' +
      // Group 7: History
      '<button type="button" data-c="undo" title="Deshacer (Ctrl+Z)">↶</button>' +
      '<button type="button" data-c="redo" title="Rehacer (Ctrl+Y)">↷</button>' +
      '<button type="button" data-c="clean" title="Limpiar formato">Limpiar</button>' +
      '</div><div class="editor" id="ed" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Cuerpo de la nota">' + (n.html || "<p><br></p>") + '</div>' +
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

    var ed = $("#ed"); try { document.execCommand("defaultParagraphSeparator", false, "p"); } catch (e) { /* ok */ }
    function auto() { if (!catAuto) return; var c = detect($("#nt").value + " " + $("#nr").value + " " + ed.textContent); $("#nc").value = c; $("#ch").textContent = "Detectada automáticamente: " + catName(c) + ". Podés cambiarla."; }
    $("#nt").oninput = auto; $("#nr").oninput = auto; ed.oninput = auto; $("#nc").onchange = function () { catAuto = false; $("#ch").textContent = ""; };
    if (catAuto) auto();
    ed.addEventListener("paste", function (e) { e.preventDefault(); document.execCommand("insertText", false, (e.clipboardData || window.clipboardData).getData("text/plain")); });
    function updateWordCount() { var t = ed.textContent.trim(); var w = t ? t.split(/\s+/).length : 0; var m = Math.max(1, Math.ceil(w / 200)); $("#wc").textContent = w + " palabras · " + m + " min lectura"; }
    ed.addEventListener("input", updateWordCount); updateWordCount();
    v.querySelectorAll(".tb button").forEach(function (b) { b.onmousedown = function (e) { e.preventDefault(); }; b.onclick = function () {
      ed.focus(); var c = b.dataset.c, v = b.dataset.value, X = function (a, p) { document.execCommand(a, false, p); };
      if (c === "formatBlock" && v) X("formatBlock", "<" + v + ">"); else if (c === "keyFact") { X("insertHTML", '<div class="key-fact" style="background:#FFF3E0;border-left:4px solid #F97316;padding:12px 16px;margin:12px 0;border-radius:0 8px 8px 0;font-size:0.95rem;line-height:1.6"><strong style="color:#C2410C">Dato Clave:</strong> <span style="color:#78350F">Escribí el dato aquí</span></div>'); }
      else if (c === "insertYouTube") { var u = prompt("URL del video de YouTube (https://youtu.be/… o https://www.youtube.com/watch?v=…)"); if (u) { var m = u.match(/(?:youtu\.be\/|youtube\.com\/watch\?v=)([^&?#]+)/); if (m) X("insertHTML", '<figure class="video-container" style="margin:16px 0;max-width:100%"><iframe width="560" height="315" src="https://www.youtube.com/embed/' + m[1] + '" title="Video de YouTube" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen style="width:100%;height:auto;aspect-ratio:16/9;border-radius:8px"></iframe></figure>'); else toast("URL de YouTube no válida", true); } }
      else if (c === "insertImage") { var u = prompt("URL de la imagen (https://…)"); if (u && /^https?:\/\//i.test(u)) X("insertHTML", '<figure style="margin:16px 0;text-align:center"><img src="' + u + '" alt="" style="max-width:100%;height:auto;border-radius:8px"><figcaption style="font-size:0.8rem;color:var(--m);margin-top:6px">Pie de foto</figcaption></figure>'); else if (u) toast("La URL debe empezar con https://", true); }
      else if (c === "createLink") { var u = prompt("Dirección del enlace (https://…)"); if (u && /^(https?:\/\/|mailto:)/i.test(u.trim())) X("createLink", u.trim()); else if (u) toast("El enlace debe empezar con https://", true); }
      else if (c === "clean") { X("removeFormat"); X("formatBlock", "<p>"); } else X(c);
    }; });
    $("#bk").onclick = function () { render(); };
    if ($("#rs")) $("#rs").onclick = function () { save("news", (D.kv.news || []).filter(function (o) { return o.id !== n.id; }), "Versión original restaurada").then(render); };
    $("#nf").onsubmit = function (e) {
      e.preventDefault(); var title = $("#nt").value.trim(); if (title.length < 3) { $("#ne").textContent = "Escribí el título."; return; }
      var id = n.id || (title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90) + "-" + Date.now().toString(36).slice(-4));
var cuando = getF(), futuro = $("#pfut").checked;
if (!cuando) { $("#ne").textContent = "La fecha no es válida."; return; }
if (futuro && cuando <= Date.now()) { $("#ne").textContent = "Para programar, elegí una fecha y hora futuras."; return; }
if (!futuro && cuando > Date.now()) cuando = new Date();
var cat = $("#nc").value, iso = cuando.toISOString();
var extras = Array.from(v.querySelectorAll(".cx")).map(function (s) { return s.value; }).filter(function (c, i, a) { return c && c !== cat && a.indexOf(c) === i; });
var item = { id: id, title: title, resumen: $("#nr").value.trim(), categoria: cat, categoriasExtras: extras, fecha: iso, fechaPublicacion: iso, destacada: $("#ndest").checked, ultimaHora: $("#nuh").checked, imagen: imagen, html: ed.innerHTML };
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
