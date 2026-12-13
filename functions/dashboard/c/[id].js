// /dashboard/c/:id — campaign detail: the chart, the four numbers, the rates.

import { page } from "../../_lib/http.js";
import { campaignStats, currentUser, getCampaign } from "../../_lib/store.js";
import { doc } from "../../_lib/render-doc.js";
import { icon } from "../../_lib/ui.js";
import { attr, escape } from "../../_lib/http.js";
import { shortCode } from "../../_lib/validate.js";

function pct(part, whole) {
  return whole > 0 ? (part / whole) * 100 : null;
}

function rate(part, whole) {
  const p = pct(part, whole);
  return p === null ? "—" : p.toFixed(1) + "%";
}

function dayLabel(iso) {
  const d = new Date(iso + "T00:00:00Z");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

function plot(daily) {
  const max = Math.max(1, ...daily.map((d) => Math.max(d.view, d.resource)));
  const slot = 10;
  const barW = 4;
  const height = 100;

  const bars = daily
    .map((d, i) => {
      const x = i * slot;
      const vh = d.view ? Math.max(2, Math.round((d.view / max) * height)) : 0;
      const dh = d.resource ? Math.max(2, Math.round((d.resource / max) * height)) : 0;
      const views = `<rect class="col-view" x="${x}" y="${height - vh}" width="${barW}" height="${vh}" rx="1"></rect>`;
      const dls = `<rect class="col-dl" x="${x + barW}" y="${height - dh}" width="${barW}" height="${dh}" rx="1"></rect>`;
      const tip = `${escape(dayLabel(d.day))} — ${d.view} ${d.view === 1 ? "view" : "views"}, ${d.resource} ${
        d.resource === 1 ? "download" : "downloads"
      }`;
      return `<g><title>${tip}</title>${views}${dls}</g>`;
    })
    .join("");

  // Three faint rules give the bars a scale to sit against; the baseline is
  // the fourth, drawn solid.
  const rules = [0.25, 0.5, 0.75]
    .map(
      (f) =>
        `<line class="plot-rule" x1="0" x2="${daily.length * slot}" y1="${height * f}" y2="${
          height * f
        }" vector-effect="non-scaling-stroke"></line>`
    )
    .join("");

  const width = daily.length * slot;

  return `<div class="plot-wrap">
    <svg class="plot-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none"
         role="img" aria-label="Daily views and downloads for the last 14 days">
      ${rules}
      ${bars}
      <line class="plot-base" x1="0" x2="${width}" y1="${height}" y2="${height}"
            vector-effect="non-scaling-stroke"></line>
    </svg>
  </div>
  <div class="plot-axis"><span>${escape(dayLabel(daily[0].day))}</span><span>${escape(dayLabel(daily[daily.length - 1].day))}</span></div>`;
}

export async function onRequestGet({ request, env, params }) {
  let user = null;
  try {
    user = await currentUser(request, env);
  } catch {
    return page("Service unavailable", 503);
  }
  if (!user) {
    return new Response(null, { status: 302, headers: { Location: "/login", "Cache-Control": "no-store" } });
  }

  const id = String((params && params.id) || "");
  let campaign = null;
  let stats = null;

  try {
    campaign = await getCampaign(env, id, user.id);
    if (campaign) stats = await campaignStats(env, campaign.id);
  } catch {
    campaign = null;
  }

  if (!campaign || !stats) {
    return page(
      doc({
        title: "Campaign not found — Shelf",
        description: "That campaign does not exist.",
        robots: "noindex, nofollow",
        user,
        styles: ["/assets/app.css"],
        body: `<main class="app"><div class="empty">
          <h1>That campaign isn't here</h1>
          <p>It may have been deleted, or the link belongs to a different account.</p>
          <a class="btn" href="/dashboard">Back to your shelf</a>
        </div></main>`,
      }),
      404
    );
  }

  const { totals, uniques, anyAction, daily } = stats;
  const live = campaign.status === "live";
  const code = shortCode(campaign.id);
  const viewsLabel = `${totals.view} view${totals.view === 1 ? "" : "s"}`;

  const rateRows = [
    ...(campaign.gate === "follow"
      ? [
          {
            label: "Post link pasted",
            num: totals.gate_link,
            denom: viewsLabel,
            value: rate(totals.gate_link, totals.view),
            note: "Share of views that reached the paste step.",
          },
          {
            label: "Follow opened",
            num: totals.gate_follow,
            denom: viewsLabel,
            value: rate(totals.gate_follow, totals.view),
            note: "Share of views that opened the follow step. A follow is never verified.",
          },
        ]
      : []),
    {
      label: "Download",
      num: totals.resource,
      denom: viewsLabel,
      value: rate(totals.resource, totals.view),
      note: "Share of views that took the file.",
    },
    {
      label: "Profile tap",
      num: totals.profile,
      denom: viewsLabel,
      value: rate(totals.profile, totals.view),
      note: "Share of views that opened your X profile.",
    },
    {
      label: "Original post",
      num: totals.post,
      denom: viewsLabel,
      value: rate(totals.post, totals.view),
      note: "Share of views that went back to the post.",
    },
    {
      label: "Any action",
      num: anyAction,
      denom: viewsLabel,
      value: rate(anyAction, totals.view),
      note: "Share of views that did at least one of the three.",
    },
  ];

  const body = `<main class="app">
  <a class="back-link" href="/dashboard">${icon("arrowLeft", 14)}All campaigns</a>

  <div class="app-head">
    <div>
      <h1>${escape(campaign.title)}</h1>
      <p>
        <span class="badge mr-8${live ? "" : " badge-paused"}">${live ? "Live" : "Paused"}</span>
        <span class="mono muted">/c/${escape(campaign.slug)} · ${escape(code)}</span>
      </p>
    </div>
    <div class="app-head-actions">
      <button class="btn btn-quiet" type="button" data-copy="/c/${attr(campaign.slug)}">${icon("copy", 15)}Copy link</button>
      <a class="btn btn-quiet" href="/c/${attr(campaign.slug)}" target="_blank" rel="noopener">${icon("external", 15)}View page</a>
      <a class="btn" href="/dashboard/c/${attr(campaign.id)}/edit">${icon("edit", 15)}Edit</a>
    </div>
  </div>

  <section class="summary" aria-label="Totals">
    <div class="sum-cell">
      <div class="sum-label">Page views</div>
      <div class="sum-value">${escape(String(totals.view))}</div>
      <div class="sum-sub">${escape(String(uniques.view))} unique ${uniques.view === 1 ? "visitor" : "visitors"}</div>
    </div>
    <div class="sum-cell">
      <div class="sum-label">Downloads</div>
      <div class="sum-value">${escape(String(totals.resource))}</div>
      <div class="sum-sub">by ${escape(String(uniques.resource))} unique ${uniques.resource === 1 ? "visitor" : "visitors"}</div>
    </div>
    <div class="sum-cell">
      <div class="sum-label">Download rate</div>
      <div class="sum-value">${escape(rate(totals.resource, totals.view))}</div>
      <div class="sum-sub">downloads ÷ views</div>
    </div>
    <div class="sum-cell">
      <div class="sum-label">Profile taps</div>
      <div class="sum-value">${escape(String(totals.profile))}</div>
      <div class="sum-sub">by ${escape(String(uniques.profile))} unique ${uniques.profile === 1 ? "visitor" : "visitors"}</div>
    </div>
  </section>

  <section class="big-chart">
    <div class="chart-head">
      <div>
        <h2>Last 14 days</h2>
        <p>${stats.hasTraffic ? "Daily counts, UTC days." : "No traffic recorded yet."}</p>
      </div>
      <div class="legend">
        <span><i class="legend-view" aria-hidden="true"></i>Views</span>
        <span><i class="legend-dl" aria-hidden="true"></i>Downloads</span>
      </div>
    </div>
    ${plot(daily)}
    ${stats.hasTraffic ? "" : `<div class="plot-empty">Open the public page in a browser to record the first view.</div>`}
  </section>

  <section class="panel">
    <div class="panel-title">Rates, and what each one is divided by</div>
    <table class="table">
      <thead>
        <tr><th scope="col">Action</th><th scope="col">Count</th><th scope="col">Rate</th></tr>
      </thead>
      <tbody>
        ${rateRows
          .map(
            (r) => `<tr>
            <td>
              <strong>${r.label}</strong>
              <span class="denom">${r.note}</span>
            </td>
            <td class="n">${escape(String(r.num))}</td>
            <td class="n">${escape(r.value)}
              <span class="denom">÷ ${escape(r.denom)}</span>
            </td>
          </tr>`
          )
          .join("")}
      </tbody>
      <tfoot>
        <tr>
          <td colspan="3">
            Views are counted by the page itself after it loads, once per visitor per day.
            Link previews, crawlers and bots are filtered out before they reach the database.
            A visitor is an anonymous daily digest — not an IP, not a cookie. A reload or a
            second click on the same day is not a second number.
          </td>
        </tr>
      </tfoot>
    </table>
  </section>

  <div class="toast" id="toast" role="status" aria-live="polite"></div>
</main>`;

  return page(
    doc({
      title: `${campaign.title} — Analytics — Shelf`,
      description: "Views, downloads and rates for this campaign.",
      robots: "noindex, nofollow",
      user,
      body,
      shell: "app",
      styles: ["/assets/app.css"],
      scripts: ["/assets/site.js", "/assets/stats.js"],
    })
  );
}
