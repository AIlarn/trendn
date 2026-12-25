const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({ args: ["--enable-gpu-rasterization"] });
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await page.goto("http://localhost:3100/", { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  // instrument frame timing + long tasks
  await page.evaluate(() => {
    window.__frames = [];
    window.__long = [];
    const po = new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push(e.duration)));
    po.observe({ entryTypes: ["longtask"] });
    window.__rafOn = true;
    const tick = (t) => { window.__frames.push(t); if (window.__rafOn) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  // simulated scroll down and up (mouse wheel)
  for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 500); await page.waitForTimeout(120); }
  for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, -500); await page.waitForTimeout(120); }
  await page.waitForTimeout(800);
  const stats = await page.evaluate(() => {
    window.__rafOn = false;
    const f = window.__frames;
    const gaps = [];
    for (let i = 1; i < f.length; i++) gaps.push(f[i] - f[i - 1]);
    gaps.sort((a, b) => a - b);
    const p = (q) => gaps[Math.floor(gaps.length * q)] ?? 0;
    return {
      frames: f.length,
      median: p(0.5).toFixed(1),
      p95: p(0.95).toFixed(1),
      max: gaps[gaps.length - 1]?.toFixed(1) ?? 0,
      over50ms: gaps.filter((g) => g > 50).length,
      longTasks: window.__long.length,
      longTotal: window.__long.reduce((a, b) => a + b, 0).toFixed(0),
    };
  });
  console.log("MOBILE SCROLL PERF (390px):", JSON.stringify(stats));
  await browser.close();
})();
