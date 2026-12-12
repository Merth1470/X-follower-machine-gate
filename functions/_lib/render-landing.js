// The marketing page content: hero, how it works, features, analytics, close.

import { icon } from "./ui.js";
import { doc } from "./render-doc.js";

const STEPS = [
  {
    n: "01",
    title: "Put the file somewhere you already own",
    body: "GitHub, Drive, Dropbox, your own server. Shelf does not store files and does not need access to them — it only remembers the link.",
    mini: `<span>yoursite.com</span> → github.com/you/pack.zip`,
  },
  {
    n: "02",
    title: "Make one campaign page",
    body: "A title, a line of description, the link, and the post you are sharing it from. You get a short public page you can drop into that post.",
    mini: `<span>shelf.pages.dev</span>/c/skill-pack`,
  },
  {
    n: "03",
    title: "Paste the link and watch the numbers",
    body: "Every page view, profile tap, post tap and file download is counted on the server. Open the dashboard to see what people actually did.",
    mini: `<span>downloads</span> 412 · <span>rate</span> 38.2%`,
  },
];

const FEATURES = [
  {
    icon: "link",
    title: "Your file stays yours",
    body: "No uploads, no copies, no expiry. Shelf links to the file where it already lives, so moving the file later is one edit.",
  },
  {
    icon: "eye",
    title: "Views that mean something",
    body: "Counted once per visitor, filtered for link previews and crawlers. A reload, a bot or a Slack unfurl does not inflate your numbers.",
  },
  {
    icon: "chart",
    title: "Rates with the working shown",
    body: "Click-through is downloads ÷ page views. Every rate in the dashboard names its denominator, so you know what you are looking at.",
  },
  {
    icon: "edit",
    title: "Edit without breaking the link",
    body: "Change the title, the description, the destination or the accent after publishing. The campaign URL stays the same.",
  },
  {
    icon: "settings",
    title: "Pause instead of deleting",
    body: "Take a campaign offline and the page shows a quiet ended state. Turn it back on and the numbers pick up where they left off.",
  },
  {
    icon: "shield",
    title: "No tracking pixels",
    body: "One anonymous daily digest counts unique visitors. No IPs stored, no third-party scripts, no cross-site identity, no cookies for readers.",
  },
];

// Illustrative only. Labelled as such in the UI.
const SPARK = [9, 14, 11, 19, 16, 24, 21, 28, 26, 33, 30, 38, 35, 41];

function chartBars() {
  const max = Math.max(...SPARK);
  const w = 6;
  const gap = 3;
  const height = 58;
  return SPARK.map((v, i) => {
    const h = Math.max(3, Math.round((v / max) * height));
    const x = i * (w + gap);
    const cls = i > 9 ? "bar hot" : "bar";
    return `<rect class="${cls}" x="${x}" y="${height - h}" width="${w}" height="${h}" rx="1.5"></rect>`;
  }).join("");
}

export function landing({ user }) {
  const body = `<main>
  <section class="hero">
    <div class="wrap">
      <div class="hero-grid">
        <div>
          <span class="hero-eyebrow"><span class="tick"></span>For people who share files on X</span>
          <h1>One link in your post.<br>One page that <em>hands it over</em>.</h1>
          <p class="hero-sub">
            Shelf turns a file you already host into a clean page you can put in an X post —
            and counts who opened it, who tapped your profile, and who actually took the file.
          </p>
          <div class="hero-cta">
            <a class="btn btn-lg" href="${user ? "/dashboard" : "/login"}">
              ${user ? "Open dashboard" : "Create your first campaign"}
              ${icon("arrowRight", 15)}
            </a>
            <a class="btn btn-lg btn-quiet" href="#how">See how it works</a>
          </div>
          <p class="hero-note">
            No file uploads. No follower checks. One account, your links, your numbers.
          </p>
        </div>

        <div class="stage">
          <span class="stage-chip chip-a">${icon("chart", 12)} 38.2% download rate</span>
          <div class="stage-card" aria-hidden="true">
            <div class="stage-creator">
              <span class="avatar-fallback">MH</span>
              <span class="stage-who">
                <span class="stage-name">Mert</span>
                <span class="stage-handle">@MertHemedan</span>
              </span>
              <span class="stage-tag">Live</span>
            </div>
            <div class="stage-body">
              <div class="stage-kind"><span class="dot"></span>File</div>
              <div class="stage-title">Claude Code skill pack</div>
              <p class="stage-desc">Three skills I use every day. Save the zip, unzip it into ~/.claude/skills.</p>
              <div class="stage-btn">${icon("download", 15)}Open the skill pack</div>
            </div>
          </div>
          <div class="stage-edge" aria-hidden="true"></div>
          <span class="stage-chip chip-b">${icon("eye", 12)} 1,284 views</span>
        </div>
      </div>
    </div>
  </section>

  <section class="section" id="how">
    <div class="wrap">
      <div class="section-head">
        <div>
          <div class="section-kicker">How it works</div>
          <h2 class="section-title">Three steps, and the file never moves.</h2>
        </div>
        <p class="section-aside">
          Shelf is a signpost, not a locker. It points at the thing you already published and keeps count of the people who followed the sign.
        </p>
      </div>
      <div class="steps reveal">
        ${STEPS.map(
          (s) => `<article class="step">
            <div class="step-n">${s.n}</div>
            <h3>${s.title}</h3>
            <p>${s.body}</p>
            <div class="mini">${s.mini}</div>
          </article>`
        ).join("")}
      </div>
    </div>
  </section>

  <section class="section" id="features">
    <div class="wrap">
      <div class="section-head">
        <div>
          <div class="section-kicker">What you get</div>
          <h2 class="section-title">Everything a shared link needs. Nothing else.</h2>
        </div>
        <p class="section-aside">
          Six things, each one there because a plain link in a post cannot do it.
        </p>
      </div>
      <div class="features reveal">
        ${FEATURES.map(
          (f) => `<div class="feature">
            <h3>${icon(f.icon, 15)}${f.title}</h3>
            <p>${f.body}</p>
          </div>`
        ).join("")}
      </div>
    </div>
  </section>

  <section class="section" id="analytics">
    <div class="wrap">
      <div class="analytics">
        <div>
          <div class="section-kicker">Analytics</div>
          <h2 class="section-title">The four numbers that matter.</h2>
          <p class="section-aside mt-16">
            A page view is a real browser loading the page. A download is a click that reached your file.
            The rest is arithmetic you can check.
          </p>
          <dl class="defs">
            <div class="def"><dt>Page views</dt><dd>Unique visitors who loaded the campaign page.</dd></div>
            <div class="def"><dt>Downloads</dt><dd>Visitors who clicked through to your resource.</dd></div>
            <div class="def"><dt>Download rate</dt><dd>Downloads ÷ page views.</dd></div>
            <div class="def"><dt>Profile taps</dt><dd>Visitors who went to your X profile from the page.</dd></div>
          </dl>
        </div>

        <div class="preview">
          <div class="preview-bar">
            <span class="tag">Example dashboard</span>
            <span class="tag">Illustrative data</span>
          </div>
          <div class="preview-body">
            <div class="kpis">
              <div class="kpi">
                <div class="kpi-label">Views</div>
                <div class="kpi-value">1,284</div>
                <div class="kpi-sub">unique</div>
              </div>
              <div class="kpi">
                <div class="kpi-label">Downloads</div>
                <div class="kpi-value">412</div>
                <div class="kpi-sub">unique</div>
              </div>
              <div class="kpi">
                <div class="kpi-label">Rate</div>
                <div class="kpi-value">38.2%</div>
                <div class="kpi-sub">of views</div>
              </div>
            </div>
            <div class="chart" role="img" aria-label="Example of a rising 14-day download trend">
              <svg viewBox="0 0 130 58" preserveAspectRatio="none" class="chart-svg" aria-hidden="true">
                ${chartBars()}
              </svg>
            </div>
            <div class="xaxis"><span>14 days ago</span><span>Today</span></div>
            <p class="preview-note">
              Numbers above are a made-up example so you can see the layout. Your dashboard shows only what actually happened on your pages.
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="closing">
    <div class="wrap">
      <h2>Your next post deserves a better link.</h2>
      <p>Set up one campaign in about two minutes. It costs nothing to try and nothing to delete.</p>
      <div class="hero-cta">
        <a class="btn btn-lg" href="${user ? "/dashboard" : "/login"}">
          ${user ? "Open dashboard" : "Create your first campaign"}${icon("arrowRight", 15)}
        </a>
      </div>
      <p class="hero-note">Your account is the only one on this deployment. Sign-up closes after it exists.</p>
    </div>
  </section>
</main>`;

  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Shelf",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    description:
      "Turn a file you already host into a clean campaign page for an X post, with view and download analytics.",
  }).replace(/</g, "\\u003c");

  return doc({
    title: "Shelf — one link in your post, one page that hands it over",
    description:
      "Shelf turns a file you already host into a clean page for your X post, and counts views, downloads, profile taps and post taps with honest, checkable rates.",
    user,
    body,
    scripts: ["/assets/landing.js"],
    jsonLd,
  });
}
