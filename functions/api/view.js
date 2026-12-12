// POST /api/view  { slug }
//
// Records one campaign page view. Deliberately narrow: it accepts a slug, looks
// the campaign up, and dedupes per visitor per day. It never returns data.

import { isBot, json, sameOrigin } from "../_lib/http.js";
import { getCampaignBySlug, recordEvent, visitorFor } from "../_lib/store.js";

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ ok: false }, 403);

  let slug = "";
  try {
    const type = request.headers.get("Content-Type") || "";
    if (type.includes("application/json")) {
      const body = await request.json();
      slug = String((body && body.slug) || "");
    } else {
      slug = String(new URL(request.url).searchParams.get("slug") || "");
    }
  } catch {
    return json({ ok: false }, 400);
  }

  // Bots, previews and prerenderers are not readers.
  if (isBot(request)) return json({ ok: true, counted: false });

  const clean = slug.toLowerCase().trim();
  if (!/^[a-z0-9-]{1,64}$/.test(clean)) return json({ ok: true, counted: false });

  try {
    const campaign = await getCampaignBySlug(env, clean);
    if (!campaign || campaign.status !== "live") return json({ ok: true, counted: false });

    const visitor = await visitorFor(request, env);
    const counted = await recordEvent(env, {
      campaignId: campaign.id,
      kind: "view",
      visitor,
    });
    void counted;
    return json({ ok: true });
  } catch {
    // The beacon is best-effort; the page must never look broken because of it.
    return json({ ok: true, counted: false });
  }
}
