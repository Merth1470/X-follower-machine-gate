// POST /api/gate  { slug, step: "link" | "follow" }
//
// Records that a visitor reached one of the follower gate's two asks. Like the
// view beacon it is deliberately narrow: a slug, a step, and nothing else. The
// pasted link is never sent, so no post URL and no reader identity is stored.
//
// It does not verify a follow. Nothing on the page can, and the copy says so.

import { isBot, json, sameOrigin } from "../_lib/http.js";
import { getCampaignBySlug, recordEvent, visitorFor } from "../_lib/store.js";

const STEPS = {
  link: "gate_link",
  follow: "gate_follow",
};

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ ok: false }, 403);

  let slug = "";
  let step = "";
  try {
    const type = request.headers.get("Content-Type") || "";
    if (type.includes("application/json")) {
      const body = await request.json();
      slug = String((body && body.slug) || "");
      step = String((body && body.step) || "");
    } else {
      const params = new URL(request.url).searchParams;
      slug = String(params.get("slug") || "");
      step = String(params.get("step") || "");
    }
  } catch {
    return json({ ok: false }, 400);
  }

  if (isBot(request)) return json({ ok: true, counted: false });

  const clean = slug.toLowerCase().trim();
  const kind = STEPS[step];
  if (!kind || !/^[a-z0-9-]{1,64}$/.test(clean)) return json({ ok: true, counted: false });

  try {
    const campaign = await getCampaignBySlug(env, clean);
    if (!campaign || campaign.status !== "live" || campaign.gate !== "follow") {
      return json({ ok: true, counted: false });
    }

    const visitor = await visitorFor(request, env);
    await recordEvent(env, { campaignId: campaign.id, kind, visitor });
    return json({ ok: true });
  } catch {
    // Best effort: a failed count must never make the gate look broken.
    return json({ ok: true, counted: false });
  }
}