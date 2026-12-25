// Product image generator - SYNTHETIC DEMO IMAGES.
// The blueprint fetches supplier images through the SSRF-hardened pipeline
// (ch. 7.4) in production. For this sandbox demo we generate original
// branded card images locally with sharp: deterministic per product,
// 800x800 WebP, three variants per product (gallery needs >= 3 for the
// quality gates). Reads slugs from the database so seed and images stay in
// sync.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const Database = require("better-sqlite3");
const sharp = require("sharp");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const DB = "prisma/dev.db";
const OUT = "public/media/products";

const PALETTES = [
  { bg1: "#E8F6F0", bg2: "#FFFFFF", accent: "#10B981", deep: "#064E3B" },
  { bg1: "#FFF1E0", bg2: "#FFFFFF", accent: "#F28500", deep: "#064E3B" },
  { bg1: "#EAF2FF", bg2: "#FFFFFF", accent: "#0B6B4F", deep: "#064E3B" },
  { bg1: "#F2EFFF", bg2: "#FFFFFF", accent: "#0B6B4F", deep: "#064E3B" },
  { bg1: "#FFF8E7", bg2: "#FFFFFF", accent: "#D97200", deep: "#064E3B" },
];

const h = (s) => parseInt(crypto.createHash("sha256").update(s).digest("hex").slice(0, 8), 16);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function wrap(text, maxChars, maxLines) {
  const words = text.split(" ");
  const lines = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > maxChars) {
      lines.push(cur.trim());
      cur = w;
      if (lines.length === maxLines) break;
    } else cur = (cur + " " + w).trim();
  }
  if (lines.length < maxLines && cur) lines.push(cur.trim());
  if (lines.length === maxLines) {
    let last = lines[maxLines - 1].split(" ");
    if (last.length > 1) lines[maxLines - 1] = last.slice(0, -1).join(" ") + " ...";
  }
  return lines;
}

function svgFor(title, category, variant) {
  const pal = PALETTES[h(title) % PALETTES.length];
  const lines = wrap(title.toUpperCase(), 18, 3);
  const initials = title
    .split(" ")
    .filter((w) => /^[A-Za-z0-9]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
  const common = `
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${pal.bg1}"/><stop offset="1" stop-color="${pal.bg2}"/>
      </linearGradient>
    </defs>
    <rect width="800" height="800" fill="url(#bg)"/>`;

  if (variant === 1) {
    // Hero: big initials medallion + diagonal accent + title band
    const t = `
    ${common}
    <polygon points="0,720 800,660 800,800 0,800" fill="${pal.deep}" opacity="0.06"/>
    <polygon points="0,800 800,740 800,800" fill="${pal.deep}"/>
    <circle cx="400" cy="300" r="170" fill="none" stroke="${pal.accent}" stroke-width="6"/>
    <circle cx="400" cy="300" r="150" fill="${pal.bg1}"/>
    <text x="400" y="352" font-family="DejaVu Sans" font-size="110" font-weight="bold" fill="${pal.deep}" text-anchor="middle">${esc(initials)}</text>
    <rect x="80" y="510" width="640" height="8" rx="4" fill="${pal.accent}"/>
    ${lines
      .map((l, i) => `<text x="80" y="${575 + i * 52}" font-family="DejaVu Sans" font-size="44" font-weight="bold" fill="${pal.deep}">${esc(l)}</text>`)
      .join("")}
    <text x="80" y="742" font-family="DejaVu Sans" font-size="26" fill="#FFFFFF" opacity="0.85">${esc(category.toUpperCase())} &#183; TRENDN.IN DEMO</text>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800">${t}</svg>`;
  }
  if (variant === 2) {
    // Grid pattern
    let cells = "";
    for (let x = 0; x < 5; x++)
      for (let y = 0; y < 5; y++)
        cells += `<rect x="${80 + x * 128}" y="${80 + y * 128}" width="112" height="112" rx="20" fill="${pal.accent}" opacity="${0.05 + ((x + y) % 3) * 0.05}"/>`;
    const t = `
    ${common}
    ${cells}
    <rect x="80" y="560" width="640" height="160" rx="24" fill="${pal.deep}"/>
    ${lines
      .map((l, i) => `<text x="110" y="${618 + i * 44}" font-family="DejaVu Sans" font-size="36" font-weight="bold" fill="#FFFFFF">${esc(l)}</text>`)
      .join("")}
    <text x="110" y="715" font-family="DejaVu Sans" font-size="22" fill="${pal.bg1}" opacity="0.8">${esc(category.toUpperCase())} &#183; TRENDN.IN DEMO</text>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800">${t}</svg>`;
  }
  // Variant 3: circles motif
  let circles = "";
  for (let i = 0; i < 7; i++) {
    const cx = 90 + ((h(title + i) % 620) | 0);
    const cy = 90 + ((h(title + "y" + i) % 420) | 0);
    circles += `<circle cx="${cx}" cy="${cy}" r="${18 + (h(title + i) % 46)}" fill="${pal.accent}" opacity="0.08"/>`;
  }
  const t = `
    ${common}
    ${circles}
    <circle cx="400" cy="330" r="180" fill="${pal.deep}" opacity="0.92"/>
    <text x="400" y="375" font-family="DejaVu Sans" font-size="110" font-weight="bold" fill="#FFFFFF" text-anchor="middle">${esc(initials)}</text>
    <rect x="0" y="590" width="800" height="8" fill="${pal.accent}"/>
    ${lines
      .map((l, i) => `<text x="60" y="${655 + i * 48}" font-family="DejaVu Sans" font-size="40" font-weight="bold" fill="${pal.deep}">${esc(l)}</text>`)
      .join("")}
    <text x="60" y="780" font-family="DejaVu Sans" font-size="24" fill="${pal.deep}" opacity="0.6">${esc(category.toUpperCase())} &#183; TRENDN.IN DEMO</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800">${t}</svg>`;
}

async function main() {
  const db = new Database(DB, { readonly: true });
  const rows = db
    .prepare(
      `SELECT p.slug, p.title, c.name AS category FROM "Product" p JOIN "Category" c ON c.id = p."categoryId"`,
    )
    .all();
  let count = 0;
  for (const r of rows) {
    const dir = path.join(OUT, r.slug);
    fs.mkdirSync(dir, { recursive: true });
    for (let v = 1; v <= 3; v++) {
      const svg = Buffer.from(svgFor(r.title, r.category, v));
      await sharp(svg, { density: 96 })
        .webp({ quality: 82 })
        .toFile(path.join(dir, `${v}.webp`));
      count++;
    }
  }
  console.log(`generated ${count} images for ${rows.length} products under ${OUT}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
