const store = require("./_lib/store");
module.exports = async (req, res) => {
  const id = String(req.query.id || "");
  const v = /^[a-f0-9]{16}$/.test(id) ? await store.get("re:img:" + id) : null;
  if (!v) { res.statusCode = 404; return res.end("not found"); }
  res.statusCode = 200; res.setHeader("Content-Type", v.type); res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable"); res.end(Buffer.from(v.b64, "base64"));
};
