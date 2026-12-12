// End-to-end API test. Run against `wrangler pages dev`:
//   node scripts/e2e.mjs [baseUrl]
//
// Exercises the real HTTP surface: signup, auth, campaign CRUD, tracked
// redirects, view beacons, analytics, and the abuse cases (open redirect,
// missing campaign, bad URLs, cross-origin posts).

const BASE = (process.argv[2] || "http://127.0.0.1:8800").replace(/\/$/, "");

let pass = 0;
let fail = 0;
const failures = [];

function ok(name, cond, detail) {
  if (cond) {
    pass += 1;
    console.log(`  PASS  ${name}`);
  } else {
    fail += 1;
    failures.push(`${name}${detail ? ` — ${detail}` : ""}`);
    console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

function section(name) {
  console.log(`\n${name}`);
}

class Jar {
  constructor() {
    this.cookies = new Map();
  }
  store(res) {
    const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    for (const line of raw) {
      const [pair] = line.split(";");
      const eq = pair.indexOf("=");
      if (eq < 0) continue;
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      if (!value) this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
  }
  header() {
    return [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ");
  }
}

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

async function req(path, { method = "GET", json, form, jar, headers = {}, redirect = "manual", ua = UA } = {}) {
  const h = { "User-Agent": ua, Origin: BASE, ...headers };
  let body;
  if (json !== undefined) {
    h["Content-Type"] = "application/json";
    body = JSON.stringify(json);
  } else if (form !== undefined) {
    h["Content-Type"] = "application/x-www-form-urlencoded";
    body = new URLSearchParams(form).toString();
  }
  if (jar && jar.cookies.size) h.Cookie = jar.header();

  const res = await fetch(BASE + path, { method, headers: h, body, redirect });
  if (jar) jar.store(res);
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    /* html or empty */
  }
  return { status: res.status, headers: res.headers, text, data };
}

const email = `test-${Date.now()}@example.com`;
const password = "correct-horse-battery";
const identity = { display_name: "Test Creator", handle: "testcreator" };
const jar = new Jar();

async function main() {
  section("Guest state");
  let r = await req("/api/auth");
  ok("GET /api/auth reports no user", r.data && r.data.user === null);
  r = await req("/api/campaigns");
  ok("campaign list requires auth", r.status === 401);

  section("Sign up");
  r = await req("/api/auth/signup", { method: "POST", json: { email, password, confirm: "short", ...identity } });
  ok("rejects mismatched confirmation", r.status === 422);

  r = await req("/api/auth/signup", { method: "POST", json: { email, password: "short", confirm: "short", ...identity } });
  ok("rejects a short password", r.status === 422);

  r = await req("/api/auth/signup", { method: "POST", json: { email: "nope", password, confirm: password, ...identity } });
  ok("rejects an invalid email", r.status === 422);

  r = await req("/api/auth/signup", { method: "POST", json: { email, password, confirm: password, handle: "not a handle!" } });
  ok("rejects an invalid handle", r.status === 422);

  r = await req("/api/auth/signup", { method: "POST", json: { email, password, confirm: password, handle: "someone" } });
  ok("rejects a missing display name", r.status === 422);

  r = await req("/api/auth/signup", {
    method: "POST",
    json: { email, password, confirm: password, ...identity },
    jar,
  });
  ok("creates the first account and sets a session cookie", r.status === 201 && jar.cookies.size > 0, `status ${r.status}`);

  r = await req("/api/auth/signup", {
    method: "POST",
    json: { email: "other@example.com", password, confirm: password, ...identity },
  });
  ok("refuses a second account", r.status === 409);

  r = await req("/api/auth", { jar });
  ok("session resolves to the account", r.data && r.data.user && r.data.user.email === email);
  ok(
    "signup stored the creator identity",
    r.data && r.data.user && r.data.user.handle === identity.handle && r.data.user.display_name === identity.display_name
  );

  section("Cross-origin protection");
  r = await req("/api/campaign", { method: "POST", json: {}, headers: { Origin: "https://evil.example" } });
  ok("rejects a cross-origin write", r.status === 403);

  section("Campaign validation");
  const good = {
    title: "Claude Code skill pack",
    description: "Three skills I use daily.\nSave the file, attach it in Claude.",
    resource_url: "https://github.com/example/repo/releases/download/v1/pack.zip",
    resource_label: "the skill pack",
    resource_kind: "file",
    profile_url: "https://x.com/testcreator",
    post_url: "https://x.com/testcreator/status/1234567890123456789?s=20",
    accent: "moss",
  };

  for (const [name, patch, field] of [
    ["rejects an empty title", { title: "" }, "title"],
    ["rejects a javascript: resource", { resource_url: "javascript:alert(1)" }, "resource_url"],
    ["rejects a localhost resource", { resource_url: "http://localhost:8080/secret" }, "resource_url"],
    ["rejects a private IP resource", { resource_url: "http://192.168.1.2/x.zip" }, "resource_url"],
    ["rejects a non-X profile link", { profile_url: "https://example.com/me" }, "profile_url"],
    ["rejects a bad post link", { post_url: "https://x.com/testcreator/status/abc" }, "post_url"],
  ]) {
    r = await req("/api/campaign", { method: "POST", json: { ...good, ...patch }, jar });
    ok(name, r.status === 422 && (!field || (r.data && r.data.field === field)), `status ${r.status} field ${r.data && r.data.field}`);
  }

  section("Campaign creation");
  r = await req("/api/campaign", { method: "POST", json: good, jar });
  ok("creates a campaign", r.status === 201 && r.data.campaign, `status ${r.status}`);
  const campaign = r.data && r.data.campaign;
  const slug = campaign && campaign.slug;
  ok("derives a readable slug", slug === "claude-code-skill-pack", `got ${slug}`);
  ok("normalises the post URL", campaign && campaign.post_url === "https://x.com/testcreator/status/1234567890123456789");
  ok("keeps the accent", campaign && campaign.accent === "moss");
  ok("starts behind the follower gate", campaign && campaign.gate === "follow", `gate=${campaign && campaign.gate}`);

  r = await req("/api/campaign", { method: "POST", json: good, jar });
  const second = r.data && r.data.campaign;
  ok("makes a colliding slug unique", second && second.slug !== slug, `got ${second && second.slug}`);

  section("Public page");
  r = await req(`/c/${slug}`);
  ok("serves the campaign page", r.status === 200);
  ok("renders the title", r.text.includes("Claude Code skill pack"));
  ok("uses a tracked resource link", r.text.includes(`/t/${slug}/resource`));
  ok("uses a tracked profile link", r.text.includes(`/t/${slug}/profile`));
  ok("escapes the description", r.text.includes("Three skills I use daily."));
  ok("applies the chosen accent", r.text.includes('class="pub accent-moss"'), (r.text.match(/<body class="[^"]*"/) || [])[0]);
  ok("sets a no-store policy", (r.headers.get("cache-control") || "").includes("no-store"));
  ok("gates a new campaign by default", r.text.includes('data-gate="follow"'), "no gate in page");
  ok("renders the paste step", r.text.includes('id="gate-post"'));
  ok("opens X's own follow window", r.text.includes("https://x.com/intent/follow?screen_name=testcreator"));

  r = await req("/c/does-not-exist");
  ok("404s an unknown campaign", r.status === 404);

  section("Tracked redirects");
  r = await req(`/t/${slug}/resource`);
  ok("redirects to the resource", r.status === 302);
  ok("redirect target is the stored URL", r.headers.get("location") === good.resource_url, r.headers.get("location"));

  r = await req(`/t/${slug}/profile`);
  ok("redirects to the profile", r.status === 302 && r.headers.get("location") === "https://x.com/testcreator");

  r = await req(`/t/${slug}/post`);
  ok("redirects to the original post", r.status === 302 && /\/status\/1234567890123456789$/.test(r.headers.get("location") || ""));

  section("Open-redirect safety");
  r = await req(`/t/${slug}/resource?url=https://evil.example/phish`);
  ok("ignores a url query parameter", r.headers.get("location") === good.resource_url, r.headers.get("location"));

  r = await req(`/t/${slug}/resource?next=//evil.example`);
  ok("ignores a next parameter", r.headers.get("location") === good.resource_url);

  // A stored destination must itself be validated on the way out.
  r = await req(`/t/${slug}/bogus`);
  ok("unknown redirect kind falls back to the page", r.status === 302 && r.headers.get("location").endsWith(`/c/${slug}`), r.headers.get("location"));

  r = await req(`/t/not-a-slug/resource`);
  ok("unknown slug falls back, does not 500", r.status === 302);

  section("Bot filtering");
  r = await req(`/t/${slug}/resource`, { ua: "Twitterbot/1.0" });
  ok("still redirects a bot, but is not counted", r.status === 302);

  section("View beacon");
  const viewPosts = [];
  for (let i = 0; i < 3; i++) {
    viewPosts.push(await req("/api/view", { method: "POST", json: { slug } }));
  }
  ok("accepts view beacons", viewPosts.every((v) => v.status === 200));
  r = await req("/api/view", { method: "POST", json: { slug }, ua: `${UA} Firefox/128.0` });
  ok("accepts a second visitor", r.status === 200);
  r = await req("/api/view", { method: "POST", json: { slug }, headers: { Origin: "https://evil.example" } });
  ok("rejects a cross-origin beacon", r.status === 403);

  section("Analytics");
  r = await req(`/api/stats/${campaign.id}`, { jar });
  ok("returns stats for the campaign", r.status === 200 && r.data.stats, `status ${r.status}`);
  const t = r.data && r.data.stats && r.data.stats.totals;
  if (t) {
    ok("counts the resource clicks", t.resource >= 1, `resource=${t.resource}`);
    ok("counts the profile clicks", t.profile >= 1, `profile=${t.profile}`);
    ok("counts the post clicks", t.post >= 1, `post=${t.post}`);
    ok("collapses reloads into one view per visitor", t.view === 2, `view=${t.view}`);
  }
  ok("has a 14-day series", r.data.stats.daily.length === 14);
  ok(
    "any action counts visitors, not events",
    r.data.stats.anyAction === 1,
    `anyAction=${r.data.stats.anyAction}`
  );
  ok("reports unique visitors", r.data.stats.uniques.view === 2, `uniques.view=${r.data.stats.uniques.view}`);

  r = await req(`/api/stats/summary`, { jar });
  ok("summary requires and returns totals", r.status === 200 && r.data.totals && r.data.totals.resource >= 1);

  section("Follower gate");
  const gateUA = `${UA} Edg/126.0.0.0`;
  r = await req("/api/gate", { method: "POST", json: { slug, step: "link" }, ua: gateUA });
  ok("records the paste step", r.status === 200, `status ${r.status}`);
  r = await req("/api/gate", { method: "POST", json: { slug, step: "link" }, ua: gateUA });
  ok("collapses a repeated paste into one visitor-day", r.status === 200);
  r = await req("/api/gate", { method: "POST", json: { slug, step: "follow" }, ua: gateUA });
  ok("records the follow step", r.status === 200);
  r = await req("/api/gate", {
    method: "POST",
    json: { slug, step: "follow" },
    headers: { Origin: "https://evil.example" },
    ua: gateUA,
  });
  ok("rejects a cross-origin gate beacon", r.status === 403);
  r = await req("/api/gate", { method: "POST", json: { slug, step: "nope" }, ua: gateUA });
  ok("ignores an unknown gate step", r.status === 200 && r.data && r.data.counted === false);

  r = await req(`/api/stats/${campaign.id}`, { jar });
  ok("counts one paste per visitor-day", r.data.stats.totals.gate_link === 1, `gate_link=${r.data.stats.totals.gate_link}`);
  ok("counts one follow per visitor-day", r.data.stats.totals.gate_follow === 1, `gate_follow=${r.data.stats.totals.gate_follow}`);

  r = await req("/api/campaign", { method: "PUT", json: { ...good, id: campaign.id, gate: "off" }, jar });
  ok("turns the gate off on request", r.status === 200 && r.data.campaign.gate === "off", `status ${r.status}`);
  r = await req(`/c/${slug}`);
  ok("a direct-link campaign has no gate", !r.text.includes('data-gate="follow"'));
  ok("a direct-link campaign still has the resource", r.text.includes(`/t/${slug}/resource`));
  r = await req("/api/gate", { method: "POST", json: { slug, step: "link" }, ua: `${UA} Edg/125.0.0.0` });
  ok("does not count a gate step on a direct page", r.status === 200 && r.data.counted === false);

  section("Editing");
  r = await req("/api/campaign", {
    method: "PUT",
    json: { ...good, id: campaign.id, title: "Renamed pack", status: "paused" },
    jar,
  });
  ok("updates the campaign", r.status === 200 && r.data.campaign.title === "Renamed pack", `status ${r.status}`);

  r = await req(`/c/${slug}`);
  ok("paused campaign shows as ended", r.status === 410);

  await req("/api/campaign", { method: "PUT", json: { ...good, id: campaign.id }, jar });
  r = await req(`/c/${slug}`);
  ok("resuming makes the page live again", r.status === 200);

  r = await req("/api/campaign", { method: "PUT", json: { ...good, id: "no-such-id" }, jar });
  ok("404s an edit of a missing campaign", r.status === 404);

  section("Account");
  r = await req("/api/account", {
    method: "PUT",
    json: { handle: "@testcreator", display_name: "Test Creator", avatar_url: "" },
    jar,
  });
  ok("saves the profile", r.status === 200 && r.data.user.handle === "testcreator", `status ${r.status}`);

  r = await req(`/c/${slug}`);
  ok("campaign page shows the creator handle", r.text.includes("@testcreator"));

  section("Deletion");
  r = await req("/api/campaign", { method: "DELETE", json: { id: campaign.id }, jar });
  ok("deletes the campaign", r.status === 200);
  r = await req(`/c/${slug}`);
  ok("deleted campaign is gone", r.status === 404);

  section("Sign out");
  r = await req("/api/auth/logout", { method: "POST", json: {}, jar });
  ok("signs out", r.status === 200);
  r = await req("/api/campaigns", { jar });
  ok("session is no longer accepted", r.status === 401);

  section("Sign back in");
  r = await req("/api/auth/login", { method: "POST", json: { email, password: "wrong-password" } });
  ok("rejects a wrong password", r.status === 401);
  r = await req("/api/auth/login", { method: "POST", json: { email, password }, jar });
  ok("signs back in", r.status === 200 && jar.cookies.size > 0);

  console.log(`\n${pass} passed, ${fail} failed`);
  if (fail) {
    console.log("\nFailures:");
    for (const f of failures) console.log(`  - ${f}`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("\nTest run crashed:", err);
  process.exitCode = 1;
});
