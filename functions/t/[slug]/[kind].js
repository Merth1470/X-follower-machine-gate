// Tracked outbound redirects: /t/:slug/profile, /post, /resource
//
// Every one of these validates the campaign and the destination server-side and
// only ever redirects to a value stored in the database, never to a URL taken
// from the query string. That rules out an open redirect.

import { isBot, redirect } from "../../_lib/http.js";
import { getCampaignBySlug, recordEvent, visitorFor } from "../../_lib/store.js";

const KINDS = {
  profile: { column: "profile_url", event: "profile" },
  post: { column: "post_url", event: "post" },
  resource: { column: "resource_url", event: "resource" },
};

export async function onRequestGet({ params, env, request }) {
  const origin = new URL(request.url).origin;
  const slug = String(params.slug || "").toLowerCase();
  const kind = KINDS[String(params.kind || "").toLowerCase()];

  if (!kind) return redirect(`${origin}/c/${encodeURIComponent(slug)}`);

  let campaign;
  try {
    campaign = await getCampaignBySlug(env, slug);
  } catch {
    return redirect(`${origin}/`);
  }

  if (!campaign || campaign.status !== "live") return redirect(`${origin}/c/${encodeURIComponent(slug)}`);

  const target = campaign[kind.column];
  if (!target) return redirect(`${origin}/c/${encodeURIComponent(slug)}`);

  // Count the click, but never make the visitor wait for it.
  if (!isBot(request)) {
    try {
      const visitor = await visitorFor(request, env);
      await recordEvent(env, {
        campaignId: campaign.id,
        kind: kind.event,
        visitor,
      });
    } catch {
      /* a failed count must not block the resource */
    }
  }

  return redirect(target, {
    "Referrer-Policy": "no-referrer",
    "X-Robots-Tag": "noindex",
  });
}
