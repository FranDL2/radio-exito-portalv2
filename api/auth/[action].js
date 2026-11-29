const crypto = require("crypto");
const { sign, setSession, session, csrfOk, ip, limited, send } = require("../_lib/http");
const eq = (a, b) => { const x = crypto.createHash("sha256").update(String(a)).digest(), y = crypto.createHash("sha256").update(String(b)).digest(); return crypto.timingSafeEqual(x, y); };

module.exports = async (req, res) => {
  const action = req.query.action;
  if (action === "me" && (req.method === "GET" || req.method === "HEAD")) { const s = session(req); return s ? send(res, 200, { email: s.email }) : send(res, 401, { error: "no_session" }); }
  if (action === "logout" && req.method === "POST") { setSession(req, res, "", 0); return send(res, 200, { ok: true }); }
  if (action === "login" && req.method === "POST") {
    if (!csrfOk(req)) return send(res, 400, { error: "bad_request" });
    if (limited("login:" + ip(req), 8, 15 * 60 * 1000)) return send(res, 429, { error: "Demasiados intentos. Esperá unos minutos." });
    const { email = "", password = "" } = req.body || {};
    const users = [[process.env.ADMIN_1_EMAIL, process.env.ADMIN_1_PASS], [process.env.ADMIN_2_EMAIL, process.env.ADMIN_2_PASS]].filter((u) => u[0] && u[1]);
    if (!users.length || (process.env.JWT_SECRET || "").length < 16) return send(res, 500, { error: "El servidor no está configurado (faltan variables de entorno)." });
    const e = String(email).trim().toLowerCase();
    const found = users.find((u) => eq(u[0].trim().toLowerCase(), e) & eq(u[1], password));
    if (!found) return send(res, 401, { error: "Correo o contraseña incorrectos." });
    setSession(req, res, sign({ email: found[0].trim().toLowerCase() }), 7 * 86400);
    return send(res, 200, { email: found[0].trim().toLowerCase() });
  }
  return send(res, 404, { error: "not_found" });
};
