/** Placeholder grid while the catalog is loading. */
export default function BookGridSkeleton({ count = 8 }) {
  return (
    <div
      className="mt-5 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      role="status"
      aria-label="Loading books"
    >
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm"
        >
          <div className="h-36 animate-pulse bg-slate-200/90 sm:h-40" />
          <div className="space-y-2 p-3">
            <div className="h-3.5 w-4/5 animate-pulse rounded bg-slate-200" />
            <div className="h-2.5 w-3/5 animate-pulse rounded bg-slate-200" />
            <div className="mt-2 h-2 w-16 animate-pulse rounded bg-slate-200" />
            <div className="mt-2 grid grid-cols-3 gap-1">
              <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
              <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
              <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
            </div>
            <div className="h-8 animate-pulse rounded-lg bg-slate-200/80" />
          </div>
        </div>
      ))}
    </div>
  );
}
