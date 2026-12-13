// /articles/:slug — publish markdown articles as server-rendered HTML for SEO.
// Frontmatter (YAML between --- lines) drives title, description, date, tags.
import { page } from "../_lib/http.js";
import { escape, attr } from "../_lib/http.js";
import { doc } from "../_lib/render-doc.js";

function readFrontmatterAndBody(text) {
  let frontmatter = {};
  let body = text;

  const fmMatch = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (fmMatch) {
    const raw = fmMatch[1];
    for (const line of raw.split(/\r?\n/)) {
      const idx = line.indexOf(":");
      if (idx > 0) {
        const key = line.slice(0, idx).trim();
        let val = line.slice(idx + 1).trim();
        if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
        frontmatter[key] = val;
      }
    }
    body = text.slice(fmMatch[0].length);
  }
  return { frontmatter, body };
}

function markdownToHtml(md) {
  let html = md
    .replace(/^### (.*$)/gm, "<h3>$1</h3>")
    .replace(/^## (.*$)/gm, "<h2>$1</h2>")
    .replace(/^# (.*$)/gm, "<h1>$1</h1>")
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/^\| (.+) \|$/gm, "<tr>$1</tr>")
    .replace(/\| (.+) \|/g, "<td>$1</td>")
    .replace(/^---$/gm, "<hr>")
    .replace(/^- (.*$)/gm, "<li>$1</li>");

  html = html.replace(/(<li>.*<\/li>(\n<li>.*<\/li>)*)/gs, (m) => `<ul>${m}</ul>`);
  html = html.replace(/^(?!<h[1-3]|<ul|<tr|<td|<hr|<p|<strong|<em|<a|$)(.+)$/gm, "<p>$1</p>");
  html = html.replace(/<p>(<h[1-3].*<\/h[1-3]>)<\/p>/g, "$1");
  html = html.replace(/<p>(<ul>.*<\/ul>)<\/p>/gs, "$1");
  html = html.replace(/<tr>([^<]+)<\/tr>/g, "<tr><th>$1</th></tr>");
  return html.trim();
}

export async function onRequestGet({ params, env }) {
  const slug = String(params && params.slug ? params.slug : "").toLowerCase();
  if (!slug || slug.includes("..") || slug.includes("/")) {
    return page(renderNotFound(), 404);
  }

  const article = ARTICLES[slug];
  if (!article) return page(renderNotFound(), 404);

  const { frontmatter, body } = readFrontmatterAndBody(article);
  // Strip the leading H1 from the markdown body — the template already renders
  // the article title as H1, so a second one would be a duplicate heading.
  const bodyHtml = markdownToHtml(body).replace(/^<h1>.*<\/h1>\n?/, "");

  const canonical = `https://shelf-72m.pages.dev/articles/${slug}`;
  const title = frontmatter.title || "Article — Shelf";
  const description = frontmatter.description || "A Shelf article.";
  const date = frontmatter.date || "";
  const tags = frontmatter.tags ? frontmatter.tags.split(",").map((t) => t.trim()) : [];

  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: title,
    description,
    url: canonical,
    datePublished: date,
    author: { "@type": "Person", name: "Shelf" },
    publisher: {
      "@type": "Organization",
      name: "Shelf",
      url: "https://shelf-72m.pages.dev/",
    },
  }).replace(/</g, "\\u003c");

  const tagLinks = tags.map((t) => `<a href="/articles?tag=${attr(t)}">${escape(t)}</a>`).join(" · ");

  const pageBody = `
<main class="article">
  <article>
    <header class="article-head">
      <div class="article-meta">
        <time>${escape(date)}</time>
        ${tagLinks ? `<span class="sep">·</span> ${tagLinks}` : ""}
      </div>
      <h1>${escape(title)}</h1>
      <p class="article-dek">${escape(description)}</p>
    </header>
    <div class="article-body">${bodyHtml}</div>
    <footer class="article-foot">
      <p><a href="/">← Back to Shelf</a></p>
      <p class="muted small">Published by Shelf — the follower gate for people who grow on X.</p>
    </footer>
  </article>
</main>
`;

  const og = [
    `<meta property="og:type" content="article">`,
    `<meta property="og:title" content="${attr(title)}">`,
    `<meta property="og:url" content="${attr(canonical)}">`,
    `<meta property="og:description" content="${attr(description)}">`,
    `<meta property="og:image" content="https://shelf-72m.pages.dev/assets/og-image.svg">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image">`,
  ].join("\n");

  return page(
    doc({
      title,
      description,
      canonical,
      og,
      jsonLd,
      body: pageBody,
      shell: "page",
    }),
  );
}

function renderNotFound() {
  return `<main class="state-card">
    <h1>Article not found</h1>
    <p>That article isn't here. <a href="/">Go to Shelf</a>.</p>
  </main>`;
}

// Registered articles. Key = URL slug. Value = full markdown with frontmatter.
const ARTICLES = {
  "follower-gate-grow-on-x": `---
title: "The Follower Gate: How to Grow on X from What You Already Give Away"
description: "Stop trading likes for reach. A follower gate turns your free resources into followers — readers paste the post link they came from, follow you, then get the file. Here's how it works and why it compounds."
date: 2026-12-13
author: "Shelf"
tags: follower gate,X growth,Twitter followers,social media strategy,creator marketing
canonical: https://shelf-72m.pages.dev/articles/follower-gate-grow-on-x
---

# The Follower Gate: How to Grow on X from What You Already Give Away

You already give things away — a skill pack, a template, a prompt, a guide. The question is whether those giveaways actually grow your account, or just collect downloads.

Most creators post a link, watch the downloads rack up, and move on. The people who download never follow. The post never travels. You're giving away value and getting nothing back but a number in your analytics.

There's a better way. It's called the **follower gate**.

## What a follower gate is

A follower gate puts your free resource behind two small asks instead of zero:

1. **Paste the link of the post you came from.** Not a like. Not a DM. Just the post link — copy it from •••, paste it in, keep going.
2. **Follow you on X.** X's own follow window opens. You click follow, the file unlocks, and you leave with it.

No account to make. No email to hand over. No password to forget. Two taps, and you have the file.

## Why a copied post link beats a like

A like is one tap, gone in a second. Billions of likes arrive every day, and X has learned to discount a tap that costs nothing on a post nobody passed on.

A copied post link is different. To copy it, the reader leaves the feed, opens the post, taps •••, selects Copy link, and comes back to get your file. That's deliberate. X reads it as a stronger signal than a tap that cost nothing, and the post keeps earning from every share of its own link.

In short: a like is a tap. A copied link is a vote with effort behind it. X weights effort.

## Why the follow comes second

If you ask for a follow *before* you offer value, it feels like a tax. If you ask for nothing, you get nothing. The gate inverts the order: value first (the file), small ask first (the link), small ask second (the follow). The reader already wants the file, so both asks feel like part of the transaction, not a wall in front of it.

And because X's follow window is native — not a pop-up you built, not a DM you sent — it doesn't read as automation or engagement bait. It's just a follow.

## How to set one up

You don't need to move your file. It stays wherever it already lives — GitHub Releases, a bucket, Dropbox, your own server. The gate page points at it.

Here's the four-step setup:

### 1. Make the thing people are looking for

A skill, a prompt, a plugin, a template — whatever this week is asking for. Everyone does this part, and it's the part that earns the attention.

### 2. Put it behind your own page

The page wears your name and handle, so readers don't walk off to a repo and forget who sent them. The file stays where it is; only the doorway changes.

### 3. Ask for the post link

The page asks where the reader found it. They paste \`x.com/you/status/…\`. That copy is worth more to the post than their like, and it costs them two seconds.

### 4. Ask for the follow, then hand it over

X opens its own follow window. The reader follows, the file unlocks underneath, and they leave with it. Nothing about them is checked or stored.

## What the numbers actually look like

This is where most growth tools overpromise. Shelf doesn't.

Every campaign page shows you four numbers, and every rate tells you what it's divided by:

| Metric | What it counts | Divided by |
|--------|---------------|------------|
| Views | Unique visitors who loaded the page | — |
| Pastes | Visitors who reached the post-link step | Views |
| Follows | Visitors who opened X's follow window | Views |
| Downloads | Visitors who clicked through to your resource | Views |

If 1,000 people load your page, 450 paste the link, 300 open the follow window, and 250 download the file, your dashboard shows exactly that — no invented follower counts, no fabricated testimonials, no "40× more effective than a like" claims. Just what actually happened on your page.

## What people ask before they switch it on

### Won't some people leave?

Some will. The ones who want the file have two taps ahead of them, and both are things they were going to do anyway. A follow is a real signal, not a friction wall.

### Can you tell whether they followed?

No. The page opens X's own follow window and records that the step was reached. It never says a follow was completed, and nobody logs in.

### Is this allowed on X?

You're asking readers for a follow and a copy of the post link in plain words. There's no automation here, nothing is bought, and nobody swaps engagement in a group.

### Do I have to move the file?

No. Point the page at GitHub, a bucket, Dropbox, or your own server. Changing the file later is one edit, and the page link stays the same.

## Why this compounds

Reach per post is the number that compounds. Eight posts and 3,200 followers is a different account from 600 posts and 3,200 followers.

Every paste is another signal on the post itself. Every follow is a real account that sees your next post. Every download is someone who found your resource useful enough to gate. Over time, the posts that travel keep earning — not because you gamed anything, but because you asked for the thing that costs two seconds and pays in reach.

## Try it

Set up one gate in about two minutes. It costs nothing to try, and nothing to delete. Your account is the only one on this deployment — sign-up closes after it exists.

---

*This article is published by Shelf, a follower gate for people who grow on X by giving things away. All numbers shown are illustrative unless tied to your own dashboard. No follower counts, views, or testimonials are fabricated.*`,
};
