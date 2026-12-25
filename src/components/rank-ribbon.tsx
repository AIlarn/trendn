// RankRibbon — the rank tag with a folded notch. Tangerine discipline:
// only the podium (#1–#3) wears tangerine; deeper ranks wear emerald.
export function RankRibbon({ rank, className = "" }: { rank: number; className?: string }) {
  const tang = rank <= 3;
  return (
    <span
      className={`absolute left-4 top-4 z-10 py-1 pl-3 pr-3.5 font-display text-meta tracking-tight shadow-hair ${
        tang ? "bg-tang-500 text-ink" : "bg-brand-700/95 text-white"
      } ${className}`}
      style={{ clipPath: "polygon(10px 0, 100% 0, 100% 100%, 10px 100%, 0 50%)" }}
    >
      #{rank}
    </span>
  );
}
