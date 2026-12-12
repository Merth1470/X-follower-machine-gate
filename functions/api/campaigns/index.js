// /api/campaigns — the signed-in creator's list, with per-campaign totals.
// Keep this separate from the /api/campaign CRUD so the dashboard has one call.

import { json } from "../../_lib/http.js";
import { currentUser, listCampaigns, statsForUser } from "../../_lib/store.js";

export async function onRequestGet({ request, env }) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Sign in to see your campaigns." }, 401);

  try {
    const [campaigns, stats] = await Promise.all([
      listCampaigns(env, user.id),
      statsForUser(env, user.id),
    ]);
    const empty = { view: 0, profile: 0, post: 0, resource: 0 };
    const list = campaigns.map((c) => ({ ...c, counts: stats.get(c.id) || empty }));
    return json({ user, campaigns: list });
  } catch {
    return json({ error: "Could not load your campaigns right now." }, 503);
  }
}
