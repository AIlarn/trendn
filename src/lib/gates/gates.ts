// Quality gates - blueprint ch. 11.2. The same function gates human publishes
// and agent publishes. Pure, unit-tested (tests/gates.test.ts).
export type GateInput = {
  title: string;
  hook: string;
  descriptionMd: string;
  benefits: string[];
  sourceText: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  images: { alt: string }[];
  imageRights: string | null;
  priceMinor: number | null;
  priceFetchedAt: Date | null;
  outboundUrl: string | null;
  allowedHosts: string[];
  now?: number;
};
export type GateResult = { ok: boolean; reasons: string[] };

const BANNED =
  /\b(cure[sd]?|guaranteed?|100% (safe|natural|genuine)|clinically proven|miracle|best in india|no\.? ?1|fda approved|lose weight fast|instant results?)\b/i;
const PLACEHOLDER = /lorem ipsum|\[todo\]|\[placeholder\]|tbd/i;

const words = (s: string) =>
  s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);

export function shingles(text: string, n = 4): Set<string> {
  const w = words(text);
  const out = new Set<string>();
  for (let i = 0; i + n <= w.length; i++) out.add(w.slice(i, i + n).join(" "));
  return out;
}

/** Fraction of OUR 4-word phrases that also occur in the source. 0 = fully
 * original, 1 = fully copied. */
export function copyRatio(ours: string, source: string): number {
  const a = shingles(ours);
  if (a.size === 0) return 0;
  const b = shingles(source);
  let hit = 0;
  for (const s of a) if (b.has(s)) hit++;
  return hit / a.size;
}

export function evaluateGates(i: GateInput): GateResult {
  const r: string[] = [];
  const now = i.now ?? Date.now();
  const body = `${i.title} ${i.hook} ${i.descriptionMd} ${i.benefits.join(" ")}`;
  if (words(i.descriptionMd).length < 150) r.push("description shorter than 150 words");
  if (i.sourceText && copyRatio(i.descriptionMd, i.sourceText) > 0.3)
    r.push("description too similar to supplier text (>30% shared phrases)");
  if (i.benefits.length < 3) r.push("fewer than 3 benefits");
  if (i.images.length < 3) r.push("fewer than 3 images");
  if (i.images.some((x) => x.alt.trim().length < 10)) r.push("image alt text missing or too short");
  if (!i.imageRights) r.push("image rights not confirmed by a human");
  if (!i.seoTitle || i.seoTitle.length > 60) r.push("seoTitle missing or over 60 chars");
  if (!i.seoDescription || i.seoDescription.length < 70 || i.seoDescription.length > 155)
    r.push("seoDescription must be 70-155 chars");
  if (i.priceMinor !== null && (!i.priceFetchedAt || now - i.priceFetchedAt.getTime() > 48 * 3_600_000))
    r.push("price older than 48h");
  if (BANNED.test(body)) r.push("contains a banned or unverifiable claim");
  if (PLACEHOLDER.test(body)) r.push("contains placeholder text");
  try {
    const u = new URL(i.outboundUrl ?? "");
    if (u.protocol !== "https:" || !i.allowedHosts.includes(u.hostname.toLowerCase()))
      r.push("outbound host not allowlisted");
  } catch {
    r.push("outbound url missing or invalid");
  }
  return { ok: r.length === 0, reasons: r };
}
