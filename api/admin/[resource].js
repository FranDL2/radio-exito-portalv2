const crypto = require("crypto"), store = require("../_lib/store"), { seed } = require("../_lib/content");
const { session, csrfOk, send } = require("../_lib/http"), S = require("../_lib/sanitize");
const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const NOS = ["titulo", "resumen", "intro", "historiaTitulo", "historiaResumen", "historiaVacia", "recorridoTitulo", "recorridoResumen", "recorridoVacio", "misionResumen", "misionTitulo", "misionTexto", "visionTitulo", "visionTexto", "compromisoTitulo", "compromisoTexto"];
const hhmm = (v) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : null);
const arr = (v, n) => { if (!Array.isArray(v) || v.length > n) throw new Error("Lista inválida."); return v; };
const rid = () => crypto.randomBytes(6).toString("hex");

const VALID = {
  async news(v, req) {
    const kvCats = await store.get("re:categorias"); const baseCats = (await seed(req)).categorias; const activeCats = Array.isArray(kvCats) && kvCats.length ? kvCats : baseCats; const cats = Array.from(new Set(activeCats.concat(baseCats).map((c) => c.slug)));
    return arr(v, 400).map((n) => {
      const id = String(n.id || "");
      if (!/^[a-z0-9][a-z0-9-]{0,119}$/.test(id)) throw new Error("Identificador de nota inválido.");
      if (n.deleted) return { id, deleted: true };
      const fecha = new Date(n.fecha); if (isNaN(fecha)) throw new Error("Fecha inválida en «" + S.text(n.title, 40) + "».");
      const catSlug = cats.includes(n.categoria) ? n.categoria : (cats[0] || "la-cruz");
      const title = S.text(n.title, 200); if (title.length < 3) throw new Error("Falta el título de una nota.");
      return { id, title, resumen: S.text(n.resumen, 500), categoria: catSlug, fecha: fecha.toISOString(), destacada: !!n.destacada, ultimaHora: !!n.ultimaHora, imagen: S.safeUrl(n.imagen), html: S.html(n.html) };
    });
  },
  async categorias(v) {
    const out = [], seen = new Set();
    arr(v, 50).forEach((c) => {
      const nombre = S.text(c && c.nombre, 60).trim();
      const slug = String((c && c.slug) || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
      if (!nombre || !slug || slug === "tapas-de-diarios" || seen.has(slug)) return;
      seen.add(slug);
      out.push({ nombre, slug });
    });
    if (!out.length) throw new Error("Debe quedar al menos una categoría activa.");
    return out;
  },
  async editorialSponsors(v) {
    return arr(v, 60).map((s, i) => ({
      id: String(s.id || rid()).slice(0, 30),
      nombre: S.text(s.nombre, 80),
      rubro: S.text(s.rubro, 60),
      desc: S.text(s.desc, 120),
      siglas: S.text(s.siglas, 4),
      imagen: S.safeUrl(s.imagen),
      url: S.safeUrl(s.url),
      activo: s.activo !== false,
      orden: parseInt(s.orden, 10) || i
    })).filter((s) => s.nombre);
  },
  async publicidades(v) {
    return arr(v, 80).map((s, i) => ({ id: String(s.id || rid()).slice(0, 30), nombre: S.text(s.nombre, 80), whatsapp: S.text(s.whatsapp, 40), imagen: S.safeUrl(s.imagen), url: S.safeUrl(s.url), activo: s.activo !== false, orden: parseInt(s.orden, 10) || i })).filter((s) => s.imagen);
  },
  async sponsors(v) {
    return arr(v, 60).map((s, i) => ({ id: String(s.id || rid()).slice(0, 30), nombre: S.text(s.nombre, 80), imagen: S.safeUrl(s.imagen), url: S.safeUrl(s.url), activo: s.activo !== false, orden: parseInt(s.orden, 10) || i, posicion: "home" })).filter((s) => s.imagen);
  },
  async hero(v) { return { imagen: S.safeUrl(v.imagen), titulo: S.text(v.titulo, 200), url: S.safeUrl(v.url) || "/noticias/" }; },
  async programs(v) {
    return arr(v, 80).map((p) => {
      const a = hhmm(p.horaInicio), b = hhmm(p.horaFin), nombre = S.text(p.nombre, 80);
      if (!nombre || !a || !b) throw new Error("Cada programa necesita nombre y horario (HH:MM).");
      return { id: String(p.id || rid()).slice(0, 40), nombre, dias: (Array.isArray(p.dias) ? p.dias : []).filter((d) => DIAS.includes(d)), horaInicio: a, horaFin: b, conductor: S.text(p.conductor, 120), descripcion: S.text(p.descripcion, 600), foto: S.safeUrl(p.foto), url: "/programacion.html" };
    });
  },
  async nosotros(v) {
    const o = {};
    NOS.forEach((k) => { if (v[k] != null) o[k] = S.text(v[k], 2000); });
    if (Array.isArray(v.etapas)) {
      o.etapas = arr(v.etapas, 30).map((e) => ({
        anio: S.text(e.anio, 20),
        titulo: S.text(e.titulo, 120),
        descripcion: S.text(e.descripcion, 2000),
        imagen: S.safeUrl(e.imagen)
      })).filter((e) => e.anio && e.titulo);
    }
    if (Array.isArray(v.galeria)) {
      o.galeria = arr(v.galeria, 50).map((g) => ({
        imagen: S.safeUrl(g.imagen),
        titulo: S.text(g.titulo, 120),
        fecha: S.text(g.fecha, 40),
        descripcion: S.text(g.descripcion, 1000)
      })).filter((g) => g.imagen);
    }
    return o;
  },
  async stream(v) { return { url: S.safeUrl(v.url) }; },
  async team(v) {
    return arr(v, 50).map((t, i) => ({
      id: String(t.id || rid()).slice(0, 30),
      nombre: S.text(t.nombre, 80),
      rol: S.text(t.rol, 80),
      bio: S.text(t.bio, 1500),
      foto: S.safeUrl(t.foto),
      orden: parseInt(t.orden, 10) || i
    })).sort((a, b) => a.orden - b.orden);
  },
  async reviews(v) {
    return arr(v, 500).map((r) => ({ id: String(r.id || rid()).slice(0, 20), nombre: S.text(r.nombre, 60), lugar: S.text(r.lugar, 60), estrellas: Math.min(5, Math.max(1, parseInt(r.estrellas, 10) || 5)), mensaje: S.text(r.mensaje, 600), estado: ["pendiente", "aprobada", "rechazada"].includes(r.estado) ? r.estado : "pendiente", fecha: r.fecha || new Date().toISOString() }));
  },
  async contact(v) { return arr(v, 300).map((m) => ({ id: String(m.id).slice(0, 20), nombre: S.text(m.nombre, 80), email: S.text(m.email, 120), mensaje: S.text(m.mensaje, 2000), fecha: m.fecha, leido: !!m.leido })); }
};

module.exports = async (req, res) => {
  if (!session(req)) return send(res, 401, { error: "no_session" });
  const r = req.query.resource;
  try {
    if (r === "data" && req.method === "GET") {
      try {
        const keys = ["news", "sponsors", "publicidades", "hero", "programs", "nosotros", "stream", "reviews", "contact", "team", "categorias", "editorialSponsors"];
        const vals = await Promise.all(keys.map((k) => store.get("re:" + k).catch(() => null)));
        const kv = {}; keys.forEach((k, i) => (kv[k] = vals[i]));
        let seedData;
        try { seedData = await seed(req); } catch (e) { seedData = { categorias: [], news: [], sponsors: [], hero: {}, programs: [], nosotros: {}, stream: {} }; }
        return send(res, 200, { kv, seed: seedData, storage: store.usingKV ? "kv" : "archivo" });
      } catch (e) {
        return send(res, 500, { error: "Error al obtener datos de administración: " + (e.message || "Error desconocido") });
      }
    }
    if (!csrfOk(req)) return send(res, 400, { error: "bad_request" });
    if (r === "upload" && req.method === "POST") {
      const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String((req.body || {}).dataUrl || ""));
      if (!m) return send(res, 400, { error: "Formato de imagen no permitido (JPG, PNG o WebP)." });
      if (Buffer.from(m[2], "base64").length > 900 * 1024) return send(res, 413, { error: "La imagen es demasiado pesada (máx. 900 KB)." });
      const id = crypto.randomBytes(8).toString("hex"); await store.set("re:img:" + id, { type: m[1], b64: m[2] });
      return send(res, 200, { url: "/api/img?id=" + id });
    }
    if (VALID[r] && req.method === "PUT") {
      const value = await VALID[r]((req.body || {}).value, req);
      await store.set("re:" + r, value); return send(res, 200, { ok: true });
    }
    if (VALID[r] && req.method === "DELETE") { await store.del("re:" + r); return send(res, 200, { ok: true }); } // vuelve al contenido base
    return send(res, 404, { error: "not_found" });
  } catch (e) {
    if (e.code === "storage_unavailable") return send(res, 503, { error: "No hay almacenamiento configurado: en Vercel conectá una base KV (Upstash Redis)." });
    return send(res, 400, { error: e.message || "Datos inválidos." });
  }
};
