const store = require("./_lib/store"), { ip, limited, send } = require("./_lib/http");

function periodKeys() {
  const now = new Date(Date.now() - 3 * 3600 * 1000); // Hora Argentina (UTC-3)
  const y = String(now.getUTCFullYear());
  const m = y + "-" + String(now.getUTCMonth() + 1).padStart(2, "0");
  return { y, m };
}

module.exports = async (req, res) => {
  try {
    const { y, m } = periodKeys();
    const raw = await store.get("views_stats");
    const stats = raw && typeof raw === "object" ? raw : { month: {}, year: {} };
    if (!stats.month || typeof stats.month !== "object") stats.month = {};
    if (!stats.year || typeof stats.year !== "object") stats.year = {};
    if (!stats.month[m]) stats.month[m] = {};
    if (!stats.year[y]) stats.year[y] = {};

    if (req.method === "POST") {
      if (limited("view:" + ip(req), 120, 60000)) return send(res, 429, { error: "rate_limit" });
      let body = req.body;
      if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = {}; } }
      const id = String((body && body.id) || (req.query && req.query.id) || "").trim().slice(0, 120);
      if (id) {
        stats.month[m][id] = (Number(stats.month[m][id]) || 0) + 1;
        stats.year[y][id] = (Number(stats.year[y][id]) || 0) + 1;
        const mKeys = Object.keys(stats.month).sort();
        while (mKeys.length > 3) delete stats.month[mKeys.shift()];
        await store.set("views_stats", stats);
      }
      return send(res, 200, { ok: true });
    }

    return send(res, 200, {
      yearLabel: y,
      monthCounts: stats.month[m] || {},
      yearCounts: stats.year[y] || {}
    });
  } catch (e) {
    return send(res, 200, { yearLabel: String(new Date().getFullYear()), monthCounts: {}, yearCounts: {} });
  }
};
