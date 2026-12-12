// Auth: sign up, sign in, sign out, and the current account.
//
// A single-creator deployment. Sign-up is allowed only while no account exists,
// so the public site can never be turned into a shared multi-tenant service by
// a stranger. Afterwards the only way in is the password.

import { json, readBody, sameOrigin } from "../../_lib/http.js";
import { hashPassword, verifyPassword } from "../../_lib/crypto.js";
import { cleanText, normaliseHandle, validEmail } from "../../_lib/validate.js";
import {
  clearSessionCookie,
  countUsers,
  createSession,
  createUser,
  currentUser,
  destroySession,
  findUserByEmail,
  pruneSessions,
  sessionCookie,
} from "../../_lib/store.js";

function fail(message, status = 400, field) {
  return json({ error: message, field: field || null }, status);
}

export async function onRequestGet({ request, env }) {
  try {
    const user = await currentUser(request, env);
    if (!user) {
      const total = await countUsers(env);
      return json({ user: null, canRegister: total === 0 });
    }
    return json({ user, canRegister: false });
  } catch {
    return json({ user: null, canRegister: false, error: "unavailable" }, 503);
  }
}

export async function onRequestPost({ request, env, params }) {
  if (!sameOrigin(request)) return fail("Bad request.", 403);

  const action = String(params.action || "");

  if (action === "logout") {
    try {
      await destroySession(request, env);
    } catch {
      /* cookie is cleared regardless */
    }
    return json({ ok: true }, 200, { "Set-Cookie": clearSessionCookie() });
  }

  const body = await readBody(request);
  if (!body) return fail("Could not read the form.");

  if (action === "signup") {
    let total;
    try {
      total = await countUsers(env);
    } catch {
      return json({ error: "The database is not reachable right now." }, 503);
    }
    if (total > 0) return fail("This Shelf already has an account. Sign in instead.", 409);

    const email = validEmail(body.email);
    if (!email) return fail("Enter a valid email address.", 422, "email");

    const displayName = cleanText(body.display_name, 60).replace(/\s+/g, " ");
    if (displayName.length < 1) return fail("Tell the page what to call you.", 422, "display_name");

    const handleInput = cleanText(body.handle, 15);
    const handle = normaliseHandle(handleInput);
    if (!handle) {
      return fail("Enter your X handle, without the @. Letters, numbers and underscores only.", 422, "handle");
    }

    const password = String(body.password || "");
    if (password.length < 10) return fail("Use a password with at least 10 characters.", 422, "password");
    if (password.length > 200) return fail("That password is too long.", 422, "password");
    if (String(body.confirm || "") !== password) return fail("The two passwords don't match.", 422, "confirm");

    const id = crypto.randomUUID();
    try {
      await createUser(env, {
        id,
        email,
        passwordHash: await hashPassword(password),
        handle,
        displayName,
        avatarUrl: "",
      });
      const { token, expires } = await createSession(env, id);
      return json(
        { ok: true, user: { id, email, handle, display_name: displayName } },
        201,
        { "Set-Cookie": sessionCookie(token, expires) }
      );
    } catch {
      return json({ error: "Could not create the account. Try again." }, 500);
    }
  }

  if (action === "login") {
    const email = validEmail(body.email);
    const password = String(body.password || "");
    if (!email || !password) return fail("Enter your email and password.", 422);

    let user;
    try {
      user = await findUserByEmail(env, email);
    } catch {
      return json({ error: "The database is not reachable right now." }, 503);
    }

    // Always do the hash, so a missing account and a wrong password take the same time.
    const ok = await verifyPassword(password, (user && user.password_hash) || "pbkdf2$100000$AAAA$AAAA");
    if (!user || !ok) return fail("That email and password don't match an account.", 401);

    try {
      const { token, expires } = await createSession(env, user.id);
      await pruneSessions(env);
      return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(token, expires) });
    } catch {
      return json({ error: "Could not sign you in. Try again." }, 500);
    }
  }

  return fail("Unknown action.", 404);
}
