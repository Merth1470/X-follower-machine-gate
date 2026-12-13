// /sitemap.xml — landing page, legal pages, articles, and every live campaign.
// Regenerated on each request so new campaigns and articles appear immediately.
import { page } from "../_lib/http.js";
import { listAllCampaigns } from "../_lib/store.js";

const DOMAIN = "https://shelf-72m.pages.dev";

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function url(loc, lastmod) {
  const lm = lastmod ? `<lastmod>${esc(lastmod)}</lastmod>` : "";
  return `  <url><loc>${esc(loc)}</loc>${lm}</url>`;
}

const ARTICLES = [
  { loc: "/articles/follower-gate-grow-on-x", lastmod: "2026-12-13" },
];

export async function onRequestGet({ env }) {
  let campaigns = [];
  try {
    campaigns = await listAllCampaigns(env);
  } catch {
    /* database blip — sitemap still ships without campaign URLs */
  }

  const campaignUrls = campaigns
    .filter((c) => c.status === "live")
    .map((c) => url(`${DOMAIN}/c/${esc(c.slug)}`, c.updated_at ? new Date(Number(c.updated_at)).toISOString().slice(0, 10) : undefined))
    .join("\n");

  const articleUrls = ARTICLES.map((a) => url(`${DOMAIN}${a.loc}`, a.lastmod)).join("\n");

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${url(`${DOMAIN}/`, undefined)}
${url(`${DOMAIN}/privacy`, undefined)}
${url(`${DOMAIN}/terms`, undefined)}
${articleUrls}
${campaignUrls}
</urlset>
`;
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, must-revalidate",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
