// Enum-like string kinds enforced at the boundary (SQLite adaptation of the
// blueprint's Prisma enums, ch. 5.1).
import { z } from "zod";

export const ProductStatus = z.enum(["DRAFT", "REVIEW", "PUBLISHED", "ARCHIVED"]);
export type ProductStatus = z.infer<typeof ProductStatus>;

export const StockStatus = z.enum(["IN_STOCK", "OUT_OF_STOCK", "UNKNOWN"]);
export const ImageRights = z.enum(["OWN", "LICENSED", "SUPPLIER_PERMITTED"]);
export const PostStatus = z.enum([
  "QUEUED",
  "NEEDS_APPROVAL",
  "PUBLISHING",
  "POSTED",
  "FAILED",
  "CANCELLED",
]);
export const AdminRole = z.enum(["OWNER", "EDITOR"]);
