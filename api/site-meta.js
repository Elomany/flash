// GET /api/site-meta?url=https://example.com → server-level checks
const { parseTarget, fetchText } = require("../lib/util");

const { requireAdmin } = require("../lib/auth");

module.exports = async function handler(req, res) {
  if (!requireAdmin(req, res)) return;
  const target = parseTarget(req.query.url);
  if (!target) return res.status(400).json({ error: "الرابط غير صالح" });

  const probe = target.origin + "/flash-404-check-" + Date.now();
  const [notFound, robots, httpCheck] = await Promise.all([
    fetchText(probe, { ms: 8000 }),
    fetchText(target.origin + "/robots.txt", { ms: 8000 }),
    fetchText("http://" + target.host + "/", { ms: 8000 })
  ]);

  return res.status(200).json({
    notFound: {
      status: notFound.status,
      apacheDefault: /Apache2? (Ubuntu )?Default Page|It works!/i.test(notFound.text),
      soft404: notFound.status === 200
    },
    robots: {
      ok: robots.ok,
      disallowAll: /^\s*Disallow:\s*\/\s*$/im.test(robots.text)
    },
    httpRedirectsToHttps: httpCheck.finalUrl.startsWith("https:")
  });
};
