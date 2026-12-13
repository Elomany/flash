// lib/util.js — shared helpers for the crawler API functions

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

async function fetchText(url, { ms = 12000, method = "GET" } = {}) {
  const started = Date.now();
  try {
    const r = await fetch(url, {
      method,
      redirect: "follow",
      signal: AbortSignal.timeout(ms),
      headers: {
        "User-Agent": "FlashAuditBot/1.0 (+https://flash-client.com)",
        "Accept-Encoding": "gzip, br"
      }
    });
    const text = method === "HEAD" ? "" : await r.text();
    return {
      ok: r.ok,
      status: r.status,
      text,
      headers: Object.fromEntries(r.headers.entries()),
      finalUrl: r.url,
      ms: Date.now() - started
    };
  } catch {
    return { ok: false, status: 0, text: "", headers: {}, finalUrl: url, ms: Date.now() - started };
  }
}

module.exports = { parseTarget, fetchText };
