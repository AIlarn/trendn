// Quick DB state inspector
const Database = require("better-sqlite3");
const db = new Database("/home/z/my-project/trendn/prisma/dev.db", { readonly: true });

const q = (sql) => db.prepare(sql).all();

console.log("products total:", q("SELECT COUNT(*) as c FROM Product")[0].c);
console.log("published:", q("SELECT COUNT(*) as c FROM Product WHERE status = 'PUBLISHED'")[0].c);
console.log("images:", q("SELECT COUNT(*) as c FROM ProductImage")[0].c);
console.log("outbound links:", q("SELECT COUNT(*) as c FROM OutboundLink")[0].c);
console.log("clicks:", q("SELECT COUNT(*) as c FROM ClickEvent")[0].c);

console.log("\npublished per category:");
for (const r of q(`SELECT c.slug, COUNT(p.id) as n FROM Category c
  LEFT JOIN Product p ON p.categoryId = c.id AND p.status = 'PUBLISHED'
  GROUP BY c.slug ORDER BY c.slug`)) {
  console.log(`  ${r.slug}: ${r.n}`);
}

console.log("\nstatus counts:");
for (const r of q("SELECT status, COUNT(*) as n FROM Product GROUP BY status")) {
  console.log(`  ${r.status}: ${r.n}`);
}

console.log("\nadmins:");
for (const a of q("SELECT id, email, role, disabled, lastLoginAt, lockedUntil, totpSecretEnc IS NOT NULL as hasTotp FROM AdminUser")) {
  console.log(" ", JSON.stringify(a));
}

console.log("\ntop 8 published by trendScore:");
for (const p of q("SELECT slug, title, priceMinor, isDemo, imageRights, trendScore, stock FROM Product WHERE status = 'PUBLISHED' ORDER BY trendScore DESC LIMIT 8")) {
  console.log(`  ${p.trendScore.toFixed(1)} | ₹${(p.priceMinor / 100).toFixed(0)} | ${p.slug} | demo=${p.isDemo} rights=${p.imageRights} stock=${p.stock}`);
}

console.log("\nimage rights distribution (published):");
for (const r of q("SELECT imageRights, COUNT(*) as n FROM Product WHERE status='PUBLISHED' GROUP BY imageRights")) {
  console.log(`  ${r.imageRights}: ${r.n}`);
}

console.log("\noutbound sample:");
for (const r of q("SELECT url FROM OutboundLink LIMIT 3")) console.log("  " + r.url);

console.log("\nimages without product:");
console.log(q("SELECT COUNT(*) as c FROM ProductImage pi LEFT JOIN Product p ON pi.productId = p.id WHERE p.id IS NULL")[0].c);

console.log("\nproducts missing images (published):");
for (const r of q(`SELECT p.slug, COUNT(pi.id) as n FROM Product p
  LEFT JOIN ProductImage pi ON pi.productId = p.id
  WHERE p.status='PUBLISHED' GROUP BY p.id HAVING n = 0 LIMIT 10`)) {
  console.log("  " + r.slug);
}

console.log("\nproducts missing outbound link (published):");
for (const r of q(`SELECT slug FROM Product p LEFT JOIN OutboundLink o ON o.productId = p.id WHERE p.status='PUBLISHED' AND o.productId IS NULL`)) {
  console.log("  " + r.slug);
}
