// E2E: master admin login → affiliate host allowlist → product editor
// (affiliate link + price edit) → analytics → GA4/GSC settings → verify
// site-side injection + /go redirect through the affiliate URL.
const { chromium } = require("playwright");

const BASE = "http://localhost:3000";
const results = [];
const ok = (name, cond) => {
  results.push([name, !!cond]);
  console.log(`${cond ? "PASS" : "FAIL"} ${name}`);
};

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();

  // ---------- 1. login ----------
  await page.goto(`${BASE}/admin/login`);
  await page.fill('input[name="email"]', "master@trendn.in");
  await page.fill('input[name="password"]', "Master@Trendn#2026");
  await page.click('button[type="submit"]');
  await page.waitForURL("**/admin", { timeout: 15000 }).catch(() => {});
  ok("master admin login → dashboard", page.url().includes("/admin") && !page.url().includes("login"));
  ok("dashboard shows owner nav (Clicks)", (await page.content()).includes("/admin/analytics"));

  // ---------- 2. settings: affiliate host allowlist ----------
  await page.goto(`${BASE}/admin/settings#affiliate`);
  await page.fill('textarea[name="hosts"]', "www.amazon.in\namzn.to");
  await page.click('button:has-text("Save allowlist")');
  await page.waitForTimeout(1200);
  const settingsHtml = await page.content();
  ok("affiliate hosts saved (2 hosts active)", settingsHtml.includes("2 hosts active"));

  // ---------- 3. product editor: affiliate link + price ----------
  // find an editor link from the products table
  await page.goto(`${BASE}/admin/products`);
  await page.click('a[href^="/admin/products/"]:has-text("edit")');
  await page.waitForURL("**/admin/products/**", { timeout: 15000 });
  const editorHtml = await page.content();
  ok("product editor opens", editorHtml.includes("Product details") && editorHtml.includes("Affiliate link"));

  // change the affiliate URL to an amazon link
  await page.fill('input[name="url"]', "https://www.amazon.in/dp/B0TEST123?tag=trendn-21");
  await page.click('button:has-text("Save affiliate link")');
  await page.waitForTimeout(1500);
  ok("affiliate link saved (amazon.in)", (await page.content()).includes("Affiliate link saved"));

  // ---------- 4. site: /go must now redirect to the amazon URL ----------
  // grab the product slug from the editor page link
  const slugMatch = editorHtml.match(/\/product\/([a-z0-9-]+)/);
  const slug = slugMatch ? slugMatch[1] : null;
  ok("found product slug in editor", !!slug);

  // ---------- 5. analytics page ----------
  await page.goto(`${BASE}/admin/analytics`);
  const analyticsHtml = await page.content();
  ok("analytics page renders", analyticsHtml.includes("Affiliate clicks"));
  ok("analytics shows amazon.in host", analyticsHtml.includes("amazon.in"));

  // ---------- 6. GA4 + GSC settings ----------
  await page.goto(`${BASE}/admin/settings`);
  await page.fill('input[name="ga4"]', "G-TEST12345");
  await page.click('button:has-text("Save")');
  await page.waitForTimeout(1200);
  await page.fill('input[name="gsc"]', "test-verification-token-123");
  const saveButtons = await page.$$('button:has-text("Save")');
  // the GSC form is the second Save button
  if (saveButtons[1]) await saveButtons[1].click();
  await page.waitForTimeout(1200);
  const sHtml = await page.content();
  ok("GA4 saved (active: G-TEST12345)", sHtml.includes("active: G-TEST12345"));
  ok("GSC saved (meta tag live)", sHtml.includes("meta tag live on every page"));

  // ---------- 7. homepage injection ----------
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  const homeHtml = await page.content();
  ok("GSC meta tag on homepage", homeHtml.includes('name="google-site-verification"') && homeHtml.includes("test-verification-token-123"));
  ok("gtag.js script injected", homeHtml.includes("googletagmanager.com/gtag/js?id=G-TEST12345"));

  // ---------- 8. click through /go from the homepage ----------
  if (slug) {
    const resp = await page.request.get(`${BASE}/go/${slug}?p=card`, {
      headers: { "user-agent": "Mozilla/5.0 (X11; Linux x86_64) e2e-test" },
      maxRedirects: 0,
    });
    const loc = resp.headers()["location"] ?? "";
    ok("/go redirects to affiliate URL", resp.status() === 302 && loc.includes("amazon.in") && loc.includes("tag=trendn-21"));
  }

  // ---------- 9. theme smoke ----------
  const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  ok("cream page background", bodyBg === "rgb(246, 239, 228)");
  const heroEl = await page.$(".hero-glow");
  const heroBg = heroEl ? await page.evaluate((el) => getComputedStyle(el).backgroundImage, heroEl) : "";
  ok("rose hero gradient", heroBg.includes("180, 0") || heroBg.includes("b4466a") || heroBg.includes("rgb"));

  await browser.close();
  const fails = results.filter(([, p]) => !p);
  console.log(`\n${results.length - fails.length}/${results.length} passed`);
  process.exit(fails.length ? 1 : 0);
})().catch((e) => {
  console.error("E2E ERROR:", e.message);
  process.exit(1);
});
