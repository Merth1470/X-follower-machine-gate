import { chromium } from "playwright";

(async () => {
  const base = "http://127.0.0.1:8800";
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const errors = [];

  const check = (name, cond) => {
    if (!cond) errors.push(name);
    console.log(`${cond ? "PASS" : "FAIL"}  ${name}`);
  };

  try {
    await p.goto(base + "/login", { waitUntil: "domcontentloaded" });
    await p.fill("#email", "mert@example.com");
    await p.fill("#password", "shelf-local-password");
    await p.click("button[type=submit]");
    await p.waitForURL("**/dashboard", { timeout: 15000 });

    const firstCamp = p.locator(".camp").first();
    await firstCamp.waitFor({ state: "visible" });
    const id = await firstCamp.getAttribute("data-id");
    const slugRaw = await firstCamp.locator(".camp-url").innerText();
    const slug = (slugRaw.match(/\/c\/([^\s·]+)/) || [])[1];
    check("found campaign row", Boolean(id && slug));

    await p.goto(base + "/dashboard/c/" + id + "/edit", { waitUntil: "domcontentloaded" });
    await p.locator("#campaign-form").waitFor();
    const positions = await p.evaluate(() => {
      const form = document.querySelector("#campaign-form");
      const preview = document.querySelector(".preview-col");
      return {
        formTop: form?.getBoundingClientRect().top,
        previewTop: preview?.getBoundingClientRect().top,
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });
    check("mobile editor: form before preview", positions.formTop < positions.previewTop);
    check("mobile editor: no horizontal overflow", !positions.overflow);
    await p.screenshot({ path: "tmp-mobile-editor-final.png", fullPage: true });

    await p.locator(".seg label").filter({ hasText: "Paused" }).click();
    await p.click("#save");
    await p.waitForURL("**/dashboard?saved=*", { timeout: 15000 });

    const paused = await p.goto(base + "/c/" + slug, { waitUntil: "domcontentloaded" });
    check("paused returns 410", paused.status() === 410);
    check("paused heading", await p.locator(".state-card h1").innerText() === "This campaign has ended");
    const geo = await p.evaluate(() => {
      const card = document.querySelector(".state-card").getBoundingClientRect();
      const wrap = document.querySelector(".pub-wrap").getBoundingClientRect();
      return {
        cardCenter: Math.round(card.top + card.height / 2),
        wrapCenter: Math.round(wrap.top + wrap.height / 2),
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });
    check("paused card centered", Math.abs(geo.cardCenter - geo.wrapCenter) <= 2);
    check("paused no overflow", !geo.overflow);
    await p.screenshot({ path: "tmp-paused-final.png", fullPage: true });

    await p.goto(base + "/dashboard", { waitUntil: "domcontentloaded" });
    const camp = p.locator(".camp[data-id=\"" + id + "\"]");
    await camp.locator('[data-act="delete"]').click();
    check("delete dialog opened", await p.locator("#confirm-delete").evaluate((el) => el.open));
    await p.click('[data-close]');
    check("cancel keeps campaign", (await p.locator(".camp[data-id=\"" + id + "\"]").count()) === 1);

    await camp.locator('[data-act="delete"]').click();
    const delResp = await p.waitForResponse((r) => r.url().endsWith("/api/campaign") && r.request().method() === "DELETE");
    await p.click("#confirm-delete-btn");
    await delResp;
    await p.waitForTimeout(1000);
    await p.waitForLoadState("domcontentloaded");
    check("delete returns 200", delResp.status() === 200);
    check("row gone after delete", (await p.locator(".camp").count()) === 0);
    check("empty state visible", await p.locator(".empty").isVisible().catch(() => false));

    const missing = await p.goto(base + "/c/" + slug, { waitUntil: "domcontentloaded" });
    check("deleted public returns 404", missing.status() === 404);
    const g2 = await p.evaluate(() => {
      const card = document.querySelector(".state-card").getBoundingClientRect();
      const wrap = document.querySelector(".pub-wrap").getBoundingClientRect();
      return {
        cardCenter: Math.round(card.top + card.height / 2),
        wrapCenter: Math.round(wrap.top + wrap.height / 2),
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });
    check("404 card centered", Math.abs(g2.cardCenter - g2.wrapCenter) <= 2);
    check("404 no overflow", !g2.overflow);
    await p.screenshot({ path: "tmp-404-final.png", fullPage: true });
  } catch (e) {
    console.error("ERROR", e.message);
    errors.push("unexpected: " + e.message);
  }

  await ctx.close();
  await browser.close();

  console.log("\n" + (errors.length === 0 ? "ALL BROWSER CHECKS PASSED" : errors.length + " FAILURES"));
  process.exit(errors.length ? 1 : 0);
})();
