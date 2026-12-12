# Shelf

One page per resource, built to grow an X account from the things you give away.

You already host the file somewhere — GitHub Releases, a bucket, a Notion page.
Shelf gives it a calm public page that asks visitors for two things: the link of
the post they came from and a follow. Then it hands over the file. Sharing a post
link tells X more than a like does, and the page keeps honest counts of what
visitors actually did. No file uploads, no X login, no reader accounts.

Built on Cloudflare Pages and Pages Functions. Vanilla HTML, CSS and JavaScript;
no framework, no build step.

## What it does

- **Campaigns** — title, description, one external resource link, an optional X
  profile and original post, a link ending like `/c/claude-code-skill-pack`, and a
  choice between the follower gate and a direct link.
- **Public pages** — server-rendered, readable with JavaScript off, with the
  creator's name and handle, an accent bar, and three possible actions. The direct
  link is always in the page; with JavaScript on, the gate sits in front of it.
- **The follower gate** — the page asks for the link of the post the visitor came
  from, then opens X's own follow window (`x.com/intent/follow`), then unlocks the
  file. The pasted link is checked to look like a post and then discarded; nothing
  is sent to the server. No account, no sign-up, no waiting. A follow is never
  verified, and the copy never claims one was.
- **Tracked clicks** — the resource, the X profile and the original post all go
  through `/t/:slug/:kind`, which records the click and then redirects to a URL
  stored in the database. It never redirects to a URL from the query string.
- **Analytics** — page views, the two gate steps, downloads, profile taps,
  original-post clicks, a 14-day chart, and every rate shown with the number it is
  divided by.
- **One account per deployment** — sign-up is open only while the database has
  no users, then closes. That account owns the shelf.

Deliberately out of scope: follower verification, fake follow states, X OAuth,
and any claim of guaranteed reach. The gate asks for a follow and says plainly
that it cannot tell whether one happened.

## Analytics, stated plainly

A **visitor** is a salted, truncated SHA-256 digest of IP, user agent and
`Accept-Language`. It is not an IP address, it is not a cookie, and no reader
identifier is stored in the browser.

Every event is counted once per **visitor, campaign, UTC day and action**. A
reload is not a second view; a second click on the same link that day is not a
second click. The two gate steps are actions of their own and dedupe the same
way. Page views are recorded by a small beacon after the page paints, not by the
HTML request, so link-preview crawlers and bots are not readers. Bots are also
filtered by user agent.

Rates divide by **views**, and the dashboard prints that denominator on every
row. The gate rows appear only when the gate is on. "Any action" counts
visitor-days that did at least one of the three clicks, not the sum of the three
counts.

## Files

| Path | What it is |
| --- | --- |
| `functions/_lib/store.js` | D1 access, campaigns, sessions, events, stats |
| `functions/_lib/crypto.js` | PBKDF2 passwords, session tokens, visitor digest |
| `functions/_lib/validate.js` | URL, handle and campaign validation |
| `functions/_lib/render-*.js` | Marketing, legal, form, dashboard and campaign HTML |
| `functions/api/` | Auth, campaigns, account, view and gate beacons, stats |
| `functions/c/[slug].js` | Public campaign page (200 / 404 / 410) |
| `functions/t/[slug]/[kind].js` | Tracked outbound redirects |
| `functions/login/`, `functions/dashboard/`, `functions/account/` | App pages |
| `public/` | The deploy root: only this folder is published |
| `public/assets/` | Styles, scripts and self-hosted fonts |
| `public/_headers` | Cache, `noindex` and security headers |
| `migrations/0001_init.sql` | `users`, `sessions`, `campaigns`, `events` |
| `migrations/0002_gate.sql` | adds the campaign `gate` column (`follow` or `off`) |
| `scripts/e2e.mjs` | HTTP end-to-end suite |
| `scripts/db-*.cjs` | Local D1 helpers (reset, inspect, clear events) |

## Run locally

Requirements: Node 20+ and a Cloudflare account only if you deploy.

```bash
npm install -g wrangler      # or use npx wrangler
cp .dev.vars.example .dev.vars
npx wrangler d1 execute shelf --local --file migrations/0001_init.sql
npx wrangler d1 execute shelf --local --file migrations/0002_gate.sql
npx wrangler pages dev public --port 8800 --d1=DB
```

Open <http://127.0.0.1:8800>. On an empty database, `/login` shows the one-time
setup form; after that it is a sign-in form. `--d1=DB` is required, otherwise
`env.DB` is undefined and every page that touches data fails.

`.dev.vars` holds the local secret used to sign sessions and salt visitor
digests:

```
SHELF_SECRET = "local-dev-secret-not-for-production"
```

Local D1 state lives in `.wrangler/state/v3/d1/`. Helpful scripts:

```bash
node scripts/db-clean-local.cjs   # wipe users, campaigns, events
node scripts/db-clear-events.cjs  # clear events only, keep the account
node scripts/db-users.cjs         # print local users
node scripts/db-campaign.cjs      # print local campaigns
```

### Tests

Start the dev server, reset the database (the suite expects an empty deployment),
then:

```bash
node scripts/db-clean-local.cjs
node scripts/e2e.mjs http://127.0.0.1:8800
```

The suite covers signup and its validation, cross-origin writes, campaign
validation (including private-IP and `javascript:` resources), public rendering,
the follower gate's two steps and its off switch, tracked redirects and
open-redirect attempts, bot filtering, view deduplication, analytics
denominators, editing, pause/resume, and deletion.

## Deploy

1. Create the D1 database and put its id in `wrangler.toml`:

   ```bash
   npx wrangler d1 create shelf
   npx wrangler d1 execute shelf --remote --file migrations/0001_init.sql
   npx wrangler d1 execute shelf --remote --file migrations/0002_gate.sql
   ```

2. Create the Pages project and deploy:

   ```bash
   npx wrangler pages project create shelf
   npx wrangler pages deploy
   ```

3. Add secrets under **Settings → Variables and secrets** (or with
   `wrangler pages secret put`):

   - `SHELF_SECRET` — a long random string; signs sessions and salts visitor
     digests.
   - `VISITOR_SALT` — optional separate salt for visitor digests.

4. Open the deployed URL and complete the one-time setup. After that, sign-up is
   closed for the deployment.

Pages Functions route automatically. Only `public/` is published — `wrangler pages
deploy` does not honor a `.assetsignore` for Pages projects (that is a Workers
static-assets feature), so the output directory has to be the only place public
files live. Keep source, `wrangler.toml`, `.dev.vars`, `migrations/` and `scripts/`
outside it.

Deploy by direct upload. Do not connect this repository to a Cloudflare **Workers
Build**: its build runs `npx wrangler deploy`, which fails on a Pages project with
`Missing entry-point to Worker script or to assets directory` and turns a red check
on every push. (Connecting the `shelf` Pages project itself to Git is a separate
choice; the direct-upload path above is what this README assumes.)

## Behavior and security notes

- One account per deployment. `POST /api/auth/signup` returns 409 once a user
  exists, and the UI shows sign-in instead.
- Sessions are `HttpOnly; Secure; SameSite=Lax` cookies with an HMAC signature
  and an expiry stored in D1. Signing out deletes the session row.
- Passwords are PBKDF2-SHA256, 100,000 iterations, per-user salt.
- Every outbound destination is validated at save time and again at redirect
  time. Private, loopback and non-HTTP schemes are rejected, and only the three
  known kinds redirect.
- A paused campaign returns `410 Gone`; a missing one returns `404`; both are
  `noindex` and uncached.
- Strict CSP with `style-src 'self'`; no inline styles or third-party scripts.
  Fonts are self-hosted.
- `/dashboard`, `/account` and `/login` are `noindex, nofollow, no-store`.
- Public campaign pages are `no-store` so analytics and edits are never served
  from a stale cache.
- The gate beacon (`POST /api/gate`) takes a slug and a step and nothing else. It
  is same-origin and bot-filtered like the view beacon, and it records a follow
  step as *reached*, never as *completed*.

## License

Private project. All rights reserved.
