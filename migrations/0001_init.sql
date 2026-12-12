-- Shelf: resource campaigns for X creators.
--
-- One creator account (single-user deployment). Campaigns are public pages that
-- hand out one resource; events are the clicks we actually saw.

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  handle        TEXT NOT NULL DEFAULT '',
  display_name  TEXT NOT NULL DEFAULT '',
  avatar_url    TEXT NOT NULL DEFAULT '',
  created_at    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS campaigns (
  id             TEXT PRIMARY KEY,
  user_id        TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slug           TEXT NOT NULL UNIQUE,
  title          TEXT NOT NULL,
  description    TEXT NOT NULL DEFAULT '',
  resource_url   TEXT NOT NULL,
  resource_label TEXT NOT NULL DEFAULT '',
  resource_kind  TEXT NOT NULL DEFAULT 'link',
  profile_url    TEXT NOT NULL DEFAULT '',
  post_url       TEXT NOT NULL DEFAULT '',
  accent         TEXT NOT NULL DEFAULT 'ember',
  status         TEXT NOT NULL DEFAULT 'live',
  created_at     INTEGER NOT NULL,
  updated_at     INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_campaigns_user ON campaigns(user_id, created_at DESC);

-- One row per tracked interaction. Kept append-only and small: we never store
-- an IP, only a per-day hashed visitor id we cannot reverse.
CREATE TABLE IF NOT EXISTS events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL,            -- view | profile | post | resource
  visitor     TEXT NOT NULL DEFAULT '', -- anonymous daily digest
  day         TEXT NOT NULL,            -- YYYY-MM-DD, UTC
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events_campaign ON events(campaign_id, kind);
CREATE INDEX IF NOT EXISTS idx_events_unique ON events(campaign_id, kind, day, visitor);
CREATE INDEX IF NOT EXISTS idx_events_day ON events(campaign_id, day);
