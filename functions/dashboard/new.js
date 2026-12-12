// /dashboard/new — the create form. Same renderer as the editor.

import { page } from "../_lib/http.js";
import { currentUser } from "../_lib/store.js";
import { doc } from "../_lib/render-doc.js";
import { icon } from "../_lib/ui.js";
import { renderForm, renderPreview } from "../_lib/render-form.js";

export async function onRequestGet({ request, env }) {
  let user = null;
  try {
    user = await currentUser(request, env);
  } catch {
    return page("Service unavailable", 503);
  }
  if (!user) {
    return new Response(null, { status: 302, headers: { Location: "/login", "Cache-Control": "no-store" } });
  }

  const body = `<main class="app">
    <a class="back-link" href="/dashboard">${icon("arrowLeft", 14)}All campaigns</a>
    <div class="app-head">
      <div>
        <h1>New campaign</h1>
        <p>One page, one resource. You can change any of this later.</p>
      </div>
    </div>
    <div class="editor">
      ${renderForm(null, { user })}
      ${renderPreview({ user })}
    </div>
    <div class="toast" id="toast" role="status" aria-live="polite"></div>
  </main>`;

  return page(
    doc({
      title: "New campaign — Shelf",
      description: "Create a campaign.",
      robots: "noindex, nofollow",
      user,
      body,
      shell: "app",
      styles: ["/assets/app.css"],
      scripts: ["/assets/site.js", "/assets/editor.js"],
    })
  );
}
