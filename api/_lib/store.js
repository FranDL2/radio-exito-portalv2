// Persistencia: Vercel KV / Upstash Redis (REST) o, sin KV, un JSON local (.data/store.json).
// En Vercel el disco es de sólo lectura: ahí se necesita KV para guardar.
const fs = require("fs"), path = require("path");
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const FILE = path.join(process.cwd(), ".data", "store.json");

async function redis(cmd) {
  const r = await fetch(URL_, { method: "POST", headers: { Authorization: "Bearer " + TOKEN, "Content-Type": "application/json" }, body: JSON.stringify(cmd) });
  if (!r.ok) throw new Error("kv_" + r.status);
  return (await r.json()).result;
}
function readFile() { try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch (e) { return {}; } }

async function get(key) {
  if (URL_ && TOKEN) { const v = await redis(["GET", key]); return v == null ? null : JSON.parse(v); }
  const d = readFile(); return d[key] === undefined ? null : d[key];
}
async function set(key, value) {
  if (URL_ && TOKEN) { await redis(["SET", key, JSON.stringify(value)]); return; }
  try {
    const d = readFile(); d[key] = value;
    fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(d));
  } catch (e) { const err = new Error("storage_unavailable"); err.code = "storage_unavailable"; throw err; }
}
async function del(key) {
  if (URL_ && TOKEN) { await redis(["DEL", key]); return; }
  try { const d = readFile(); delete d[key]; fs.writeFileSync(FILE, JSON.stringify(d)); } catch (e) { /* nada */ }
}
module.exports = { get, set, del, usingKV: !!(URL_ && TOKEN) };
