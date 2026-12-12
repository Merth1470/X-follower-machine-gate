// Campaign CRUD for the signed-in creator.
//
// Every field is validated here, server-side. The browser validates too, for a
// nicer experience, but nothing it says is trusted.

import { json, readBody, sameOrigin } from "../../_lib/http.js";
import {
  cleanDescription,
  cleanText,
  cleanTitle,
  parsePostUrl,
  parseProfileUrl,
  canonicalPostUrl,
  validateResourceUrl,
  slugify,
} from "../../_lib/validate.js";
import {
  currentUser,
  deleteCampaign,
  getCampaign,
  insertCampaign,
  slugTaken,
  updateCampaign,
} from "../../_lib/store.js";

const ACCENTS = ["ember", "moss", "slate", "plum"];
const KINDS = ["file", "repo", "prompts", "template", "guide", "link"];
const GATES = ["follow", "off"];

function bad(message, field) {
  return json({ error: message, field: field || null }, 422);
}

/** Validate the whole payload. Returns { value } or { error, field }. */
async function validate(env, body, { currentId = "" } = {}) {
  const title = cleanTitle(body.title);
  if (title.length < 2) return { error: "Give the campaign a title of at least 2 characters.", field: "title" };
  if (title.length > 90) return { error: "Keep the title under 90 characters.", field: "title" };

  const description = cleanDescription(body.description);
  if (description.length > 400) {
    return { error: "Keep the description under 400 characters.", field: "description" };
  }

  const dest = validateResourceUrl(body.resource_url);
  if (dest.error) return { error: dest.error, field: "resource_url" };

  const resourceLabel = cleanText(body.resource_label, 60).replace(/\s+/g, " ");

  const profile = parseProfileUrl(body.profile_url);
  if (!profile) {
    return { error: "Enter your X profile link, like x.com/yourname.", field: "profile_url" };
  }

  const postRaw = cleanText(body.post_url, 300);
  let postUrl = "";
  let postHandle = "";
  if (postRaw) {
    const parsed = parsePostUrl(postRaw);
    if (!parsed) return { error: "That isn't a link to an X post. Copy the post link again.", field: "post_url" };
    postUrl = canonicalPostUrl(parsed, profile.handle);
    postHandle = parsed.handle;
  }
  void postHandle;

  const accent = ACCENTS.includes(body.accent) ? body.accent : "ember";
  const kind = KINDS.includes(body.resource_kind) ? body.resource_kind : "link";
  const status = body.status === "paused" ? "paused" : "live";
  // New campaigns start behind the gate; the editor exposes the switch. An edit
  // of an old campaign sends its current value, so nothing turns on by itself.
  const gate = GATES.includes(body.gate) ? body.gate : "follow";

  // Slug: use the creator's if they typed one, else derive from the title, then
  // make it unique with a short suffix. Stable once created.
  let slug = slugify(body.slug || "");
  if (body.slug && !slug) {
    return { error: "A link can only use lowercase letters, numbers and dashes.", field: "slug" };
  }
  if (!slug) slug = slugify(title) || "resource";
  if (await slugTaken(env, slug, currentId)) {
    const base = slug;
    let n = 2;
    let candidate = `${base}-${n}`;
    while (await slugTaken(env, candidate, currentId)) {
      n += 1;
      candidate = `${base}-${n}`;
      if (n > 60) return { error: "Could not find a free link. Try a different title.", field: "slug" };
    }
    slug = candidate;
  }

  return {
    value: {
      slug,
      title,
      description,
      resource_url: dest.url,
      resource_label: resourceLabel,
      resource_kind: kind,
      profile_url: profile.url,
      post_url: postUrl,
      gate,
      accent,
      status,
    },
  };
}

export async function onRequestGet({ request, env }) {
  try {
    const user = await currentUser(request, env);
    if (!user) return json({ error: "unauthorised" }, 401);
    return json({ ok: true });
  } catch {
    return json({ error: "unavailable" }, 503);
  }
}

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: "Bad request." }, 403);

  const user = await currentUser(request, env);
  if (!user) return json({ error: "Sign in to create a campaign." }, 401);

  const body = await readBody(request);
  if (!body) return json({ error: "Could not read the form." }, 400);

  const { value, error, field } = await validate(env, body);
  if (error) return bad(error, field);

  try {
    const id = crypto.randomUUID();
    await insertCampaign(env, { id, user_id: user.id, ...value });
    const saved = await getCampaign(env, id, user.id);
    return json({ campaign: saved }, 201);
  } catch {
    return json({ error: "Could not save the campaign. Try again." }, 500);
  }
}

export async function onRequestPut({ request, env }) {
  if (!sameOrigin(request)) return json({ error: "Bad request." }, 403);

  const user = await currentUser(request, env);
  if (!user) return json({ error: "Sign in to edit a campaign." }, 401);

  const body = await readBody(request);
  if (!body) return json({ error: "Could not read the form." }, 400);

  const id = cleanText(body.id, 64);
  const existing = await getCampaign(env, id, user.id);
  if (!existing) return json({ error: "That campaign no longer exists." }, 404);

  const { value, error, field } = await validate(env, { ...body, slug: body.slug || existing.slug, gate: body.gate || existing.gate }, {
    currentId: id,
  });
  if (error) return bad(error, field);

  try {
    const changed = await updateCampaign(env, id, user.id, value);
    if (!changed) return json({ error: "That campaign no longer exists." }, 404);
    const saved = await getCampaign(env, id, user.id);
    return json({ campaign: saved });
  } catch {
    return json({ error: "Could not save your changes. Try again." }, 500);
  }
}

export async function onRequestDelete({ request, env }) {
  if (!sameOrigin(request)) return json({ error: "Bad request." }, 403);

  const user = await currentUser(request, env);
  if (!user) return json({ error: "Sign in to delete a campaign." }, 401);

  const body = await readBody(request);
  const id = cleanText(body && body.id, 64);
  if (!id) return json({ error: "Which campaign?" }, 400);

  try {
    const removed = await deleteCampaign(env, id, user.id);
    if (!removed) return json({ error: "That campaign no longer exists." }, 404);
    return json({ ok: true });
  } catch {
    return json({ error: "Could not delete the campaign. Try again." }, 500);
  }
}
