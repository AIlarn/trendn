// fix-benefits.cjs — restore full (un-truncated) benefit strings from the
// raw supplier data. The build pipeline had sliced them to 42 chars with "…".
const Database = require("better-sqlite3");
const fs = require("node:fs");

const db = new Database("/home/z/my-project/trendn/prisma/dev.db");

const htmlToText = (html) =>
  String(html)
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/(p|div|li)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/&quot;|&ldquo;|&rdquo;/g, '"')
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–")
    .replace(/[ \t]+/g, " ")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .join("\n");

const extractFeatures = (descHtml) => {
  const lis = [...String(descHtml).matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => htmlToText(m[1]))
    .map((s) => s.replace(/^[-–•]\s*/, "").trim())
    .filter((s) => s.length > 4 && s.length < 140);
  const seen = new Set();
  return lis.filter((s) => (seen.has(s) ? false : (seen.add(s), true))).slice(0, 5);
};

const lines = fs.readFileSync("/home/z/my-project/trendn/data/deodap-raw.jsonl", "utf8").trim().split("\n");
const rawMap = new Map();
for (const l of lines) {
  const p = JSON.parse(JSON.parse(l));
  rawMap.set(p.handle, p);
}

const products = db.prepare("SELECT id, slug, supplierSku, benefits FROM Product WHERE status='PUBLISHED'").all();
// catalog JSON maps slug -> supplierHandle
const catalog = JSON.parse(fs.readFileSync("/home/z/my-project/trendn/data/deodap-catalog.json", "utf8"));
const slugToHandle = new Map(catalog.map((c) => [c.slug, c.supplierHandle]));

let fixed = 0;
const stmt = db.prepare("UPDATE Product SET benefits = ? WHERE id = ?");
const stmtImg = null;
for (const p of products) {
  const handle = slugToHandle.get(p.slug);
  const raw = handle ? rawMap.get(handle) : null;
  if (!raw) { console.log("no raw", p.slug); continue; }
  const features = extractFeatures(raw.description);
  if (!features.length) continue;
  const full = features.slice(0, 3);
  const current = JSON.parse(p.benefits || "[]");
  const changed = JSON.stringify(full) !== JSON.stringify(current);
  if (changed) {
    stmt.run(JSON.stringify(full), p.id);
    fixed++;
  }
}
console.log(`benefits restored: ${fixed} of ${products.length}`);

// also fix the catalog JSON so future re-imports stay full
for (const c of catalog) {
  const raw = rawMap.get(c.supplierHandle);
  if (!raw) continue;
  const features = extractFeatures(raw.description);
  if (features.length) c.benefits = features.slice(0, 3);
}
fs.writeFileSync("/home/z/my-project/trendn/data/deodap-catalog.json", JSON.stringify(catalog, null, 1));
console.log("catalog.json updated");
