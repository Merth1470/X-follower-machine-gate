// GET /api/auth — who is signed in, and whether this deployment still has room
// for its first account.

import { json } from "../../_lib/http.js";
import { countUsers, currentUser } from "../../_lib/store.js";

export async function onRequestGet({ request, env }) {
  try {
    const user = await currentUser(request, env);
    if (user) return json({ user, canRegister: false, configured: true });

    const total = await countUsers(env);
    return json({ user: null, canRegister: total === 0, configured: true });
  } catch {
    // A database that is not reachable must not look like a usable signup.
    return json({ user: null, canRegister: false, configured: false, error: "unavailable" });
  }
}
