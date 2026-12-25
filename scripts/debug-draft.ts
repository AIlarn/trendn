// Debug the real draftProduct + Draft.parse path with full error detail.
import "dotenv/config";
import { makeClient } from "@/lib/db/make-client";
import { draftProduct } from "@worker/content-agent";

async function main() {
  const db = makeClient(process.env.DATABASE_URL_ADMIN ?? "file:./prisma/dev.db");
  const p = await db.product.findFirstOrThrow({
    where: { supplierSku: "DD-OFF-701" },
    include: { category: true },
  });
  try {
    const d = await draftProduct(
      {
        title: p.title,
        category: p.category.name,
        sourceText: p.sourceText ?? "",
        priceInr: p.priceMinor !== null ? Math.round(p.priceMinor / 100) : null,
      },
      "glm-4.7",
    );
    console.log("PARSED OK:", JSON.stringify(Object.keys(d)));
  } catch (e) {
    console.log("draftProduct error:", String(e).slice(0, 300));
  }
  await db.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
