const crypto = require("crypto");
const store = require("./_lib/store");

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

function cors(res) {
  Object.entries(CORS_HEADERS).forEach(([k, v]) => res.setHeader(k, v));
}

function getClientIp(req) {
  return String(
    req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
    req.headers["x-real-ip"] ||
    "unknown"
  ).trim();
}

function visitorKey(req, did, extra) {
  const ip = getClientIp(req);
  const cleanDid = String(did || "").trim().slice(0, 64);
  return crypto.createHash("sha256").update("re-aud:" + ip + "|" + cleanDid + "|" + (extra || "")).digest("hex").slice(0, 24);
}

function getMonthKey() {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Cordoba", year: "numeric", month: "2-digit" });
  const parts = fmt.formatToParts(now);
  const y = parts.find(p => p.type === "year").value;
  const m = parts.find(p => p.type === "month").value;
  return `audiencia:mes:${y}-${m}`;
}

async function getOnlineCount() {
  const sessions = await store.get("re:audiencia:sessions") || {};
  const now = Date.now();
  let count = 0;
  for (const [_, ts] of Object.entries(sessions)) {
    if (now - Number(ts) < 60000) count++;
  }
  return count;
}

async function registerSession(vKey) {
  const sessions = await store.get("re:audiencia:sessions") || {};
  const now = Date.now();
  for (const [k, ts] of Object.entries(sessions)) {
    if (now - Number(ts) >= 60000) delete sessions[k];
  }
  sessions[vKey] = now;
  await store.set("re:audiencia:sessions", sessions);
  return { ok: true };
}

async function incrementMonthly(req, did) {
  const monthKey = getMonthKey();
  const hash = visitorKey(req, did, monthKey);
  const setKey = monthKey + ":ips";

  const added = await store.sadd(setKey, hash);
  if (added) {
    const current = (await store.get(monthKey)) || 0;
    await store.set(monthKey, current + 1);
    return current + 1;
  }
  return (await store.get(monthKey)) || 0;
}

async function getMonthly() {
  const key = getMonthKey();
  return (await store.get(key)) || 0;
}

module.exports = async (req, res) => {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();

  try {
    if (req.method === "GET") {
      const [online, monthly] = await Promise.all([getOnlineCount(), getMonthly()]);
      return res.status(200).json({ online, monthly });
    }

    if (req.method === "POST") {
      let body = req.body;
      if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = {}; } }
      const { action, sessionId, did } = body || {};
      const deviceId = did || sessionId || "";
      if (action === "heartbeat") {
        if (!deviceId) return res.status(400).json({ error: "did requerido" });
        const vKey = visitorKey(req, deviceId, "online");
        await registerSession(vKey);
        const online = await getOnlineCount();
        return res.status(200).json({ ok: true, online });
      }
      if (action === "visit") {
        const monthly = await incrementMonthly(req, deviceId);
        return res.status(200).json({ ok: true, monthly });
      }
      return res.status(400).json({ error: "Acción inválida" });
    }

    return res.status(405).json({ error: "Método no permitido" });
  } catch (e) {
    return res.status(500).json({ error: e.message || "Error interno" });
  }
};
