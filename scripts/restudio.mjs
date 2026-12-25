// restudio.mjs — regenerate all product tiles with the v2 "porcelain"
// studio treatment. Keeps the SAME file paths, so the DB stays valid.
// v2: warm porcelain-white bg (no mint), tighter product framing,
// softer emerald contact shadow, cleaner print frames.
// Downloads are cached under cache/restudio/ so re-runs are offline.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";

const ROOT = "/home/z/my-project/trendn";
const RAW = path.join(ROOT, "data/deodap-raw.jsonl");
const CATALOG = path.join(ROOT, "data/deodap-catalog.json");
const MEDIA = path.join(ROOT, "public/media/products");
const CACHE = path.join(ROOT, "cache/restudio");
const TILE_W = 1000, TILE_H = 1250;
const UA = "Mozilla/5.0 (X11; Linux x86_64) Firefox/128.0";
const INFOGRAPHIC = /feature|benefit|how.?to|_use|use_|-use|size|dimension|nsions|chart|placement|cement|comparison|warranty|packaging|box_|banner|gift/i;

fs.mkdirSync(CACHE, { recursive: true });

// ---------- fetch with cache ----------
async function fetchCached(url, tag) {
  const key = crypto.createHash("sha1").update(url).digest("hex") + "_" + (tag ?? "") + ".bin";
  const file = path.join(CACHE, key);
  if (fs.existsSync(file) && fs.statSync(file).size > 1000) return fs.readFileSync(file);
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error("HTTP " + res.status + " " + url);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(file, buf);
  return buf;
}

// ---------- classification (same logic as build-catalog) ----------
async function classifyImage(u) {
  const url = u.startsWith("//") ? "https:" + u : u;
  try {
    const buf = await fetchCached(url + (url.includes("?") ? "&" : "?") + "width=300", "p300");
    const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const w = info.width, h = info.height;
    const pts = [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3],
      [Math.floor(w / 2), 2], [Math.floor(w / 2), h - 3], [2, Math.floor(h / 2)], [w - 3, Math.floor(h / 2)]];
    const isWhitePx = (x, y) => {
      const o = (y * w + x) * 4;
      const r = data[o], g = data[o + 1], b = data[o + 2];
      return Math.min(r, g, b) >= 224 && Math.max(r, g, b) - Math.min(r, g, b) <= 24;
    };
    const whitePts = pts.filter(([x, y]) => isWhitePx(x, y)).length;
    const { data: g } = await sharp(buf).greyscale().resize(64, 64, { fit: "fill" }).raw().toBuffer({ resolveWithObject: true });
    let strong = 0;
    for (let y = 0; y < 63; y++) {
      for (let x = 0; x < 63; x++) {
        const i = y * 64 + x;
        const mag = Math.abs(g[i + 1] - g[i]) + Math.abs(g[i + 64] - g[i]);
        if (mag > 50) strong++;
      }
    }
    const texty = strong / (64 * 64) > 0.14;
    const name = decodeURIComponent(new URL(url).pathname.split("/").pop() ?? "");
    return { url, name, whitePts, texty };
  } catch {
    return null;
  }
}

async function pickImages(p) {
  const previews = [];
  for (const u of (p.images ?? []).slice(0, 8)) {
    const c = await classifyImage(u);
    if (c) previews.push(c);
  }
  const nonInfo = previews.filter((c) => !INFOGRAPHIC.test(c.name) && !c.texty);
  const bgNamed = nonInfo.filter((c) => /background/i.test(c.name) && c.whitePts >= 5);
  const whiteRest = nonInfo.filter((c) => c.whitePts >= 6 && !/background/i.test(c.name) && !/hero/i.test(c.name));
  const chosen = [...bgNamed, ...whiteRest].slice(0, 3);
  if (chosen.length < 3) {
    const others = nonInfo.filter((c) => !chosen.includes(c));
    for (const o of others) {
      if (chosen.length >= 3) break;
      chosen.push(o);
    }
  }
  if (chosen.length === 0) {
    const hero = previews.find((c) => /hero/i.test(c.name) && !c.texty) ?? previews.find((c) => !c.texty) ?? previews[0];
    if (hero) chosen.push(hero);
  }
  return chosen;
}

// ---------- white cutout (same as build-catalog) ----------
function floodRemoveWhite(data, w, h) {
  const total = w * h;
  const visited = new Uint8Array(total);
  const stack = new Int32Array(total + w + h + 8);
  let sp = 0;
  const push = (i) => { stack[sp++] = i; };
  for (let x = 0; x < w; x++) { push(x); push(total - w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  let removed = 0;
  const isWhite = (i) => {
    const o = i * 4;
    if (data[o + 3] === 0) return true;
    const r = data[o], g = data[o + 1], b = data[o + 2];
    const mn = Math.min(r, g, b), mx = Math.max(r, g, b);
    return mn >= 224 && mx - mn <= 24;
  };
  while (sp > 0) {
    const i = stack[--sp];
    if (i < 0 || i >= total || visited[i]) continue;
    visited[i] = 1;
    if (!isWhite(i)) continue;
    data[i * 4 + 3] = 0;
    removed++;
    const x = i % w, y = (i / w) | 0;
    if (x > 0) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (y > 0) push(i - w);
    if (y < h) push(i + w);
  }
  return removed / total;
}

function bboxOfAlpha(data, w, h) {
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 12) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  return { left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

// ---------- STUDIO v2: porcelain + contact shadow ----------
/** blurred product silhouette as an emerald contact shadow (grounds
 *  white-on-white products, premium catalog look) */
async function contactShadow(pngBuf) {
  const { data: aData, info } = await sharp(pngBuf)
    .ensureAlpha()
    .extractChannel(3)
    .blur(9)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const rgba = Buffer.alloc(aData.length * 4);
  for (let i = 0; i < aData.length; i++) {
    rgba[i * 4] = 6;     // #064E3B emerald
    rgba[i * 4 + 1] = 78;
    rgba[i * 4 + 2] = 59;
    rgba[i * 4 + 3] = Math.round(aData[i] * 0.3);
  }
  return { data: rgba, width: info.width, height: info.height };
}

async function studioImageV2(inputBuf) {
  const { data, info } = await sharp(inputBuf)
    .resize({ width: 1000, height: 1000, fit: "inside", withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const ratio = floodRemoveWhite(data, info.width, info.height);
  let productBuf, mode;
  if (ratio >= 0.12) {
    const box = bboxOfAlpha(data, info.width, info.height) ?? { left: 0, top: 0, width: info.width, height: info.height };
    const pad = 6;
    const left = Math.max(0, box.left - pad), top = Math.max(0, box.top - pad);
    const width = Math.min(info.width - left, box.width + pad * 2), height = Math.min(info.height - top, box.height + pad * 2);
    productBuf = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
      .extract({ left, top, width, height })
      .png()
      .toBuffer();
    mode = "cutout";
  } else {
    productBuf = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
    mode = "frame";
  }

  // v2: much tighter framing — the product owns the tile
  const maxW = TILE_W - 110, maxH = TILE_H - 150;
  const scaled = await sharp(productBuf)
    .resize({ width: maxW, height: maxH, fit: "inside", withoutEnlargement: false })
    .png()
    .toBuffer({ resolveWithObject: true });
  const pw = scaled.info.width, ph = scaled.info.height;
  const px = Math.round((TILE_W - pw) / 2);
  const py = Math.max(44, Math.round((TILE_H - ph) / 2) - 24);

  const shadow = mode === "cutout" ? await contactShadow(scaled.data) : null;
  const svg = Buffer.from(`
  <svg width="${TILE_W}" height="${TILE_H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#F1F3E8"/>
        <stop offset="1" stop-color="#D8DDC6"/>
      </linearGradient>
      <radialGradient id="sweep" cx="0.5" cy="0.42" r="0.75">
        <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.26"/>
        <stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
      </radialGradient>
      <filter id="drop" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="12" stdDeviation="14" flood-color="#064E3B" flood-opacity="0.14"/>
      </filter>
    </defs>
    <rect width="${TILE_W}" height="${TILE_H}" fill="url(#g)"/>
    <rect width="${TILE_W}" height="${TILE_H}" fill="url(#sweep)"/>
    ${mode === "frame" ? `<rect x="${px - 10}" y="${py - 10}" width="${pw + 20}" height="${ph + 20}" fill="#FFFFFF" stroke="#E1E4D6" stroke-width="2" filter="url(#drop)"/>` : ""}
  </svg>`);

  const layers = [];
  if (shadow) {
    layers.push({ input: shadow.data, raw: { width: shadow.width, height: shadow.height, channels: 4 }, top: py + 14, left: px + 6 });
  }
  layers.push({ input: scaled.data, top: py, left: px });
  const tile = await sharp(svg)
    .composite(layers)
    .webp({ quality: 84 })
    .toBuffer();
  return { buf: tile, mode };
}

// ---------- main ----------
async function main() {
  const lines = fs.readFileSync(RAW, "utf8").trim().split("\n");
  const rawMap = new Map();
  for (const l of lines) {
    const p = JSON.parse(JSON.parse(l));
    rawMap.set(p.handle, p);
  }
  const catalog = JSON.parse(fs.readFileSync(CATALOG, "utf8"));

  let done = 0, kept = 0, failed = 0;
  for (const c of catalog) {
    const raw = rawMap.get(c.supplierHandle);
    if (!raw) { console.log("NO RAW", c.slug); continue; }
    const chosen = await pickImages(raw);
    const dir = path.join(MEDIA, c.slug);
    for (let i = 0; i < c.images.length; i++) {
      const n = i + 1;
      const file = path.join(dir, `${n}.webp`);
      if (i >= chosen.length) { kept++; console.log("KEEP OLD (no source)", c.slug, n); continue; }
      try {
        const buf = await fetchCached(chosen[i].url + (chosen[i].url.includes("?") ? "&" : "?") + "width=1100", "w1100");
        const { buf: tile } = await studioImageV2(buf);
        fs.writeFileSync(file, tile);
        done++;
      } catch (e) {
        failed++;
        console.log("FAIL", c.slug, n, e.message);
      }
    }
  }
  console.log(`\nregenerated: ${done}, kept old: ${kept}, failed: ${failed}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
