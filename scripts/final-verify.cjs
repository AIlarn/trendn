const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  // login
  await page.goto("http://localhost:3000/admin/login");
  await page.fill('input[name="email"]', "master@trendn.in");
  await page.fill('input[name="password"]', "Master@Trendn#2026");
  await page.click('button[type="submit"]');
  await page.waitForURL("**/admin", { timeout: 15000 });
  console.log("PASS login");
  // every admin page loads
  for (const p of ["/admin", "/admin/products", "/admin/analytics", "/admin/settings", "/admin/review", "/admin/social", "/admin/audit", "/admin/security"]) {
    const r = await page.goto("http://localhost:3000" + p, { waitUntil: "domcontentloaded" });
    console.log((r.status() === 200 ? "PASS" : "FAIL") + " " + p);
  }
  // product editor loads
  await page.goto("http://localhost:3000/admin/products");
  await page.click('a[href^="/admin/products/"]:has-text("edit")');
  await page.waitForURL("**/admin/products/**");
  const html = await page.content();
  console.log(html.includes("Affiliate link") && html.includes("Product details") && html.includes("Images") ? "PASS product editor" : "FAIL product editor");
  await page.screenshot({ path: "/tmp/render/admin-editor.png", fullPage: true });
  // /go redirect works with restored deodap link
  const slug = html.match(/\/product\/([a-z0-9-]+)/)?.[1];
  const resp = await page.request.get(`http://localhost:3000/go/${slug}?p=card`, { headers: { "user-agent": "Mozilla/5.0 final-check" }, maxRedirects: 0 });
  console.log(resp.status() === 302 && (resp.headers()["location"] ?? "").includes("deodap.in") ? "PASS /go redirect (deodap)" : "FAIL /go redirect");
  // GA cleared: no gtag on homepage
  const home = await page.request.get("http://localhost:3000/");
  const body = (await home.text()).includes("googletagmanager") ? "FAIL" : "PASS";
  console.log(body + " GA cleared on homepage");
  // screenshots for the record
  for (const [n, vp] of [["desktop", { width: 1280, height: 900 }], ["mobile", { width: 390, height: 844 }]]) {
    const pg = await (await browser.newContext({ viewport: vp })).newPage();
    await pg.goto("http://localhost:3000/", { waitUntil: "networkidle" });
    await pg.waitForTimeout(800);
    await pg.screenshot({ path: `/tmp/render/final-home-${n}.png` });
    await pg.goto("http://localhost:3000/product/customize-wall-mounted-stainless-steel-soap-dispenser-c84e1", { waitUntil: "networkidle" });
    await pg.screenshot({ path: `/tmp/render/final-product-${n}.png` });
  }
  await browser.close();
})();
