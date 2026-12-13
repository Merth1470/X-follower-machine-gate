// /articles — index of published articles.
import { page } from "../_lib/http.js";
import { escape, attr } from "../_lib/http.js";
import { doc } from "../_lib/render-doc.js";

const ARTICLES = [
  {
    slug: "follower-gate-grow-on-x",
    title: "The Follower Gate: How to Grow on X from What You Already Give Away",
    description: "Stop trading likes for reach. A follower gate turns your free resources into followers — readers paste the post link they came from, follow you, then get the file.",
    date: "13 December 2026",
    tags: ["follower gate", "X growth", "creator marketing"],
  },
];

export async function onRequestGet({ request, env }) {
  let user = null;
  try {
    const { currentUser } = await import("../_lib/store.js");
    user = await currentUser(request, env);
  } catch {
    /* ignore */
  }

  const list = ARTICLES.map(
    (a) => `<article class="camp">
      <div class="camp-main">
        <div class="camp-top">
          <span class="camp-title"><a href="/articles/${attr(a.slug)}">${escape(a.title)}</a></span>
        </div>
        <div class="camp-url"><time>${escape(a.date)}</time> · ${a.tags.map((t) => escape(t)).join(", ")}</div>
      </div>
      <p class="muted small" style="margin-top:8px">${escape(a.description)}</p>
    </article>`,
  ).join("");

  const body = `
<main class="page">
  <h1>Writing</h1>
  <p class="muted small">Short pieces about growing on X, the follower gate, and honest analytics.</p>
  ${list}
  <p class="muted small" style="margin-top:24px"><a href="/">← Back to Shelf</a></p>
</main>
`;

  const canonical = `${new URL(request.url).origin}/articles`;
  const og = [
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="Writing — Shelf">`,
    `<meta property="og:url" content="${attr(canonical)}">`,
    `<meta property="og:description" content="Articles about growing on X with the follower gate.">`,
    `<meta property="og:image" content="https://shelf-72m.pages.dev/assets/og-image.svg">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image">`,
  ].join("\n");

  return page(
    doc({
      title: "Writing — Shelf",
      description: "Articles about growing on X with the follower gate.",
      canonical,
      og,
      user,
      body,
      shell: "page",
    }),
  );
}
