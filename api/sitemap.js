// GET /api/sitemap?url=https://example.com  → list of same-site URLs from sitemap.xml
const { parseTarget, fetchText } = require("../lib/util");

function locs(xml) {
  return [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1].trim());
}

const { requireAdmin } = require("../lib/auth");

module.exports = async function handler(req, res) {
  if (!requireAdmin(req, res)) return;
  const target = parseTarget(req.query.url);
  if (!target) return res.status(400).json({ error: "الرابط غير صالح" });

  const main = await fetchText(target.origin + "/sitemap.xml", { ms: 10000 });
  if (!main.ok) {
    return res.status(200).json({ ok: false, total: 0, urls: [], note: "ملف sitemap.xml مش موجود أو مش بيرد" });
  }

  let urls = [];
  if (/<sitemapindex/i.test(main.text)) {
    const children = locs(main.text).slice(0, 6);
    const results = await Promise.all(children.map((c) => fetchText(c, { ms: 10000 })));
    results.forEach((r) => {
      if (r.ok) urls.push(...locs(r.text));
    });
  } else {
    urls = locs(main.text);
  }

  const host = target.host;
  urls = [...new Set(urls)].filter((u) => {
    try {
      return new URL(u).host === host;
    } catch {
      return false;
    }
  });

  return res.status(200).json({ ok: true, total: urls.length, urls: urls.slice(0, 200) });
};
