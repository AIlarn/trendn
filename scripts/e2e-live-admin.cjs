// Live E2E (READ-mostly): master admin login → dashboard → products
// (New product button, gates expandable) → NEW PRODUCT form renders with
// every field → create a DRAFT product end-to-end → verify editor + gates
// panel → archive the draft (leaves the catalogue untouched). Runs against
// https://trendn.in (production) — creates only a DRAFT, never published.
const { chromium } = require("playwright");

const BASE = "https://trendn.in";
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
  await page.goto(`${BASE}/admin/login`, { waitUntil: "networkidle" });
  await page.fill('input[name="email"]', "master@trendn.in");
  await page.fill('input[name="password"]', "Master@Trendn#2026");
  await page.click('button[type="submit"]');
  await page.waitForURL("**/admin", { timeout: 20000 }).catch(() => {});
  ok("1 master admin login → dashboard", page.url().includes("/admin") && !page.url().includes("login"));
  ok("2 dashboard renders", (await page.content()).includes("/admin/analytics"));

  // ---------- 2. products table: New product button + gates ----------
  await page.goto(`${BASE}/admin/products`, { waitUntil: "networkidle" });
  const productsHtml = await page.content();
  ok("3 products table renders", productsHtml.includes("Full catalogue"));
  ok("4 '+ New product' button present", !!productsHtml.match(/New product/));
  ok("5 gates column present", productsHtml.includes("Gates"));

  // ---------- 3. new product form ----------
  await page.goto(`${BASE}/admin/products/new`, { waitUntil: "networkidle" });
  const formHtml = await page.content();
  ok("6 create form renders", formHtml.includes("New product"));
  for (const field of ["title", "hook", "descriptionMd", "benefits", "price", "mrp", "categoryId", "imageRights", "seoTitle", "seoDescription", "affiliateUrl", "alt"]) {
    ok(`7.${field} field present`, !!await page.$(`[name="${field}"]`));
  }
  ok("8 gate checklist on page", formHtml.includes("Before it can be published"));
  ok("9 image file input present", !!await page.$('input[type="file"][name="file"]'));

  // ---------- 4. create a DRAFT product end-to-end ----------
  const stamp = Date.now().toString(36);
  await page.fill('[name="title"]', `E2E Test Product ${stamp}`);
  await page.fill('[name="hook"]', "An end-to-end test product created by the verification suite.");
  await page.fill('[name="descriptionMd"]',
    "This is a verification product. It exists only to prove that the owner can add new products by hand from the admin panel. The description needs some length for the form to accept it, and this sentence is here to provide exactly that. Nothing here is published to the public site; the product stays a draft and is archived right after the check completes. The whole flow — form, validation, slug generation, redirect to the full editor — is what this test verifies end to end.");
  await page.fill('[name="benefits"]', "Verifies the create form\nVerifies the redirect\nVerifies the editor");
  await page.fill('[name="price"]', "499");
  await page.fill('[name="mrp"]', "999");
  await page.selectOption('[name="imageRights"]', "OWN");
  await page.fill('[name="seoTitle"]', "E2E test product");
  await page.fill('[name="seoDescription"]', "A draft verification product that never goes live and is archived immediately after the test run completes.");
  // IMPORTANT: scope the click to THIS form — the admin layout header has a
  // "Sign out" submit button that a bare button[type=submit] would hit first!
  const createForm = page.locator("form", { has: page.locator('[name="descriptionMd"]') }).first();
  await createForm.locator('button[type="submit"]').click();
  // wait until we land on the editor (id url) or an inline error appears
  await page
    .waitForURL(/\/admin\/products\/[a-z0-9]{10,}/, { timeout: 30_000 })
    .catch(() => {});
  const editorPath = new URL(page.url()).pathname;
  const createAlert = await page.$('[role="alert"]');
  if (createAlert) {
    console.log("   create-form error text:", ((await createAlert.textContent()) || "").trim().slice(0, 180));
  }
  ok("10 create → redirected to editor", /^\/admin\/products\/[a-z0-9]{10,}$/.test(editorPath));
  const editorHtml = await page.content();
  ok("11 editor shows the created draft", editorHtml.includes("E2E Test Product"));
  ok("12 publish-readiness panel present", editorHtml.includes("Publish readiness") || editorHtml.includes("Ready to publish"));

  // ---------- 5. cleanup: archive the draft ----------
  const editUrl = page.url();
  const pid = editUrl.split("/admin/products/")[1]?.split("?")[0].replace(/\/$/, "");
  if (pid) {
    await page.selectOption('[name="status"]', "ARCHIVED");
    await page.click('button:has-text("Save product")');
    await page.waitForTimeout(2500);
    await page.goto(`${BASE}/admin/products?status=ARCHIVED`, { waitUntil: "networkidle" });
    const arch = await page.content();
    ok("13 draft archived (cleanup done)", arch.includes("E2E Test Product"));
  } else {
    ok("13 draft archived (cleanup done)", false);
  }

  // ---------- 6. public site untouched ----------
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  const home = await page.content();
  ok("14 public home never shows the draft", !home.includes("E2E Test Product"));

  await browser.close();
  const fails = results.filter(([, c]) => !c);
  console.log(`\n${results.length - fails.length}/${results.length} passed`);
  process.exit(fails.length ? 1 : 0);
})().catch((e) => {
  console.error("E2E crashed:", e.message);
  process.exit(2);
});
