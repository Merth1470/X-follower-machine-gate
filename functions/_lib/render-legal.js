// Shared renderer for the legal pages, so privacy and terms look identical.

import { doc } from "./render-doc.js";

export function legalPage({ title, description, updated, sections, user = null }) {
  const body = `<main class="legal">
    <h1>${title}</h1>
    <p class="updated">Last updated ${updated}</p>
    ${sections}
  </main>`;

  return doc({
    title: `${title} — Shelf`,
    description,
    user,
    body,
    styles: ["/assets/app.css"],
  });
}
