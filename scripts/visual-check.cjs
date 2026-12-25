// Visual check: hero products, loved section, festive banner, grid — 3 viewports.
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch();
  const shots = [
    { name: "mobile-390", vw: 390, vh: 844, dpr: 2 },
    { name: "tablet-768", vw: 768, vh: 1024, dpr: 2 },
    { name: "desktop-1280", vw: 1280, vh: 900, dpr: 1 },
  ];
  for (const s of shots) {
    const ctx = await browser.newContext({ viewport: { width: s.vw, height: s.vh }, deviceScaleFactor: s.dpr });
    const page = await ctx.newPage();
    await page.goto(process.env.BASE || "http://localhost:3100", { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    // above the fold
    await page.screenshot({ path: `/tmp/vcheck-${s.name}-hero.jpg`, quality: 60, type: "jpeg" });
    // most loved
    await page.locator("#loved").scrollIntoViewIfNeeded();
    await page.waitForTimeout(900);
    await page.screenshot({ path: `/tmp/vcheck-${s.name}-loved.jpg`, quality: 60, type: "jpeg" });
    // festive edit + grid
    const grid = page.locator("#grid");
    if (await grid.count()) {
      await grid.scrollIntoViewIfNeeded();
      await page.waitForTimeout(900);
      await page.screenshot({ path: `/tmp/vcheck-${s.name}-grid.jpg`, quality: 60, type: "jpeg" });
    }
    await ctx.close();
    console.log(`${s.name}: captured`);
  }
  await browser.close();
})();
