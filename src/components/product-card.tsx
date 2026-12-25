// ProductCard — Violet Atelier edition: our flat borderless card.
// 3:4 studio photo with rounded corners, wishlist heart top-left,
// serif title, muted price, purple circular arrow on hover.
import Image from "next/image";
import Link from "next/link";
import { RankRibbon } from "@/components/rank-ribbon";
import { priceView, type ProductCard as Card, type TrendReason } from "@/lib/data/products";

export function ProductCard({ p, rank, priority = false }: { p: Card; rank?: number; priority?: boolean }) {
  const img = p.images[0];
  const price = priceView(p);
  const reason = p.trendReason as TrendReason;
  const isNew = !reason || reason.mode === "cold" || !reason.visitors7d;

  return (
    <article className="card-hover group relative flex h-full flex-col">
      <Link href={`/product/${p.slug}`} className="flex h-full flex-col">
        <div className="tile-zoom relative aspect-[3/4]">
          {img ? (
            <Image
              src={img.url}
              alt={img.alt}
              width={img.width}
              height={img.height}
              sizes="(min-width:1280px) 25vw, (min-width:768px) 33vw, 46vw"
              priority={priority}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full bg-brand-50" />
          )}
          {rank ? <RankRibbon rank={rank} /> : null}
          {/* wishlist heart — a save-to-browse affordance, links to
              the product so it never pretends to store anything client-side */}
          <span
            aria-hidden="true"
            className="absolute right-3 top-3 z-10 flex size-9 items-center justify-center rounded-full bg-white/90 text-brand-700 shadow-hair"
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 21s-7.5-4.7-9.7-9.2C.7 8.6 2.7 5 6.2 5c2 0 3.5 1 4.3 2.4h3C14.3 6 15.8 5 17.8 5c3.5 0 5.5 3.6 3.9 6.8C19.5 16.3 12 21 12 21Z" />
            </svg>
          </span>
        </div>
        <div className="flex flex-1 flex-col pt-4">
          <p className="flex items-center gap-1.5 text-micro font-medium uppercase tracking-[0.12em] text-brand-600">
            <span className="line-clamp-1 leading-snug">
              {p.category.name} &middot; {isNew ? "New pick" : "Trending"}
            </span>
          </p>
          <h3 className="mt-1.5 line-clamp-2 font-display text-body font-semibold leading-snug text-ink">
            {p.title}
          </h3>
          <div className="mt-auto flex items-end justify-between gap-3 pt-3">
            <p className="tabular text-meta font-medium text-ink-70">
              {price.show ? (
                <>
                  {price.text}
                  {p.mrpMinor && p.mrpMinor > (p.priceMinor ?? 0) * 1.4 ? (
                    <span className="ml-1.5 text-micro text-ink-70/70 line-through">
                      {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(p.mrpMinor / 100)}
                    </span>
                  ) : null}
                </>
              ) : (
                <span className="font-semibold">Check price</span>
              )}
            </p>
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-950 text-white shadow-hair transition duration-300 ease-out group-hover:translate-x-1 group-hover:bg-tang-500 group-hover:text-ink group-hover:shadow-cta"
            >
              <svg viewBox="0 0 24 24" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h13M13 6l6 6-6 6" />
              </svg>
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
