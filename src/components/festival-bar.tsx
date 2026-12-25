// FestivalBar — the thin seasonal strip above the sticky header.
// Server-rendered from the resolved festival (auto calendar or preview).
// The strip scrolls away with the page: the header stays clean and sticky.
// All colour comes from the [data-festival] CSS layers in globals.css.
import Link from "next/link";
import { getFestivalTheme } from "@/lib/theme/preview";

export async function FestivalBar() {
  const f = await getFestivalTheme();
  if (!f) return null;
  return (
    <div className="fest-bar grain relative overflow-hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 py-2.5 sm:px-6">
        <p className="text-micro font-extrabold uppercase tracking-[0.22em] text-fest-accent">
          {f.barKicker}
        </p>
        <span aria-hidden="true" className="fest-dot" />
        <p className="text-micro font-semibold text-white/90 [text-wrap:balance]">
          {f.barMessage}
        </p>
        <span aria-hidden="true" className="hidden h-1 w-1 rounded-full bg-white/40 sm:block" />
        <Link
          href="/trending"
          className="text-micro font-bold text-white underline decoration-white/50 decoration-dotted underline-offset-4 transition hover:decoration-white"
        >
          {f.barCta}
        </Link>
      </div>
    </div>
  );
}
