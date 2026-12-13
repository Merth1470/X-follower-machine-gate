// /pricing — structured pricing for AI agents and buyers.
// Machine-readable (pricing.md style) so agents can compare without rendering JS.
import { page } from "../_lib/http.js";
import { escape, attr } from "../_lib/http.js";
import { doc } from "../_lib/render-doc.js";

const body = `
<main class="page">
  <h1>Pricing</h1>
  <p class="muted small">One account per deployment. Sign-up closes after the account exists.</p>

  <table class="table">
    <thead>
      <tr><th scope="col">Plan</th><th scope="col">Price</th><th scope="col">Limits</th><th scope="col">Features</th></tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Free</strong></td>
        <td>$0 / deployment</td>
        <td>1 account, unlimited campaigns</td>
        <td>Follower gate on/off switch, custom slug, dashboard analytics, CSV-ready rates</td>
      </tr>
      <tr>
        <td><strong>Supporter</strong></td>
        <td>$9 / month (billed annually)</td>
        <td>1 account, unlimited campaigns</td>
        <td>Everything in Free, plus custom accent colour, priority support, early access to new gate steps</td>
      </tr>
    </tbody>
  </table>

  <div class="stack-sm">
    <p class="muted small">Resources stay where you host them — Shelf never stores or copies your files.</p>
    <p class="muted small"><a href="/">← Back to Shelf</a></p>
  </div>
</main>
`;

const canonical = `https://shelf-72m.pages.dev/pricing`;
const og = [
  `<meta property="og:type" content="website">`,
  `<meta property="og:title" content="Pricing — Shelf">`,
  `<meta property="og:url" content="${attr(canonical)}">`,
  `<meta property="og:description" content="One account per deployment. Free plan with follower gate, custom slug, and dashboard analytics. Supporter plan adds custom accents and priority support.">`,
  `<meta property="og:image" content="https://shelf-72m.pages.dev/assets/og-image.svg">`,
  `<meta property="og:image:width" content="1200">`,
  `<meta property="og:image:height" content="630">`,
  `<meta name="twitter:card" content="summary_large_image">`,
].join("\n");

const jsonLd = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "Product",
  name: "Shelf",
  description: "Follower gate for X creators. Free plan with follower gate, custom slug, dashboard analytics. Supporter plan adds custom accent colour and priority support.",
  url: canonical,
}).replace(/</g, "\\u003c");

export async function onRequestGet({ request, env }) {
  let user = null;
  try {
    const { currentUser } = await import("../_lib/store.js");
    user = await currentUser(request, env);
  } catch {
    /* ignore */
  }
  return page(
    doc({
      title: "Pricing — Shelf",
      description: "One account per deployment. Free plan with follower gate, custom slug, and dashboard analytics.",
      canonical,
      og,
      jsonLd,
      user,
      body,
      shell: "page",
    }),
  );
}
