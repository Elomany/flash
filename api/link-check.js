// POST /api/link-check  body: { urls: [...] }  (max 25 per call) → status of each URL
const { parseTarget, fetchText } = require("../lib/util");

const { requireAdmin } = require("../lib/auth");

module.exports = async function handler(req, res) {
  if (!requireAdmin(req, res)) return;
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  const urls = (Array.isArray(body?.urls) ? body.urls : [])
    .filter((u) => typeof u === "string")
    .slice(0, 25);

  const results = await Promise.all(
    urls.map(async (u) => {
      const t = parseTarget(u);
      if (!t) return { url: u, status: 0 };
      let r = await fetchText(t.href, { ms: 8000, method: "HEAD" });
      if (r.status === 0 || r.status === 403 || r.status === 405) {
        r = await fetchText(t.href, { ms: 8000 });
      }
      return { url: u, status: r.status };
    })
  );

  return res.status(200).json({ results });
};
