// /login — one page that is a sign-in form, or a first-run setup form when the
// deployment has no account yet. The server decides which, so there is no
// layout shift and no guessing in the browser.

import { page } from "../_lib/http.js";
import { countUsers, currentUser } from "../_lib/store.js";
import { doc } from "../_lib/render-doc.js";
import { icon } from "../_lib/ui.js";

export async function onRequestGet({ request, env }) {
  let user = null;
  let canRegister = false;
  let dbDown = false;

  try {
    user = await currentUser(request, env);
    if (!user) canRegister = (await countUsers(env)) === 0;
  } catch {
    dbDown = true;
  }

  if (user) {
    return new Response(null, {
      status: 302,
      headers: { Location: "/dashboard", "Cache-Control": "no-store" },
    });
  }

  const setup = canRegister && !dbDown;

  const form = setup
    ? `<form class="auth-form" id="auth-form" data-mode="signup" novalidate>
        <div class="field-row">
          <div class="field">
            <label class="label" for="display_name">Your name</label>
            <input class="input" id="display_name" name="display_name" maxlength="60" required
                   autocomplete="name" placeholder="Mert">
            <p class="err" id="err-display_name" hidden></p>
          </div>
          <div class="field">
            <label class="label" for="handle">X handle</label>
            <input class="input" id="handle" name="handle" maxlength="15" required
                   autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="MertHemedan">
            <p class="err" id="err-handle" hidden></p>
          </div>
        </div>
        <p class="hint hint-tight">These two appear on every campaign page you publish. You can change them later in your account.</p>
        <div class="field">
          <label class="label" for="email">Email</label>
          <input class="input" id="email" name="email" type="email" autocomplete="username"
                 inputmode="email" required placeholder="you@example.com">
          <p class="err" id="err-email" hidden></p>
        </div>
        <div class="field">
          <label class="label" for="password">Password</label>
          <div class="pw">
            <input class="input" id="password" name="password" type="password"
                   autocomplete="new-password" required minlength="10" placeholder="At least 10 characters">
            <button class="pw-toggle" type="button" data-reveal="password" aria-label="Show password">
              ${icon("eye", 15)}
            </button>
          </div>
          <p class="hint">This is the only account this deployment will ever have. Keep it safe.</p>
          <p class="err" id="err-password" hidden></p>
        </div>
        <div class="field">
          <label class="label" for="confirm">Confirm password</label>
          <input class="input" id="confirm" name="confirm" type="password" autocomplete="new-password" required>
          <p class="err" id="err-confirm" hidden></p>
        </div>
        <button class="btn btn-lg" type="submit" id="submit">Create the account</button>
        <div class="notice notice-bad" id="form-error" hidden role="alert"></div>
      </form>`
    : `<form class="auth-form" id="auth-form" data-mode="login" novalidate>
        <div class="field">
          <label class="label" for="email">Email</label>
          <input class="input" id="email" name="email" type="email" autocomplete="username"
                 inputmode="email" required placeholder="you@example.com">
          <p class="err" id="err-email" hidden></p>
        </div>
        <div class="field">
          <label class="label" for="password">Password</label>
          <div class="pw">
            <input class="input" id="password" name="password" type="password"
                   autocomplete="current-password" required placeholder="Your password">
            <button class="pw-toggle" type="button" data-reveal="password" aria-label="Show password">
              ${icon("eye", 15)}
            </button>
          </div>
          <p class="err" id="err-password" hidden></p>
        </div>
        <button class="btn btn-lg" type="submit" id="submit">Sign in</button>
        <div class="notice notice-bad" id="form-error" hidden role="alert"></div>
      </form>`;

  const head = setup
    ? `<h1>Set up your Shelf</h1>
       <p>No account exists on this deployment yet. Create the one that will own it.</p>`    : dbDown
      ? `<h1>Shelf is not ready</h1>
         <p>The database is not reachable, so signing in is not possible right now. This is a deployment problem, not your password.</p>`
      : `<h1>Welcome back</h1>
         <p>Sign in to see your campaigns and the numbers behind them.</p>`;

  const body = `<main class="auth">
  <div class="auth-card">
    <div class="auth-head">${head}</div>
    ${dbDown ? "" : form}
    <p class="auth-foot">
      ${
        setup
          ? "Shelf stores one account, your campaign links, and anonymous click counts. Nothing else."
          : "Sign-up is closed on this deployment because the account already exists."
      }
    </p>
  </div>
</main>`;

  return page(
    doc({
      title: setup ? "Set up Shelf" : "Sign in — Shelf",
      description: "Sign in to your Shelf campaigns and analytics.",
      robots: "noindex, nofollow",
      body,
      styles: ["/assets/app.css"],
      scripts: ["/assets/site.js", "/assets/login.js"],
      shell: "bare",
    })
  );
}
