const store = require("./_lib/store");

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

function cors(res) {
  Object.entries(CORS_HEADERS).forEach(([k, v]) => res.setHeader(k, v));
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

async function registerSession(sessionId) {
  const sessions = await store.get("re:audiencia:sessions") || {};
  sessions[sessionId] = Date.now();
  await store.set("re:audiencia:sessions", sessions);
  return { ok: true };
}

async function incrementMonthly() {
  const key = getMonthKey();
  const current = (await store.get(key)) || 0;
  await store.set(key, current + 1);
  return current + 1;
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
      const { action, sessionId } = req.body || {};
      if (action === "heartbeat") {
        if (!sessionId) return res.status(400).json({ error: "sessionId requerido" });
        await registerSession(sessionId);
        const online = await getOnlineCount();
        return res.status(200).json({ ok: true, online });
      }
      if (action === "visit") {
        const monthly = await incrementMonthly();
        return res.status(200).json({ ok: true, monthly });
      }
      return res.status(400).json({ error: "Acción inválida" });
    }

    return res.status(405).json({ error: "Método no permitido" });
  } catch (e) {
    return res.status(500).json({ error: e.message || "Error interno" });
  }
};