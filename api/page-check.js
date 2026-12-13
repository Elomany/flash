// GET /api/page-check?url=https://example.com/page → on-page data for ONE page
const { parseTarget, fetchText } = require("../lib/util");

const SECURITY_HEADERS = [
  "strict-transport-security",
  "x-frame-options",
  "content-security-policy",
  "x-content-type-options",
  "referrer-policy"
];

function textOnly(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const { requireAdmin } = require("../lib/auth");

module.exports = async function handler(req, res) {
  if (!requireAdmin(req, res)) return;
  const target = parseTarget(req.query.url);
  if (!target) return res.status(400).json({ error: "الرابط غير صالح" });

  const page = await fetchText(target.href, { ms: 12000 });
  const h = page.headers || {};
  const html = page.text || "";
  const pick = (re) => {
    const m = html.match(re);
    return m ? m[1].replace(/\s+/g, " ").trim() : null;
  };

  const title = pick(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const desc =
    pick(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i) ||
    pick(/<meta[^>]+content=["']([^"']*)["'][^>]*name=["']description["']/i);
  const h1s = (html.match(/<h1[\s>][\s\S]*?<\/h1>/gi) || []).map((x) => textOnly(x).slice(0, 120));
  const imgs = html.match(/<img\b[^>]*>/gi) || [];
  const noAlt = imgs.filter((t) => !/\balt\s*=/i.test(t));
  const body = html.replace(/<head[\s\S]*?<\/head>/i, " ");
  const words = textOnly(body).split(/\s+/).filter(Boolean).length;
  const canonical =
    pick(/<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']+)["']/i) ||
    pick(/<link[^>]+href=["']([^"']+)["'][^>]*rel=["']canonical["']/i);
  const hreflang = [...html.matchAll(/<link[^>]+rel=["']alternate["'][^>]*hreflang=["']([^"']+)["']/gi)].map((m) => m[1]);
  const lang = pick(/<html[^>]*\blang=["']([^"']+)["']/i);
  const hasSchema = /application\/ld\+json/i.test(html);
  const viewport = /<meta[^>]+name=["']viewport["']/i.test(html);
  const noindex =
    /<meta[^>]+name=["']robots["'][^>]*noindex/i.test(html) ||
    /noindex/i.test(h["x-robots-tag"] || "");

  // Internal links only (same host, no hash)
  const linkSet = new Set();
  for (const m of html.matchAll(/<a\b[^>]*\bhref=["']([^"'#]+)["']/gi)) {
    try {
      const u = new URL(m[1], page.finalUrl);
      if (u.host === target.host && (u.protocol === "https:" || u.protocol === "http:")) {
        u.hash = "";
        linkSet.add(u.href);
      }
    } catch {
      /* ignore broken hrefs */
    }
  }

  return res.status(200).json({
    url: target.href,
    status: page.status,
    finalUrl: page.finalUrl,
    ms: page.ms,
    title,
    titleLen: title ? title.length : 0,
    desc,
    descLen: desc ? desc.length : 0,
    h1Count: h1s.length,
    h1Text: h1s[0] || null,
    imgTotal: imgs.length,
    noAlt: noAlt.length,
    noAltSamples: noAlt.slice(0, 3).map((t) => t.slice(0, 160)),
    words,
    canonical,
    hreflang,
    lang,
    hasSchema,
    viewport,
    noindex,
    internalLinks: [...linkSet].slice(0, 200),
    headers: {
      contentEncoding: h["content-encoding"] || null,
      cacheControl: h["cache-control"] || null,
      security: Object.fromEntries(SECURITY_HEADERS.map((k) => [k, !!h[k]]))
    }
  });
};
