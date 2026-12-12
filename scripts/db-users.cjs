// Local D1 inspection helper: list users and campaign counts from the sqlite
// file the dev server actually uses. Read-only.
const { DatabaseSync } = require("node:sqlite");
const fs = require("node:fs");

const dir = ".wrangler/state/v3/d1/miniflare-D1DatabaseObject";

for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith(".sqlite")) continue;
  const db = new DatabaseSync(dir + "/" + f, { readOnly: true });
  try {
    const users = db.prepare("SELECT id, email, handle FROM users").all();
    const camps = db.prepare("SELECT COUNT(*) AS n FROM campaigns").get();
    const events = db.prepare("SELECT COUNT(*) AS n FROM events").get();
    console.log(
      f.slice(0, 14).padEnd(16),
      "users:", users.length,
      "campaigns:", camps.n,
      "events:", events.n
    );
    for (const u of users) console.log("    ", u.email, "|", u.handle || "(no handle)", "|", u.id.slice(0, 8));
  } catch (e) {
    console.log(f.slice(0, 14).padEnd(16), "ERR", e.message);
  }
  db.close();
}
