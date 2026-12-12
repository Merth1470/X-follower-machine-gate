// URL and input validation. Nothing reaches the database or a redirect
// without passing through here first.

const HANDLE_RE = /^[A-Za-z0-9_]{1,15}$/;
const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,58}[a-z0-9])?$/;

/* ---------- X links ---------- */

export function normaliseHandle(raw) {
  const s = String(raw || "").trim().replace(/^@/, "");
  return HANDLE_RE.test(s) ? s : null;
}

/** Turn any x.com/twitter.com post URL into { handle, id }, or null. */
export function parsePostUrl(raw) {
  let s = String(raw || "").trim();
  if (!s) return null;
  s = s.replace(/[\s\u200B-\u200D\uFEFF]+/g, "");
  if (!/^https?:\/\//i.test(s)) s = "https://" + s;

  let u;
  try {
    u = new URL(s);
  } catch {
    return null;
  }

  const host = u.hostname.toLowerCase().replace(/^(www\.|mobile\.|m\.)/, "");
  if (!/(^|\.)(x|twitter)\.com$/.test(host)) return null;

  const parts = u.pathname.split("/").filter(Boolean);
  const si = parts.indexOf("status");
  if (si === -1) return null;

  const id = parts[si + 1];
  if (!id || !/^\d{3,25}$/.test(id)) return null;

  let handle = parts[si - 1] || "";
  if (!HANDLE_RE.test(handle) || handle === "i" || handle === "web") handle = "";

  return { handle, id };
}

/** Canonical form we store: https://x.com/<handle|i>/status/<id> */
export function canonicalPostUrl(parsed, fallbackHandle = "") {
  if (!parsed) return "";
  const handle = parsed.handle || fallbackHandle || "i";
  return `https://x.com/${handle}/status/${parsed.id}`;
}

export function parseProfileUrl(raw) {
  let s = String(raw || "").trim();
  if (!s) return null;
  s = s.replace(/[\s\u200B-\u200D\uFEFF]+/g, "");
  if (!/^https?:\/\//i.test(s)) {
    s = /^[A-Za-z0-9_]{1,15}$/.test(s) ? `https://x.com/${s}` : "https://" + s;
  }

  let u;
  try {
    u = new URL(s);
  } catch {
    return null;
  }

  const host = u.hostname.toLowerCase().replace(/^(www\.|mobile\.|m\.)/, "");
  if (!/(^|\.)(x|twitter)\.com$/.test(host)) return null;

  const parts = u.pathname.split("/").filter(Boolean);
  if (parts.length !== 1) return null;
  const handle = parts[0];
  if (!HANDLE_RE.test(handle)) return null;
  // Reserved paths that are not profiles.
  if (["i", "home", "explore", "search", "settings", "messages", "notifications", "compose"].includes(handle.toLowerCase())) {
    return null;
  }
  return { handle, url: `https://x.com/${handle}` };
}

/* ---------- resource destinations ---------- */

/**
 * Resources are hosted elsewhere on purpose (GitHub, Drive, Dropbox, a CDN).
 * We accept http(s) only, reject credentials and local addresses, and keep the
 * URL exactly as the creator gave it.
 */
export function validateResourceUrl(raw) {
  const s = String(raw || "").trim();
  if (!s) return { error: "Add a link to the resource." };
  if (s.length > 2000) return { error: "That link is too long." };

  let u;
  try {
    u = new URL(s);
  } catch {
    return { error: "That doesn't look like a full link. It should start with https://" };
  }

  if (u.protocol !== "https:" && u.protocol !== "http:") {
    return { error: "Only http and https links can be used." };
  }
  if (u.username || u.password) {
    return { error: "Links with a username or password inside are not allowed." };
  }

  const host = u.hostname.toLowerCase();
  if (!host.includes(".")) return { error: "That link has no domain name." };

  // Local and private targets would turn this page into a proxy for the LAN.
  const isPrivate =
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^0\./.test(host) ||
    /^\[?::1?\]?$/.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host);
  if (isPrivate) return { error: "That link points to a private address, which can't be shared." };

  return { url: u.toString(), host: host.replace(/^www\./, "") };
}

/* ---------- copy ---------- */

export function cleanText(raw, max) {
  return String(raw || "")
    .replace(/\r\n/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, max);
}

export function cleanTitle(raw) {
  return cleanText(raw, 90).replace(/\s+/g, " ");
}

export function cleanDescription(raw) {
  return cleanText(raw, 400).replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n");
}

/* ---------- slugs ---------- */

export function slugify(raw) {
  const base = String(raw || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return SLUG_RE.test(base) ? base : "";
}

export function isValidSlug(raw) {
  return SLUG_RE.test(String(raw || ""));
}

/** Short human code shown on cards and page footers: SH-4F2K */
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export function shortCode(id) {
  let n = 0;
  for (let i = 0; i < id.length; i++) n = (n * 31 + id.charCodeAt(i)) >>> 0;
  let out = "";
  for (let i = 0; i < 4; i++) {
    out += ALPHABET[n % ALPHABET.length];
    n = Math.floor(n / ALPHABET.length);
  }
  return `SH-${out}`;
}

/* ---------- emails ---------- */

export function validEmail(raw) {
  const s = String(raw || "").trim();
  if (s.length < 5 || s.length > 254) return null;
  if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(s)) return null;
  return s.toLowerCase();
}
