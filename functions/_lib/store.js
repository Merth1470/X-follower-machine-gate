// D1 access + session lifecycle. Every query is parameterised.

import { readCookie } from "./http.js";
import { randomToken, sha256, utcDay, visitorDigest } from "./crypto.js";

export const SESSION_COOKIE = "sh_session";
const SESSION_DAYS = 30;

export function db(env) {
  if (!env.DB) throw new Error("database_not_configured");
  return env.DB;
}

/* ---------- sessions ---------- */

export async function createSession(env, userId) {
  const token = randomToken(32);
  const now = Date.now();
  const expires = now + SESSION_DAYS * 24 * 60 * 60 * 1000;
  await db(env)
    .prepare("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)")
    .bind(await sha256(token), userId, expires, now)
    .run();
  return { token, expires };
}

export function sessionCookie(token, expires) {
  const maxAge = Math.max(0, Math.floor((expires - Date.now()) / 1000));
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

export function clearSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

export async function currentUser(request, env) {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return null;

  const row = await db(env)
    .prepare(
      `SELECT u.id, u.email, u.handle, u.display_name, u.avatar_url, s.expires_at
         FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = ? AND s.expires_at > ?`
    )
    .bind(await sha256(token), Date.now())
    .first();

  if (!row) return null;
  const { expires_at, ...user } = row;
  void expires_at;
  return user;
}

export async function destroySession(request, env) {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return;
  await db(env).prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run();
}

export async function pruneSessions(env) {
  await db(env).prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(Date.now()).run();
}

/* ---------- users ---------- */

export async function findUserByEmail(env, email) {
  return db(env).prepare("SELECT * FROM users WHERE email = ?").bind(email).first();
}

export async function countUsers(env) {
  const row = await db(env).prepare("SELECT COUNT(*) AS n FROM users").first();
  return row ? row.n : 0;
}

export async function createUser(env, { id, email, passwordHash, handle, displayName, avatarUrl }) {
  const now = Date.now();
  await db(env)
    .prepare(
      `INSERT INTO users (id, email, password_hash, handle, display_name, avatar_url, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(id, email, passwordHash, handle || "", displayName || "", avatarUrl || "", now)
    .run();
  return { id, email, handle: handle || "", display_name: displayName || "", avatar_url: avatarUrl || "" };
}

export async function updateProfile(env, userId, { handle, displayName, avatarUrl }) {
  await db(env)
    .prepare("UPDATE users SET handle = ?, display_name = ?, avatar_url = ? WHERE id = ?")
    .bind(handle || "", displayName || "", avatarUrl || "", userId)
    .run();
}

/* ---------- campaigns ---------- */

const CAMPAIGN_COLS = `id, user_id, slug, title, description, resource_url, resource_label,
  resource_kind, profile_url, post_url, gate, accent, status, created_at, updated_at`;
export async function listAllCampaigns(env) {
  const { results } = await db(env)
    .prepare(`SELECT id, slug, title, status, updated_at FROM campaigns ORDER BY created_at DESC`)
    .all();
  return results || [];
}

export async function listCampaigns(env, userId) {
  const { results } = await db(env)
    .prepare(`SELECT ${CAMPAIGN_COLS} FROM campaigns WHERE user_id = ? ORDER BY created_at DESC`)
    .bind(userId)
    .all();
  return results || [];
}

export async function getCampaign(env, id, userId) {
  return db(env)
    .prepare(`SELECT ${CAMPAIGN_COLS} FROM campaigns WHERE id = ? AND user_id = ?`)
    .bind(id, userId)
    .first();
}

export async function getCampaignBySlug(env, slug) {
  return db(env)
    .prepare(
      `SELECT c.id, c.user_id, c.slug, c.title, c.description, c.resource_url, c.resource_label,
              c.resource_kind, c.profile_url, c.post_url, c.gate, c.accent, c.status,
              c.created_at, c.updated_at,
              u.handle, u.display_name, u.avatar_url
         FROM campaigns c JOIN users u ON u.id = c.user_id
        WHERE c.slug = ?`
    )
    .bind(slug)
    .first();
}

export async function slugTaken(env, slug, ignoreId = "") {
  const row = await db(env)
    .prepare("SELECT id FROM campaigns WHERE slug = ? AND id != ?")
    .bind(slug, ignoreId)
    .first();
  return Boolean(row);
}

export async function insertCampaign(env, c) {
  const now = Date.now();
  await db(env)
    .prepare(
      `INSERT INTO campaigns (id, user_id, slug, title, description, resource_url, resource_label,
        resource_kind, profile_url, post_url, gate, accent, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      c.id, c.user_id, c.slug, c.title, c.description, c.resource_url, c.resource_label,
      c.resource_kind, c.profile_url, c.post_url, c.gate, c.accent, c.status || "live", now, now
    )
    .run();
}

export async function updateCampaign(env, id, userId, c) {
  const res = await db(env)
    .prepare(
      `UPDATE campaigns SET slug = ?, title = ?, description = ?, resource_url = ?,
        resource_label = ?, resource_kind = ?, profile_url = ?, post_url = ?, gate = ?, accent = ?,
        status = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`
    )
    .bind(
      c.slug, c.title, c.description, c.resource_url, c.resource_label, c.resource_kind,
      c.profile_url, c.post_url, c.gate, c.accent, c.status, Date.now(), id, userId
    )
    .run();
  return res.meta && res.meta.changes > 0;
}

export async function deleteCampaign(env, id, userId) {
  const res = await db(env)
    .prepare("DELETE FROM campaigns WHERE id = ? AND user_id = ?")
    .bind(id, userId)
    .run();
  return res.meta && res.meta.changes > 0;
}

/* ---------- events ---------- */

/**
 * What can be counted. The first four are the page's own clicks; the two gate
 * steps record that a visitor reached the paste and the follow ask. They are
 * separate actions, so each dedupes on its own visitor-day like the rest.
 */
export const EVENT_KINDS = ["view", "profile", "post", "resource", "gate_link", "gate_follow"];

/** Every counter the dashboard knows about, in one shape. */
function emptyCounts() {
  return { view: 0, profile: 0, post: 0, resource: 0, gate_link: 0, gate_follow: 0 };
}

/**
 * Record one interaction. Returns false when this visitor already produced the
 * same event in the same unit, so a double click is not a second click.
 *
 * The unit is one visitor, one campaign, one UTC day, one action. A reload, a
 * second click, or a back button therefore cannot inflate a number, and every
 * rate on the dashboard has the same denominator: visitor-days.
 */
export async function recordEvent(env, { campaignId, kind, visitor }) {
  const now = Date.now();
  const day = utcDay();

  if (visitor) {
    const seen = await db(env)
      .prepare(
        "SELECT id FROM events WHERE campaign_id = ? AND kind = ? AND visitor = ? AND day = ? LIMIT 1"
      )
      .bind(campaignId, kind, visitor, day)
      .first();
    if (seen) return false;
  }

  await db(env)
    .prepare("INSERT INTO events (campaign_id, kind, visitor, day, created_at) VALUES (?, ?, ?, ?, ?)")
    .bind(campaignId, kind, visitor || "", day, now)
    .run();
  return true;
}

export function visitorFor(request, env) {
  return visitorDigest(request, env);
}

/**
 * Totals + unique visitors + 14-day daily series for one campaign.
 * Rates are computed by the caller so the denominator stays explicit.
 */
export async function campaignStats(env, campaignId) {
  const totals = emptyCounts();
  const uniques = emptyCounts();

  const totalsRows = await db(env)
    .prepare("SELECT kind, COUNT(*) AS n FROM events WHERE campaign_id = ? GROUP BY kind")
    .bind(campaignId)
    .all();
  for (const row of totalsRows.results || []) {
    if (row.kind in totals) totals[row.kind] = row.n;
  }

  const uniqRows = await db(env)
    .prepare(
      `SELECT kind, COUNT(DISTINCT visitor) AS n FROM events
        WHERE campaign_id = ? AND visitor != '' GROUP BY kind`
    )
    .bind(campaignId)
    .all();
  for (const row of uniqRows.results || []) {
    if (row.kind in uniques) uniques[row.kind] = row.n;
  }

  const daily = [];
  const since = utcDay(new Date(Date.now() - 13 * 86400000));
  const dayRows = await db(env)
    .prepare(
      `SELECT day, kind, COUNT(*) AS n FROM events
        WHERE campaign_id = ? AND day >= ? GROUP BY day, kind ORDER BY day`
    )
    .bind(campaignId, since)
    .all();

  // Any action: one visitor-day that produced at least one of the three clicks.
  const anyRow = await db(env)
    .prepare(
      `SELECT COUNT(*) AS n FROM (
         SELECT day, visitor FROM events
          WHERE campaign_id = ? AND kind IN ('profile', 'post', 'resource') AND visitor != ''
          GROUP BY day, visitor
       )`
    )
    .bind(campaignId)
    .first();
  const anyAction = (anyRow && anyRow.n) || 0;

  const byDay = new Map();
  for (let i = 0; i < 14; i++) {
    const d = utcDay(new Date(Date.now() - (13 - i) * 86400000));
    byDay.set(d, { day: d, ...emptyCounts() });
  }
  for (const row of dayRows.results || []) {
    const slot = byDay.get(row.day);
    if (slot && row.kind in slot) slot[row.kind] = row.n;
  }
  for (const slot of byDay.values()) daily.push(slot);

  return { totals, uniques, anyAction, daily, hasTraffic: Object.values(totals).some((n) => n > 0) };
}

/** Fast path for the dashboard list: totals only, one query for every campaign. */
export async function statsForUser(env, userId) {
  const { results } = await db(env)
    .prepare(
      `SELECT e.campaign_id, e.kind, COUNT(*) AS n
         FROM events e JOIN campaigns c ON c.id = e.campaign_id
        WHERE c.user_id = ?
        GROUP BY e.campaign_id, e.kind`
    )
    .bind(userId)
    .all();

  const map = new Map();
  for (const row of results || []) {
    let entry = map.get(row.campaign_id);
    if (!entry) {
      entry = emptyCounts();
      map.set(row.campaign_id, entry);
    }
    if (row.kind in entry) entry[row.kind] = row.n;
  }
  return map;
}

export async function lifetimeStats(env, userId) {
  const row = await db(env)
    .prepare(
      `SELECT
         SUM(CASE WHEN e.kind = 'view' THEN 1 ELSE 0 END) AS views,
         SUM(CASE WHEN e.kind = 'resource' THEN 1 ELSE 0 END) AS resources,
         SUM(CASE WHEN e.kind = 'profile' THEN 1 ELSE 0 END) AS profiles,
         SUM(CASE WHEN e.kind = 'post' THEN 1 ELSE 0 END) AS posts,
         SUM(CASE WHEN e.kind = 'gate_link' THEN 1 ELSE 0 END) AS gateLinks,
         SUM(CASE WHEN e.kind = 'gate_follow' THEN 1 ELSE 0 END) AS gateFollows
       FROM events e JOIN campaigns c ON c.id = e.campaign_id
       WHERE c.user_id = ?`
    )
    .bind(userId)
    .first();
  return {
    view: (row && row.views) || 0,
    resource: (row && row.resources) || 0,
    profile: (row && row.profiles) || 0,
    post: (row && row.posts) || 0,
    gate_link: (row && row.gateLinks) || 0,
    gate_follow: (row && row.gateFollows) || 0,
  };
}

export async function visitorTotals(env, userId) {
  const row = await db(env)
    .prepare(
      `SELECT COUNT(DISTINCT e.visitor) AS n
         FROM events e JOIN campaigns c ON c.id = e.campaign_id
        WHERE c.user_id = ? AND e.visitor != ''`
    )
    .bind(userId)
    .first();
  return (row && row.n) || 0;
}
