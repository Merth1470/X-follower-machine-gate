// Local-only: wipe users, sessions, campaigns and events from the D1 file the
// dev server uses, so the first-run signup flow can be walked in a browser.
const { DatabaseSync } = require("node:sqlite");
const fs = require("node:fs");

const dir = ".wrangler/state/v3/d1/miniflare-D1DatabaseObject";

for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith(".sqlite")) continue;
  const db = new DatabaseSync(dir + "/" + f);
  try {
    const n = db.prepare("SELECT COUNT(*) AS n FROM users").get();
    if (!n) continue;
    db.exec("DELETE FROM events; DELETE FROM campaigns; DELETE FROM sessions; DELETE FROM users;");
    const after = db.prepare("SELECT COUNT(*) AS n FROM users").get();
    console.log("wiped", f.slice(0, 14), "users before", n.n, "after", after.n);
  } catch (e) {
    console.log(f.slice(0, 14), "skip", e.message);
  }
  db.close();
}
