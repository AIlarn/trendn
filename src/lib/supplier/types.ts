// Supplier adapter contract - blueprint ch. 7.1.
export interface SupplierProduct {
  supplier: string; // 'deodap'
  sku: string;
  title: string;
  // raw supplier text: stored only for similarity checks, never published as-is
  description: string;
  priceMinor: number | null; // paise
  mrpMinor: number | null;
  category: string;
  imageUrls: string[]; // https only
  partnerUrl: string; // final tracked URL from the partner programme
  inStock: boolean | null;
}

export interface SupplierAdapter {
  readonly name: string;
  fetchAll(): AsyncIterable<SupplierProduct>;
}
