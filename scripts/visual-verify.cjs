// Programmatic visual verification: every product image on the homepage must
// be loaded (complete && naturalWidth>0) + screenshot pixel variance checks.
const { chromium } = require("playwright");
const { execSync } = require("child_process");

(async () => {
  const browser = await chromium.launch();
  for (const [name, vw, vh] of [["mobile", 390, 844], ["tablet", 768, 1024], ["desktop", 1280, 900]]) {
    const ctx = await browser.newContext({ viewport: { width: vw, height: vh } });
    const page = await ctx.newPage();
    await page.goto("http://localhost:3100", { waitUntil: "networkidle" });
    await page.waitForTimeout(600);

    // 1. every product image actually loaded?
    const stats = await page.evaluate(() => {
      const imgs = [...document.querySelectorAll("#loved img, #grid img, #top10 img, section img")];
      let loaded = 0, broken = [];
      for (const i of imgs) {
        if (i.complete && i.naturalWidth > 0) loaded++;
        else broken.push(i.src.slice(0, 90));
      }
      return { total: imgs.length, loaded, broken: broken.slice(0, 3) };
    });
    // 2. sections have visible cards (not blank)?
    const visible = await page.evaluate(() => {
      const check = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const cards = el.querySelectorAll("article, [class*='card'], a[href^='/product/']").length;
        return { cards, h: Math.round(r.height) };
      };
      return { loved: check("#loved"), grid: check("#grid"), top10: check("#top10") };
    });
    // 3. hero shows a product photo (naturalWidth) and no model imagery source
    const hero = await page.evaluate(() => {
      const imgs = [...document.querySelectorAll("section img")].slice(0, 3);
      return imgs.map((i) => ({ src: i.src.split("?")[0].slice(-60), ok: i.complete && i.naturalWidth > 0 }));
    });
    console.log(`[${name}] imgs ${stats.loaded}/${stats.total} loaded${stats.broken.length ? " BROKEN: " + stats.broken : ""}`);
    console.log(`[${name}] sections:`, JSON.stringify(visible));
    console.log(`[${name}] hero imgs:`, JSON.stringify(hero));
    await ctx.close();
  }
  await browser.close();

  // 4. pixel variance of screenshots (blank pages would be ~0)
  const out = execSync(
    `python3 -c "
from PIL import Image; import sys
for f in ['hero','loved','grid']:
    for vp in ['mobile-390','tablet-768','desktop-1280']:
        im = Image.open(f'/tmp/vcheck-{vp}-{f}.jpg').convert('L').resize((200,200))
        px = list(im.getdata())
        mean = sum(px)/len(px)
        var = sum((p-mean)**2 for p in px)/len(px)
        nonbg = sum(1 for p in px if abs(p-mean) > 25)/len(px)
        print(f'{vp}-{f}: variance={var:.0f} detail={nonbg:.1%}')
"`, { encoding: "utf8" });
  console.log(out);
})();
