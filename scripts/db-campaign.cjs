// Local-only: dump the campaigns row so the rendered page can be checked against it.
const { DatabaseSync } = require("node:sqlite");
const fs = require("node:fs");
const path = require("node:path");

const dir = path.join(process.cwd(), ".wrangler/state/v3/d1/miniflare-D1DatabaseObject");

for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith(".sqlite")) continue;
  const db = new DatabaseSync(path.join(dir, f), { readOnly: true });
  try {
    const rows = db.prepare("SELECT * FROM campaigns").all();
    if (!rows.length) continue;
    console.log("==", f);
    for (const r of rows) console.log(JSON.stringify(r, null, 1));
  } catch (e) {
    console.log(f.slice(0, 14), "skip", e.message);
  }
  db.close();
}
