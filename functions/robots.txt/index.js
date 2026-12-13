// /robots.txt — crawling policy for search engines and AI agents.
// Search-discovery bots are allowed on public pages. Model-training bots
// are disallowed from private app routes. See ai-seo skill for the rationale.
import { page } from "../_lib/http.js";

export async function onRequestGet() {
  const body = `# Shelf crawling policy

User-agent: *
Allow: /c/
Allow: /privacy
Allow: /terms
Allow: /assets/
Disallow: /dashboard
Disallow: /account
Disallow: /login
Disallow: /api

# AI search-discovery bots (cited in answers) — full access to public pages
User-agent: OAI-SearchBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Claude-SearchBot
Allow: /

# Model-training bots — keep off private routes; public pages remain indexed
User-agent: GPTBot
Disallow: /dashboard
Disallow: /account
Disallow: /login
Disallow: /api

User-agent: ClaudeBot
Disallow: /dashboard
Disallow: /account
Disallow: /login
Disallow: /api

User-agent: Google-Extended
Disallow: /dashboard
Disallow: /account
Disallow: /login
Disallow: /api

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
