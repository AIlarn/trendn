// Skeletons — fixed 4:5 tiles so streamed sections cause zero layout shift.
export function CardSkeleton() {
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-[var(--radius-card)] bg-white shadow-lift">
      <div className="skeleton aspect-[4/5] w-full" />
      <div className="space-y-3 p-5">
        <div className="h-3 w-24 rounded-full bg-brand-50" />
        <div className="h-4 w-full rounded-full bg-brand-50" />
        <div className="h-4 w-2/3 rounded-full bg-brand-50" />
        <div className="flex items-center justify-between pt-2">
          <div className="h-7 w-20 rounded-full bg-brand-50" />
          <div className="size-11 rounded-full bg-brand-50" />
        </div>
      </div>
    </div>
  );
}

export function RailSkeleton() {
  return (
    <div className="rail md:grid md:grid-cols-4 md:gap-6">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="w-44 shrink-0 md:w-auto">
          <CardSkeleton />
        </div>
      ))}
    </div>
  );
}

export function GridSkeleton({ n = 8 }: { n?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
      {Array.from({ length: n }, (_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}
