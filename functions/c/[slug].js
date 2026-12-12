// Public campaign page. /c/:slug
//
// The page itself records nothing: a view is a real page load, and counting it
// here would also count link previews. pub.js fires /api/view after paint instead.

import { page } from "../_lib/http.js";
import { getCampaignBySlug } from "../_lib/store.js";
import { renderCampaign, renderExpired, renderNotFound } from "../_lib/render-campaign.js";

export async function onRequestGet({ params, env, request }) {
  const origin = new URL(request.url).origin;
  const slug = String(params.slug || "").toLowerCase();

  let campaign;
  try {
    campaign = await getCampaignBySlug(env, slug);
  } catch {
    return page(renderNotFound(origin), 500, { "Retry-After": "30" });
  }

  if (!campaign) return page(renderNotFound(origin), 404);
  if (campaign.status !== "live") return page(renderExpired(origin), 410);

  return page(renderCampaign(campaign, { origin }));
}
