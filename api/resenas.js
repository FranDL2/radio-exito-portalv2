const crypto = require("crypto"), store = require("./_lib/store"), { text } = require("./_lib/sanitize"), { ip, limited, send } = require("./_lib/http");
module.exports = async (req, res) => {
  if (req.method === "GET") { const r = ((await store.get("re:reviews")) || []).filter((x) => x.estado === "aprobada").map(({ nombre, lugar, estrellas, mensaje }) => ({ nombre, lugar, estrellas, mensaje })); res.setHeader("Cache-Control", "max-age=0, must-revalidate"); return res.status(200).json(r); }
  if (req.method !== "POST") return send(res, 405, { error: "method" });
  const b = req.body || {};
  if (b.web) return send(res, 201, { ok: true });                       // honeypot: los bots completan este campo
  if (limited("rev:" + ip(req), 3, 3600 * 1000)) return send(res, 429, { error: "Ya enviaste varios mensajes. Probá más tarde." });
  const nombre = text(b.nombre, 60), lugar = text(b.lugar, 60), mensaje = text(b.mensaje, 600), estrellas = parseInt(b.estrellas, 10);
  if (nombre.length < 2) return send(res, 400, { error: "Escribí tu nombre." });
  if (lugar.length < 2) return send(res, 400, { error: "Indicá tu barrio o localidad." });
  if (!(estrellas >= 1 && estrellas <= 5)) return send(res, 400, { error: "Elegí de 1 a 5 estrellas." });
  if (mensaje.length < 10) return send(res, 400, { error: "El mensaje es muy corto (mínimo 10 caracteres)." });
  try {
    const list = (await store.get("re:reviews")) || [];
    if (list.filter((r) => r.estado === "pendiente").length >= 200) return send(res, 503, { error: "Hay muchos mensajes por revisar. Probá más tarde." });
    list.push({ id: crypto.randomBytes(6).toString("hex"), nombre, lugar, estrellas, mensaje, estado: "pendiente", fecha: new Date().toISOString() });
    await store.set("re:reviews", list);
    return send(res, 201, { ok: true });
  } catch (e) { return send(res, 503, { error: "No pudimos guardar tu mensaje en este momento." }); }
};
