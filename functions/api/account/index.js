// /api/account — read and update the creator's own profile.
// Handle, display name and avatar are copied onto every campaign page at render
// time, so changing them updates all published pages at once.

import { json, readBody, sameOrigin } from "../../_lib/http.js";
import { cleanText, normaliseHandle } from "../../_lib/validate.js";
import { currentUser, updateProfile } from "../../_lib/store.js";

export async function onRequestGet({ request, env }) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Not signed in." }, 401);
  return json({ user });
}

export async function onRequestPut({ request, env }) {
  if (!sameOrigin(request)) return json({ error: "Bad request." }, 403);

  const user = await currentUser(request, env);
  if (!user) return json({ error: "Not signed in." }, 401);

  const body = await readBody(request);
  if (!body) return json({ error: "Could not read the form." }, 400);

  const handleInput = cleanText(body.handle, 60);
  const handle = handleInput ? normaliseHandle(handleInput) : "";
  if (handleInput && !handle) {
    return json({ error: "That isn't a valid X handle.", field: "handle" }, 422);
  }

  const displayName = cleanText(body.display_name, 60).replace(/\s+/g, " ");

  let avatar = cleanText(body.avatar_url, 500);
  if (avatar) {
    let ok = false;
    try {
      const u = new URL(avatar);
      ok = u.protocol === "https:" && u.hostname.includes(".");
    } catch {
      ok = false;
    }
    if (!ok) return json({ error: "The avatar must be an https image link.", field: "avatar_url" }, 422);
  }

  try {
    await updateProfile(env, user.id, { handle, displayName, avatarUrl: avatar });
    return json({ ok: true, user: { ...user, handle, display_name: displayName, avatar_url: avatar } });
  } catch {
    return json({ error: "Could not save your profile. Try again." }, 500);
  }
}
