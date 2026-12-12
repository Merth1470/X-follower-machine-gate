// /account — the creator's public identity, which is copied onto every page.

import { page } from "../_lib/http.js";
import { currentUser } from "../_lib/store.js";
import { doc } from "../_lib/render-doc.js";
import { icon } from "../_lib/ui.js";
import { attr, escape } from "../_lib/http.js";
import { shortCode } from "../_lib/validate.js";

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
  <a class="back-link" href="/dashboard">${icon("arrowLeft", 14)}Back to your shelf</a>

  <div class="app-head">
    <div>
      <h1>Account</h1>
      <p>This name and handle appear on every campaign page you publish.</p>
    </div>
  </div>

  <form id="account-form" novalidate>
    <div class="panel">
      <div class="panel-title">Public identity</div>

      <div class="field">
        <label class="label" for="display_name">Display name</label>
        <input class="input" id="display_name" name="display_name" maxlength="60"
               value="${attr(user.display_name || "")}" placeholder="Mert">
        <p class="hint">How you are introduced on the page.</p>
        <p class="err" id="err-display_name" hidden></p>
      </div>

      <div class="field">
        <label class="label" for="handle">X handle</label>
        <input class="input" id="handle" name="handle" maxlength="60"
               value="${attr(user.handle || "")}" placeholder="MertHemedan">
        <p class="hint">Without the @. Used for the profile link and the initials on the card.</p>
        <p class="err" id="err-handle" hidden></p>
      </div>

      <div class="field mb-0">
        <label class="label" for="avatar_url">Avatar URL <span class="muted">(optional)</span></label>
        <input class="input" id="avatar_url" name="avatar_url" type="url" maxlength="500"
               value="${attr(user.avatar_url || "")}" placeholder="https://pbs.twimg.com/…">
        <p class="hint">A direct https link to an image. Leave blank to use your initials.</p>
        <p class="err" id="err-avatar_url" hidden></p>
      </div>
    </div>

    <div class="notice notice-bad" id="form-error" hidden role="alert"></div>

    <div class="form-foot">
      <span class="muted small">Signed in as ${escape(user.email)}</span>
      <div class="row">
        <button class="btn btn-quiet" type="button" id="signout">${icon("logout", 15)}Sign out</button>
        <button class="btn" type="submit" id="save">Save changes</button>
      </div>
    </div>
  </form>

  <section class="panel mt-22">
    <div class="panel-title">This deployment</div>
    <table class="table">
      <tbody>
        <tr><td>Account code</td><td class="n mono">${escape(shortCode(user.id))}</td></tr>
        <tr><td>Campaign page base</td><td class="n mono">/c/…</td></tr>
        <tr><td>Sign-up</td><td class="n">Closed — one account only</td></tr>
      </tbody>
    </table>
  </section>

  <div class="toast" id="toast" role="status" aria-live="polite"></div>
</main>`;

  return page(
    doc({
      title: "Account — Shelf",
      description: "Your public identity on campaign pages.",
      robots: "noindex, nofollow",
      user,
      body,
      shell: "app",
      styles: ["/assets/app.css"],
      scripts: ["/assets/site.js", "/assets/account.js"],
    })
  );
}
