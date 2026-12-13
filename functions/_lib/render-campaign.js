// HTML for the public campaign page and its states.
// Server-rendered so the page is readable with JS off and previews well on X.

import { attr, escape } from "./http.js";
import { shortCode } from "./validate.js";
import { head, icon } from "./ui.js";

const KIND_LABEL = {
  file: "File",
  repo: "Repository",
  prompts: "Prompts",
  template: "Template",
  guide: "Guide",
  link: "Resource",
};

function layout({ title, description, og, body, canonical, robots, jsonLd = "", bodyClass = "pub" }) {
  return `<!doctype html>
<html lang="en">
<head>
${head({ title, description, canonical, robots, og, jsonLd: jsonLd || undefined })}
<link rel="stylesheet" href="/assets/campaign.css">
</head>
<body class="${bodyClass}">
${body}
<script src="/assets/pub.js" defer></script>
</body>
</html>`;
}

function initials(handle) {
  const clean = String(handle || "").replace(/[^A-Za-z0-9_]/g, "");
  return (clean.slice(0, 2) || "S").toUpperCase();
}

function shortHost(url) {
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/**
 * Render a live campaign.
 * `slug` is needed for the tracked X links; profile/post go through /t/<slug>/<kind>
 * so a click is counted before the visitor leaves.
 */
export function renderCampaign(campaign, { origin }) {
  const kind = KIND_LABEL[campaign.resource_kind] || KIND_LABEL.link;
  const canonical = `${origin}/c/${campaign.slug}`;
  const code = shortCode(campaign.id);

  const profileAction = campaign.profile_url
    ? `<a class="act" href="/t/${attr(campaign.slug)}/profile" target="_blank" rel="noopener">
         ${icon("user", 14)}<span>View profile on X</span>
       </a>`
    : "";

  const postAction = campaign.post_url
    ? `<a class="act" href="/t/${attr(campaign.slug)}/post" target="_blank" rel="noopener">
         ${icon("external", 14)}<span>Original post</span>
       </a>`
    : "";

  const avatar = campaign.avatar_url && /^https?:\/\//i.test(campaign.avatar_url)
    ? `<img src="${attr(campaign.avatar_url)}" alt="" width="40" height="40" loading="lazy" referrerpolicy="no-referrer">`
    : `<span class="avatar-fallback" aria-hidden="true">${escape(initials(campaign.handle))}</span>`;

  const creatorName = campaign.display_name || campaign.handle || "Creator";

  const creatorInner = `${avatar}
      <span class="creator-who">
        <span class="creator-name">${escape(creatorName)}${
          campaign.handle ? `<span class="creator-verified" title="X account">${icon("check", 13)}</span>` : ""
        }</span>
        ${campaign.handle ? `<span class="creator-handle">@${escape(campaign.handle)}</span>` : ""}
      </span>`;

  const creator = campaign.profile_url
    ? `<a class="creator" href="/t/${attr(campaign.slug)}/profile" rel="noopener">${creatorInner}</a>`
    : `<div class="creator">${creatorInner}</div>`;

  const actionLabel = campaign.resource_label
    ? `Open ${escape(campaign.resource_label)}`
    : `Open the ${escape(kind.toLowerCase())}`;

  const resourceMeta = `<p class="res-meta">Opens on ${escape(
    campaign.resource_host || shortHost(campaign.resource_url) || "the creator's site"
  )} in a new tab</p>`;

  // The direct link is always in the page. With JavaScript on, the gate hides it
  // until the visitor has pasted the post link and been offered the follow. With
  // JavaScript off, it stays visible and the gate is an ask next to it.
  const direct = `<div class="res-direct" data-direct>
          <a class="res-act" href="/t/${attr(campaign.slug)}/resource" target="_blank" rel="noopener">
            ${icon("download", 16)}${actionLabel}
          </a>
          ${resourceMeta}
        </div>`;

  const followIntent = `https://x.com/intent/follow?screen_name=${encodeURIComponent(campaign.handle || "")}`;
  const gated = campaign.gate === "follow" && Boolean(campaign.handle);

  const gate = gated
    ? `<section class="gate" data-gate="follow" aria-labelledby="gate-heading">
          <div class="gate-panel" data-panel="1">
            <p class="gate-step">Step 1 of 2</p>
            <h2 class="gate-label" id="gate-heading">Paste the link of the post you came from</h2>
            <div class="gate-field">
              <input class="gate-input" id="gate-post" type="url" inputmode="url" autocomplete="off"
                     spellcheck="false" placeholder="https://x.com/…/status/…"
                     aria-describedby="gate-why gate-error">
              <button class="gate-go" type="button" data-gate-next>Continue</button>
            </div>
            <p class="gate-error" id="gate-error" role="alert" data-gate-error hidden></p>
            <p class="gate-note" id="gate-why">Tap ••• on the post, then Copy link. The paste tells the post where its readers came from; this page only records that the step happened.</p>
          </div>
          <div class="gate-panel" data-panel="2" hidden>
            <p class="gate-step">Step 2 of 2</p>
            <h2 class="gate-label">Follow @${escape(campaign.handle)} to open the file</h2>
            <a class="gate-follow" href="${attr(followIntent)}" target="_blank" rel="noopener" data-gate-follow>
              ${icon("user", 16)}<span>Follow @${escape(campaign.handle)} on X</span>
            </a>
            <button class="gate-skip" type="button" data-gate-unlock>I've followed &mdash; open the file</button>
            <p class="gate-note">X opens its own follow window. Nothing here checks whether you followed, and no account is created on this page.</p>
          </div>
        </section>`
    : "";

  const body = `<div class="pub-wrap">
    <div class="pub-body">
      ${creator}

      <main class="shelf">
        <article class="res">
          <div class="res-kind"><span class="dot" aria-hidden="true"></span><span class="tag">${escape(kind)}</span></div>
          <h1 class="res-title">${escape(campaign.title)}</h1>
          ${campaign.description ? `<p class="res-desc">${escape(campaign.description)}</p>` : ""}
          ${direct}
          ${gate}
        </article>
        <div class="shelf-edge" aria-hidden="true"></div>
      </main>

      ${profileAction || postAction ? `<div class="actions">${profileAction}${postAction}</div>` : ""}
    </div>

    <footer class="pub-foot">
      <a href="/">${icon("shelf", 14)}<span>Made with Shelf</span></a>
      <span class="code">${escape(code)}</span>
    </footer>
  </div>`;

  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: campaign.title,
    description: campaign.description || undefined,
    url: canonical,
    author: campaign.handle
      ? { "@type": "Person", identifier: campaign.handle, url: campaign.profile_url || undefined }
      : undefined,
  }).replace(/</g, "\\u003c");

  const ogImage = `${origin}/assets/og-image.svg`;
  const og = [
    `<meta property="og:type" content="article">`,
    `<meta property="og:title" content="${attr(campaign.title)}">`,
    `<meta property="og:url" content="${attr(canonical)}">`,
    campaign.description
      ? `<meta property="og:description" content="${attr(campaign.description.slice(0, 200))}">`
      : "",
    `<meta property="og:image" content="${attr(ogImage)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:image" content="${attr(ogImage)}">`,
    campaign.handle ? `<meta name="twitter:creator" content="@${attr(campaign.handle)}">` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const accent = ["ember", "moss", "slate", "plum"].includes(campaign.accent) ? campaign.accent : "ember";

  return layout({
    title: `${campaign.title}${campaign.handle ? ` — by @${campaign.handle}` : ""}`,
    description: campaign.description || `${campaign.title}, shared by @${campaign.handle || "a creator"}.`,
    canonical,
    og,
    jsonLd,
    bodyClass: `pub accent-${accent}`,
    body,
  });
}

export function renderNotFound(origin) {
  return layout({
    title: "Page not found — Shelf",
    description: "This campaign is not available.",
    robots: "noindex, nofollow",
    body: `<div class="pub-wrap">
      <main class="state-card">
        <h1>This page isn't here</h1>
        <p>The campaign may have been removed, or the link is incomplete. Check the link you were given.</p>
        <a class="btn" href="${attr(origin)}/">Go to Shelf</a>
      </main>
    </div>`,
  });
}

export function renderExpired(origin) {
  return layout({
    title: "Campaign ended — Shelf",
    description: "This campaign is no longer live.",
    robots: "noindex, nofollow",
    body: `<div class="pub-wrap">
      <main class="state-card">
        <h1>This campaign has ended</h1>
        <p>The creator has taken this resource page down. Nothing else is affected.</p>
        <a class="btn btn-quiet" href="${attr(origin)}/">Go to Shelf</a>
      </main>
    </div>`,
  });
}
