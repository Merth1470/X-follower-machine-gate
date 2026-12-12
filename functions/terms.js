// /terms — the ground rules for using this deployment.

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
    Short version: use it to share things you have the right to share. Do not try to break it.
    If it annoys you, stop using it.
  </div>

  <h2>What Shelf is</h2>
  <p>
    Shelf is a small tool that publishes a page pointing at a file you host elsewhere,
    and counts interactions with that page. It does not host, copy, scan or verify the
    resources themselves.
  </p>

  <h2>Your account</h2>
  <ul>
    <li>This deployment holds a single account. You are responsible for keeping its password safe.</li>
    <li>You must be old enough to hold an account under the law where you live.</li>
    <li>Everything you publish through the account is your responsibility.</li>
  </ul>

  <h2>What you may not do</h2>
  <ul>
    <li>Point a campaign at material you do not have the right to distribute.</li>
    <li>Use it for phishing, malware, or to mislead people about what they are downloading.</li>
    <li>Attempt to overload, probe, or circumvent the service, including its rate and validation limits.</li>
    <li>Use it to harass or impersonate another person.</li>
  </ul>

  <h2>Analytics are honest, not exhaustive</h2>
  <p>
    Counts come from real page loads and clicks, with crawlers and previews excluded.
    Ad blockers, privacy browsers and failed requests can all cause undercounting.
    Nothing in the product guarantees reach, engagement or sales.
  </p>

  <h2>Availability and changes</h2>
  <p>
    The service is provided as is, with no uptime commitment. Campaigns and their
    history may be changed or ended at any time by whoever operates this deployment.
    Keep your own copy of anything you cannot afford to lose.
  </p>

  <h2>Ending use</h2>
  <p>
    You can stop at any time by deleting your campaigns and abandoning the account.
    Access may be removed if these terms are broken.
  </p>

  <h2>Liability</h2>
  <p>
    To the extent the law allows, the operator of this deployment is not liable for
    indirect or consequential losses arising from its use. Nothing here limits rights
    you have under mandatory consumer law.
  </p>`;

  return page(
    legalPage({
      title: "Terms",
      description: "The rules for using this Shelf deployment.",
      updated: "10 December 2026",
      sections,
      user,
    })
  );
}
