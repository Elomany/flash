(function () {
  "use strict";

  const btn = document.getElementById("crawl-btn");
  if (!btn) return;
  const input = document.getElementById("audit-url");
  const statusEl = document.getElementById("crawl-status");
  const out = document.getElementById("crawl-results");

  const PRIORITY_ORDER = ["high", "medium", "low"];
  const PRIORITY_LABEL = { high: "مهم جداً", medium: "متوسط", low: "تحسين بسيط" };

  const RULES = {
    badStatus:      { p: "high",   t: "صفحات بترجع خطأ أو تحويل", why: "جوجل مش بيفهرس الصفحات اللي بترجع خطأ، والزائر بيخرج منها.", fix: "صلّح الصفحة، أو حوّلها بـ 301 لصفحة بديلة." },
    titleMissing:   { p: "high",   t: "صفحات بدون عنوان (title)", why: "العنوان أهم عنصر في نتايج جوجل، ومن غيره الصفحة مش هتتعرف.", fix: "ضيف <title> لكل صفحة فيه الخدمة والمكان واسم النشاط." },
    titleLong:      { p: "medium", t: "عناوين أطول من 60 حرف", why: "جوجل بيقص العنوان في النتايج، والكلام بعد الحد بيضيع.", fix: "اقصّر العنوان لـ 50 إلى 60 حرف، وخلي الكلمة الأساسية في الأول." },
    titleShort:     { p: "low",    t: "عناوين أقصر من 30 حرف", why: "العنوان القصير بيقدم معلومات قليلة لجوجل وللزائر.", fix: "وسّع العنوان لـ 30 إلى 60 حرف بالخدمة والمكان." },
    titleDup:       { p: "medium", t: "عناوين مكررة بين صفحات", why: "جوجل مش بيعرف يفرّق بين الصفحات، فبيضعف ترتيب الكل.", fix: "خلي لكل صفحة عنوان مختلف يوصف محتواها." },
    descMissing:    { p: "high",   t: "صفحات بدون وصف (meta description)", why: "الوصف هو النص تحت العنوان في النتايج، ومن غيره الزائر مش بيختار.", fix: "اكتب وصف من 120 إلى 160 حرف فيه دعوة للحجز." },
    descShort:      { p: "medium", t: "أوصاف أقصر من 120 حرف", why: "الوصف القصير بيضيع فرصة إقناع الزائر من النتايج.", fix: "وسّع الوصف لـ 120 إلى 160 حرف." },
    descLong:       { p: "low",    t: "أوصاف أطول من 160 حرف", why: "جوجل بيقصّ الوصف الطويل.", fix: "اختصر الوصف لـ 160 حرف كحد أقصى." },
    h1Missing:      { p: "high",   t: "صفحات بدون عنوان H1", why: "H1 بيقول لجوجل وللزائر موضوع الصفحة الأساسي.", fix: "ضيف عنوان H1 واحد واضح في أول الصفحة." },
    h1Multi:        { p: "medium", t: "صفحات فيها أكتر من H1", why: "وجود أكتر من H1 بيشتت إشارة الموضوع.", fix: "خلي H1 واحد، والباقي H2." },
    thin:           { p: "medium", t: "صفحات محتواها خفيف (أقل من 300 كلمة)", why: "الصفحات الخفيفة بتتصنف أضعف في جوجل، خاصة مع المنافسة القوية.", fix: "أضف تفاصيل: المسار، المدة، الأسعار، والأسئلة الشائعة." },
    noAlt:          { p: "medium", t: "صفحات فيها صور بدون وصف (alt)", why: "محركات البحث وقارئ الشاشة مش بيعرفوا الصورة فيها إيه.", fix: "أضف alt يوصف الصورة، أو alt فاضي للصور الزخرفية." },
    noCanonical:    { p: "low",    t: "صفحات بدون canonical", why: "ممكن تحصل مشكلة محتوى مكرر بين روابط متشابهة.", fix: 'ضيف <link rel="canonical" href="..."> لكل صفحة.' },
    noSchema:       { p: "medium", t: "صفحات بدون بيانات منظمة (schema.org)", why: "البيانات المنظمة بتساعد جوجل يفهم الرحلات والنشاط.", fix: "ضيف JSON-LD مناسب لكل نوع صفحة (TouristTrip، Breadcrumb، FAQ)." },
    noViewport:     { p: "high",   t: "صفحات بدون viewport للموبايل", why: "من غيره الصفحة بتظهر مصغّرة على الموبايل.", fix: 'ضيف <meta name="viewport" content="width=device-width, initial-scale=1"> في head.' },
    noindex:        { p: "high",   t: "صفحات فيها noindex", why: "الصفحة دي مقفولة عن الفهرسة عمداً.", fix: "شيل noindex لو الصفحة عايزة تظهر في جوجل." },
    hreflangMissing:{ p: "medium", t: "صفحات بدون hreflang والموقع فيه لغات", why: "من غيره جوجل مش بيعرف يوجّه كل لغة لجمهورها الصح.", fix: "ضيف روابط hreflang لكل نسخة لغة من الصفحة." },
    broken:         { p: "high",   t: "روابط داخلية مكسورة", why: "الروابط المكسورة بتضيع الزائر وبتضعف ترتيب الموقع.", fix: "صلّح الرابط، أو غيّره لصفحة موجودة." }
  };

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }

  function section(title, child) {
    const s = el("section", "report-section");
    s.appendChild(el("h3", "report-h", title));
    s.appendChild(child);
    return s;
  }

  function table(headers, rows) {
    const wrap = el("div", "table-wrap");
    const t = el("table", "crawl-table");
    const thead = el("thead");
    const hr = el("tr");
    headers.forEach((h) => hr.appendChild(el("th", null, h)));
    thead.appendChild(hr);
    t.appendChild(thead);
    const tb = el("tbody");
    rows.forEach((r) => {
      const tr = el("tr");
      r.forEach((c) => tr.appendChild(el("td", null, c === null || c === undefined ? "—" : String(c))));
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    wrap.appendChild(t);
    return wrap;
  }

  function authHeaders(extra) {
    const t = sessionStorage.getItem("flashAdminToken");
    return Object.assign({}, extra || {}, t ? { Authorization: "Bearer " + t } : {});
  }

  async function handle(r) {
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      const err = new Error(d.error || "حصل خطأ");
      err.status = r.status;
      throw err;
    }
    return d;
  }

  async function getJson(path) {
    return handle(await fetch(path, { headers: authHeaders() }));
  }

  async function postJson(path, body) {
    return handle(await fetch(path, {
      method: "POST",
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify(body)
    }));
  }

  async function pool(items, size, worker) {
    let i = 0;
    const runners = Array.from({ length: Math.min(size, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        await worker(items[idx], idx);
      }
    });
    await Promise.all(runners);
  }

  function setStatus(msg) {
    statusEl.textContent = msg;
  }

  function evaluate(pages) {
    const groups = {};
    const add = (key, url) => {
      if (!groups[key]) groups[key] = { key, count: 0, examples: [] };
      groups[key].count++;
      if (groups[key].examples.length < 5) groups[key].examples.push(url);
    };
    const titleCount = {};
    pages.forEach((p) => { if (p.title) titleCount[p.title] = (titleCount[p.title] || 0) + 1; });
    const hasHreflang = pages.some((p) => p.hreflang && p.hreflang.length);

    pages.forEach((p) => {
      if (!p.status || p.status >= 400) add("badStatus", p.url);
      if (!p.title) add("titleMissing", p.url);
      else {
        if (p.titleLen > 60) add("titleLong", p.url);
        if (p.titleLen < 30) add("titleShort", p.url);
        if (titleCount[p.title] > 1) add("titleDup", p.url);
      }
      if (!p.desc) add("descMissing", p.url);
      else {
        if (p.descLen < 120) add("descShort", p.url);
        if (p.descLen > 160) add("descLong", p.url);
      }
      if (p.h1Count === 0) add("h1Missing", p.url);
      if (p.h1Count > 1) add("h1Multi", p.url);
      if (p.words < 300) add("thin", p.url);
      if (p.noAlt > 0) add("noAlt", p.url);
      if (!p.canonical) add("noCanonical", p.url);
      if (!p.hasSchema) add("noSchema", p.url);
      if (!p.viewport) add("noViewport", p.url);
      if (p.noindex) add("noindex", p.url);
      if (hasHreflang && (!p.hreflang || !p.hreflang.length)) add("hreflangMissing", p.url);
    });
    return groups;
  }

  function renderCover(url) {
    const c = el("div", "print-cover");
    c.appendChild(el("div", "cover-brand", "FLASH"));
    c.appendChild(el("h1", "cover-title", "تقرير فحص الموقع كله"));
    c.appendChild(el("p", "cover-url", url));
    c.appendChild(el("p", "cover-date", "التاريخ: " + new Date().toLocaleDateString("ar-EG")));
    c.appendChild(el("p", "cover-foot", "تم إعداد هذا التقرير بواسطة Flash — تصميم وتطوير المواقع ومتابعتها"));
    return c;
  }

  function renderCrawlActions() {
    const bar = el("div", "audit-actions no-print");
    const pdfBtn = el("button", "btn", "تحميل التقرير PDF");
    pdfBtn.type = "button";
    pdfBtn.addEventListener("click", () => {
      document.body.classList.add("print-crawl");
      const done = () => {
        document.body.classList.remove("print-crawl");
        window.removeEventListener("afterprint", done);
      };
      window.addEventListener("afterprint", done);
      window.print();
    });
    bar.appendChild(pdfBtn);
    bar.appendChild(el("span", "audit-note", "من نافذة الطباعة اختار Save as PDF"));
    return bar;
  }

  function renderGsc(g) {
    if (g.error) {
      return section("4. حالة الفهرسة في جوجل", el("p", "audit-warn", "تعذر جلب بيانات Search Console: " + g.error));
    }
    const wrap = el("div");
    const byState = {};
    g.inspect.forEach((r) => {
      const k = r.error ? "تعذر الفحص" : (r.coverage || r.verdict || "غير معروف");
      byState[k] = (byState[k] || 0) + 1;
    });
    const summary = el("div", "audit-scores");
    Object.entries(byState).forEach(([k, v]) => {
      const box = el("div", "audit-score");
      box.appendChild(el("strong", null, String(v)));
      box.appendChild(el("small", null, k));
      summary.appendChild(box);
    });
    wrap.appendChild(summary);
    wrap.appendChild(table(
      ["الصفحة", "الحكم", "حالة التغطية", "آخر زحف"],
      g.inspect.map((r) => [r.url, r.error ? "خطأ: " + r.error : r.verdict, r.error ? "—" : r.coverage, r.lastCrawl ? r.lastCrawl.slice(0, 10) : "—"])
    ));
    wrap.appendChild(el("p", "audit-note", "أهم كلمات البحث (آخر 28 يوم):"));
    wrap.appendChild(g.queries.length
      ? table(["الكلمة", "النقرات", "الظهور", "متوسط الترتيب"], g.queries.map((q) => [q.query, q.clicks, q.impressions, q.position]))
      : el("p", "audit-note", "لسه مفيش بيانات بحث (البيانات بتتأخر يومين لأسبوع)."));
    return section("4. حالة الفهرسة في جوجل", wrap);
  }

  function renderReport(d) {
    out.textContent = "";
    out.appendChild(renderCover(d.inputUrl));
    out.appendChild(renderCrawlActions());
    const { pages, meta, groups, broken, sitemapTotal } = d;
    const totalProblems = Object.values(groups).reduce((s, g) => s + g.count, 0);

    // 1. Summary
    const cards = el("div", "audit-scores");
    [
      ["صفحات تم فحصها", pages.length + " / " + sitemapTotal],
      ["مشاكل مكتشفة", totalProblems],
      ["روابط داخلية مكسورة", broken.length]
    ].forEach(([label, value]) => {
      const box = el("div", "audit-score");
      box.appendChild(el("strong", null, String(value)));
      box.appendChild(el("small", null, label));
      cards.appendChild(box);
    });
    out.appendChild(section("1. الملخص", cards));

    // 2. Server
    const home = pages.find((p) => p.url === d.home) || pages[0] || { headers: {} };
    const h = home.headers || {};
    const sec = h.security || {};
    const secKeys = Object.keys(sec);
    const secOn = secKeys.filter((k) => sec[k]).length;
    const serverRows = [
      ["ضغط gzip / brotli", h.contentEncoding ? "مفعّل (" + h.contentEncoding + ")" : "غير مفعّل",
        h.contentEncoding ? "—" : "فعّل mod_deflate أو الضغط من الاستضافة"],
      ["Cache-Control", h.cacheControl || "غير موجود", h.cacheControl ? "—" : "أضف هيدر كاش للصور والملفات الثابتة"],
      ["هيدرز الأمان", secOn + " من " + secKeys.length, secOn === secKeys.length ? "—" : "أضف HSTS وX-Frame-Options وغيرهم من .htaccess"],
      ["صفحة 404",
        meta.notFound.apacheDefault ? "صفحة Apache الافتراضية" : meta.notFound.soft404 ? "بترجع 200 (soft 404)" : "مخصصة أو قياسية",
        meta.notFound.apacheDefault || meta.notFound.soft404 ? "صمّم صفحة 404 بهوية الموقع وروابط للأقسام" : "—"],
      ["تحويل HTTP إلى HTTPS", meta.httpRedirectsToHttps ? "يعمل" : "لا يعمل", meta.httpRedirectsToHttps ? "—" : "فعّل التحويل التلقائي"],
      ["ملف robots.txt",
        meta.robots.ok ? (meta.robots.disallowAll ? "موجود بس بيمنع كل الصفحات!" : "موجود") : "غير موجود",
        meta.robots.ok && !meta.robots.disallowAll ? "—" : "راجع الملف وأضف Sitemap له"]
    ];
    out.appendChild(section("2. السيرفر والأداء", table(["البند", "النتيجة", "الحل"], serverRows)));

    // 3. Problems grouped by priority
    const wrap = el("div", "audit-issues");
    const list = Object.values(groups).filter((g) => RULES[g.key]);
    list.sort((a, b) => {
      const pa = PRIORITY_ORDER.indexOf(RULES[a.key].p);
      const pb = PRIORITY_ORDER.indexOf(RULES[b.key].p);
      return pa - pb || b.count - a.count;
    });
    if (!list.length) wrap.appendChild(el("p", "audit-ok", "ممتاز! مفيش مشاكل واضحة في الصفحات اللي اتفحصت."));
    list.forEach((g, idx) => {
      const rule = RULES[g.key];
      const card = el("article", "issue-card");
      const head = el("div", "issue-head");
      head.appendChild(el("span", "issue-num", String(idx + 1)));
      head.appendChild(el("strong", null, rule.t + " (" + g.count + ")"));
      head.appendChild(el("span", "prio prio-" + rule.p, PRIORITY_LABEL[rule.p]));
      card.appendChild(head);
      card.appendChild(el("p", "issue-why", rule.why));
      const where = el("p", "issue-where");
      where.appendChild(el("b", null, "الحل: "));
      where.appendChild(document.createTextNode(rule.fix));
      card.appendChild(where);
      card.appendChild(el("p", "issue-label", "أمثلة من الصفحات:"));
      card.appendChild(el("pre", "issue-code", g.examples.join("\n")));
      wrap.appendChild(card);
    });
    out.appendChild(section("3. المشاكل مرتبة بالأولوية", wrap));

    if (d.gsc) out.appendChild(renderGsc(d.gsc));

    // 5. Broken links
    const brokenTable = broken.length
      ? table(["الرابط المكسور", "الحالة", "موجود في"], broken.slice(0, 100).map((b) => [b.url, b.status || "لا يرد", b.from.slice(0, 2).join("، ")]))
      : el("p", "audit-ok", "مفيش روابط داخلية مكسورة.");
    out.appendChild(section("5. الروابط الداخلية المكسورة", brokenTable));

    // 5. Pages detail
    out.appendChild(section("6. تفاصيل كل صفحة", table(
      ["الصفحة", "الحالة", "طول العنوان", "طول الوصف", "H1", "الكلمات", "صور بدون alt"],
      pages.map((p) => [p.url, p.status, p.titleLen, p.descLen, p.h1Count, p.words, p.noAlt])
    )));
  }

  async function runCrawl() {
    const raw = input.value.trim();
    if (!raw) {
      setStatus("اكتب رابط الموقع في الخانة اللي فوق الأول");
      return;
    }
    btn.disabled = true;
    out.textContent = "";
    try {
      setStatus("جاري قراءة خريطة الموقع (sitemap.xml)...");
      const sm = await getJson("/api/sitemap?url=" + encodeURIComponent(raw));
      if (!sm.urls.length) throw new Error(sm.note || "مفيش صفحات في الـ sitemap");

      setStatus("جاري فحص إعدادات السيرفر...");
      const meta = await getJson("/api/site-meta?url=" + encodeURIComponent(raw));

      const pages = [];
      let done = 0;
      await pool(sm.urls, 5, async (u) => {
        let p;
        try {
          p = await getJson("/api/page-check?url=" + encodeURIComponent(u));
        } catch (e) {
          if (e.status === 401) throw e;
          p = { status: 0, title: null, titleLen: 0, desc: null, descLen: 0, h1Count: 0, words: 0, noAlt: 0, canonical: null, hreflang: [], hasSchema: false, viewport: false, noindex: false, internalLinks: [], headers: {} };
        }
        p.url = u;
        pages.push(p);
        done++;
        setStatus("جاري فحص الصفحات " + done + " / " + sm.urls.length);
      });
      pages.sort((a, b) => sm.urls.indexOf(a.url) - sm.urls.indexOf(b.url));

      setStatus("جاري فحص الروابط الداخلية...");
      const pageStatus = new Map(pages.map((p) => [p.url, p.status]));
      const sources = new Map();
      pages.forEach((p) => (p.internalLinks || []).forEach((l) => {
        if (!sources.has(l)) sources.set(l, []);
        sources.get(l).push(p.url);
      }));
      const toCheck = [...sources.keys()].filter((l) => !pageStatus.has(l)).slice(0, 300);
      const linkStatus = new Map(pageStatus);
      for (let i = 0; i < toCheck.length; i += 25) {
        const chunk = toCheck.slice(i, i + 25);
        setStatus("جاري فحص الروابط " + Math.min(i + 25, toCheck.length) + " / " + toCheck.length);
        const r = await postJson("/api/link-check", { urls: chunk });
        r.results.forEach((x) => linkStatus.set(x.url, x.status));
      }
      const broken = [...sources.keys()]
        .filter((l) => linkStatus.has(l) && (linkStatus.get(l) === 0 || linkStatus.get(l) >= 400))
        .map((l) => ({ url: l, status: linkStatus.get(l), from: sources.get(l) }));

      const gscProp = (document.getElementById("gsc-property")?.value || "").trim();
      let gscData = null;
      if (gscProp) {
        try {
          setStatus("جاري فحص حالة الفهرسة في جوجل...");
          const inspect = [];
          for (let i = 0; i < sm.urls.length; i += 20) {
            const r = await postJson("/api/gsc", { action: "inspect", property: gscProp, urls: sm.urls.slice(i, i + 20) });
            inspect.push(...r.results);
          }
          let queries = [];
          try {
            queries = (await postJson("/api/gsc", { action: "queries", property: gscProp })).rows;
          } catch { /* queries are optional */ }
          gscData = { inspect, queries };
        } catch (e) {
          if (e.status === 401) throw e;
          gscData = { error: e.message };
        }
      }

      setStatus("جاري تجهيز التقرير...");
      renderReport({
        pages,
        meta,
        groups: evaluate(pages),
        broken,
        sitemapTotal: sm.total,
        inputUrl: raw,
        gsc: gscData,
        home: sm.urls[0]
      });
      setStatus("تم الفحص ✓");
    } catch (err) {
      if (err.status === 401) {
        setStatus("انتهت الجلسة. اقفل الصفحة وادخل تاني بكلمة المرور.");
      } else {
        setStatus("تعذر الفحص: " + err.message);
      }
    } finally {
      btn.disabled = false;
    }
  }

  btn.addEventListener("click", runCrawl);
})();
