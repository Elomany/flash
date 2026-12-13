// POST /api/gsc  (admin only)
// body: { action: "inspect", property, urls:[...] }  → index status per URL (max 20)
// body: { action: "queries", property }              → top search queries, last 28 days
// Env: GOOGLE_SERVICE_ACCOUNT_JSON (the full JSON key of the service account)
const crypto = require("crypto");
const { requireAdmin } = require("../lib/auth");

function b64url(x) {
  return Buffer.from(x).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
}

let cached = null;
async function accessToken() {
  if (cached && cached.exp > Date.now() + 60000) return cached.token;
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON مش مضبوط على السيرفر");
  const sa = JSON.parse(raw);
  const now = Math.floor(Date.now() / 1000);
  const unsigned =
    b64url(JSON.stringify({ alg: "RS256", typ: "JWT" })) + "." +
    b64url(JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/webmasters.readonly",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600
    }));
  const sig = crypto.createSign("RSA-SHA256").update(unsigned).sign(sa.private_key);
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: unsigned + "." + b64url(sig)
    })
  });
  const d = await r.json();
  if (!d.access_token) throw new Error("جوجل رفض المصادقة: " + (d.error_description || d.error || "unknown"));
  cached = { token: d.access_token, exp: Date.now() + (d.expires_in || 3600) * 1000 };
  return cached.token;
}

async function gfetch(url, opts = {}) {
  const t = await accessToken();
  const r = await fetch(url, {
    ...opts,
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + t }
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((d.error && (d.error.message || d.error)) || "خطأ " + r.status);
  return d;
}

module.exports = async function handler(req, res) {
  if (!requireAdmin(req, res)) return;
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  const property = String(body?.property || "").trim();
  if (!property) return res.status(400).json({ error: "اكتب الـ property زي https://easytrip.live/" });

  try {
    if (body.action === "inspect") {
      const urls = (Array.isArray(body.urls) ? body.urls : []).filter((u) => typeof u === "string").slice(0, 20);
      const results = await Promise.all(
        urls.map(async (u) => {
          try {
            const d = await gfetch("https://searchconsole.googleapis.com/v1/urlInspection/index:inspect", {
              method: "POST",
              body: JSON.stringify({ inspectionUrl: u, siteUrl: property })
            });
            const s = d.inspectionResult?.indexStatusResult || {};
            return {
              url: u,
              verdict: s.verdict || "",
              coverage: s.coverageState || "",
              robots: s.robotsTxtState || "",
              indexing: s.indexingState || "",
              lastCrawl: s.lastCrawlTime || ""
            };
          } catch (e) {
            return { url: u, error: e.message };
          }
        })
      );
      return res.status(200).json({ results });
    }

    if (body.action === "queries") {
      const end = new Date();
      const start = new Date(Date.now() - 28 * 86400000);
      const fmt = (x) => x.toISOString().slice(0, 10);
      const d = await gfetch(
        "https://www.googleapis.com/webmasters/v3/sites/" + encodeURIComponent(property) + "/searchAnalytics/query",
        {
          method: "POST",
          body: JSON.stringify({ startDate: fmt(start), endDate: fmt(end), dimensions: ["query"], rowLimit: 20 })
        }
      );
      return res.status(200).json({
        rows: (d.rows || []).map((r) => ({
          query: r.keys[0],
          clicks: r.clicks,
          impressions: r.impressions,
          position: Math.round(r.position * 10) / 10
        }))
      });
    }

    return res.status(400).json({ error: "action غير معروف" });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
};
