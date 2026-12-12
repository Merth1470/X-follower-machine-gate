// Local-only: clear recorded events so a browser walk starts from zero.
const { DatabaseSync } = require("node:sqlite");
const fs = require("node:fs");
const path = require("node:path");

const dir = path.join(process.cwd(), ".wrangler/state/v3/d1/miniflare-D1DatabaseObject");

for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith(".sqlite")) continue;
  const db = new DatabaseSync(path.join(dir, f));
  try {
    const n = db.prepare("SELECT COUNT(*) AS n FROM events").get();
    if (!n || n.n === 0) continue;
    db.exec("DELETE FROM events; DELETE FROM sqlite_sequence WHERE name = 'events';");
    console.log("cleared", f.slice(0, 14), "events:", n.n);
  } catch (e) {
    console.log(f.slice(0, 14), "skip", e.message);
  }
  db.close();
}
