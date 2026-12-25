// TrendBadge — the trending flame. Tangerine appears HERE (rank ribbons + flame
// + primary action only). Real numbers only; "New pick" when there is no data.
import type { TrendReason } from "@/lib/data/products";

export function TrendBadge({ reason, className = "" }: { reason: TrendReason; className?: string }) {
  const cold = !reason || reason.mode === "cold" || !reason.visitors7d;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-tang-100 bg-tang-50 px-3 py-1 text-meta font-bold text-ink ${className}`}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 text-tang-500" fill="currentColor">
        <path d="M12 2c1 4-2 5-2 8a3 3 0 0 0 6 0c2 2 3 4 3 6a7 7 0 0 1-14 0c0-5 5-7 7-14z" />
      </svg>
      {cold ? "New pick" : `Trending: ${reason!.visitors7d} visitors clicked in 7 days`}
    </span>
  );
}

/** freshness chip for the spotlight: price date */
export function FreshnessChip({ label, className = "" }: { label: string; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-meta font-semibold text-brand-900 shadow-hair ${className}`}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3.5 text-brand-600" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 3" />
      </svg>
      {label}
    </span>
  );
}
