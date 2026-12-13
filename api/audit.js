// api/audit.js — Vercel Serverless Function
// GET /api/audit?url=https://example.com
// Env: PAGESPEED_API_KEY

const PSI_ENDPOINT = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";

const PRIVATE_HOST = /^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|169\.254\.\d+\.\d+|0\.0\.0\.0|\[?::1\]?)$/i;

function parseTarget(input) {
  if (typeof input !== "string" || !input.trim() || input.length > 300) return null;
  const raw = input.trim();
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : "https://" + raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (PRIVATE_HOST.test(url.hostname) || !url.hostname.includes(".")) return null;
  return url;
}

async function fetchText(url, ms = 15000) {
  const started = Date.now();
  try {
    const r = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(ms),
      headers: { "User-Agent": "FlashAuditBot/1.0 (+https://flash-client.com)" }
    });
    const text = await r.text();
    return { ok: r.ok, status: r.status, text, finalUrl: r.url, ms: Date.now() - started };
  } catch {
    return { ok: false, status: 0, text: "", finalUrl: url, ms: Date.now() - started };
  }
}

// On-page checks, with the exact places in the HTML where to edit
function onPageIssues(html) {
  const issues = [];
  const pick = (re) => {
    const m = html.match(re);
    return m ? m[1].trim() : null;
  };

  const title = pick(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const desc =
    pick(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i) ||
    pick(/<meta[^>]+content=["']([^"']*)["'][^>]*name=["']description["']/i);
  const h1s = html.match(/<h1[\s>][\s\S]*?<\/h1>/gi) || [];
  const imgs = html.match(/<img\b[^>]*>/gi) || [];
  const noAltImgs = imgs.filter((t) => !/\balt\s*=/i.test(t));
  const lang = pick(/<html[^>]*\blang=["']([^"']+)["']/i);
  const hasViewport = /<meta[^>]+name=["']viewport["']/i.test(html);
  const hasCanonical = /<link[^>]+rel=["']canonical["']/i.test(html);
  const hasSchema = /application\/ld\+json/i.test(html);
  const hasOg = /property=["']og:title["']/i.test(html) && /property=["']og:image["']/i.test(html);

  if (!title) {
    issues.push({
      priority: "high",
      title: "لا يوجد عنوان للصفحة (title)",
      advice: "أضف وسم <title> واضح يحتوي على نشاطك والكلمة المفتاحية الأساسية.",
      where: "داخل <head> في ملف الصفحة الرئيسية (index.html).",
      snippets: ["<title>اسم نشاطك — الخدمة الأساسية</title>"]
    });
  } else if (title.length < 30 || title.length > 60) {
    issues.push({
      priority: "medium",
      title: "طول العنوان غير مناسب",
      advice: `العنوان الحالي ${title.length} حرف. المثالي بين 30 و60 حرف.`,
      where: "وسم <title> داخل <head>.",
      snippets: [`<title>${title.slice(0, 120)}</title>`]
    });
  }

  if (!desc) {
    issues.push({
      priority: "high",
      title: "لا يوجد وصف للصفحة (meta description)",
      advice: "أضف وصفاً من 70 لـ160 حرفاً يشرح الخدمة ويدعو للتواصل.",
      where: "داخل <head> بعد وسم <title>.",
      snippets: ['<meta name="description" content="وصف مختصر لنشاطك وخدماتك في 70 لـ160 حرف">']
    });
  } else if (desc.length < 70 || desc.length > 160) {
    issues.push({
      priority: "medium",
      title: "طول الوصف غير مناسب",
      advice: `الوصف الحالي ${desc.length} حرف. المثالي بين 70 و160 حرفاً.`,
      where: 'وسم <meta name="description"> داخل <head>.',
      snippets: []
    });
  }

  if (h1s.length === 0) {
    issues.push({
      priority: "high",
      title: "لا يوجد عنوان رئيسي H1",
      advice: "كل صفحة محتاجة عنوان H1 واحد يوضح موضوعها.",
      where: "أكبر عنوان في أول قسم ظاهر في الصفحة (Hero).",
      snippets: ["<h1>عنوانك الرئيسي هنا</h1>"]
    });
  } else if (h1s.length > 1) {
    issues.push({
      priority: "medium",
      title: `يوجد ${h1s.length} عناوين H1 في الصفحة`,
      advice: "خلي H1 واحد بس، والباقي يكونوا H2 أو H3.",
      where: "كل الأقسام اللي فيها <h1>.",
      snippets: h1s.slice(0, 5).map((h) => h.slice(0, 160))
    });
  }

  if (noAltImgs.length > 0) {
    issues.push({
      priority: "medium",
      title: `${noAltImgs.length} صورة بدون وصف (alt)`,
      advice: 'أضف alt يوصف الصورة، ولو الصورة زخرفية حطّ alt="".',
      where: "كل الصور اللي تحت دي (ابحث عن الكود ده في الملفات).",
      snippets: noAltImgs.slice(0, 5).map((t) => t.slice(0, 200))
    });
  }

  if (!lang) {
    issues.push({
      priority: "low",
      title: "الصفحة بدون تحديد للغة",
      advice: 'أضف lang="ar" أو lang="en" على وسم <html>.',
      where: "أول سطر في index.html.",
      snippets: ['<html lang="ar" dir="rtl">']
    });
  }
  if (!hasViewport) {
    issues.push({
      priority: "high",
      title: "الموقع غير متجاوب (viewport)",
      advice: "من غيره الموقع بيظهر مصغّر على الموبايل.",
      where: "داخل <head>.",
      snippets: ['<meta name="viewport" content="width=device-width, initial-scale=1">']
    });
  }
  if (!hasCanonical) {
    issues.push({
      priority: "low",
      title: "لا يوجد رابط canonical",
      advice: "بيمنع مشكلة المحتوى المكرر بين الروابط المتشابهة.",
      where: "داخل <head>.",
      snippets: ['<link rel="canonical" href="https://your-domain.com/">']
    });
  }
  if (!hasSchema) {
    issues.push({
      priority: "medium",
      title: "لا توجد بيانات منظمة (schema.org)",
      advice: "بتساعد جوجل يفهم نشاطك وتظهر بشكل أوضح في النتائج.",
      where: "داخل <head> (سكربت JSON-LD).",
      snippets: ['<script type="application/ld+json">{"@context":"https://schema.org","@type":"LocalBusiness","name":"اسم نشاطك"}</script>']
    });
  }
  if (!hasOg) {
    issues.push({
      priority: "low",
      title: "لا توجد بيانات مشاركة (Open Graph)",
      advice: "بتخلي الرابط يظهر بشكل جذاب لما يتشارك على واتساب وفيسبوك.",
      where: "داخل <head>.",
      snippets: ['<meta property="og:title" content="...">', '<meta property="og:image" content="...">']
    });
  }

  return issues;
}

async function runPageSpeed(target, key) {
  const params = new URLSearchParams({ url: target, strategy: "mobile", key });
  ["performance", "seo", "accessibility", "best-practices"].forEach((c) => params.append("category", c));
  const r = await fetch(`${PSI_ENDPOINT}?${params}`, { signal: AbortSignal.timeout(50000) });
  if (!r.ok) throw new Error(`PageSpeed رجّع خطأ ${r.status}`);
  return r.json();
}

function stripMarkdown(s = "") {
  return s.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").split(". ")[0].trim();
}

// Real elements / files reported by Lighthouse (exact places to edit)
function locationsOf(audit) {
  const items = audit.details?.items || [];
  const out = [];
  for (const it of items.slice(0, 5)) {
    const s = it.node?.snippet || it.node?.selector || it.url || it.source?.url || it.label;
    if (s) out.push(String(s).slice(0, 300));
  }
  return out;
}

function extractLighthouse(data) {
  const lh = data.lighthouseResult;
  const cats = lh.categories;
  const scores = {
    performance: Math.round((cats.performance?.score ?? 0) * 100),
    seo: Math.round((cats.seo?.score ?? 0) * 100),
    accessibility: Math.round((cats.accessibility?.score ?? 0) * 100),
    bestPractices: Math.round((cats["best-practices"]?.score ?? 0) * 100)
  };
  const screenshot = lh.audits["final-screenshot"]?.details?.data || null;

  const seoIssues = (cats.seo?.auditRefs || [])
    .map((ref) => lh.audits[ref.id])
    .filter((a) => a && a.score !== null && a.score < 1)
    .map((a) => ({
      priority: a.score === 0 ? "high" : "medium",
      title: a.title,
      advice: stripMarkdown(a.description),
      where: "",
      snippets: locationsOf(a)
    }));

  const perfIssues = Object.values(lh.audits)
    .filter((a) => a.details?.type === "opportunity" && a.score !== null && a.score < 0.9)
    .sort((a, b) => (b.details.overallSavingsMs || 0) - (a.details.overallSavingsMs || 0))
    .slice(0, 6)
    .map((a) => ({
      priority: a.score < 0.5 ? "high" : "medium",
      title: a.title,
      advice: stripMarkdown(a.description),
      where: "",
      snippets: locationsOf(a)
    }));

  return { scores, screenshot, issues: [...seoIssues, ...perfIssues] };
}

const ORDER = { high: 0, medium: 1, low: 2 };

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const target = parseTarget(req.query.url);
  if (!target) {
    return res.status(400).json({ error: "الرابط غير صالح. اكتب الدومين مثل example.com" });
  }

  const key = process.env.PAGESPEED_API_KEY;
  if (!key) {
    return res.status(500).json({ error: "مفتاح الفحص غير مضبوط على السيرفر" });
  }

  const origin = target.origin;
  const [page, robots, sitemap, llms, psi] = await Promise.all([
    fetchText(target.href),
    fetchText(origin + "/robots.txt", 8000),
    fetchText(origin + "/sitemap.xml", 8000),
    fetchText(origin + "/llms.txt", 8000),
    runPageSpeed(target.href, key).catch((e) => ({ error: e.message }))
  ]);

  if (!page.ok) {
    return res.status(502).json({ error: `الموقع مش بيرد (الحالة: ${page.status || "لا يوجد رد"})` });
  }

  const onpage = onPageIssues(page.text);
  const technicalIssues = [];
  if (!page.finalUrl.startsWith("https:")) {
    technicalIssues.push({ priority: "high", title: "الموقع مش على HTTPS", advice: "فعّل شهادة SSL وحوّل كل الزيارات لـ https.", where: "إعدادات الدومين والاستضافة (Vercel).", snippets: [] });
  }
  if (!robots.ok) {
    technicalIssues.push({ priority: "low", title: "ملف robots.txt غير موجود", advice: "بيوجّه محركات البحث لأي صفحات تفتحها أو تقفلها.", where: "جذر الموقع: ملف اسمه robots.txt بجوار index.html.", snippets: ["User-agent: *\nAllow: /\nSitemap: https://your-domain.com/sitemap.xml"] });
  }
  if (!sitemap.ok) {
    technicalIssues.push({ priority: "medium", title: "ملف sitemap.xml غير موجود", advice: "خريطة الموقع بتساعد Google يكتشف كل صفحاتك بسرعة.", where: "جذر الموقع: ملف اسمه sitemap.xml.", snippets: [] });
  }
  if (!llms.ok) {
    technicalIssues.push({ priority: "low", title: "ملف llms.txt غير موجود", advice: "ملف بيشرح نشاطك لمساعدات الذكاء الاصطناعي، وبيزود فرص ظهورك في إجاباتها.", where: "جذر الموقع: ملف اسمه llms.txt.", snippets: [] });
  }
  if (page.ms > 1500) {
    technicalIssues.push({ priority: "medium", title: "زمن استجابة السيرفر بطيء", advice: `الاستجابة استغرقت ${page.ms}ms. المستهدف أقل من 800ms.`, where: "الاستضافة أو حجم الملفات الكبيرة.", snippets: [] });
  }

  let scores = null;
  let screenshot = null;
  let pagespeedIssues = [];
  let warning = null;

  if (psi.error) {
    warning = "تعذر الحصول على تقرير الأداء الكامل، والنتائج التالية من الفحص المباشر فقط: " + psi.error;
  } else {
    const lh = extractLighthouse(psi);
    scores = lh.scores;
    screenshot = lh.screenshot;
    pagespeedIssues = lh.issues;
  }

  const issues = [...pagespeedIssues, ...onpage, ...technicalIssues].sort(
    (a, b) => ORDER[a.priority] - ORDER[b.priority]
  );

  return res.status(200).json({
    url: target.href,
    finalUrl: page.finalUrl,
    scores,
    screenshot,
    warning,
    technical: {
      responseMs: page.ms,
      https: page.finalUrl.startsWith("https:"),
      robots: robots.ok,
      sitemap: sitemap.ok,
      llms: llms.ok
    },
    issues
  });
};
