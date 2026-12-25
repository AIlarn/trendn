// Re-verify grid section after scrolling + waiting for lazy images to load.
const { chromium } = require("playwright");
const { execSync } = require("child_process");

(async () => {
  const browser = await chromium.launch();
  for (const [name, vw, vh] of [["mobile", 390, 844], ["tablet", 768, 1024], ["desktop", 1280, 900]]) {
    const ctx = await browser.newContext({ viewport: { width: vw, height: vh } });
    const page = await ctx.newPage();
    await page.goto("http://localhost:3100", { waitUntil: "networkidle" });
    // scroll to grid, then wait until every img inside it is loaded
    await page.evaluate(() => document.querySelector("#grid").scrollIntoView());
    await page.waitForFunction(
      () => {
        const imgs = [...document.querySelectorAll("#grid img, #grid section img, #grid [class*=skeleton]")];
        const ims = [...document.querySelectorAll("#grid img")];
        if (!ims.length) return false;
        return ims.every((i) => i.complete && i.naturalWidth > 0);
      },
      { timeout: 15000 },
    ).catch(() => console.log(`[${name}] grid imgs still loading after 15s`));
    await page.waitForTimeout(600);
    // any skeletons still showing?
    const skels = await page.evaluate(() => document.querySelectorAll("#grid .skeleton, #grid [class*=skeleton]").length);
    const loaded = await page.evaluate(() => {
      const ims = [...document.querySelectorAll("#grid img")];
      return { total: ims.length, ok: ims.filter((i) => i.complete && i.naturalWidth > 0).length };
    });
    await page.screenshot({ path: `/tmp/recheck-${vw}-grid.jpg`, quality: 60, type: "jpeg" });
    console.log(`[${name}] grid imgs ${loaded.ok}/${loaded.total} loaded, skeletons: ${skels}`);
    await ctx.close();
  }
  await browser.close();
  console.log(execSync(
    `python3 -c "
from PIL import Image
for vp in ['390','768','1280']:
    im = Image.open(f'/tmp/recheck-{vp}-grid.jpg').convert('L').resize((200,200))
    px = list(im.getdata()); mean = sum(px)/len(px)
    nonbg = sum(1 for p in px if abs(p-mean) > 25)/len(px)
    print(f'{vp}-grid detail={nonbg:.1%}')
"`, { encoding: "utf8" }));
})();
