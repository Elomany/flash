(function () {
  "use strict";

  const form = document.getElementById("audit-form");
  if (!form) return;

  const input = document.getElementById("audit-url");
  const btn = document.getElementById("audit-btn");
  const out = document.getElementById("audit-results");

  const scoreLabels = {
    performance: "الأداء",
    seo: "محركات البحث (SEO)",
    accessibility: "إمكانية الوصول",
    bestPractices: "أفضل الممارسات"
  };
  const priorityLabels = { high: "مهم جداً", medium: "متوسط", low: "تحسين بسيط" };
  const techLabels = {
    https: "HTTPS",
    robots: "robots.txt",
    sitemap: "sitemap.xml",
    llms: "llms.txt"
  };

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function colorFor(score) {
    if (score >= 90) return "var(--mint)";
    if (score >= 50) return "var(--accent)";
    return "var(--danger)";
  }

  function renderScores(scores) {
    const grid = el("div", "audit-scores");
    Object.entries(scoreLabels).forEach(([key, label]) => {
      const value = scores ? scores[key] : null;
      const box = el("div", "audit-score");
      const num = el("strong", null, value == null ? "—" : String(value));
      num.style.color = value == null ? "var(--muted)" : colorFor(value);
      box.appendChild(num);
      box.appendChild(el("small", null, label));
      grid.appendChild(box);
    });
    return grid;
  }

  function renderTechnical(technical) {
    const wrap = el("div", "audit-tech");
    Object.entries(techLabels).forEach(([key, label]) => {
      const ok = !!technical[key];
      wrap.appendChild(el("span", ok ? "tech-ok" : "tech-bad", (ok ? "✓ " : "✕ ") + label));
    });
    wrap.appendChild(el("span", "tech-info", "زمن الاستجابة: " + technical.responseMs + "ms"));
    return wrap;
  }

  function renderIssues(issues) {
    const section = el("div", "audit-issues");
    section.appendChild(el("h3", null, "الحاجات اللي محتاجة تتحسن (" + issues.length + ")"));
    if (!issues.length) {
      section.appendChild(el("p", "audit-ok", "ممتاز! مفيش مشاكل واضحة في الفحص."));
      return section;
    }
    const list = el("ol", "audit-list");
    issues.forEach((issue) => {
      const li = el("li", "audit-item");
      li.appendChild(el("span", "prio prio-" + issue.priority, priorityLabels[issue.priority] || ""));
      const body = el("div");
      body.appendChild(el("strong", null, issue.title));
      body.appendChild(el("p", "audit-advice", issue.advice));
      li.appendChild(body);
      list.appendChild(li);
    });
    section.appendChild(list);
    return section;
  }

  function renderReport(data) {
    out.textContent = "";
    out.appendChild(el("p", "audit-url", "تقرير: " + data.finalUrl));
    if (data.warning) out.appendChild(el("p", "audit-warn", data.warning));
    out.appendChild(renderScores(data.scores));
    if (data.screenshot) {
      const img = el("img", "audit-shot");
      img.src = data.screenshot;
      img.alt = "لقطة من الموقع على الموبايل";
      out.appendChild(img);
    }
    out.appendChild(renderTechnical(data.technical));
    out.appendChild(renderIssues(data.issues));
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const url = input.value.trim();
    if (!url) return;

    btn.disabled = true;
    out.textContent = "جاري الفحص... ده ممكن ياخد من 20 لـ40 ثانية";

    try {
      const res = await fetch("/api/audit?url=" + encodeURIComponent(url));
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "حصل خطأ غير متوقع");
      renderReport(data);
    } catch (err) {
      out.textContent = "تعذر الفحص: " + err.message;
    } finally {
      btn.disabled = false;
    }
  });
})();
