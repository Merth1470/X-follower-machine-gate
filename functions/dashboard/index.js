// /dashboard — the creator's campaigns, one row each with its own numbers.
// Everything here comes from the database on every load; there is no cached
// summary that could drift from the detail pages.

import { page } from "../_lib/http.js";
import {
  currentUser,
  lifetimeStats,
  listCampaigns,
  statsForUser,
  visitorTotals,
} from "../_lib/store.js";
import { doc } from "../_lib/render-doc.js";
import { icon } from "../_lib/ui.js";
import { attr, escape } from "../_lib/http.js";
import { shortCode } from "../_lib/validate.js";

function pct(part, whole) {
  if (!whole) return null;
  return (part / whole) * 100;
}

function rateText(part, whole) {
  const p = pct(part, whole);
  return p === null ? "—" : p.toFixed(1) + "%";
}

function campaignRow(c, counts) {
  const live = c.status === "live";
  return `<article class="camp" data-id="${attr(c.id)}">
    <div class="camp-main">
      <div class="camp-top">
        <span class="camp-title"><a href="/dashboard/c/${attr(c.id)}">${escape(c.title)}</a></span>
        <span class="badge${live ? "" : " badge-paused"}">${live ? "Live" : "Paused"}</span>
      </div>
      <div class="camp-url">/c/${escape(c.slug)} · <span class="mono">${escape(shortCode(c.id))}</span></div>
    </div>
    <div class="camp-stats">
      <div class="stat"><div class="stat-n">${escape(String(counts.view || 0))}</div><div class="stat-l">Views</div></div>
      <div class="stat"><div class="stat-n">${escape(String(counts.resource || 0))}</div><div class="stat-l">Downloads</div></div>
      <div class="stat"><div class="stat-n">${escape(rateText(counts.resource || 0, counts.view || 0))}</div><div class="stat-l">Rate</div></div>
    </div>
    <div class="camp-actions">
      <button class="btn btn-icon" type="button" data-act="copy" data-path="/c/${attr(c.slug)}"
              title="Copy campaign link" aria-label="Copy campaign link">${icon("copy", 15)}</button>
      <a class="btn btn-icon" href="/c/${attr(c.slug)}" target="_blank" rel="noopener"
         title="Preview public page" aria-label="Preview public page">${icon("external", 15)}</a>
      <a class="btn btn-icon" href="/dashboard/c/${attr(c.id)}/edit" title="Edit campaign" aria-label="Edit campaign">${icon("edit", 15)}</a>
      <button class="btn btn-icon" type="button" data-act="delete" title="Delete campaign"
              aria-label="Delete campaign">${icon("trash", 15)}</button>
    </div>
  </article>`;
}

export async function onRequestGet({ request, env }) {
  let user = null;
  try {
    user = await currentUser(request, env);
  } catch {
    return page("Service unavailable", 503);
  }

  if (!user) {
    return new Response(null, { status: 302, headers: { Location: "/login", "Cache-Control": "no-store" } });
  }

  let campaigns = [];
  let stats = new Map();
  let totals = { view: 0, resource: 0, profile: 0, post: 0 };
  let uniques = 0;

  try {
    [campaigns, stats, totals, uniques] = await Promise.all([
      listCampaigns(env, user.id),
      statsForUser(env, user.id),
      lifetimeStats(env, user.id),
      visitorTotals(env, user.id),
    ]);
  } catch {
    /* render with what we have; the empty state explains the situation */
  }

  const empty = { view: 0, profile: 0, post: 0, resource: 0 };
  const liveCount = campaigns.filter((c) => c.status === "live").length;

  const list = campaigns.length
    ? `<div class="campaigns">${campaigns
        .map((c) => campaignRow(c, stats.get(c.id) || empty))
        .join("")}</div>`
    : `<div class="empty">
        <h3>No campaigns yet</h3>
        <p>A campaign is one page that hands out one resource. Start with the file you most often send people to.</p>
        <a class="btn" href="/dashboard/new">${icon("plus", 15)}Create your first campaign</a>
      </div>`;

  const body = `<main class="app">
  <div class="app-head">
    <div>
      <h1>Your shelf</h1>
      <p>${campaigns.length === 0
        ? "Nothing published yet."
        : `${campaigns.length} campaign${campaigns.length === 1 ? "" : "s"}, ${liveCount} live.`}</p>
    </div>
    <div class="app-head-actions">
      <a class="btn btn-quiet" href="/account">${icon("user", 15)}Account</a>
      <a class="btn" href="/dashboard/new">${icon("plus", 15)}New campaign</a>
    </div>
  </div>

  <section class="summary" aria-label="All-time totals">
    <div class="sum-cell">
      <div class="sum-label">Page views</div>
      <div class="sum-value">${escape(String(totals.view || 0))}</div>
      <div class="sum-sub">${escape(String(uniques))} unique ${uniques === 1 ? "visitor" : "visitors"}</div>
    </div>
    <div class="sum-cell">
      <div class="sum-label">Downloads</div>
      <div class="sum-value">${escape(String(totals.resource || 0))}</div>
      <div class="sum-sub">clicks to a resource</div>
    </div>
    <div class="sum-cell">
      <div class="sum-label">Download rate</div>
      <div class="sum-value">${escape(rateText(totals.resource || 0, totals.view || 0))}</div>
      <div class="sum-sub">downloads ÷ views</div>
    </div>
    <div class="sum-cell">
      <div class="sum-label">Profile taps</div>
      <div class="sum-value">${escape(String(totals.profile || 0))}</div>
      <div class="sum-sub">visits to your X profile</div>
    </div>
  </section>

  <div class="list-head">
    <h2>Campaigns</h2>
    ${campaigns.length ? `<a class="btn btn-sm btn-quiet" href="/dashboard/new">${icon("plus", 14)}New</a>` : ""}
  </div>

  ${list}

  <dialog class="confirm" id="confirm-delete">
    <div class="dialog-in">
      <h2>Delete this campaign?</h2>
      <p>The public page stops working immediately and its numbers go with it. This cannot be undone. If you only want to take it offline for a while, pause it in the editor instead.</p>
      <div class="dialog-foot">
        <button class="btn btn-quiet" type="button" data-close>Keep it</button>
        <button class="btn btn-danger" type="button" id="confirm-delete-btn">Delete permanently</button>
      </div>
    </div>
  </dialog>

  <div class="toast" id="toast" role="status" aria-live="polite"></div>
</main>`;

  return page(
    doc({
      title: "Dashboard — Shelf",
      description: "Your campaigns and their numbers.",
      robots: "noindex, nofollow",
      user,
      body,
      shell: "app",
      styles: ["/assets/app.css"],
      scripts: ["/assets/site.js", "/assets/dashboard.js"],
    })
  );
}
