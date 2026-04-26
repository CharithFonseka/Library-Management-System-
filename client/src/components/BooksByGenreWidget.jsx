/**
 * Books in catalog by genre — titles, total vs in-store copies, bar = relative shelf stock.
 * (Avoids brand-400: tailwind "brand" palette has no 400, so those bars were nearly invisible.)
 */
const BAR_GRADIENTS = [
  "from-emerald-500 to-emerald-700",
  "from-teal-500 to-teal-700",
  "from-cyan-500 to-cyan-600",
  "from-sky-500 to-blue-600",
  "from-violet-500 to-violet-700",
  "from-amber-500 to-amber-600",
  "from-rose-500 to-rose-600",
  "from-fuchsia-500 to-fuchsia-700",
  "from-indigo-500 to-indigo-700",
  "from-orange-500 to-orange-600",
  "from-lime-500 to-lime-700",
];

function formatUpdated(iso) {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return null;
  }
}

export default function BooksByGenreWidget({ genres = [], updatedAt }) {
  const inStoreList = genres.map((g) => g.inStoreCount ?? 0);
  const maxInStore = Math.max(1, ...inStoreList);
  const top = genres[0]?.genre;
  const timeStr = formatUpdated(updatedAt);

  return (
    <div className="card-elevated overflow-hidden border border-emerald-100/80 bg-gradient-to-b from-white to-emerald-50/30 p-4 shadow-sm sm:p-5">
      <h2 className="font-display text-lg font-semibold text-slate-900">Books by genre</h2>
      <p className="mt-0.5 text-xs text-slate-500">
        Sorted by number of titles (largest first). Bar length = copies <span className="font-medium text-slate-600">in the store</span> (on the shelf) relative to other genres.
      </p>
      {genres.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">No books in the catalog yet.</p>
      ) : (
        <ul className="mt-4 space-y-3.5">
          {genres.map((row, i) => {
            const titles = row.titleCount ?? 0;
            const totalCopies = row.copyCount ?? 0;
            const inStore = row.inStoreCount ?? 0;
            const pct = Math.round((inStore / maxInStore) * 100);
            const barClass = BAR_GRADIENTS[i % BAR_GRADIENTS.length];
            const detail = `${titles} title${titles === 1 ? "" : "s"} · ${totalCopies} ${
              totalCopies === 1 ? "copy" : "copies"
            } in catalog${totalCopies !== inStore ? ` · ${inStore} on shelf` : ""}`;

            return (
              <li key={row.genre || i} title={detail}>
                <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                  <span className="min-w-0 shrink font-medium text-slate-800">{row.genre}</span>
                  <span className="shrink-0 tabular-nums text-slate-800">
                    <span className="font-semibold text-emerald-800">{inStore}</span>
                    <span className="ml-1 text-xs font-normal text-slate-500">in store</span>
                  </span>
                </div>
                <p className="mb-1.5 text-[11px] leading-tight text-slate-500">{detail}</p>
                <div
                  className="h-2.5 w-full overflow-hidden rounded-full bg-slate-300/90 ring-1 ring-slate-200/80"
                  role="presentation"
                  title={`${inStore} copy/copies on shelf in ${row.genre}`}
                >
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${barClass} shadow-sm transition-all duration-500 ease-out ${inStore > 0 ? "min-w-[3px]" : ""}`}
                    style={{ width: inStore > 0 ? `${pct}%` : "0%" }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {genres.length > 0 && (
        <p className="mt-4 border-t border-emerald-100/80 pt-3 text-[11px] italic leading-relaxed text-slate-500">
          {timeStr
            ? `Data updated ${timeStr}.`
            : "Updated when you open or refresh the dashboard."}
          {top ? ` “${top}” has the most titles; bar colors show shelf stock for each genre.` : ""}
        </p>
      )}
    </div>
  );
}
