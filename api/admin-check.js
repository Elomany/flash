// POST /api/admin-check  body: { username, password } → { ok, token }
const crypto = require("crypto");
const { makeToken } = require("../lib/auth");

function safeEqual(x, y) {
  const a = Buffer.from(String(x));
  const b = Buffer.from(String(y));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }
  const expUser = process.env.ADMIN_USERNAME;
  const expPass = process.env.ADMIN_PASSWORD;
  if (!expUser || !expPass) {
    return res.status(500).json({ ok: false, error: "بيانات الإدارة مش مضبوطة على السيرفر" });
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  const ok = safeEqual(body?.username || "", expUser) && safeEqual(body?.password || "", expPass);
  if (!ok) return res.status(401).json({ ok: false, error: "اسم المستخدم أو كلمة المرور غلط" });
  return res.status(200).json({ ok: true, token: makeToken() });
};
