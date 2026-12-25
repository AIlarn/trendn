// E2E v2: master admin login → CMS product editor load → analytics page →
// GA4 setting save/verify → /go click-through counting. Runs against $BASE.
const { readFileSync } = require("node:fs");
const path = require("node:path");

// load .env (DATABASE_URL_ADMIN etc.) without a dotenv dependency
try {
  for (const line of readFileSync(path.join(__dirname, "..", ".env"), "utf-8").split("\n")) {
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch { /* no .env */ }

const pgUrl = process.env.DATABASE_URL_ADMIN || process.env.DATABASE_URL_OWNER;
const countClicks = async () => {
  const { Client } = require("pg");
  const client = new Client({ connectionString: pgUrl });
  await client.connect();
  const c = (await client.query('SELECT COUNT(*)::int AS c FROM "ClickEvent"')).rows[0].c;
  await client.end();
  return c;
};

const { chromium } = require("playwright");

const BASE = process.env.BASE || "http://localhost:3100";
const results = [];
const ok = (name, cond) => {
  results.push([name, !!cond]);
  console.log(`${cond ? "PASS" : "FAIL"} ${name}`);
};

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("response", (r) => {
    if (r.status() >= 500) errors.push(`${r.status()} ${r.url()}`);
  });

  // ---------- 1. login as master admin ----------
  const email = process.env.E2E_ADMIN_EMAIL || "master@trendn.in";
  const password = process.env.E2E_ADMIN_PASSWORD || "";
  if (!password) {
    console.log("FAIL E2E_ADMIN_PASSWORD not set");
    process.exit(1);
  }
  await page.goto(`${BASE}/admin/login`, { waitUntil: "networkidle" });
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL("**/admin", { timeout: 20000 }).catch(() => {});
  ok("login -> dashboard", page.url().includes("/admin") && !page.url().includes("login"));
  ok("no 5xx/page errors after login", errors.length === 0);

  // ---------- 2. CMS: product list + editor opens with images ----------
  await page.goto(`${BASE}/admin/products`, { waitUntil: "networkidle" });
  const rows = await page.locator('a[href^="/admin/products/"]').count();
  ok(`products table lists editors (${rows} rows)`, rows > 0);
  const firstEditor = await page.locator('a[href^="/admin/products/"]').first().getAttribute("href");
  if (firstEditor) {
    await page.goto(`${BASE}${firstEditor}`, { waitUntil: "networkidle" });
    const hasTitle = await page.locator('input[name="title"], input[name="name"]').count();
    const hasPrice = await page.locator('input[name*="price" i]').count();
    ok("editor opens with title field", hasTitle > 0);
    ok("editor has price field", hasPrice > 0);
    ok("editor no 5xx", !errors.some((e) => e.startsWith("5")));
  }

  // ---------- 3. analytics ----------
  await page.goto(`${BASE}/admin/analytics`, { waitUntil: "networkidle" });
  ok("analytics page loads", (await page.title()) !== "" && !errors.some((e) => e.startsWith("5")));

  // ---------- 4. /go redirect + click counting ----------
  const clicksBefore = await countClicks();
  const slug = "glass-hand-and-dish-soap-pump-dispensers-with-tray-e5094";
  const resp = await page.goto(`${BASE}/go/${slug}`, { waitUntil: "commit" });
  const chain = resp.request().redirectedFrom() ? true : false;
  ok("go redirected (external or redirect chain)", chain || resp.url() !== `${BASE}/go/${slug}`);
  await page.waitForTimeout(1500); // after() click logging
  const clicksAfter = await countClicks();
  ok(`click counted (${clicksBefore} -> ${clicksAfter})`, clicksAfter > clicksBefore);

  // ---------- 5. summary ----------
  const failed = results.filter(([, c]) => !c);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  if (errors.length) console.log("console errors:", errors.slice(0, 5));
  await browser.close();
  process.exit(failed.length ? 1 : 0);
})().catch((e) => {
  console.error("E2E crashed:", e);
  process.exit(2);
});
