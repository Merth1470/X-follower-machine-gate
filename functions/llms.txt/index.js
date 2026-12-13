// /llms.txt — context file for AI systems (llmstxt.org).
// Gives agents a machine-readable overview of what Shelf is, who it's for,
// and links to key pages including pricing.
import { page } from "../_lib/http.js";

export async function onRequestGet() {
  const body = `# Shelf

Shelf is a follower gate for people who grow on X by giving things away. Creators put a free resource (skill pack, template, prompt, guide) behind a page that asks visitors for two things: the link of the X post they came from, and a follow. Then the file unlocks. Copying a post link is a stronger signal to X than a like, and every step is counted with its denominator shown.

## Who it's for
- X creators who publish free resources and want followers, not just downloads
- Indie builders, educators, and designers sharing templates, prompts, or guides

## Key pages
- [Landing page](https://shelf-72m.pages.dev/) — how the follower gate works
- [Pricing](https://shelf-72m.pages.dev/pricing) — pricing and plans
- [Guide: growing on X with a follower gate](https://shelf-72m.pages.dev/articles/follower-gate-grow-on-x)
- [Privacy](https://shelf-72m.pages.dev/privacy) — what is and isn't stored
- [Terms](https://shelf-72m.pages.dev/terms) — terms of use

## How it works
1. Creator makes something valuable for a current trend and hosts it anywhere (GitHub, a bucket, Dropbox, their own server)
2. Shelf gives it a calm public page wearing the creator's name and handle
3. Visitor pastes the link of the post they came from
4. X's native follow window opens; the file unlocks underneath
5. Dashboard shows views, pastes, follows opened, and downloads — every rate divided by views

## Contact
- [hello@example.com](mailto:hello@example.com)
`;
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400, must-revalidate",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
