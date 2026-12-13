(function () {
  "use strict";

  const WHATSAPP_NUMBER = "201092919544";

  document.getElementById("year").textContent = new Date().getFullYear();

  /* ------------------------------------------------------------------
     1. Electric canvas background
     ------------------------------------------------------------------ */
  const canvas = document.getElementById("electric-canvas");
  const ctx = canvas.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let w = 0, h = 0, nodes = [];
  const mouse = { x: -999, y: -999 };

  function resizeCanvas() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
    const count = Math.min(48, Math.floor((w * h) / 28000));
    nodes = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      r: Math.random() * 1.8 + 1
    }));
  }

  function drawElectric() {
    if (reduceMotion) return;
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      a.x += a.vx;
      a.y += a.vy;
      if (a.x < 0 || a.x > w) a.vx *= -1;
      if (a.y < 0 || a.y > h) a.vy *= -1;

      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 184, 77, 0.45)";
      ctx.fill();

      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist < 135) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          if (dist < 65 && Math.random() > 0.96) {
            // Occasional electric spark bend
            const mx = (a.x + b.x) / 2 + (Math.random() - 0.5) * 14;
            const my = (a.y + b.y) / 2 + (Math.random() - 0.5) * 14;
            ctx.lineTo(mx, my);
            ctx.strokeStyle = "rgba(77, 238, 234, 0.35)";
          } else {
            ctx.strokeStyle = `rgba(255, 184, 77, ${(1 - dist / 135) * 0.16})`;
          }
          ctx.lineTo(b.x, b.y);
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      const mDist = Math.hypot(a.x - mouse.x, a.y - mouse.y);
      if (mDist < 150) {
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.strokeStyle = `rgba(255, 224, 138, ${(1 - mDist / 150) * 0.32})`;
        ctx.stroke();
      }
    }
    requestAnimationFrame(drawElectric);
  }

  if (!reduceMotion) {
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    window.addEventListener("mousemove", (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    });
    drawElectric();
  }

  // Mouse spotlight on glow-cards
  document.querySelectorAll(".glow-card").forEach((card) => {
    card.addEventListener("mousemove", (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", e.clientX - rect.left + "px");
      card.style.setProperty("--my", e.clientY - rect.top + "px");
    });
  });

  /* ------------------------------------------------------------------
     2. Multi-page hash router
     ------------------------------------------------------------------ */
  const pages = document.querySelectorAll(".page");
  const navLinks = document.querySelectorAll("[data-route]");
  const mobileMenu = document.getElementById("mobile-menu");

  function navigate(route) {
    const valid = Array.from(pages).some((p) => p.dataset.page === route);
    const target = valid ? route : "home";
    pages.forEach((p) => p.classList.toggle("active", p.dataset.page === target));
    navLinks.forEach((el) => {
      if (el.classList.contains("nav-link") || el.closest(".mobile")) {
        el.classList.toggle("active", el.dataset.route === target);
      }
    });
    if (mobileMenu) mobileMenu.open = false;
    if (window.location.hash !== "#" + target) {
      history.replaceState(null, "", "#" + target);
    }
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  }

  navLinks.forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      navigate(el.dataset.route);
    });
  });

  // FIX: the skip link used to point at #main, which the router treated as an
  // unknown page and sent the visitor back to the home page. Handle it directly.
  document.querySelector(".skip").addEventListener("click", (e) => {
    e.preventDefault();
    const main = document.getElementById("main");
    main.focus();
    main.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  });

  window.addEventListener("hashchange", () => {
    navigate(window.location.hash.replace("#", "") || "home");
  });
  navigate(window.location.hash.replace("#", "") || "home");

  /* ------------------------------------------------------------------
     3. Live dashboard heartbeat
     ------------------------------------------------------------------ */
  let sec = 4;
  setInterval(() => {
    sec = sec >= 30 ? 1 : sec + 1;
    const tickEl = document.getElementById("live-tick");
    const msEl = document.getElementById("live-ms");
    if (tickEl) {
      tickEl.textContent = currentLang === "ar" ? `منذ ${sec} ثوانٍ` : `${sec}s ago`;
    }
    if (msEl && sec % 5 === 0) {
      msEl.textContent = `${110 + Math.floor(Math.random() * 18)} ms`;
    }
  }, 1000);

  /* ------------------------------------------------------------------
     4. Interactive monitoring simulator
     ------------------------------------------------------------------ */
  const simInput = document.getElementById("sim-domain-input");
  const runSimBtn = document.getElementById("run-sim-btn");

  function runSimulation() {
    const domain = (simInput.value || "flash-client.com").trim();
    const st = document.getElementById("sim-status");
    const pg = document.getElementById("sim-ping");
    const ssl = document.getElementById("sim-ssl");
    const up = document.getElementById("sim-uptime");
    st.textContent = "...";
    pg.textContent = "...";
    setTimeout(() => {
      const hash = domain.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
      st.textContent = "200 OK";
      pg.textContent = `${88 + (hash % 65)} ms`;
      ssl.textContent = `Valid (${60 + (hash % 90)}d)`;
      up.textContent = `99.${92 + (hash % 8)}%`;
    }, 320);
  }

  document.querySelectorAll(".preset-pills .pill[data-domain]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".preset-pills .pill").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      simInput.value = btn.dataset.domain;
      runSimulation();
    });
  });
  runSimBtn.addEventListener("click", runSimulation);
  // FIX: pressing Enter in the domain box now runs the check too
  simInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      runSimulation();
    }
  });

  /* ------------------------------------------------------------------
     5. FAQ category filter
     ------------------------------------------------------------------ */
  document.querySelectorAll("[data-faq-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-faq-cat]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const cat = btn.dataset.faqCat;
      document.querySelectorAll("#faq-list details").forEach((item) => {
        item.style.display = cat === "all" || item.dataset.cat === cat ? "block" : "none";
      });
    });
  });

  /* ------------------------------------------------------------------
     6. Bilingual dictionary
     ------------------------------------------------------------------ */
  const dict = {
    ar: {
      skip: "تجاوز إلى المحتوى", menu_btn: "القائمة ☰",
      nav_home: "الرئيسية", nav_services: "الخدمات", nav_monitoring: "المتابعة المباشرة", nav_response: "بعد التنبيه",
      nav_how: "طريقة الشغل", nav_plans: "الباقات", nav_faq: "الأسئلة", nav_contact: "تواصل معنا", nav_cta: "اطلب خدمتك",
      hero_eye: "من أول فكرة لحد ما موقعك يشتغل بأعلى كفاءة", hero_h1_1: "موقعك جاهز،", hero_h1_2: "ومراقبته أذكى.",
      hero_lead: "تصميم موقعك هو البداية. Flash بتبني موقعك بسرعة وأناقة، وتجهز الدومين والاستضافة، وتراقب الأداء والتوفر 24/7 بخطة واضحة قبل ما تبدأ.",
      hero_btn1: "ابدأ مشروعك الآن ←", hero_btn2: "جرّب لوحة المتابعة المباشرة",
      pt1: "تصميم فائق السرعة", pt2: "فحص كل 30 ثانية", pt3: "دعم فني واضح النطاق",
      dash_title: "مركز مراقبة Flash", dash_live: "مباشر", dash_status: "حالة الموقع", dash_online: "متاح",
      dash_last: "آخر فحص", dash_ttfb: "زمن الاستجابة",
      ev1_t: "توفر الموقع (HTTP/S)", ev1_d: "فحص دوري وتنبيه فوري عند التوقف",
      ev2_t: "شهادة الأمان SSL", ev2_d: "صالحة · متابعة تلقائية لموعد التجديد",
      ev3_t: "الدومين والاستضافة", ev3_d: "تنبيه مبكر قبل انتهاء الصلاحية",
      float_t: "99.98% استقرار", float_d: "متابعة ذكية قبل ما عميلك يلاحظ",
      kpi1: "تكرار فحص التوفر (مثل Better Stack)", kpi2: "تتبع نسبة الاستقرار وSLA", kpi3: "استهداف سرعة استجابة السيرفر", kpi4: "رصد SSL والدومين والأخطاء",
      home_srv_eye: "استكشف الصفحات", home_srv_h2: "كل خدمة ليها صفحة كاملة بالتفاصيل", home_srv_p: "اختر القسم اللي يهمك دلوقتي لتعرف التفاصيل الفنية، الباقات، وأدوات الفحص.",
      s1_t: "تصميم وتطوير المواقع", s1_d: "مواقع سريعة ومتجاوبة بهوية عصرية وتجربة مستخدم احترافية.",
      s2_t: "المتابعة المباشرة", s2_d: "فحص التوفر، زمن الاستجابة، SSL، ومحاكاة فحص فوري لموقعك.",
      s3_t: "الباقات وحاسبة النطاق", s3_d: "اختار الباقة المناسبة أو جمّع احتياجات مشروعك بنفسك.",
      s4_t: "ما بعد التنبيه وSLA", s4_d: "تعرف على الفرق بين الرصد والتنبيه والإصلاح قبل الاشتراك.",
      explore_page: "افتح الصفحة ←", req_service: "اطلب الخدمة ←", try_sim: "جرّب المحاكاة ←", view_plans: "عرض الباقات ←",
      srv_page_h1: "خدمات Flash المتكاملة", srv_page_p: "من التصميم البرمجي النظيف لحد استضافة الموقع ومراقبته على مدار الساعة — كل حاجة في مكان واحد.",
      s1_full: "تصميم UI/UX مخصص يعبر عن علامتك التجارية، متجاوب 100% على الموبايل والتابلت والكمبيوتر مع كود نظيف وسريع.",
      s2_full: "فحص HTTP(S)، قياس زمن الاستجابة، مراقبة DNS، ومتابعة شهادات SSL مع تنبيهات فورية عند أي خلل.",
      s3_domain_t: "الدومين والاستضافة", s3_full: "اختيار وحجز الدومين باسمك الكامل، إعداد السيرفر وربط Cloudflare وSSL، مع جدول واضح لمواعيد التجديد.",
      s4_maint_t: "الصيانة والدعم الفني", s4_full: "تحديثات دورية، نسخ احتياطي، وحل الأعطال التقنية بناءً على نطاق دعم واضح ومتفق عليه مسبقًا.",
      tag_design: "تصميم واجهات", mc1_t: "واجهات سريعة تركز على التحويل", mc1_d: "نصمم تجربة مستخدم واضحة تخلي الزائر يفهم نشاطك في 5 ثوانٍ ويتواصل معاك فورًا.",
      tag_infra: "بنية ومراقبة", mc2_t: "مراقبة تقنية مستوحاة من أفضل المنصات", mc2_d: "نطبق معايير المراقبة الحديثة (مثل فحص التوفر، TTFB، SSL، وسجل الحوادث) لحماية استمرارية موقعك.",
      mon_page_h1: "المتابعة المباشرة ورصد الأعطال", mon_page_p: "خلي بالك من موقعك قبل ما عميلك يلاحظ المشكلة. جرّب أداة محاكاة الفحص بالأسفل وشوف المؤشرات.",
      sim_title: "⚡ محاكاة فحص حالة الموقع (Live Check Demo)", sim_sub: "اكتب أي دومين أو اختر مثالًا وشوف كيف ترصد لوحة Flash مؤشرات الاستجابة والأمان:",
      sim_btn: "افحص الآن ⚡", sim_s1: "الحالة (Status)", sim_s2: "زمن الاستجابة", sim_s3: "شهادة SSL", sim_s4: "نسبة الاستقرار (30d)",
      mon_eye: "رصد استباقي", mon_h2: "المراقبة مش بس إن الصفحة تفتح", mon_p: "بناخد أفضل الممارسات من منصات مثل Better Stack وUptimeRobot: فحص دوري، قياس سرعة السيرفر، متابعة SSL والدومين، وسجل واضح لكل تنبيه.",
      ml1: "فحص توفر الموقع والتنبيه عند رصد توقف أو بطء مفاجئ.", ml2: "متابعة زمن الاستجابة (Response Time) والأخطاء الفنية 5xx/4xx.",
      ml3: "تذكير مبكر بمواعيد تجديد الدومين وشهادة الأمان SSL.", ml4: "اتفاق مسبق على جهة استلام التنبيه ونطاق التدخل.",
      board_h: "عناصر المراقبة القياسية", board_b: "نموذج تقني",
      w1_t: "توفر الموقع (Uptime)", w1_d: "فحص كل 30 – 60 ثانية", w1_s: "نشط 24/7",
      w2_t: "سرعة الاستجابة (TTFB)", w2_d: "رصد التغير في أداء السيرفر", w2_s: "مؤشر أداء",
      w3_t: "SSL والدومين", w3_d: "تنبيه قبل الانتهاء بـ 30 و 7 أيام", w3_s: "تنبيه مبكر",
      spark_l: "منحنى زمن الاستجابة (آخر 12 ساعة)",
      res_page_h1: "وضوح كامل قبل الاشتراك", res_page_p: "المراقبة ترصد المشكلة فورًا. والخطوة بعدها نتفق عليها بوضوح قبل ما نبدأ.",
      r1_n: "نحدد", r1_t: "إيه اللي هنتابعه؟", r1_d: "توفر الموقع، زمن الاستجابة، شهادة الأمان SSL، ومواعيد تجديد الدومين حسب احتياجك الفعلي.",
      r2_n: "نوصّل التنبيه", r2_t: "مين يتصرف لو ظهر خلل؟", r2_d: "نتفق على جهة استلام التنبيهات (واتساب، بريد إلكتروني، أو فريقك التقني) وسرعة الإشعار.",
      r3_n: "نعالج", r3_t: "هل الإصلاح ضمن الباقة؟", r3_d: "نوضح مسبقًا إذا كانت معالجة الأعطال الطارئة مشمولة في الباقة أو تحتاج عرض إصلاح منفصل.",
      res_note: "الشفافية دي بتخليك تفرق بين اكتشاف العطل وإصلاحه، وتعرف نطاق الخدمة والتكلفة بدون أي مفاجآت.",
      res_cta: "ناقش خطة المتابعة لموقعك ←",
      how_page_h1: "ثلاث خطوات بسيطة، من غير لف", how_page_p: "نفهم شغلك، نتفق على النطاق والتكلفة، ونطلق الموقع مع متابعة مستمرة.",
      st1_n: "نفهم", st1_t: "احكي لنا عن شغلك", st1_d: "نعرف هدف الموقع، جمهورك المستهدف، والخدمات أو الصفحات اللي محتاجها فعلًا.",
      st2_n: "نجهّز", st2_t: "نحدد الخطة والتكلفة", st2_d: "نوضح عدد الصفحات، المميزات، الدومين والاستضافة، والمدة الزمنية قبل بداية التنفيذ.",
      st3_n: "نطلق ونتابع", st3_t: "موقعك يبدأ شغله", st3_d: "نرفع الموقع على الاستضافة، نفعّل SSL والمراقبة، ونسلّمك كل بياناتك كاملة.",
      tag_clean: "تنفيذ دقيق", hm1_t: "ملكية كاملة للدومين والكود", hm1_d: "كل حسابات الدومين والاستضافة بتكون باسمك، مع تسليم منظم وواضح لكل تفاصيل التشغيل.",
      tag_post: "ما بعد الإطلاق", hm2_t: "متابعة مستمرة وتقارير واضحة", hm2_d: "بعد الإطلاق تقدر تكمل معانا بباقة رعاية ومتابعة تحمي استثمارك وتضمن استقرار الموقع.",
      pln_page_h1: "اختار نقطة البداية المناسبة", pln_page_p: "كل مشروع مختلف؛ بنحدد السعر بدقة بعد معرفة الصفحات والمميزات المطلوبة.",
      p1_l: "بداية سريعة", p1_t: "صفحة تعريفية", p1_d: "لما تحتاج تعرض نشاطك باحترافية وتسهّل على العميل التواصل معاك.", p1_f1: "صفحة واحدة متجاوبة بالكامل", p1_f2: "تعريف بالخدمات وطرق التواصل", p1_f3: "ربط مباشر بواتساب ونموذج طلب", p1_cta: "اطلب عرض سعر",
      p2_l: "الأكثر طلبًا · للأعمال", p2_t: "موقع أعمال متكامل", p2_d: "حضور رقمي منظم لشركة أو مقدم خدمة بصفحات متعددة وتجهيز كامل.", p2_f1: "صفحات متعددة حسب نشاطك", p2_f2: "تجهيز الدومين والاستضافة وSSL", p2_f3: "تهيئة أساسية لمحركات البحث SEO", p2_f4: "خطة متابعة وصيانة بعد الإطلاق", p2_cta: "خلينا نحدد احتياجك",
      p3_l: "موقعك شغال بالفعل", p3_t: "رعاية ومتابعة", p3_d: "لما يكون عندك موقع وتحتاج حد يتابع توفره وسرعته وتحديثاته التقنية.", p3_f1: "مراقبة التوفر ومؤشرات الأداء", p3_f2: "متابعة SSL وتجديد الدومين", p3_f3: "توضيح نطاق الدعم قبل الاشتراك", p3_cta: "احكي لنا عن موقعك",
      est_h: "⚡ جهّز نطاق مشروعك وابعته مباشرة", est_p: "علم على العناصر اللي محتاجها عشان نجهزلك رسالة واتساب دقيقة بمشروعك:",
      eo1: "تصميم وتطوير موقع جديد", eo2: "حجز وربط الدومين والاستضافة", eo3: "مراقبة التوفر والأداء 24/7", eo4: "دعم لغتين (عربي + إنجليزي)",
      est_sum_t: "ملخص النطاق المختار:", est_btn: "إرسال النطاق في رسالة واتساب ←",
      faq_page_h1: "أسئلة شائعة قبل ما تبدأ", faq_page_p: "إجابات واضحة على أكتر الأسئلة اللي بتوصلنا عن التصميم والمراقبة والاستضافة.",
      fc_all: "الكل", fc_design: "التصميم والأسعار", fc_monitor: "المراقبة", fc_domain: "الدومين والاستضافة",
      q1: "عندي موقع جاهز. ينفع أطلب متابعة بس؟", a1: "أيوه، ابعت رابط الموقع واحتياجك. نراجع الحالة ونحدد نطاق المتابعة أو الصيانة المناسب قبل ما نبدأ.",
      q2: "هل سعر الموقع ثابت؟", a2: "السعر بيتحدد حسب عدد الصفحات والمحتوى والمميزات والتكاملات المطلوبة. بنوضح النطاق والتكلفة قبل التنفيذ.",
      q3: "ممكن تساعدوني في الدومين والاستضافة؟", a3: "نقدر نساعد في الاختيار والربط والتجهيز. قبل الحجز، بنوضح بيانات الملكية والتجديد والتكلفة ضمن عرض المشروع.",
      q4: "هل فيه تكلفة تجديد سنوية؟", a4: "الدومين والاستضافة غالبًا لهم تجديد سنوي. بنوضح قيمة وموعد تجديد كل خدمة في العرض، قبل الحجز.",
      q5: "هل المراقبة تشمل إصلاح المشكلة؟", a5: "المراقبة تكشف المشكلة وترسل التنبيه. هل الإصلاح داخل الباقة أو بعرض منفصل بيتحدد بوضوح قبل الاشتراك.",
      q6: "إيه اللي بيحصل بعد إطلاق الموقع؟", a6: "تقدر تطلب متابعة أو صيانة حسب احتياجك، زي مراجعة التحديثات والأخطاء الفنية. بنوضح نطاق الدعم وما يشمله العرض مقدمًا.",
      cnt_page_h1: "نبدأ من هنا", cnt_page_p: "قولنا محتاج إيه، ونرتب لك الخطوة الجاية برسالة واضحة على واتساب.",
      cnt_eye: "تواصل مباشر", cnt_h2: "احكي لنا عن مشروعك", cnt_p: "اكتب تفاصيل بسيطة عن مشروعك. هيفتح لك واتساب برسالة جاهزة تراجعها وتبعتها فورًا.",
      cnt_phone_l: "اتصال أو واتساب", cnt_email_l: "البريد الإلكتروني",
      f_name: "اسمك", f_phone: "رقم الموبايل", f_srv: "الخدمة اللي مهتم بيها",
      opt1: "تصميم وتطوير موقع", opt2: "متابعة وصيانة موقع", opt3: "دومين واستضافة", opt4: "لسه بحدد احتياجي",
      f_det: "تفاصيل المشروع", f_note: "البيانات هتتحط في رسالة واتساب تقدر تراجعها قبل الإرسال.", f_submit: "كمّل على واتساب ←",
      foot_tag: "تصميم مواقع · متابعة مباشرة · دومين واستضافة", wa_link: "واتساب", rights: "كل الحقوق محفوظة.",
      form_status: "سيتم فتح واتساب برسالتك لمراجعتها وإرسالها...",
      scope_empty: "اختر عنصرًا واحدًا على الأقل",
      scope_intro: "مرحبًا Flash، أرغب في عرض سعر للنطاق التالي:",
      scope_general: "استشارة عامة",
      msg_hi: "مرحبًا Flash، اسمي ",
      msg_phone: "رقم الهاتف: ",
      msg_service: "الخدمة: ",
      msg_details: "تفاصيل المشروع: ",
      msg_default_details: "أرغب في مناقشة احتياجي"
    },
    en: {
      skip: "Skip to content", menu_btn: "Menu ☰",
      nav_home: "Home", nav_services: "Services", nav_monitoring: "Live Monitoring", nav_response: "After Alert",
      nav_how: "How It Works", nav_plans: "Plans", nav_faq: "FAQs", nav_contact: "Contact", nav_cta: "Get Started",
      hero_eye: "From first idea to a high-performing live website", hero_h1_1: "Your website ready,", hero_h1_2: "monitored smarter.",
      hero_lead: "Design is just the start. Flash builds fast, responsive websites, sets up your domain & hosting, and monitors uptime & SSL 24/7 with a clear scope before work begins.",
      hero_btn1: "Start Your Project →", hero_btn2: "Try Live Monitoring",
      pt1: "High-speed design", pt2: "30s uptime checks", pt3: "Clear support scope",
      dash_title: "Flash Monitor Center", dash_live: "LIVE", dash_status: "Website Status", dash_online: "Online",
      dash_last: "Last check", dash_ttfb: "Response time",
      ev1_t: "HTTP(S) Availability", ev1_d: "Scheduled checks & instant outage alerts",
      ev2_t: "SSL Certificate", ev2_d: "Valid · automated expiry tracking",
      ev3_t: "Domain & Hosting", ev3_d: "Early renewal reminders before expiry",
      float_t: "99.98% Uptime", float_d: "Smart alerts before customers notice",
      kpi1: "Check intervals (Better Stack grade)", kpi2: "Rolling uptime & SLA tracking", kpi3: "Target server response latency", kpi4: "SSL, domain & error monitoring",
      home_srv_eye: "Explore Pages", home_srv_h2: "Every service has its own dedicated page", home_srv_p: "Pick the area you need to explore technical details, pricing options, and live tools.",
      s1_t: "Web Design & Dev", s1_d: "Fast, responsive websites with modern UI and conversion-focused UX.",
      s2_t: "Live Monitoring", s2_d: "Availability checks, TTFB, SSL tracking, and a live check simulator.",
      s3_t: "Plans & Scope Builder", s3_d: "Choose a starter package or build your custom project scope.",
      s4_t: "Post-Alert & SLA", s4_d: "Understand detection vs. resolution clearly before subscribing.",
      explore_page: "Open Page →", req_service: "Request Service →", try_sim: "Try Simulator →", view_plans: "View Plans →",
      srv_page_h1: "Flash End-to-End Services", srv_page_p: "From clean frontend engineering to hosting setup and 24/7 monitoring — everything in one place.",
      s1_full: "Custom UI/UX design tailored to your brand, 100% responsive across mobile and desktop with clean, fast code.",
      s2_full: "HTTP(S) checks, response latency tracking, DNS monitoring, and SSL expiry alerts with instant notifications.",
      s3_domain_t: "Domain & Hosting", s3_full: "Domain registration in your name, server & Cloudflare setup, SSL configuration, and clear renewal schedules.",
      s4_maint_t: "Maintenance & Support", s4_full: "Regular updates, backups, and technical troubleshooting under a pre-agreed support scope.",
      tag_design: "UI/UX Design", mc1_t: "Fast interfaces built for conversion", mc1_d: "Clear user journeys so visitors understand your business in 5 seconds and reach out immediately.",
      tag_infra: "Infrastructure", mc2_t: "Modern observability standards", mc2_d: "Inspired by industry leaders (uptime checks, TTFB, SSL tracking, incident logs) to keep your site reliable.",
      mon_page_h1: "Live Monitoring & Outage Detection", mon_page_p: "Catch website issues before your customers do. Test our live check simulator below.",
      sim_title: "⚡ Live Website Check Simulator", sim_sub: "Enter any domain or pick a preset to see how Flash tracks status, latency, and SSL:",
      sim_btn: "Run Check ⚡", sim_s1: "Status", sim_s2: "Response Time", sim_s3: "SSL Certificate", sim_s4: "30d Uptime",
      mon_eye: "Proactive Detection", mon_h2: "Monitoring goes beyond page loads", mon_p: "Combining best practices from Better Stack & UptimeRobot: frequent checks, server latency tracking, SSL/domain alerts, and clear incident logs.",
      ml1: "Check website availability and alert immediately on downtime.", ml2: "Track response times (TTFB) and 5xx/4xx technical errors.",
      ml3: "Early reminders for domain and SSL certificate renewals.", ml4: "Pre-agreed alert recipients and incident response scope.",
      board_h: "Standard Monitoring Signals", board_b: "Tech Preview",
      w1_t: "Website Uptime", w1_d: "Checks every 30 – 60 seconds", w1_s: "Active 24/7",
      w2_t: "Response Speed (TTFB)", w2_d: "Detect server performance shifts", w2_s: "Performance",
      w3_t: "SSL & Domain", w3_d: "Alerts 30 & 7 days before expiry", w3_s: "Early Alert",
      spark_l: "Response Time Trend (Last 12h)",
      res_page_h1: "Total Clarity Before Subscribing", res_page_p: "Monitoring detects the issue immediately. What happens next is agreed upon upfront.",
      r1_n: "Define", r1_t: "What do we monitor?", r1_d: "Website uptime, response speed, SSL certificates, and domain renewals tailored to your setup.",
      r2_n: "Route Alert", r2_t: "Who handles an alert?", r2_d: "We agree on who receives notifications (WhatsApp, email, or your dev team) and escalation speed.",
      r3_n: "Resolve", r3_t: "Is repair included?", r3_d: "We clarify upfront whether emergency fixes are covered in your plan or quoted separately.",
      res_note: "This transparency separates issue detection from repair, keeping scope and costs clear from day one.",
      res_cta: "Discuss Your Monitoring Plan →",
      how_page_h1: "Three Simple Steps, No Friction", how_page_p: "We understand your business, agree on scope & cost, then launch and monitor.",
      st1_n: "Understand", st1_t: "Tell us about your business", st1_d: "We learn your website goals, target audience, and the exact features you need.",
      st2_n: "Plan", st2_t: "Set scope & timeline", st2_d: "We outline pages, features, domain/hosting, and delivery schedule before starting.",
      st3_n: "Launch", st3_t: "Go live & monitor", st3_d: "We deploy your site, activate SSL & monitoring, and hand over full credentials.",
      tag_clean: "Clean Delivery", hm1_t: "Full ownership of domain & code", hm1_d: "Your domain and hosting accounts stay in your name, with organized handover documentation.",
      tag_post: "Post-Launch", hm2_t: "Ongoing care & clear reporting", hm2_d: "Continue after launch with a monitoring and maintenance plan that protects your investment.",
      pln_page_h1: "Choose Your Starting Point", pln_page_p: "Every project is unique; we quote accurately after reviewing your pages and feature scope.",
      p1_l: "Quick Start", p1_t: "Landing Page", p1_d: "Present your business professionally and make it effortless for clients to contact you.", p1_f1: "1 fully responsive page", p1_f2: "Services & contact overview", p1_f3: "Direct WhatsApp & inquiry form", p1_cta: "Request Quote",
      p2_l: "Most Popular · Business", p2_t: "Business Website", p2_d: "Structured multi-page online presence for companies and service providers.", p2_f1: "Multiple tailored pages", p2_f2: "Domain, hosting & SSL setup", p2_f3: "Foundational SEO setup", p2_f4: "Post-launch monitoring plan", p2_cta: "Discuss Your Needs",
      p3_l: "Existing Website", p3_t: "Care & Monitoring", p3_d: "For live websites needing 24/7 uptime tracking, speed checks, and technical care.", p3_f1: "Uptime & latency monitoring", p3_f2: "SSL & domain renewal tracking", p3_f3: "Pre-defined support scope", p3_cta: "Tell Us About Your Site",
      est_h: "⚡ Build Your Scope & Send Directly", est_p: "Check the items you need to generate an instant, tailored WhatsApp message:",
      eo1: "New website design & development", eo2: "Domain & hosting registration/setup", eo3: "24/7 uptime & performance monitoring", eo4: "Bilingual support (Arabic + English)",
      est_sum_t: "Selected Scope Summary:", est_btn: "Send Scope via WhatsApp →",
      faq_page_h1: "Frequently Asked Questions", faq_page_p: "Clear answers about web design, monitoring, and domain/hosting.",
      fc_all: "All", fc_design: "Design & Pricing", fc_monitor: "Monitoring", fc_domain: "Domain & Hosting",
      q1: "I already have a website. Can I request monitoring only?", a1: "Yes. Send your website link and requirements; we will review it and define a suitable monitoring scope.",
      q2: "Is website pricing fixed?", a2: "Pricing depends on pages, features, and integrations. We clarify scope and cost before starting.",
      q3: "Can you help with domain and hosting?", a3: "Yes, we help choose, register, and connect them, clarifying ownership and annual renewal costs upfront.",
      q4: "Are there annual renewal fees?", a4: "Domains and hosting usually renew annually. We list exact renewal costs and dates in your quote.",
      q5: "Does monitoring include fixing issues?", a5: "Monitoring detects issues and alerts you. Whether repairs are included or quoted separately is agreed upfront.",
      q6: "What happens after launch?", a6: "You can opt into ongoing monitoring and maintenance for updates and technical checks.",
      cnt_page_h1: "Let's Get Started", cnt_page_p: "Tell us what you need and we'll open WhatsApp with your message ready to send.",
      cnt_eye: "Direct Contact", cnt_h2: "Tell us about your project", cnt_p: "Share a few details below. WhatsApp will open with a formatted message you can review and send.",
      cnt_phone_l: "Call or WhatsApp", cnt_email_l: "Email",
      f_name: "Your Name", f_phone: "Phone Number", f_srv: "Service of Interest",
      opt1: "Website Design & Development", opt2: "Website Monitoring & Maintenance", opt3: "Domain & Hosting", opt4: "Still Deciding",
      f_det: "Project Details", f_note: "Your details will be placed in a WhatsApp message to review before sending.", f_submit: "Continue on WhatsApp →",
      foot_tag: "Web Design · Live Monitoring · Domains & Hosting", wa_link: "WhatsApp", rights: "All rights reserved.",
      form_status: "Opening WhatsApp with your message ready to review...",
      scope_empty: "Select at least one item",
      scope_intro: "Hi Flash, I would like a quote for the following scope:",
      scope_general: "General consultation",
      msg_hi: "Hi Flash, my name is ",
      msg_phone: "Phone: ",
      msg_service: "Service: ",
      msg_details: "Project details: ",
      msg_default_details: "I'd like to discuss my needs"
    }
  };

  /* ------------------------------------------------------------------
     7. Language switching
     ------------------------------------------------------------------ */
  let currentLang = "ar";
  const langToggle = document.getElementById("language-toggle");
  const pageDescriptions = {
    ar: "Flash — تصميم وتطوير المواقع، الدومين والاستضافة، ومراقبة الموقع 24/7 بعد الإطلاق. ابدأ مشروعك بخطوات واضحة.",
    en: "Flash — Website design and development, domains and hosting, and 24/7 website monitoring after launch. Start your project with clear steps."
  };

  function updateScopePreview() {
    const d = dict[currentLang];
    const checked = Array.from(document.querySelectorAll(".scope-item:checked")).map((i) => "• " + d[i.value]);
    const preview = document.getElementById("scope-preview");
    if (preview) {
      preview.textContent = checked.length ? checked.join("\n") : d.scope_empty;
    }
  }

  function applyLanguage(lang) {
    currentLang = lang;
    const d = dict[lang];
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (d[key]) el.textContent = d[key];
    });

    document.getElementById("name").placeholder = lang === "ar" ? "الاسم" : "Your name";
    document.getElementById("details").placeholder = lang === "ar"
      ? "عندك موقع حالي؟ إيه هدفك أو المشكلة اللي بتواجهك؟"
      : "Do you already have a website? What's your goal or issue?";
    document.getElementById("page-title").textContent = lang === "ar"
      ? "Flash — موقعك جاهز، ومراقبته أذكى"
      : "Flash — Your Website Ready, Monitored Smarter";
    // FIX: the meta description did not change with the language
    document.getElementById("page-description").setAttribute("content", pageDescriptions[lang]);

    langToggle.textContent = lang === "ar" ? "English" : "العربية";
    updateScopePreview();
  }

  langToggle.addEventListener("click", () => {
    applyLanguage(currentLang === "ar" ? "en" : "ar");
  });
  applyLanguage("ar");

  /* ------------------------------------------------------------------
     8. Scope builder -> WhatsApp
     ------------------------------------------------------------------ */
  document.querySelectorAll(".scope-item").forEach((cb) => {
    cb.addEventListener("change", updateScopePreview);
  });

  const sendScopeBtn = document.getElementById("send-scope-btn");
  sendScopeBtn.addEventListener("click", () => {
    const d = dict[currentLang];
    const items = Array.from(document.querySelectorAll(".scope-item:checked")).map((i) => "- " + d[i.value]);
    const msg = d.scope_intro + "\n" + (items.join("\n") || d.scope_general);
    // FIX: the message used to contain the Arabic labels even in English mode
    window.open("https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
  });

  /* ------------------------------------------------------------------
     9. Contact form -> WhatsApp
     ------------------------------------------------------------------ */
  const contactForm = document.getElementById("contact-form");
  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!contactForm.reportValidity()) return;

    const d = dict[currentLang];
    const data = new FormData(contactForm);
    const serviceKey = data.get("service");
    const serviceLabel = d[serviceKey] || "";
    const details = data.get("details") || d.msg_default_details;

    const lines = currentLang === "ar"
      ? [
          d.msg_hi + (data.get("name") || ""),
          d.msg_phone + (data.get("phone") || ""),
          d.msg_service + serviceLabel,
          d.msg_details + details
        ]
      : [
          d.msg_hi + (data.get("name") || ""),
          d.msg_phone + (data.get("phone") || ""),
          d.msg_service + serviceLabel,
          d.msg_details + details
        ];

    const status = document.getElementById("form-status");
    status.textContent = d.form_status;
    // FIX: open WhatsApp in a new tab instead of leaving the site
    window.open("https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(lines.join("\n")), "_blank", "noopener");
  });
})();
