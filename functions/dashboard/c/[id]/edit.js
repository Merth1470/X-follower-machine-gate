// /dashboard/c/:id/edit — the editor for an existing campaign.
//
// Shares its form with /dashboard/new through render-form.js, so creating and
// editing cannot drift apart.

import { page } from "../../../_lib/http.js";
import { currentUser, getCampaign } from "../../../_lib/store.js";
import { doc } from "../../../_lib/render-doc.js";
import { icon } from "../../../_lib/ui.js";
import { attr } from "../../../_lib/http.js";
import { renderForm, renderPreview } from "../../../_lib/render-form.js";

export async function onRequestGet({ request, env, params }) {
  let user = null;
  try {
    user = await currentUser(request, env);
  } catch {
    return page("Service unavailable", 503);
  }
  if (!user) {
    return new Response(null, { status: 302, headers: { Location: "/login", "Cache-Control": "no-store" } });
  }

  const id = String((params && params.id) || "");
  let campaign = null;
  try {
    campaign = await getCampaign(env, id, user.id);
  } catch {
    campaign = null;
  }

  if (!campaign) {
    return page(
      doc({
        title: "Campaign not found — Shelf",
        description: "That campaign does not exist.",
        robots: "noindex, nofollow",
        user,
        shell: "app",
        styles: ["/assets/app.css"],
        body: `<main class="app"><div class="empty">
          <h1>That campaign isn't here</h1>
          <p>It may have been deleted, or the link belongs to a different account.</p>
          <a class="btn" href="/dashboard">Back to your shelf</a>
        </div></main>`,
      }),
      404
    );
  }

  const body = `<main class="app">
    <a class="back-link" href="/dashboard/c/${attr(campaign.id)}">${icon("arrowLeft", 14)}Campaign analytics</a>
    <div class="app-head">
      <div>
        <h1>Edit campaign</h1>
        <p>Changes go live when you save. The public link stays the same.</p>
      </div>
    </div>
    <div class="editor">
      ${renderForm(campaign)}
      ${renderPreview({ user })}
    </div>
    <div class="toast" id="toast" role="status" aria-live="polite"></div>
  </main>`;

  return page(
    doc({
      title: `Edit ${campaign.title} — Shelf`,
      description: "Edit a campaign.",
      robots: "noindex, nofollow",
      user,
      body,
      shell: "app",
      styles: ["/assets/app.css"],
      scripts: ["/assets/site.js", "/assets/editor.js"],
    })
  );
}
