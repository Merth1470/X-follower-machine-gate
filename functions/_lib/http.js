// Small HTTP + HTML helpers shared by every Pages Function.
// Everything that returns a document goes through page() so the security
// headers can never drift between routes.

const DOC_HEADERS = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Permissions-Policy": "geolocation=(), microphone=(), camera=(), interest-cohort=()",
  "Content-Security-Policy":
    "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; " +
    "connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'",
};

export function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...extra,
    },
  });
}

export function page(html, status = 200, extra = {}) {
  return new Response(html, { status, headers: { ...DOC_HEADERS, ...extra } });
}

export function redirect(location, extra = {}) {
  return new Response(null, {
    status: 302,
    headers: {
      Location: location,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...extra,
    },
  });
}

/** Only accept same-origin form posts, so a cookie can never be replayed cross-site. */
export function sameOrigin(request) {
  const origin = request.headers.get("Origin");
  if (!origin) {
    // Browsers always send Origin on POST; a missing one is a non-browser client.
    return true;
  }
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

export function escape(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Attribute-safe escaping for values we place inside quotes. */
export const attr = escape;

export function readCookie(request, name) {
  const raw = request.headers.get("Cookie") || "";
  for (const part of raw.split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return null;
}

export function parseForm(text) {
  const out = Object.create(null);
  const params = new URLSearchParams(text || "");
  for (const [k, v] of params) out[k] = v;
  return out;
}

export async function readBody(request) {
  const type = request.headers.get("Content-Type") || "";
  if (type.includes("application/json")) {
    try {
      return await request.json();
    } catch {
      return null;
    }
  }
  try {
    return parseForm(await request.text());
  } catch {
    return null;
  }
}

export function isBot(request) {
  const ua = (request.headers.get("User-Agent") || "").toLowerCase();
  if (!ua) return true;
  return /bot|crawler|spider|curl|wget|python-requests|headless|preview|slackbot|discord|telegram|whatsapp|facebookexternalhit|twitterbot|linkedinbot|embedly|quora|pinterest|redditbot|applebot|bingbot|googlebot|yandex|baidu|duckduck|semrush|ahrefs|mj12|petalbot|bytespider|gptbot|claudebot|perplexity|ccbot|anthropic/.test(
    ua
  );
}
