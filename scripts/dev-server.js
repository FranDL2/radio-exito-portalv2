// Servidor local: sirve _site y ejecuta las funciones de /api como en Vercel.
//   npm run build && npm run dev:api     (variables en .env o en el entorno)
const http = require("http"), fs = require("fs"), path = require("path"), url = require("url");
try { fs.readFileSync(".env", "utf8").split("\n").forEach((l) => { const m = /^([A-Z0-9_]+)=(.*)$/.exec(l.trim()); if (m && !process.env[m[1]]) process.env[m[1]] = m[2]; }); } catch (e) { /* sin .env */ }
const ROOT = path.resolve(process.argv[2] || "_site"), PORT = process.env.PORT || 3000;
const ROUTES = [[/^\/api\/auth\/([a-z]+)$/, "api/auth/[action].js", "action"], [/^\/api\/admin\/([a-z]+)$/, "api/admin/[resource].js", "resource"], [/^\/api\/(public|resenas|contacto|img)$/, null, null]];
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".xml": "application/xml", ".txt": "text/plain", ".webmanifest": "application/manifest+json" };

http.createServer(async (req, res) => {
  const u = url.parse(req.url, true); let p = decodeURIComponent(u.pathname);
  const hit = ROUTES.map(([re, file, key]) => { const m = re.exec(p); return m && { file: file || "api/" + m[1] + ".js", key, val: m[1] }; }).find(Boolean);
  if (hit) {
    let raw = ""; for await (const c of req) raw += c;
    req.query = { ...u.query }; if (hit.key) req.query[hit.key] = hit.val;
    try { req.body = raw && /json/.test(req.headers["content-type"] || "") ? JSON.parse(raw) : raw ? {} : undefined; } catch (e) { req.body = {}; }
    res.status = (c) => { res.statusCode = c; return res; };
    res.json = (d) => { res.setHeader("Content-Type", "application/json; charset=utf-8"); res.end(JSON.stringify(d)); };
    try { await require(path.resolve(hit.file))(req, res); } catch (e) { console.error(e); if (!res.writableEnded) { res.statusCode = 500; res.end("error"); } }
    return;
  }
  if (p.startsWith("/noticia/")) p = "/noticia/";
  let f = path.join(ROOT, p); if (!f.startsWith(ROOT)) { res.statusCode = 403; return res.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  if (!fs.existsSync(f)) { res.statusCode = 404; return res.end("404"); }
  res.setHeader("Content-Type", TYPES[path.extname(f)] || "application/octet-stream"); fs.createReadStream(f).pipe(res);
}).listen(PORT, () => console.log("http://localhost:" + PORT));
