(function () {
  "use strict";

  const form = document.getElementById("login-form");
  if (!form) return;
  const errEl = document.getElementById("login-error");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errEl.textContent = "";
    const username = document.getElementById("admin-user").value.trim();
    const password = document.getElementById("admin-pass").value;

    try {
      const res = await fetch("/api/admin-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "اسم المستخدم أو كلمة المرور غلط");

      sessionStorage.setItem("flashAdminToken", data.token);
      document.body.dataset.admin = "true";
      document.getElementById("login-section").style.display = "none";
      document.getElementById("tool").style.display = "block";
    } catch (err) {
      errEl.textContent = err.message;
    }
  });
})();
