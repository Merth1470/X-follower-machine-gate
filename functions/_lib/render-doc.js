// The document shell shared by the marketing, legal and account pages.
// One place for the nav, the footer and the head, so they cannot drift.
//
// `shell` picks the frame:
//   "page" — marketing nav + full sitemap footer (landing, legal)
//   "app"  — campaigns/account nav + two-line footer (dashboard, editor)
//   "bare" — brand only, no nav, no sitemap (sign in, first-run setup)
//   false  — no chrome at all (campaign pages draw their own)

import { attr, escape } from "./http.js";
import { head, icon } from "./ui.js";

const NAV = [
  { href: "/#why", label: "Why it works" },
  { href: "/#steps", label: "How it works" },
  { href: "/#analytics", label: "Analytics" },
  { href: "/articles", label: "Writing" },
];

function topbar(user, shell) {
  const links =
    shell === "app"
      ? `<a href="/dashboard">Campaigns</a><a href="/account">Account</a>`
      : shell === "bare"
        ? ""
        : NAV.map((l) => `<a href="${attr(l.href)}">${l.label}</a>`).join("");

  const actions =
    shell !== "page"
      ? ""
      : user
        ? `<a class="btn btn-sm" href="/dashboard">Open dashboard</a>`
        : `<a class="btn btn-sm btn-quiet" href="/login">Sign in</a>
       <a class="btn btn-sm" href="/login">Get started</a>`;

  const label = shell === "app" ? "Your account" : "Sections";

  return `<header class="topbar" id="topbar">
  <div class="wrap topbar-inner">
    <a class="brand" href="${shell === "app" ? "/dashboard" : "/"}">${icon("shelf", 17)}<span>Shelf</span></a>
    ${links ? `<nav class="nav" aria-label="${label}">${links}</nav>` : `<span class="topbar-spacer"></span>`}
    <div class="nav-actions">${actions}</div>
  </div>
</header>`;
}

function footer(user, shell) {
  if (shell === "bare") return "";

  if (shell === "app") {
    return `<footer class="foot foot-app">
  <div class="wrap">
    <div class="foot-base">
      <span>Shelf · ${user ? escape(user.email) : "not signed in"}</span>
      <span class="row">
        <a href="/privacy">Privacy</a>
        <a href="/terms">Terms</a>
      </span>
    </div>
  </div>
</footer>`;
  }

  const accountLinks = user
    ? `<li><a href="/dashboard">Dashboard</a></li><li><a href="/account">Account</a></li>`
    : `<li><a href="/login">Sign in</a></li><li><a href="/login">Create account</a></li>`;

  return `<footer class="foot">
  <div class="wrap">
    <div class="foot-grid">
      <div class="foot-brand">
        <a class="brand" href="/">${icon("shelf", 17)}<span>Shelf</span></a>
        <p>A follower gate for people who give things away on X: the link of the post they came from, a follow, then the file.</p>
      </div>
      <div>
        <h2>Product</h2>
        <ul>
          <li><a href="/#why">Why it works</a></li>
          <li><a href="/#steps">How it works</a></li>
          <li><a href="/#analytics">Analytics</a></li>
        </ul>
      </div>
      <div>
        <h2>Account</h2>
        <ul>${accountLinks}</ul>
      </div>
      <div>
        <h2>Writing</h2>
        <ul>
          <li><a href="/articles">All articles</a></li>
          <li><a href="/articles/follower-gate-grow-on-x">The follower gate</a></li>
        </ul>
      </div>
      <div>
        <h2>More</h2>
        <ul>
          <li><a href="/privacy">Privacy</a></li>
          <li><a href="/terms">Terms</a></li>
          <li><a href="mailto:hello@example.com">Contact</a></li>
        </ul>
      </div>
    </div>
    <div class="foot-base">
      <span>© 2026 Shelf. Built for people who grow on X by giving things away.</span>
      <span class="code">SH-1.0</span>
    </div>
  </div>
</footer>`;
}

export function doc({
  title,
  description,
  user = null,
  body,
  bodyClass = "",
  scripts = [],
  styles = [],
  robots,
  canonical,
  og,
  jsonLd,
  shell = "page",
}) {
  const scriptTags = scripts
    .map((s) => `<script src="${attr(s)}" defer></script>`)
    .join("\n");

  const styleTags = ["/assets/landing.css", ...styles]
    .map((s) => `<link rel="stylesheet" href="${attr(s)}">`)
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
${head({ title, description, canonical, robots, og, jsonLd })}
${styleTags}
</head>
<body${bodyClass ? ` class="${attr(bodyClass)}"` : ""}>
${shell ? topbar(user, shell) : ""}
${body}
${shell ? footer(user, shell) : ""}
${scriptTags}
</body>
</html>`;
}
