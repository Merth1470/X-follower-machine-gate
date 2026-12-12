const { DatabaseSync } = require("node:sqlite");
const fs = require("node:fs");

const dir = ".wrangler/state/v3/d1/miniflare-D1DatabaseObject";
const Q = "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name";

for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith(".sqlite")) continue;
  const db = new DatabaseSync(dir + "/" + f, { readOnly: true });
  try {
    const tables = db.prepare(Q).all().map((r) => r.name);
    console.log(f.slice(0, 14).padEnd(16), "->", tables.join(", ") || "(empty)");
  } catch (e) {
    console.log(f, "ERR", e.message);
  }
  db.close();
}
