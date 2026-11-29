const store = require("./_lib/store"), { seed, mergeNews } = require("./_lib/content");
module.exports = async (req, res) => {
  try {
    const [news, sponsors, hero, programs, nosotros, stream, reviews, team] = await Promise.all(["news", "sponsors", "hero", "programs", "nosotros", "stream", "reviews", "team"].map((k) => store.get("re:" + k)));
    const s = news ? await seed(req) : null;
    res.setHeader("Cache-Control", "max-age=0, must-revalidate");
    res.setHeader("Vercel-CDN-Cache-Control", "s-maxage=10, stale-while-revalidate=30");
    res.status(200).json({
      news: news ? mergeNews(s.news, news) : null, sponsors, hero, programs, nosotros, stream, team,
      reviews: (reviews || []).filter((r) => r.estado === "aprobada").map(({ nombre, lugar, estrellas, mensaje }) => ({ nombre, lugar, estrellas, mensaje }))
    });
  } catch (e) { res.status(200).json({ news: null, sponsors: null, hero: null, programs: null, nosotros: null, stream: null, team: null, reviews: [] }); }
};
