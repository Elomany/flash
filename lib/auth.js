// lib/auth.js — signed admin tokens (expire after 8 hours)
// The signing key is ADMIN_PASSWORD, so no extra secret is needed.
const crypto = require("crypto");

const TTL_MS = 8 * 60 * 60 * 1000;

function sign(exp) {
  return crypto.createHmac("sha256", process.env.ADMIN_PASSWORD || "").update("admin:" + exp).digest("hex");
}

function makeToken() {
  const exp = Date.now() + TTL_MS;
  return exp + "." + sign(exp);
}

function verify(token) {
  if (typeof token !== "string") return false;
  const [e, sig] = token.split(".");
  const exp = Number(e);
  if (!exp || exp < Date.now() || !sig) return false;
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(exp));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Returns true if allowed; otherwise sends 401 and returns false
function requireAdmin(req, res) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : "";
  if (!verify(token)) {
    res.status(401).json({ error: "لازم تسجل دخول الإدارة الأول" });
    return false;
  }
  return true;
}

module.exports = { makeToken, requireAdmin };
