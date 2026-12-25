// CSV adapter - blueprint ch. 7.2 (default, no network, no scraping).
// Export or request a product sheet from the supplier and place it on the
// worker host. There is deliberately no web upload endpoint.
import { readFile } from "node:fs/promises";
import { parse } from "csv-parse/sync";
import { z } from "zod";
import type { SupplierAdapter, SupplierProduct } from "./types";

const optNum = z.preprocess(
  (v) => (v === "" || v == null ? undefined : v),
  z.coerce.number().positive().max(1_000_000).optional(),
);

const httpsUrl = z
  .string()
  .refine((s) => {
    try {
      return new URL(s).protocol === "https:";
    } catch {
      return false;
    }
  }, "https URL required");

const Row = z.object({
  sku: z.string().trim().min(1).max(64),
  title: z.string().trim().min(3).max(200),
  description: z.string().max(10_000).default(""),
  price_inr: optNum,
  mrp_inr: optNum,
  category: z.string().trim().min(1).max(60).default("general"),
  image_urls: z.string().default(""), // pipe separated: https://a.jpg|https://b.jpg
  partner_url: httpsUrl,
  in_stock: z.enum(["1", "0", "true", "false", ""]).default(""),
});

export class CsvAdapter implements SupplierAdapter {
  readonly name: string;
  constructor(
    private readonly path: string,
    supplier = "deodap",
  ) {
    this.name = supplier;
  }

  async *fetchAll(): AsyncIterable<SupplierProduct> {
    const raw = await readFile(this.path, "utf8");
    const rows: unknown[] = parse(raw, { columns: true, skip_empty_lines: true, trim: true, bom: true });
    for (const [i, r] of rows.entries()) {
      const p = Row.safeParse(r);
      if (!p.success) {
        console.warn(`row ${i + 2} skipped: ${z.prettifyError(p.error).replace(/\n/g, " ")}`);
        continue;
      }
      const d = p.data;
      yield {
        supplier: this.name,
        sku: d.sku,
        title: d.title,
        description: d.description,
        priceMinor: d.price_inr ? Math.round(d.price_inr * 100) : null,
        mrpMinor: d.mrp_inr ? Math.round(d.mrp_inr * 100) : null,
        category: d.category,
        imageUrls: d.image_urls
          .split("|")
          .map((s) => s.trim())
          .filter((s) => httpsUrl.safeParse(s).success)
          .slice(0, 8),
        partnerUrl: d.partner_url,
        inStock: d.in_stock === "" ? null : d.in_stock === "1" || d.in_stock === "true",
      };
    }
  }
}
