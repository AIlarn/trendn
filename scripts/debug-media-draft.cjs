// Debug: find the archived E2E MEDIA draft and inspect its images.
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext()).newPage();
  await page.goto("https://trendn.in/admin/login", { waitUntil: "networkidle" });
  await page.fill('input[name="email"]', "master@trendn.in");
  await page.fill('input[name="password"]', "Master@Trendn#2026");
  await page.click('button[type="submit"]');
  await page.waitForURL("**/admin", { timeout: 20000 });
  await page.goto("https://trendn.in/admin/products?status=ARCHIVED", { waitUntil: "networkidle" });
  const rows = await page.$$eval("table tbody tr, ul li", (els) =>
    els.map((e) => e.textContent.trim().slice(0, 80)).filter((t) => t.includes("E2E")),
  );
  console.log("archived E2E rows:", JSON.stringify(rows, null, 1));
  const link = await page.$('a[href^="/admin/products/"]:not([href$="/new"]):not([href$="/products"])');
  // prefer the row that says Media
  const mediaLink = await page.evaluateHandle(() => {
    const trs = [...document.querySelectorAll("tr, li")];
    const row = trs.find((t) => t.textContent.includes("E2E Media"));
    if (row) {
      const a = row.querySelector('a[href^="/admin/products/"]:not([href$="/new"])');
      return a;
    }
    return null;
  });
  const href = (mediaLink && (await mediaLink.asElement())) ? await (await mediaLink.asElement()).getAttribute("href") : null;
  console.log("media draft editor:", href);
  if (href) {
    await page.goto("https://trendn.in" + href, { waitUntil: "networkidle" });
    const urls = await page.$$eval("ul .font-mono", (els) => els.map((e) => e.textContent.trim()));
    console.log("image urls:", JSON.stringify(urls, null, 1));
    const h1 = await page.$eval("h1", (e) => e.textContent.trim()).catch(() => "(no h1)");
    console.log("h1:", h1);
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
