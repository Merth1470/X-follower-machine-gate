// One-off: download the latin woff2 files we self-host, then write @font-face CSS.
// Run: node scripts/fetch-fonts.mjs   (fonts land in public/assets/fonts/)
import { writeFile, mkdir } from "node:fs/promises";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const families = [
  { css: "Instrument+Sans:wght@400;500;600", family: "Instrument Sans", slug: "instrument-sans" },
  { css: "Instrument+Serif:ital@0;1", family: "Instrument Serif", slug: "instrument-serif" },
  { css: "JetBrains+Mono:wght@400;500", family: "JetBrains Mono", slug: "jetbrains-mono" },
];

await mkdir("public/assets/fonts", { recursive: true });
const out = [];
const seen = new Set();

for (const fam of families) {
  const url = `https://fonts.googleapis.com/css2?family=${fam.css}&display=swap`;
  const css = await (await fetch(url, { headers: { "User-Agent": UA } })).text();

  // Each face is "/* subset */\n@font-face { ... }".
  const faces = [...css.matchAll(/@font-face\s*\{([^}]+)\}/g)].map((m) => m[1]);

  for (const body of faces) {
    const range = (/unicode-range:\s*([^;]+);/.exec(body)?.[1] || "").trim();
    if (!range.startsWith("U+0000-00FF")) continue; // latin only

    const weight = /font-weight:\s*([\d\s]+);/.exec(body)?.[1]?.trim() || "400";
    const style = /font-style:\s*(normal|italic)/.exec(body)?.[1] || "normal";
    const src = /url\((https:\/\/[^)]+\.woff2)\)/.exec(body)?.[1];
    if (!src) continue;

    const label = weight.split(/\s+/).join("-");
    const name = `${fam.slug}-${label}${style === "italic" ? "-italic" : ""}.woff2`;

    if (!seen.has(name)) {
      seen.add(name);
      const buf = Buffer.from(await (await fetch(src, { headers: { "User-Agent": UA } })).arrayBuffer());
      await writeFile(`public/assets/fonts/${name}`, buf);
      process.stdout.write(`saved ${name} (${buf.length} bytes)\n`);
    }

    out.push({ file: name, family: fam.family, weight, style, range });
  }
}

const face = (f) => `@font-face {
  font-family: "${f.family}";
  font-style: ${f.style};
  font-weight: ${f.weight};
  font-display: swap;
  src: url("fonts/${f.file}") format("woff2");
  unicode-range: ${f.range};
}`;

await writeFile("public/assets/fonts/fonts.css", out.map(face).join("\n\n") + "\n");
process.stdout.write(`\nwrote public/assets/fonts/fonts.css (${out.length} faces)\n`);
