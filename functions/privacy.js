// /privacy — what this deployment stores, in plain language.
// The content is deliberately specific to what the code actually does.

import { page } from "./_lib/http.js";
import { currentUser } from "./_lib/store.js";
import { legalPage } from "./_lib/render-legal.js";

export async function onRequestGet({ request, env }) {
  let user = null;
  try {
    user = await currentUser(request, env);
  } catch {
    user = null;
  }

  const sections = `
  <div class="callout">
    Short version: one account, your campaign links, and anonymous click counts.
    There are no advertising cookies, no third-party scripts, and no profile of you
    assembled across sites. This page explains exactly what is stored.
  </div>

  <h2>If you have an account</h2>
  <p>We store what you type into it:</p>
  <ul>
    <li>Your email address, used only to sign in.</li>
    <li>A hash of your password, never the password itself.</li>
    <li>Your display name, X handle and avatar link, if you provide them.</li>
    <li>The campaigns you create: title, description, resource link, profile link, post link, colour choice and status.</li>
    <li>A session token, so you stay signed in. It is stored server-side as a hash and expires after 30 days.</li>
  </ul>

  <h2>If you visit a campaign page</h2>
  <p>Campaign pages count interactions without identifying you:</p>
  <ul>
    <li><strong>Page views, downloads, profile taps and post taps</strong> are recorded with the campaign, the action type, the UTC date and time.</li>
    <li>Each visitor is represented by a short, salted digest derived from network and browser details. It cannot be reversed into an IP address, and it is not stored alongside anything else.</li>
    <li>No cookies are set for visitors. No IP address is written to the database. No third-party analytics, fonts, or pixels are loaded.</li>
    <li>Crawlers, link previewers and automated clients are detected and excluded from the counts.</li>
  </ul>

  <h2>What we do not do</h2>
  <ul>
    <li>We do not check whether you follow anyone on X, and we do not ask X for your identity.</li>
    <li>We do not sell, rent or share data with advertisers or data brokers.</li>
    <li>We do not use your campaign content to train models.</li>
    <li>We do not store the files themselves. Resources are hosted wherever you put them.</li>
  </ul>

  <h2>How long it stays</h2>
  <p>
    Campaigns live until you delete them. Deleting a campaign removes its page and its
    interaction records. Sessions expire on their own and are pruned when you sign in.
  </p>

  <h2>Your choices</h2>
  <p>
    You can edit or delete any campaign from the dashboard, and change your public
    identity from the account page. Because visitors are not identified, there is no
    per-visitor data to export or erase.
  </p>

  <h2>Contact</h2>
  <p>
    Questions about this deployment go to the person running it. If you are reading a
    copy of Shelf that someone else hosts, they are the data controller — not the
    authors of the software.
  </p>`;

  return page(
    legalPage({
      title: "Privacy",
      description: "What Shelf stores, and what it deliberately does not.",
      updated: "10 December 2026",
      sections,
      user,
    })
  );
}
