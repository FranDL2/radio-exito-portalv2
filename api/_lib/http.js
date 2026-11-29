const crypto = require("crypto");
const b64 = (b) => Buffer.from(b).toString("base64url");
const SECRET = () => process.env.JWT_SECRET || "";

function sign(payload, days = 7) {
  const s = SECRET(); if (s.length < 16) throw new Error("jwt_secret_missing");
  const h = b64(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const p = b64(JSON.stringify({ ...payload, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + days * 86400 }));
  return h + "." + p + "." + crypto.createHmac("sha256", s).update(h + "." + p).digest("base64url");
}
function verify(token) {
  try {
    const s = SECRET(); if (s.length < 16 || !token) return null;
    const [h, p, sig] = String(token).split("."); if (!sig) return null;
    const exp = crypto.createHmac("sha256", s).update(h + "." + p).digest("base64url");
    if (sig.length !== exp.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(exp))) return null;
    const d = JSON.parse(Buffer.from(p, "base64url").toString());
    return d.exp > Date.now() / 1000 ? d : null;
  } catch (e) { return null; }
}
function cookies(req) {
  const out = {}; String(req.headers.cookie || "").split(";").forEach((c) => { const i = c.indexOf("="); if (i > 0) out[c.slice(0, i).trim()] = decodeURIComponent(c.slice(i + 1).trim()); });
  return out;
}
function setSession(req, res, token, maxAge) {
  const secure = (req.headers["x-forwarded-proto"] || "http") === "https";
  res.setHeader("Set-Cookie", `re_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? "; Secure" : ""}`);
}
function session(req) { return verify(cookies(req).re_session); }
// Las mutaciones exigen JSON + cabecera propia (defensa extra contra CSRF, además de SameSite=Lax)
function csrfOk(req) { return /application\/json/.test(req.headers["content-type"] || "") && req.headers["x-requested-with"] === "re-admin"; }
function ip(req) { return String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim(); }
const hits = new Map();
// Límite simple por instancia (mejor esfuerzo): n intentos por ventana
function limited(key, n, windowMs) {
  const now = Date.now(), arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= n) { hits.set(key, arr); return true; }
  arr.push(now); hits.set(key, arr); return false;
}
function send(res, code, data) { res.status(code).setHeader("Cache-Control", "no-store"); res.json(data); }
function origin(req) { return (req.headers["x-forwarded-proto"] || "http") + "://" + req.headers.host; }
module.exports = { sign, verify, cookies, setSession, session, csrfOk, ip, limited, send, origin };
