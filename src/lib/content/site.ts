// Site content config - legal/operator facts that the owner must supply.
// Blueprint ch. 13: every [PLACEHOLDER] must be replaced before production
// launch; in development the placeholder is rendered visibly (see
// src/components/placeholder.tsx) and collected in OPEN_QUESTIONS.md.

/** Canonical public origin for every SEO surface (canonical link, sitemap,
 * robots, Open Graph, JSON-LD). A SITE_URL env that points at a deployment
 * or preview host (*.vercel.app, sandbox gateway hosts, localhost) must
 * NEVER become the canonical origin — search engines would index the
 * deployment domain instead of trendn.in. Those hosts fall back to the
 * real domain. Only an explicit, non-deployment SITE_URL wins. */
function canonicalOrigin(): string {
  const raw = (process.env.SITE_URL ?? "").trim().replace(/\/+$/, "");
  if (raw) {
    try {
      const host = new URL(raw).hostname.toLowerCase();
      const isDeploymentHost =
        /(^|\.)vercel\.app$/.test(host) ||
        /(^|\.)space-z\.ai$/.test(host) ||
        /(^|\.)fcapp\.run$/.test(host) ||
        host === "localhost" ||
        host === "127.0.0.1";
      if (!isDeploymentHost) return raw;
    } catch {
      /* malformed SITE_URL — use the pinned domain */
    }
  }
  return "https://trendn.in";
}

export const SITE_URL: string = canonicalOrigin();

export const SITE = {
  name: "trendn.in",
  tagline: "Trending in India, checked by humans",
  description:
    "Hand-checked trending products in India with honest pros and cons. Some links earn commission.",
};

// Values the operator MUST fill before launch. Empty => visible placeholder chip.
export const OPERATOR = {
  legalName: "", // e.g. "Aarti Sharma (Proprietor)" or an LLP/Pvt Ltd name
  address: "",
  email: "", // e.g. hello@trendn.in
  grievance: {
    name: "",
    designation: "",
    hours: "",
  },
  partnerName: "DeoDap",
  partnerPolicyUrl: "https://www.deodap.com/",
};

export const placeholderText = (v: string, label: string) => (v.trim() ? v : label);

export type Guide = { slug: string; title: string; summary: string; minutes: number; body: string[] };

export const GUIDES: Guide[] = [
  {
    slug: "how-to-spot-a-good-deal",
    title: "How to spot a good deal (and a fake one)",
    summary:
      "Six checks that take two minutes and catch most inflated-MRP traps on Indian marketplaces.",
    minutes: 4,
    body: [
      "A 'deal' is only a deal against a real reference price, and the biggest single trick in Indian online retail is the inflated maximum retail price. Before treating a discount as real, check the same product (same model number, not just a similar photo) on at least two other large stores, and keep an eye on the price over a few days if you can wait. A price that swings 40% between two visits is a pricing engine at work, not a sale.",
      "Second, check what the discount applies to. Sellers sometimes raise the MRP just before a sale event and then show a steep percentage off the number nobody ever paid. Comparison tools and price-history trackers for major Indian marketplaces make this a thirty-second check, and they work even when the listing is brand new, because you can look at sibling models from the same brand.",
      "Third, read the return window and who pays return shipping. A genuinely good price with a seven-day, buyer-pays-returns policy can be worse than a slightly higher price with an easy, free return process, especially for categories like electronics or fitted items. The product page on our site always links to the seller's own policy page for exactly this reason.",
      "Fourth, look at the specific model number. Rebranded or 'marketplace special' variants of known products often look identical to the retail version but differ in battery, warranty or accessories. If a listing shows no model number at all, that itself is information.",
      "Fifth, weigh the reviews that mention a problem three months later. Recent reviews about the same failure repeating are a far stronger signal than the average star rating, which can be distorted by early, incentivised or filtered reviews.",
      "Finally, remember what a trending-products site can and cannot tell you. We can tell you that a lot of visitors are interested in an item this week, and we can summarise what the specifications and the seller's own listing say. We cannot tell you it will last five years, because we have not tested every product for five years. Our editorial policy explains exactly how each page is sourced.",
    ],
  },
  {
    slug: "buying-guide-kitchen-gadgets-under-1000",
    title: "Buying guide: kitchen gadgets under Rs. 1,000 that are actually useful",
    summary:
      "Small kitchen tools are the most-bought impulse category on the site. Here is what separates the useful ones from the drawer fillers.",
    minutes: 5,
    body: [
      "The under-Rs. 1,000 kitchen gadget shelf is where impulse buying goes to be satisfied and then forgotten. The pattern in what our visitors click, buy and keep clicking on is consistent: gadgets that replace a single-purpose tool you already own do badly, and gadgets that make an annoying, frequent job easier do well.",
      "Start with the jobs you actually repeat. If you make fresh chutney or small-batch masala twice a week, a compact electric chopper earns its counter space. If you cook for one or two people and blend a smoothie every morning, a 400-600 ml portable blender is more useful than the 1.5 L jar machine, and it is easier to clean, which is the real reason big blenders stop getting used.",
      "Watch the materials. In this price band, the difference between a tool that lasts and one that fails in month two is usually the contact parts: blade housing, seals, and the motor's duty cycle. A product listing that specifies stainless steel grades and seal materials is a better sign than one that only shows lifestyle photos. Our product pages carry the exact specification table from the supplier for this reason.",
      "Be sceptical of anything that promises to do seven jobs. Multi-function tools in this band are usually one decent function with six weak ones. A single-purpose tool with a simple mechanism has fewer ways to break and is cheaper to replace.",
      "Cleaning is the hidden decision. Anything with a motor you cannot rinse, or a blade assembly that traps food, will stop being used regardless of how well it performs on day one. Prefer designs that come apart without tools and have no hidden crevices.",
      "Finally, keep expectations matched to price. A Rs. 700 blender is not built like a Rs. 7,000 one, and that is fine if you use it for what it is designed for: soft fruits, small batches, quick jobs. When our pages say 'good for light use', that is not marketing, it is the honest ceiling of the product.",
    ],
  },
  {
    slug: "why-we-show-prices-with-a-date",
    title: "Why we show prices with a date (and sometimes no price at all)",
    summary:
      "A short note on price freshness, stale listings, and why we would rather say nothing than show you a wrong number.",
    minutes: 3,
    body: [
      "Every price you see on trendn.in carries a date: 'as on' a specific day. If our supplier data for an item is older than three days, we stop showing a price entirely and the button says 'check current price' instead. This is deliberate, and it costs us clicks.",
      "Prices on Indian marketplaces move constantly. Some of that movement is genuine, some of it is dynamic pricing responding to demand, and some of it is a temporary listing change such as a different seller taking over the buy box with a different price. A price without a timestamp is a claim we cannot stand behind, so we make the timestamp part of the number.",
      "There is a legal side too. Consumer-protection guidance in India treats a misleading price indication as an unfair practice, and a stale price displayed next to a buy button can mislead even when we did not intend it to. Showing the 'as on' date, and hiding the price when it is not fresh, is our way of staying on the right side of that line and of the advertising rules that apply to affiliate content.",
      "It also keeps the site honest about what a 'trending' signal means. Our ranking uses real visitor interest on this site, fresh arrivals and editorial picks. It does not use, and is not influenced by, whichever item happens to have the biggest discount sticker this hour. The method is written down on our how-it-works page, and the editorial policy explains how a page gets written and corrected.",
    ],
  },
];

export const HOME_FAQ: { q: string; a: string }[] = [
  {
    q: "How does trendn.in decide what is trending?",
    a: "From real signals on this site: how many unique visitors clicked each product in the last seven days (log-scaled so one viral spike does not flatten everything), momentum between the last 24 hours and the week, how new the item is, and a small editorial boost we set by hand. The full formula is on the how-it-works page, and every product page shows the actual numbers behind its badge.",
  },
  {
    q: "Do you get paid when I click or buy?",
    a: "Some links are affiliate links: if you buy through them, the seller pays us a commission at no extra cost to you. It does not change how we pick products or what we write. The affiliate disclosure page has the details, and every buy button carries a short notice next to it.",
  },
  {
    q: "Do you sell or ship anything?",
    a: "No. We are a recommendation site. When you click 'Check price and buy' you go to the seller's own website, and the order, delivery, returns and warranty are handled by that seller under its policies.",
  },
  {
    q: "Have you tested every product?",
    a: "No, and we will not pretend otherwise. Pages are based on supplier specifications and verified customer feedback on the seller's listing, and each page says so. When we do test something, the page says that too.",
  },
  {
    q: "Why does a price sometimes disappear?",
    a: "We only show a price when it is fresh (within 72 hours of our last supplier data pull). After that the button says 'check current price' so you always see the live price on the seller's page rather than a stale number here.",
  },
];
