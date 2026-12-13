// Icons and page chrome. Inline SVG only, one size, one stroke — no icon font,
// no emoji anywhere in the interface.

export function icon(name, size = 16) {
  const paths = ICONS[name];
  if (!paths) return "";
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor"
    stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;
}

const ICONS = {
  arrowRight: '<path d="M5 12h13"/><path d="m12.5 5.5 6.5 6.5-6.5 6.5"/>',
  arrowLeft: '<path d="M19 12H6"/><path d="M11.5 18.5 5 12l6.5-6.5"/>',
  arrowUp: '<path d="M12 19V6"/><path d="m5.5 12.5 6.5-6.5 6.5 6.5"/>',
  external: '<path d="M13 5h6v6"/><path d="M19 5 9.5 14.5"/><path d="M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>',
  download: '<path d="M12 4v10"/><path d="m7.5 10 4.5 4.5 4.5-4.5"/><path d="M5 19h14"/>',
  link: '<path d="M10.5 13.5a3.5 3.5 0 0 0 5 0l2.5-2.5a3.5 3.5 0 0 0-5-5l-1 1"/><path d="M13.5 10.5a3.5 3.5 0 0 0-5 0L6 13a3.5 3.5 0 0 0 5 5l1-1"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5.5A1.5 1.5 0 0 0 13.5 4h-8A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  edit: '<path d="M4 20h4l10-10a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="m13.5 6.5 3 3"/>',
  trash: '<path d="M4 7h16"/><path d="M9.5 7V5.5A1.5 1.5 0 0 1 11 4h2a1.5 1.5 0 0 1 1.5 1.5V7"/><path d="M6.5 7V19a1.5 1.5 0 0 0 1.5 1.5h8a1.5 1.5 0 0 0 1.5-1.5V7"/><path d="M10.5 11v5.5"/><path d="M13.5 11v5.5"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  chart: '<path d="M5 19V9"/><path d="M12 19V5"/><path d="M19 19v-6"/>',
  logout: '<path d="M9.5 4H6a1.5 1.5 0 0 0-1.5 1.5v13A1.5 1.5 0 0 0 6 20h3.5"/><path d="M15 8.5 19 12l-4 3.5"/><path d="M19 12H9.5"/>',
  user: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5.5 20a6.5 6.5 0 0 1 13 0"/>',
  shelf: '<path d="M3 6.5h6v13H3z"/><path d="M9 6.5h6v13H9z"/><path d="m16.2 7.4 2.4 12.1"/><path d="M3 19.5h17"/>',
  x: '<path d="M4 4l16 16"/><path d="M20 4 4 20"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><path d="M12 8.2v.1"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m5 17 4.5-4.5 3 3L16 12l3 3.5"/>',
};

/* ---------- document shells ---------- */

export function head({ title, description, canonical, robots, og, jsonLd }) {
  const meta = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${title}</title>`,
    description ? `<meta name="description" content="${description}">` : "",
    robots ? `<meta name="robots" content="${robots}">` : "",
    '<meta name="color-scheme" content="light">',
    '<meta name="theme-color" content="#f6f3ec">',
    canonical ? `<link rel="canonical" href="${canonical}">` : "",
    '<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">',
    '<link rel="preload" href="/assets/fonts/instrument-sans-var.woff2" as="font" type="font/woff2" crossorigin>',
    '<link rel="preload" href="/assets/fonts/instrument-serif-400.woff2" as="font" type="font/woff2" crossorigin>',
    '<link rel="stylesheet" href="/assets/fonts/fonts.css">',
    '<link rel="stylesheet" href="/assets/site.css">',
    og || "",
    jsonLd ? `<script type="application/ld+json">${jsonLd}</script>` : "",
  ];
  return meta.filter(Boolean).join("\n");
}

export function wordmark(href) {
  return `<a class="brand" href="${href}">${icon("shelf", 17)}<span>Shelf</span></a>`;
}
