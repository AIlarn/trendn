// build-catalog.mjs — DeoDap scrape → studio-treated images + catalog JSON.
// Image pipeline: supplier packshot → flood-fill white removal → cut-out on
// mint studio tile with soft emerald floor shadow → WebP via sharp.
// Run from trendn/: node scripts/build-catalog.mjs
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const RAW = "data/deodap-raw.jsonl";
const MEDIA = "public/media/products";
const OUT = "data/deodap-catalog.json";

// ---------- categories ----------
export const CATS = [
  { slug: "bathroom", name: "Bathroom & Fixtures", sortOrder: 1 },
  { slug: "kitchen", name: "Kitchen", sortOrder: 2 },
  { slug: "home", name: "Home & Storage", sortOrder: 3 },
  { slug: "hotel", name: "Hotel & Guest Supplies", sortOrder: 4 },
  { slug: "appliances", name: "Appliances", sortOrder: 5 },
  { slug: "beauty", name: "Beauty & Wellness", sortOrder: 6 },
];

const CAT_MAP = {
  "customize-wall-mounted-stainless-steel-soap-dispenser-1-pc-200-ml": "bathroom",
  "glass-hand-and-dish-soap-pump-dispensers-with-tray-2-pc-set": "kitchen",
  "wall-mounted-stainless-steel-soap-dispenser-1-pc-200-ml": "bathroom",
  "portable-folding-washing-machine-mini-collapsible-washer-with-spin-basket-1-pc": "appliances",
  "disposable-hotel-slippers-for-guests-1-pair": "hotel",
  "retro-usb-c-telephone-handset-with-speaker-microphone-and-coiled-cord-1-pc": "home",
  "long-handle-rechargeable-body-massage-gun-with-4-heads-1-set": "beauty",
  "small-2-in-1-round-magic-mirror-with-usb-light-and-photo-frame-1-pc": "home",
  "cartoon-cat-bench-led-night-light-with-decorative-figure-usb-cable-1-pc": "home",
  "wall-mounted-towel-rod-with-round-mounting-plates-and-allen-key-1-pc": "bathroom",
  "5-in-1-electric-cleaning-brush-rechargeable-spin-scrubber-for-bathroom-1-set": "appliances",
  "liquid-soap-dispenser-bottle-with-press-pump-refillable-hand-wash-bottle-1-pc": "kitchen",
  "wall-mounted-foldable-towel-rod-with-hooks-space-saving-bathroom-organizer": "bathroom",
  "wall-mounted-square-towel-rod-with-square-mounting-plates-and-allen-key-1-pc": "bathroom",
  "wall-mounted-towel-shelf-with-rail-1-pc-24-inch": "bathroom",
  "wall-mounted-flat-towel-rod-with-rectangular-mounting-plates-and-allen-key-1-pc": "bathroom",
  "wall-mounted-toothbrush-and-tumbler-holder-1-set": "bathroom",
  "wall-mounted-soap-dish-and-tumbler-holder-1-set": "bathroom",
  "wall-mounted-toilet-paper-roll-holder-with-top-shelf-and-open-side-arm-1-pc": "bathroom",
  "5-in-1-stainless-steel-trouser-hanger-rack-with-sliding-rods-and-twin-hooks-1-pc": "home",
  "padded-bathroom-floor-mat-with-textured-top-and-mesh-back-1-pc-70x40-cm": "bathroom",
  "oval-bathroom-mat-for-floor-waterproof-quick-dry-soft-rubber-mat-printed-bathroom-design-modern-floor-mat-for-bathroom-bathtub-toilet-blue": "bathroom",
  "wall-mounted-liquid-soap-dispenser-1-pc": "bathroom",
  "wall-mount-liquid-soap-and-hand-wash-dispenser-500-ml-1-pc": "bathroom",
  "wall-mounted-soap-holder-with-drain-tray-1-pc": "bathroom",
  "frenzy-liquid-handwash-dispenser-bottle-1-pc": "bathroom",
  "penguin-liquid-soap-dispenser-pump-bottle-1-pc": "kitchen",
  "polycarbonate-spice-dispenser-durable-set-home-hotel": "kitchen",
  "hotel-guest-toiletry-combo-kit": "hotel",
  "black-clothes-hangers-with-swivel-hook-for-shirts-and-blazers-2-pc": "home",
  "premium-padded-floral-clothes-hanger-1-pc": "home",
  "premium-wooden-cloth-hanger-garment-coat-hanger-with-bar-for-wardrobe-1-pc": "home",
  "silicone-electric-kettle-water": "kitchen",
  "3670-plastic-pedal-dustbin-desk-dustbin": "kitchen",
  "apex-push-n-pedal-plastic-dustbin-1-pc": "kitchen",
  "stylish-plastic-kitchen-dustbin-1-pc": "kitchen",
  "premium-stainless-steel-pedal-dustbin-with-close-lid-1-pc-3-ltr": "kitchen",
  "plastic-bathroom-accessories-set-6-pcs-bath-set-bathroom-bucket-with-dustbin-mug-stool-soap-case-tub-moq-4-pc-mix-color": "bathroom",
  "orbit-high-performance-1200w-steam-iron-1-pc": "appliances",
  "listup-2": "home",
  "heat-resistant-ashtray-1-pc": "home",
  "metal-floor-standing-coat-rack-clothes-hanger-stand-with-multi-hooks-1-pc": "home",
  "professional-multi-purpose-hair-dryer-salon-hair-dryer-2-speed-settings-for-women-and-men-1800-watts": "beauty",
  "5-in-1-hair-dryer-brush-multifunctional-hot-air-styler-hair-tools": "beauty",
  "hair-dryer-holder-with-suction-wall-mount-bathroom-organizer-for-women-girls-copy": "bathroom",
  "wall-mounted-plastic-bathroom-storage-racks-and-soap-holder-set-3-in-1": "bathroom",
  "elephant-wall-shelf-no-punch-organizer-kitchen": "kitchen",
};

// ---------- helpers ----------
const htmlToText = (html) =>
  html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|li|h\d|div)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "- ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/&ndash;/g, "–")
    .replace(/&mdash;/g, "—")
    .replace(/&deg;/g, "°")
    .replace(/&times;/g, "×")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n\n")
    .trim();

const extractFeatures = (descHtml) => {
  const lis = [...descHtml.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => htmlToText(m[1]))
    .map((s) => s.replace(/^[-–•]\s*/, "").trim())
    .filter((s) => s.length > 4 && s.length < 140);
  const seen = new Set();
  return lis.filter((s) => (seen.has(s) ? false : (seen.add(s), true))).slice(0, 5);
};

const sentences = (text) => text.split(/(?<=[.!?])\s+/).filter((s) => s.length > 20);

const slugify = (s) =>
  s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 68).replace(/-+$/g, "");

const priceInr = (paise) => {
  const n = paise / 100;
  return "Rs. " + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n);
};

// ---------- editorial templates ----------
const EDITORIAL = {
  bathroom: {
    hook: (p) => `A hard look at this ${p.short.toLowerCase()} — the real price, who it suits and what to check before the drill comes out.`,
    take: (p) => `This is a ${p.catName.toLowerCase()} pick priced at ${priceInr(p.priceMinor)} (listed MRP ${priceInr(p.mrpMinor)}). It solves the classic Indian bathroom problem — wet counters, towels on doors, soap slipping everywhere — with a wall-mounted or counter design that keeps essentials in one place. The build is ${p.material.toLowerCase()} and the finish you see in the photos is the finish you get.`,
    check: [
      "Measure your wall space first — the size in the title is the size of the item, mounting plates included.",
      "Unless the listing says no-drill, wall-mounted pieces need drilling; check whether screws and an Allen key are in the box.",
      "Stainless steel comes in satin and mirror finishes — zoom the gallery photos to see the exact one.",
    ],
    whoFor: ["You want daily essentials off the counter and onto the wall", "You are setting up a compact bathroom where floor space is precious", "You want one matching finish across all fixtures"],
    whoSkip: ["You rent and cannot drill into tiles", "You want a heavy designer piece — this is honestly a budget-fixture price band"],
    pros: ["Frees up counter space immediately", "Standard sizes that fit most Indian bathrooms", "One-time install, no maintenance"],
    cons: ["Wall mounting means drilling unless stated otherwise", "Budget price band means lighter gauge metal than premium brands"],
    faq: [
      ["Will it fit my bathroom?", "Check the dimensions in the title and the full spec list above, then measure your wall. Most pieces are sized for standard Indian bathrooms, but corner layouts differ."],
    ],
  },
  kitchen: {
    hook: (p) => `A straight review of the ${p.short.toLowerCase()} — honest price, honest pros and cons, and the things the listing does not tell you.`,
    take: (p) => `At ${priceInr(p.priceMinor)} (MRP ${priceInr(p.mrpMinor)}), this sits in the value end of ${p.catName.toLowerCase()}. It does the daily job without premium-brand pricing. What you are buying is function: ${p.features.slice(0, 2).map((f) => f.toLowerCase()).join(", ")} — nothing exotic, but nothing pretending to be either.`,
    check: [
      "Capacity and dimensions are in the title — measure your counter or shelf before ordering.",
      "Plastic items: check whether the listing says food-grade before using with dry storage.",
      "For anything with a lid or pump, the seal quality at this price is basic — expect to replace sooner than a premium brand.",
    ],
    whoFor: ["You want an everyday workhorse, not a showpiece", "You are kitting out a first kitchen or a rental flat", "Budget matters more than brand names"],
    whoSkip: ["You want heavy-gauge steel or glass that lasts a decade", "You need certified food-grade storage — confirm on the seller page first"],
    pros: ["Priced for everyday replacement without guilt", "Simple designs with fewer parts to break", "Easy to clean, no fussy finishes"],
    cons: ["Budget materials — lighter plastic and thinner steel than premium brands", "Lids and pumps are the first parts to wear at this price"],
    faq: [
      ["Is it food-safe?", "The listing does not carry a food-grade certification. If you plan to use it for dry food storage, confirm with the seller before ordering."],
    ],
  },
  home: {
    hook: (p) => `The ${p.short.toLowerCase()}, honestly reviewed — what it is, what it costs and whether it earns a place in your home.`,
    take: (p) => `This is a ${priceInr(p.priceMinor)} ${p.catName.toLowerCase()} piece (MRP ${priceInr(p.mrpMinor)}). ${p.features[0] ? `The supplier highlights: ${p.features.slice(0, 2).map((f) => f.toLowerCase()).join("; ")}.` : ""} It is the kind of thing that quietly fixes a daily annoyance — storage that was never enough, a bare corner, a desk with no light. Nothing life-changing, but useful for the price.`,
    check: [
      "Sizes are in the title — check them against your actual shelf, door or desk.",
      "For wall shelves, confirm the wall type: no-punch adhesives hold far less weight than drilled mounts.",
      "Photos show the exact colour; monitor differences are possible but minor.",
    ],
    whoFor: ["You want a small upgrade that fixes one specific annoyance", "You like the look and the price both being reasonable", "You are furnishing a hostel, PG or first flat"],
    whoSkip: ["You expect heirloom build quality", "The dimensions do not match your space — measure first"],
    pros: ["Fixes a real, specific daily problem", "Priced low enough to try without much risk", "Neutral designs that blend into most rooms"],
    cons: ["Lighter materials than premium equivalents", "Load capacity on adhesive-mount items is limited"],
    faq: [
      ["How much weight can wall-mounted pieces hold?", "Drilled mounts hold far more than adhesive. If the listing does not state a load rating, treat adhesive pieces as decor-weight only."],
    ],
  },
  hotel: {
    hook: (p) => `A frank look at this ${p.short.toLowerCase()} — real price, real use cases and what to verify before ordering in bulk.`,
    take: (p) => `At ${priceInr(p.priceMinor)} per unit (MRP ${priceInr(p.mrpMinor)}), this is a guest-supply purchase, not a lifestyle one. It makes sense in specific situations — guest rooms, a paying-guest setup, a rental flat, travel kits — where hygiene and cost matter more than longevity. The supplier prices these for volume, so per-piece cost stays low.`,
    check: [
      "Check the pack count carefully — these listings are often per piece, not per set.",
      "For guest houses, confirm the supplier's bulk terms before ordering large quantities.",
      "Disposable items are single-use by design; do not expect multiple washes.",
    ],
    whoFor: ["You run guest rooms, a homestay or a small rental", "You are stocking a travel or emergency kit", "You host guests often and want spares ready"],
    whoSkip: ["You want a durable daily-use product", "You are buying for a household of one or two"],
    pros: ["Very low per-unit cost", "Hygienic single-use or fresh-per-guest design", "Practical for hosts and travel kits"],
    cons: ["Not built to last — that is the point, but know it", "Bulk shipping needs checking with the seller"],
    faq: [
      ["Can I order in bulk for my guest house?", "The supplier sells wholesale from 1 piece on most items. For large orders, confirm stock and delivery timelines on the seller page before committing."],
    ],
  },
  appliances: {
    hook: (p) => `The ${p.short.toLowerCase()} reviewed honestly — power claims, real price and who should actually buy it.`,
    take: (p) => `Small appliances are where spec-sheet optimism meets kitchen reality. This one costs ${priceInr(p.priceMinor)} (MRP ${priceInr(p.mrpMinor)}) and ${p.features[0] ? `the listing highlights ${p.features.slice(0, 2).map((f) => f.toLowerCase()).join("; ")}` : "covers the basic function"}. At this price, expect the honest trade-off: it does the job for light, regular use — it is not a daily-heavy-duty machine.`,
    check: [
      "Check the plug type and voltage — most listings are 220-240V Indian standard.",
      "Warranty details are set by the seller; verify on the product page before ordering.",
      "For washers and irons, water quality affects lifespan — descale regularly if your water is hard.",
    ],
    whoFor: ["Hostel, PG or single-person households with light loads", "You want a low-cost backup appliance", "Space is tighter than your budget"],
    whoSkip: ["You need daily heavy-duty performance", "You want a long manufacturer warranty — confirm before buying"],
    pros: ["Very low entry price for the function", "Compact and light — easy to store and move", "Low stakes to try: if it fits your use, it pays for itself fast"],
    cons: ["Light-duty motor and build at this price", "Warranty support depends on the seller, not a brand network"],
    faq: [
      ["What is the warranty?", "Warranty terms are set by the seller and may differ per product. Check the warranty section on the product page at the partner site before ordering."],
    ],
  },
  beauty: {
    hook: (p) => `An honest look at the ${p.short.toLowerCase()} — real price, honest limitations, and who it actually suits.`,
    take: (p) => `Personal-care gadgets live and die on motor quality and heat control. This one is ${priceInr(p.priceMinor)} (MRP ${priceInr(p.mrpMinor)}) — firmly in the value band. ${p.features[0] ? `The listing highlights ${p.features.slice(0, 2).map((f) => f.toLowerCase()).join("; ")}.` : ""} For occasional home use it does the job; for salon-grade daily use, look higher up the price ladder.`,
    check: [
      "Heat and speed settings matter more than wattage numbers — check them in the specs.",
      "For anything with a motor, check the charging spec (USB-C vs adapter) before ordering.",
      "Attachments and heads are listed in the title — count them, not the photos.",
    ],
    whoFor: ["Home use a few times a week", "You are trying a device category before committing to a premium one", "Travel and compact storage matter"],
    whoSkip: ["You need salon-grade performance daily", "You have specific hair or skin conditions — check with a professional first"],
    pros: ["Low-cost way to try a device category", "Compact and usually rechargeable", "Multiple attachments at a single-device price"],
    cons: ["Value-band motors are noisier and shorter-lived", "Heat control is basic compared with premium tools"],
    faq: [
      ["Is it suitable for sensitive skin or hair?", "We cannot verify suitability for specific conditions. If you have sensitivities, check with a professional before using any heated or powered device."],
    ],
  },
};

const COMMON_FAQ = (p) => [
  ["Is the price shown final?", `We show ${priceInr(p.priceMinor)} as on the date above, GST included as per the supplier listing. The seller offers free delivery above Rs. 599 on most items and may change prices any time — the partner page always shows the live price.`],
  ["How does trendn.in earn from this page?", "If you buy through our links, the seller pays us a commission at no extra cost to you. It does not change what we write or how products are ranked. Read the affiliate disclosure for the full policy."],
];

// ---------- image studio ----------
const TILE_W = 1000, TILE_H = 1250;
const UA = "Mozilla/5.0 (X11; Linux x86_64) Firefox/128.0";
const INFOGRAPHIC = /feature|benefit|how.?to|_use|use_|-use|size|dimension|nsions|chart|placement|cement|comparison|warranty|packaging|box_|banner|gift/i;

/** classify one supplier image: white borders? name? small preview buffer */
async function classifyImage(u) {
  const url = u.startsWith("//") ? "https:" + u : u;
  try {
    const res = await fetch(url + (url.includes("?") ? "&" : "?") + "width=300", { headers: { "User-Agent": UA } });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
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
    // text-density: infographics/posters have many strong edges everywhere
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
    return { url, name, whitePts, texty, preview: buf };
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
  // fill remaining gallery slots with lifestyle/hero shots (frame mode)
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
    if (data[o + 3] === 0) return true; // already transparent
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
    if (y < h - 1) push(i + w);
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

async function studioImage(inputBuf) {
  const { data, info } = await sharp(inputBuf)
    .resize({ width: 1000, height: 1000, fit: "inside", withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const ratio = floodRemoveWhite(data, info.width, info.height);
  let productBuf, mode;
  if (ratio >= 0.12) {
    const box = bboxOfAlpha(data, info.width, info.height) ?? { left: 0, top: 0, width: info.width, height: info.height };
    // tiny pad around the cutout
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

  // scale product into the tile with margins
  const maxW = TILE_W - 180, maxH = TILE_H - 220;
  const scaled = await sharp(productBuf)
    .resize({ width: maxW, height: maxH, fit: "inside", withoutEnlargement: false })
    .png()
    .toBuffer({ resolveWithObject: true });
  const pw = scaled.info.width, ph = scaled.info.height;
  const px = Math.round((TILE_W - pw) / 2);
  const py = Math.max(70, Math.round((TILE_H - ph) / 2) - 40);

  // frame mode: same mint studio tile, photo framed like a print (consistent grid)
  const shadowY = py + ph + 26;
  const svg = Buffer.from(`
  <svg width="${TILE_W}" height="${TILE_H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#F2FAF5"/>
        <stop offset="1" stop-color="#DDEFE4"/>
      </linearGradient>
      <filter id="soft" x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="26"/>
      </filter>
      <filter id="drop" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#064E3B" flood-opacity="0.25"/>
      </filter>
    </defs>
    <rect width="${TILE_W}" height="${TILE_H}" fill="url(#g)"/>
    ${mode === "cutout" ? `<ellipse cx="${TILE_W / 2}" cy="${shadowY}" rx="${Math.round(pw * 0.42)}" ry="${Math.max(16, Math.round(ph * 0.05))}" fill="#064E3B" opacity="0.22" filter="url(#soft)"/>` : `<rect x="${px - 14}" y="${py - 14}" width="${pw + 28}" height="${ph + 28}" rx="24" fill="#FFFFFF" stroke="#C9E2D5" stroke-width="2" filter="url(#drop)"/>`}
  </svg>`);

  const tile = await sharp(svg)
    .composite([{ input: scaled.data, top: py, left: px }])
    .webp({ quality: 84 })
    .toBuffer();
  return { buf: tile, mode };
}

// ---------- main ----------
async function main() {
  const lines = fs.readFileSync(RAW, "utf8").trim().split("\n");
  const raw = lines.map((l) => JSON.parse(JSON.parse(l)));
  const seen = new Set();
  const catalog = [];

  for (const p of raw) {
    if (seen.has(p.handle)) continue;
    seen.add(p.handle);
    const cat = CAT_MAP[p.handle];
    if (!cat) { console.log("NO CAT", p.handle); continue; }
    const catInfo = CATS.find((c) => c.slug === cat);

    const cleanTitle = p.title.replace(/\s*[(–-]\s*(1\s*Pc|2\s*Pc\s*Set?|1\s*Set|1\s*Pair|1\s*pc)[^)]*[)]\s*/gi, "").replace(/,\s*$/, "").trim();
    const short = cleanTitle.replace(/,.*$/, "").trim();
    const features = extractFeatures(p.description);
    const descText = htmlToText(p.description);
    const firstSentence = sentences(descText)[0] ?? "";

    const priceMinor = p.price ?? null;
    const mrpMinor = p.compare_at_price || null;
    const disc = mrpMinor && priceMinor ? Math.round((1 - priceMinor / mrpMinor) * 100) : 0;

    const material = /stainless/i.test(p.title) ? "Stainless steel" : /glass|crystal/i.test(p.title) ? "Glass" : /wood(en)?\b/i.test(p.title) ? "Wood" : /silicone/i.test(p.title) ? "Silicone" : /polycarbonate/i.test(p.title) ? "Polycarbonate" : /metal/i.test(p.title) ? "Metal" : "Plastic";

    // specs from title + tags
    const specs = { Material: material };
    const pc = p.title.match(/(\d+)\s*Pc|(\d+)\s*pc\b|(\d+)\s*Pair|(\d+)\s*Set/i);
    if (pc) specs["Pack"] = pc[0];
    const sizes = p.title.match(/(\d+(?:\.\d+)?)\s*(cm|inch|in|mm|ltr|L|ml|mL|W|mAh)\b/gi);
    if (sizes) specs["Size / capacity"] = sizes.join(", ");
    if (/usb|recharge|type-?c/i.test(p.title)) specs["Charging"] = "USB (see listing for type)";
    const watts = p.title.match(/(\d+)\s*W(atts)?\b/i);
    if (watts) specs["Power"] = `${watts[1]} W`;

    const ctx = {
      short, catName: catInfo.name, priceMinor, mrpMinor, features, material,
    };
    const ed = EDITORIAL[cat];
    const hook = ed.hook(ctx);
    const take = ed.take(ctx);

    const descriptionMd = [
      `## Our take`,
      ``,
      take,
      ``,
      `**Supplier-listed features**`,
      ...(features.length ? features.map((f) => `- ${f}`) : [`- ${p.title}`]),
      ``,
      `**What to check before you buy**`,
      ...ed.check.map((c) => `- ${c}`),
      ``,
      `*We have not hands-on tested this product. This page is based on the supplier listing and category experience. Prices, stock and offers are set by the seller and can change at any time.*`,
    ].join("\n");

    // slug: short + hash suffix, max ~100 chars for the /go route
    const hash = crypto.createHash("sha256").update(p.handle).digest("hex").slice(0, 5);
    let slug = slugify(short) || slugify(p.title);
    if (slug.length > 64) slug = slug.slice(0, 64).replace(/-+$/, "");
    slug = `${slug}-${hash}`;

    // ---- images: prefer white-background packshots, skip infographics ----
    const imgs = [];
    const chosenImgs = await pickImages(p);
    const dir = path.join(MEDIA, slug);
    fs.mkdirSync(dir, { recursive: true });
    for (const [i, c] of chosenImgs.entries()) {
      const n = i + 1;
      const file = path.join(dir, `${n}.webp`);
      try {
        const res = await fetch(c.url + (c.url.includes("?") ? "&" : "?") + "width=1100", {
          headers: { "User-Agent": UA },
        });
        if (!res.ok) throw new Error("HTTP " + res.status);
        const inputBuf = Buffer.from(await res.arrayBuffer());
        const { buf, mode } = await studioImage(inputBuf);
        fs.writeFileSync(file, buf);
        imgs.push({ url: `/media/products/${slug}/${n}.webp`, alt: `${cleanTitle} — photo ${n} of ${chosenImgs.length}`, width: TILE_W, height: TILE_H, sortOrder: n, mode });
      } catch (e) {
        console.log("IMG FAIL", slug, n, e.message);
      }
    }

    const faq = [...ed.faq, ...COMMON_FAQ(ctx)].map(([q, a]) => ({ q, a }));

    catalog.push({
      slug,
      supplierSku: String(p.id),
      supplierHandle: p.handle,
      title: cleanTitle,
      hook,
      descriptionMd,
      benefits: (features.length ? features : [cleanTitle]).slice(0, 3).map((f) => f.length > 42 ? f.slice(0, 40) + "…" : f),
      prosCons: { pros: ed.pros, cons: ed.cons, whoFor: ed.whoFor, whoShouldSkip: ed.whoSkip },
      specs,
      faq,
      category: cat,
      priceMinor,
      mrpMinor,
      stock: p.available ? "IN_STOCK" : "OUT_OF_STOCK",
      outboundUrl: `https://deodap.in/products/${p.handle}`,
      firstSentence,
      discount: disc,
      images: imgs,
    });
    console.log("done", slug, `(${imgs.length} imgs)`, priceInr(priceMinor ?? 0));
  }

  fs.writeFileSync(OUT, JSON.stringify(catalog, null, 1));
  console.log(`\nCATALOG: ${catalog.length} products -> ${OUT}`);
  for (const c of CATS) console.log(`  ${c.slug}: ${catalog.filter((x) => x.category === c.slug).length}`);
}

main().catch((e) => { console.error(e); process.exit(1); });