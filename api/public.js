const store = require("./_lib/store"), { seed, mergeNews } = require("./_lib/content");
module.exports = async (req, res) => {
  try {
    const [news, sponsors, editorialSponsors, hero, programs, nosotros, stream, reviews, team, categorias, publicidades] = await Promise.all(["news", "sponsors", "editorialSponsors", "hero", "programs", "nosotros", "stream", "reviews", "team", "categorias", "publicidades"].map((k) => store.get("re:" + k)));
    const s = news ? await seed(req) : null;
const porId = new Map((news || []).map((o) => [o.id, o]));
const merged = news ? mergeNews(s.news, news).flatMap((n) => {
  const slug = String(n.url || "").split("/").filter(Boolean).pop();
  const o = porId.get(n.id) || porId.get(slug) || {};
  const pubTime = Date.parse(o.fechaPublicacion || n.fecha);
  return pubTime > Date.now() ? [] : [{ ...n, categoriasExtras: o.categoriasExtras || [], fechaPublicacion: o.fechaPublicacion || n.fecha }];
}) : null;
    res.setHeader("Cache-Control", "max-age=0, must-revalidate");
    res.setHeader("Vercel-CDN-Cache-Control", "s-maxage=10, stale-while-revalidate=30");
    res.status(200).json({
      news: merged, sponsors, editorialSponsors, hero, programs, nosotros, stream, team, categorias, publicidades,
      reviews: (reviews || []).filter((r) => r.estado === "aprobada").map(({ nombre, lugar, estrellas, mensaje }) => ({ nombre, lugar, estrellas, mensaje }))
    });
  } catch (e) { res.status(200).json({ news: null, sponsors: null, hero: null, programs: null, nosotros: null, stream: null, team: null, reviews: [] }); }
};
