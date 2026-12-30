const crypto = require("crypto");
const store = require("./_lib/store"), { ip, limited, send } = require("./_lib/http");

function periodKeys() {
  const now = new Date(Date.now() - 3 * 3600 * 1000); // Hora Argentina (UTC-3)
  const y = String(now.getUTCFullYear());
  const m = y + "-" + String(now.getUTCMonth() + 1).padStart(2, "0");
  return { y, m };
}

function visitorHash(req, body) {
  const rawIp = String(ip(req) || "unknown").trim();
  const did = String((body && body.did) || "").trim().slice(0, 64);
  return crypto.createHash("sha256").update("re-view:" + rawIp + "|" + did).digest("hex").slice(0, 16);
}

module.exports = async (req, res) => {
  try {
    const { y, m } = periodKeys();
    const raw = await store.get("views_stats");
    const stats = raw && typeof raw === "object" ? raw : { month: {}, year: {}, monthIps: {}, yearIps: {} };
    if (!stats.month || typeof stats.month !== "object") stats.month = {};
    if (!stats.year || typeof stats.year !== "object") stats.year = {};
    if (!stats.monthIps || typeof stats.monthIps !== "object") stats.monthIps = {};
    if (!stats.yearIps || typeof stats.yearIps !== "object") stats.yearIps = {};
    if (!stats.month[m]) stats.month[m] = {};
    if (!stats.year[y]) stats.year[y] = {};
    if (!stats.monthIps[m]) stats.monthIps[m] = {};
    if (!stats.yearIps[y]) stats.yearIps[y] = {};

    if (req.method === "POST") {
      if (limited("view:" + ip(req), 120, 60000)) return send(res, 429, { error: "rate_limit" });
      let body = req.body;
      if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = {}; } }
      const id = String((body && body.id) || (req.query && req.query.id) || "").trim().slice(0, 120);
      if (id) {
        const visitor = visitorHash(req, body);
        if (!Array.isArray(stats.monthIps[m][id])) stats.monthIps[m][id] = [];
        if (!Array.isArray(stats.yearIps[y][id])) stats.yearIps[y][id] = [];

        let changed = false;
        if (!stats.monthIps[m][id].includes(visitor)) {
          stats.monthIps[m][id].push(visitor);
          if (stats.monthIps[m][id].length > 5000) stats.monthIps[m][id] = stats.monthIps[m][id].slice(-5000);
          stats.month[m][id] = stats.monthIps[m][id].length;
          changed = true;
        }
        if (!stats.yearIps[y][id].includes(visitor)) {
          stats.yearIps[y][id].push(visitor);
          if (stats.yearIps[y][id].length > 15000) stats.yearIps[y][id] = stats.yearIps[y][id].slice(-15000);
          stats.year[y][id] = stats.yearIps[y][id].length;
          changed = true;
        }

        if (changed) {
          const mKeys = Object.keys(stats.month).sort();
          while (mKeys.length > 3) {
            const oldM = mKeys.shift();
            delete stats.month[oldM];
            delete stats.monthIps[oldM];
          }
          await store.set("views_stats", stats);
        }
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
