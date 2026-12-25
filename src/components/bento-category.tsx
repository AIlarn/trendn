// BentoCategory — our category tiles: portrait 3:4 photo tiles, serif
// title-case headings, SHOP NOW caps link. The photo is the category's
// top product (honest: what you see is what is in it).
import Image from "next/image";
import Link from "next/link";

export type BentoTile = {
  slug: string;
  name: string;
  count: number;
  images: { url: string; alt: string; width: number; height: number }[]; // up to 3
};

/** Fallback art per category when a tile has no product photo yet:
 *  a warm ivory tile with a big serif initial. */
function SandTile({ name }: { name: string }) {
  return (
    <div className="tile-warm absolute inset-0 flex items-center justify-center">
      <span aria-hidden="true" className="font-display text-8xl font-bold text-brand-700/25">
        {name.charAt(0)}
      </span>
    </div>
  );
}

export function BentoCategory({ tiles }: { tiles: BentoTile[] }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
      {tiles.slice(0, 3).map((t) => (
        <Link
          key={t.slug}
          href={`/category/${t.slug}`}
          className="group relative block aspect-[3/4] overflow-hidden rounded-[var(--radius-tile)] shadow-lift"
          aria-label={`${t.name}: ${t.count} products`}
        >
          {t.images[0] ? (
            <Image
              src={t.images[0].url}
              alt={t.images[0].alt}
              fill
              sizes="(min-width:768px) 30vw, 90vw"
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
            />
          ) : (
            <SandTile name={t.name} />
          )}
          {/* legibility scrim + warm tint, our tile language */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-dark/80 via-dark/10 to-transparent"
          />
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
            <p className="kicker text-white/85">{t.count} picks</p>
            <h3 className="mt-2 font-display text-h3 font-semibold leading-tight text-white">
              {t.name}
            </h3>
            <span className="mt-3 inline-flex items-center gap-1.5 text-micro font-bold uppercase tracking-[0.14em] text-white">
              Shop now
              <svg
                viewBox="0 0 24 24"
                className="size-4 transition-transform duration-300 ease-out group-hover:translate-x-1 group-hover:-translate-y-1"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M7 17 17 7M9 7h8v8" />
              </svg>
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
