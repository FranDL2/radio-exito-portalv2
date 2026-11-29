const crypto = require("crypto"), store = require("./_lib/store"), { text } = require("./_lib/sanitize"), { ip, limited, send } = require("./_lib/http");
module.exports = async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { error: "method" });
  const b = req.body || {};
  if (b.web || b["bot-field"]) return send(res, 201, { ok: true });
  if (limited("con:" + ip(req), 5, 3600 * 1000)) return send(res, 429, { error: "Demasiados envíos. Probá más tarde." });
  const nombre = text(b.nombre || b.name, 80), email = text(b.email, 120), mensaje = text(b.mensaje || b.message, 2000);
  if (nombre.length < 2 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || mensaje.length < 5) return send(res, 400, { error: "Revisá los datos del formulario." });
  try {
    const list = (await store.get("re:contact")) || [];
    list.unshift({ id: crypto.randomBytes(6).toString("hex"), nombre, email, mensaje, fecha: new Date().toISOString(), leido: false });
    await store.set("re:contact", list.slice(0, 300));
    return send(res, 201, { ok: true });
  } catch (e) { return send(res, 503, { error: "No pudimos enviar tu mensaje en este momento." }); }
};
