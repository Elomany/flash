(function () {
  "use strict";

  const form = document.getElementById("audit-form");
  if (!form) return;

  const input = document.getElementById("audit-url");
  const btn = document.getElementById("audit-btn");
  const out = document.getElementById("audit-results");

  const WHATSAPP_NUMBER = "201092919544";
  const ADMIN_URL = "admin.html";

  const scoreLabels = {
    performance: "الأداء",
    seo: "محركات البحث (SEO)",
    accessibility: "إمكانية الوصول",
    bestPractices: "أفضل الممارسات"
  };
  const priorityOrder = ["high", "medium", "low"];
  const priorityLabels = { high: "مهم جداً", medium: "متوسط", low: "تحسين بسيط" };
  const techLabels = { https: "HTTPS", robots: "robots.txt", sitemap: "sitemap.xml", llms: "llms.txt" };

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

  function isAdmin() {
    return document.body.dataset.admin === "true";
  }

  function waLink(text) {
    return "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(text);
  }

  // Client: contact box with WhatsApp + link to the admin login
  function openContactModal(data) {
    const old = document.getElementById("contact-modal");
    if (old) old.remove();

    const overlay = el("div", "modal-overlay");
    overlay.id = "contact-modal";
    const card = el("div", "modal-card");
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", "true");

    const close = el("button", "modal-close", "×");
    close.type = "button";
    close.setAttribute("aria-label", "إغلاق");

    card.appendChild(close);
    card.appendChild(el("h3", null, "تواصل مع الشركة"));
    card.appendChild(el("p", "modal-text", "التقرير الكامل بيتسلم بعد التواصل معانا. ابعت لنا على واتساب وهنرد عليك فوراً."));

    const wa = el("a", "modal-btn modal-wa", "تواصل على واتساب");
    wa.href = waLink("مرحباً، عايز أستلم تقرير الفحص الكامل بصيغة PDF للموقع: " + data.finalUrl);
    wa.target = "_blank";
    wa.rel = "noopener noreferrer";

    const adm = el("a", "modal-btn modal-admin", "دخول الإدارة وتحميل الملف");
    adm.href = ADMIN_URL;

    card.appendChild(wa);
    card.appendChild(adm);
    overlay.appendChild(card);
    document.body.appendChild(overlay);

    function closeModal() {
      overlay.remove();
      document.removeEventListener("keydown", onKey);
    }
    function onKey(e) {
      if (e.key === "Escape") closeModal();
    }
    close.addEventListener("click", closeModal);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeModal();
    });
    document.addEventListener("keydown", onKey);
    wa.focus();
  }

  function renderCover(data) {
    const cover = el("div", "print-cover");
    cover.appendChild(el("div", "cover-brand", "FLASH"));
    cover.appendChild(el("h1", "cover-title", "تقرير فحص موقع"));
    cover.appendChild(el("p", "cover-url", data.finalUrl));
    cover.appendChild(el("p", "cover-date", "التاريخ: " + new Date().toLocaleDateString("ar-EG")));
    cover.appendChild(el("p", "cover-foot", "تم إعداد هذا التقرير بواسطة Flash — تصميم وتطوير المواقع ومتابعتها"));
    return cover;
  }

  function renderActions() {
    const bar = el("div", "audit-actions no-print");
    if (isAdmin()) {
      const pdfBtn = el("button", "btn", "تحميل التقرير PDF");
      pdfBtn.type = "button";
      pdfBtn.addEventListener("click", () => window.print());
      bar.appendChild(pdfBtn);
      bar.appendChild(el("span", "audit-note", "من نافذة الطباعة اختار Save as PDF"));
    } else {
      const dlBtn = el("button", "btn", "تحميل ملف التقرير");
      dlBtn.type = "button";
      dlBtn.addEventListener("click", () => openContactModal(lastData));
      bar.appendChild(dlBtn);
      bar.appendChild(el("span", "audit-note", "التقرير الكامل بيتسلم بعد التواصل معانا"));
    }
    return bar;
  }

  function renderSection(title, child) {
    const sec = el("section", "report-section");
    sec.appendChild(el("h3", "report-h", title));
    sec.appendChild(child);
    return sec;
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
    const wrap = el("div", "audit-issues");
    if (!issues.length) {
      wrap.appendChild(el("p", "audit-ok", "ممتاز! مفيش مشاكل واضحة في الفحص."));
      return wrap;
    }
    priorityOrder.forEach((p) => {
      const group = issues.filter((i) => i.priority === p);
      if (!group.length) return;
      wrap.appendChild(el("h4", "prio-title prio-title-" + p, priorityLabels[p] + " (" + group.length + ")"));
      group.forEach((issue, idx) => {
        const card = el("article", "issue-card");
        const head = el("div", "issue-head");
        head.appendChild(el("span", "issue-num", String(idx + 1)));
        head.appendChild(el("strong", null, issue.title));
        head.appendChild(el("span", "prio prio-" + p, priorityLabels[p]));
        card.appendChild(head);

        card.appendChild(el("p", "issue-why", issue.advice));

        if (issue.where) {
          const where = el("p", "issue-where");
          where.appendChild(el("b", null, "مكان التعديل: "));
          where.appendChild(document.createTextNode(issue.where));
          card.appendChild(where);
        }

        if (issue.snippets && issue.snippets.length) {
          card.appendChild(el("p", "issue-label", "الكود أو العناصر المتأثرة:"));
          issue.snippets.forEach((sn) => card.appendChild(el("pre", "issue-code", sn)));
        }
        wrap.appendChild(card);
      });
    });
    return wrap;
  }

  let lastData = null;

  function renderReport(data) {
    lastData = data;
    out.textContent = "";
    out.appendChild(renderCover(data));
    out.appendChild(el("p", "audit-url no-print", "تقرير: " + data.finalUrl));
    out.appendChild(renderActions());
    if (data.warning) out.appendChild(el("p", "audit-warn", data.warning));

    out.appendChild(renderSection("1. ملخص الدرجات", renderScores(data.scores)));

    if (data.screenshot) {
      const img = el("img", "audit-shot");
      img.src = data.screenshot;
      img.alt = "لقطة من الموقع على الموبايل";
      out.appendChild(renderSection("2. شكل الموقع على الموبايل", img));
    }

    out.appendChild(renderSection("3. الفحوصات التقنية", renderTechnical(data.technical)));
    out.appendChild(renderSection("4. الحاجات اللي محتاجة تتحسن (" + data.issues.length + ")", renderIssues(data.issues)));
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
