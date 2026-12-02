// Letakkan file ini di folder /api pada repo Vercel (jadi: api/stats.js), lalu deploy ulang.
// Fungsi: menyimpan ringkasan statistik dari app Owner dan memberikannya ke app MyMLBB Statistic.
// Memakai database Upstash yang sama dan ADMIN_KEY yang sama dengan endpoint lain.

const URL_ENV = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN_ENV = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const ADMIN = process.env.ADMIN_KEY;
const KEY = "mlbb:stats:v1";

async function redis(cmd) {
  const r = await fetch(URL_ENV, {
    method: "POST",
    headers: { Authorization: "Bearer " + TOKEN_ENV, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
  });
  return r.json();
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!ADMIN || req.headers["x-admin-key"] !== ADMIN) {
    return res.status(401).json({ error: "kunci admin salah" });
  }
  if (!URL_ENV || !TOKEN_ENV) {
    return res.status(500).json({ error: "database belum diatur" });
  }
  try {
    if (req.method === "POST") {
      const body = typeof req.body === "string" ? req.body : JSON.stringify(req.body || {});
      if (body.length > 900000) return res.status(413).json({ error: "terlalu besar" });
      await redis(["SET", KEY, body]);
      return res.status(200).json({ ok: true });
    }
    if (req.method === "GET") {
      const out = await redis(["GET", KEY]);
      res.setHeader("Content-Type", "application/json");
      return res.status(200).send(out.result || "{}");
    }
    return res.status(405).json({ error: "metode tidak didukung" });
  } catch (e) {
    return res.status(500).json({ error: String(e) });
  }
};
