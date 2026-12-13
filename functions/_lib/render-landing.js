// The marketing page: the outcome, the mechanism, an honest example, the steps,
// the objections, and the close. The product is the follower gate, so the page
// sells the reach it produces rather than the page itself.

import { icon } from "./ui.js";
import { doc } from "./render-doc.js";
import { attr } from "./http.js";

const STEPS = [
  {
    n: "01",
    title: "Make the thing people are looking for",
    body: "A skill, a prompt, a plugin, a template — whatever this week is asking for. Everyone does this part, and it is the part that earns the attention.",
    mini: `<span>this week</span> · skills · prompts · plugins`,
  },
  {
    n: "02",
    title: "Put it behind your own page",
    body: "The file stays on GitHub or your server. The page wears your name and handle, so readers do not walk off to a repo and forget who sent them.",
    mini: `<span>your page</span>/c/skill-pack`,
  },
  {
    n: "03",
    title: "Ask for the post link",
    body: "The page asks where they found it. They paste. That copy is worth more to the post than their like, and it costs them two seconds.",
    mini: `<span>paste</span> x.com/you/status/…`,
  },
  {
    n: "04",
    title: "Ask for the follow, then hand it over",
    body: "X opens its own follow window, and the file unlocks underneath. The reader leaves with it, and nothing about them is checked or stored.",
    mini: `<span>follow</span> @you · then the file`,
  },
];

const ANSWERS = [
  {
    q: "Won't some people leave?",
    a: "Some will. The ones who want the file have two taps ahead of them, and both are things they were going to do anyway. A follow is a real signal.",
  },
  {
    q: "Can you tell whether they followed?",
    a: "No. The page opens X's own follow window and records that the step was reached. It never says a follow was completed, and nobody logs in.",
  },
  {
    q: "What happens with JavaScript off?",
    a: "The file link stays on the page and the ask sits beside it. The gate is a nudge rather than a wall.",
  },
  {
    q: "Is this allowed on X?",
    a: "You are asking readers for a follow and a copy of the post link in plain words. There is no automation here and nothing is bought. Nobody swaps engagement in a group.",
  },
  {
    q: "Do I have to move the file?",
    a: "No. Point the page at GitHub, a bucket, Dropbox or your own server. Changing the file later is one edit and the page link stays the same.",
  },
  {
    q: "What do readers give up?",
    a: "A link they already copied, and a follow if they want the file. This page asks for no account and no email. Their browser keeps a session marker so a reload is not counted twice.",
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

export function landing({ user, origin }) {
  const cta = user ? "/dashboard" : "/login";
  const ctaLabel = user ? "Open dashboard" : "Build your first gate";
  const canonical = `${origin}/`;

  const body = `<main>
  <section class="hero">
    <div class="wrap">
      <div class="hero-grid">
        <div>
          <span class="hero-eyebrow"><span class="tick"></span>The follower gate, for people who publish on X</span>
          <h1>Grow on X from the things you <em>already give away</em>.</h1>
          <p class="hero-sub">
            You make something useful for whatever is hot this week. Shelf puts it behind two small
            asks — the link of the post the reader came from, then a follow — and then hands over the
            file. Sharing a post link tells X more than a like does.
          </p>
          <div class="hero-cta">
            <a class="btn btn-lg" href="${cta}">${ctaLabel}${icon("arrowRight", 15)}</a>
            <a class="btn btn-lg btn-quiet" href="#why">Why it works</a>
          </div>
          <p class="hero-note">
            Readers need no account. You get one. The file stays where it already lives.
          </p>
        </div>

        <div class="stage">
          <div class="stage-card" aria-hidden="true">
            <div class="stage-creator">
              <span class="avatar-fallback">MH</span>
              <span class="stage-who">
                <span class="stage-name">Mert</span>
                <span class="stage-handle">@MertHemedan</span>
              </span>
              <span class="stage-tag">Gate on</span>
            </div>
            <div class="stage-body">
              <div class="stage-kind"><span class="dot"></span>File</div>
              <div class="stage-title">Claude Code skill pack</div>
              <p class="stage-desc">Three skills I use every day. Save the zip, unzip it into ~/.claude/skills.</p>
              <div class="stage-gate">
                <span class="stage-gate-step">Step 1 of 2</span>
                <span class="stage-gate-label">Paste the link of the post you came from</span>
                <span class="stage-gate-field">x.com/…/status/…</span>
              </div>
              <div class="stage-btn">${icon("user", 15)}Follow @MertHemedan</div>
            </div>
          </div>
          <div class="stage-edge" aria-hidden="true"></div>
          <span class="stage-chip chip-a">${icon("copy", 12)} post link pasted</span>
          <span class="stage-chip chip-b">${icon("user", 12)} follow · file unlocks</span>
        </div>
      </div>
    </div>
  </section>

  <section class="section" id="why">
    <div class="wrap">
      <div class="section-head">
        <div>
          <div class="section-kicker">The mechanism</div>
          <h2 class="section-title">A copied post link is worth far more than a like.</h2>
        </div>
        <p class="section-aside">
          One is a tap everyone gives away. The other takes a deliberate copy, and X reads that as a
          stronger sign that the post travelled.
        </p>
      </div>

      <div class="compare reveal">
        <div class="compare-col">
          <div class="compare-tag">A like</div>
          <p class="compare-big">One tap, gone in a second.</p>
          <p>Billions arrive every day. X has learned to discount a tap that costs nothing, on a post nobody passed on.</p>
        </div>
        <div class="compare-col compare-hot">
          <div class="compare-tag">A copied post link</div>
          <p class="compare-big">Two taps, and a link they keep.</p>
          <p>To copy the link the reader leaves the feed and comes to get the thing. X reads that as a stronger sign than a tap that cost nothing, and the post keeps earning from every share of its own link.</p>
        </div>
      </div>

      <div class="why-notes reveal">
        <div class="why-note">
          <h3>The ask feels normal</h3>
          <p>People already copy post links to send a friend. This asks for the same thing, in the same place, with a file at the end of it.</p>
        </div>
        <div class="why-note">
          <h3>Nobody signs up</h3>
          <p>The reader pastes the link, follows if they want the file, and leaves with it. There is no account to make on this page and no password to forget.</p>
        </div>
        <div class="why-note">
          <h3>The post keeps working</h3>
          <p>Every paste is another signal on the post itself. Good posts earn reach long after publication day.</p>
        </div>
      </div>
    </div>
  </section>

  <section class="section" id="proof">
    <div class="wrap">
      <div class="section-head">
        <div>
          <div class="section-kicker">The shape of the result</div>
          <h2 class="section-title">Few posts. More followers per post than accounts ten times the size.</h2>
        </div>
        <p class="section-aside">
          Reach per post is the number that compounds. Eight posts and 3,200 followers is a different
          account from 600 posts and 3,200 followers.
        </p>
      </div>

      <div class="proof reveal">
        <div class="proof-card">
          <div class="proof-head"><span class="tag">Illustrative</span><span class="tag">Not a real account</span></div>
          <div class="proof-grid">
            <div class="proof-cell"><div class="kpi-label">Posts</div><div class="kpi-value">8</div></div>
            <div class="proof-cell"><div class="kpi-label">Followers</div><div class="kpi-value">3,200</div></div>
            <div class="proof-cell"><div class="kpi-label">Per post</div><div class="kpi-value">~400</div></div>
          </div>
          <p class="preview-note">A made-up shape to show the ratio, not a testimonial. Your dashboard shows only what actually happened on your pages.</p>
        </div>
        <div class="proof-body">
          <h3>No testimonials, on purpose.</h3>
          <p>Every screenshot of somebody else's numbers is a story you have to take on trust. The mechanism is the argument: ask for the thing that costs two seconds and pays in reach.</p>
          <p>The page gives you the other half, which is the count of what visitors did. Each rate is divided by the number printed beside it.</p>
          <ul class="proof-list">
            <li>${icon("check", 14)}Pastes counted apart from downloads</li>
            <li>${icon("check", 14)}Follows opened counted, never called verified</li>
            <li>${icon("check", 14)}Link previews and crawlers filtered out</li>
          </ul>
        </div>
      </div>
    </div>
  </section>

  <section class="section" id="steps">
    <div class="wrap">
      <div class="section-head">
        <div>
          <div class="section-kicker">The four steps</div>
          <h2 class="section-title">Make it, gate it, then let the post do the work.</h2>
        </div>
        <p class="section-aside">
          The first step is the one everybody does. The gate is what turns a download into a follow.
        </p>
      </div>
      <div class="steps steps-4 reveal">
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

  <section class="section" id="analytics">
    <div class="wrap">
      <div class="analytics">
        <div>
          <div class="section-kicker">What you see</div>
          <h2 class="section-title">The funnel, with the working shown.</h2>
          <p class="section-aside mt-16">
            Views, pastes, follows opened, downloads. Every rate divides by views, and the row says so.
          </p>
          <dl class="defs">
            <div class="def"><dt>Views</dt><dd>Unique visitors who loaded the campaign page.</dd></div>
            <div class="def"><dt>Pastes</dt><dd>Visitors who reached the post-link step.</dd></div>
            <div class="def"><dt>Follows</dt><dd>Visitors who opened X's follow window. Not verified, and labelled that way.</dd></div>
            <div class="def"><dt>Downloads</dt><dd>Visitors who clicked through to your resource.</dd></div>
          </dl>
        </div>

        <div class="preview">
          <div class="preview-bar">
            <span class="tag">Example dashboard</span>
            <span class="tag">Illustrative data</span>
          </div>
          <div class="preview-body">
            <div class="kpis kpis-4">
              <div class="kpi">
                <div class="kpi-label">Views</div>
                <div class="kpi-value">2,140</div>
                <div class="kpi-sub">unique</div>
              </div>
              <div class="kpi">
                <div class="kpi-label">Pastes</div>
                <div class="kpi-value">968</div>
                <div class="kpi-sub">45.2%</div>
              </div>
              <div class="kpi">
                <div class="kpi-label">Follows</div>
                <div class="kpi-value">712</div>
                <div class="kpi-sub">33.3%</div>
              </div>
              <div class="kpi">
                <div class="kpi-label">Files</div>
                <div class="kpi-value">586</div>
                <div class="kpi-sub">27.4%</div>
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

  <section class="section" id="questions">
    <div class="wrap">
      <div class="section-head">
        <div>
          <div class="section-kicker">The honest answers</div>
          <h2 class="section-title">What people ask before they switch it on.</h2>
        </div>
        <p class="section-aside">Short answers, including the ones that are not in the product's favour.</p>
      </div>
      <div class="objections reveal">
        ${ANSWERS.map(
          (item) => `<article class="objection">
            <h3>${item.q}</h3>
            <p>${item.a}</p>
          </article>`
        ).join("")}
      </div>
    </div>
  </section>

  <section class="closing">
    <div class="wrap">
      <h2>Your next post is worth more than a like.</h2>
      <p>Set up one gate in about two minutes. It costs nothing to try and nothing to delete.</p>
      <div class="hero-cta">
        <a class="btn btn-lg" href="${cta}">${ctaLabel}${icon("arrowRight", 15)}</a>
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
    url: canonical,
    description:
      "A follower gate for X creators: readers paste the link of the post they came from, follow, and then get the file. Views, pastes, follows and downloads are counted with stated denominators.",
  }).replace(/</g, "\\u003c");

  const og = [
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="Shelf — grow on X with the follower gate">`,
    `<meta property="og:url" content="${attr(canonical)}">`,
    `<meta property="og:description" content="Readers paste the link of the post they came from, follow, and get the file. Copying a post link is the signal X weights hardest, and every step is counted.">`,
    `<meta property="og:image" content="${attr(`${origin}/assets/og-image.svg`)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:site" content="@shelf">`,
    `<meta name="twitter:image" content="${attr(`${origin}/assets/og-image.svg`)}">`,
  ].join("\n");

  return doc({
    title: "Shelf — grow on X with the follower gate",
    description:
      "Readers paste the link of the post they came from, follow, and get the file. Copying a post link is the signal X weights hardest, and every step is counted.",
    user,
    body,
    scripts: ["/assets/landing.js"],
    jsonLd,
    canonical,
    og,
  });
}