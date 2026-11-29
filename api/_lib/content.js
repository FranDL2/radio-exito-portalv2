const { origin } = require("./http");
let cache = null, at = 0;
// Contenido base generado en el build (/seed.json): noticias, programas, etc. del sitio.
async function seed(req) {
  if (cache && Date.now() - at < 60000) return cache;
  try { const r = await fetch(origin(req) + "/seed.json"); if (r.ok) { cache = await r.json(); at = Date.now(); } } catch (e) { /* se usa lo último que haya */ }
  return cache || { categorias: [], news: [], sponsors: [], hero: {}, programs: [], nosotros: {}, stream: {} };
}
const idOf = (url) => String(url).split("/").filter(Boolean).pop();
// Noticias base + cambios guardados (editadas, nuevas o eliminadas)
function mergeNews(base, kv) {
  const map = new Map();
  base.forEach((n) => map.set(idOf(n.url), { ...n, id: idOf(n.url), base: true, edited: false }));
  (kv || []).forEach((o) => { if (o.deleted) map.delete(o.id); else map.set(o.id, { ...(map.get(o.id) || {}), ...o, base: map.has(o.id), edited: true }); });
  return [...map.values()].map((n) => ({ ...n, url: n.base && !n.edited ? n.url : "/noticia/?s=" + n.id })).sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
}
module.exports = { seed, mergeNews, idOf };
