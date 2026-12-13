// The marketing page. Rendered on the server so the nav can show the right
// action (Sign in vs Open dashboard) without a flash of the wrong state.

import { page } from "./_lib/http.js";
import { currentUser } from "./_lib/store.js";
import { icon } from "./_lib/ui.js";
import { landing } from "./_lib/render-landing.js";

export async function onRequestGet({ request, env }) {
  let user = null;
  try {
    user = await currentUser(request, env);
  } catch {
    /* a database blip must not take the front page down */
  }
  const origin = new URL(request.url).origin;
  return page(landing({ user, origin }));
}
