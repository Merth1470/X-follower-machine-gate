// Analytics for one campaign, or the whole account.
// Mounted under /api/stats/… ahead of the catch-all campaign route.

import { json } from "../../_lib/http.js";
import {
  campaignStats,
  currentUser,
  getCampaign,
  listCampaigns,
  lifetimeStats,
  statsForUser,
  visitorTotals,
} from "../../_lib/store.js";

export async function onRequestGet({ params, request, env }) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Sign in to see analytics." }, 401);

  const what = String(params.what || "");

  try {
    if (!what || what === "summary") {
      const [campaigns, totals, uniques] = await Promise.all([
        listCampaigns(env, user.id),
        lifetimeStats(env, user.id),
        visitorTotals(env, user.id),
      ]);
      return json({ totals, uniques, campaigns: campaigns.length });
    }

    const campaign = await getCampaign(env, what, user.id);
    if (!campaign) return json({ error: "Campaign not found." }, 404);

    const stats = await campaignStats(env, campaign.id);
    return json({ campaign, stats });
  } catch {
    return json({ error: "Analytics are unavailable right now." }, 503);
  }
}
