// /robots.txt — guide crawlers to public pages, keep app routes out.
import { page } from "../_lib/http.js";

export async function onRequestGet() {
  const body = `# Shelf crawling policy

# Public pages — crawlable and indexable
Allow: /
Allow: /c/
Allow: /privacy
Allow: /terms

# App routes — not for search engines
Disallow: /dashboard
Disallow: /account
Disallow: /login
Disallow: /api

# Static assets
Allow: /assets/

Sitemap: https://shelf-72m.pages.dev/sitemap.xml
`;
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400, must-revalidate",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
