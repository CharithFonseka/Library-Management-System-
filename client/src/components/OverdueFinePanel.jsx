import { formatCurrency, fineBreakdownText } from "../lib/formatFine.js";

/**
 * @param {object} props
 * @param {string} [props.symbol]
 * @param {number} props.daysOverdue
 * @param {number} props.ratePerDay
 * @param {number} props.totalFine
 * @param {string} [props.className]
 */
export default function OverdueFinePanel({
  symbol = "$",
  daysOverdue,
  ratePerDay,
  totalFine,
  className = "",
}) {
  const total = Number(totalFine) || 0;
  const days = Math.max(0, Math.floor(Number(daysOverdue) || 0));
  const rate = Number(ratePerDay) || 0;
  if (total <= 0) return null;

  return (
    <div
      className={`overflow-hidden rounded-xl border border-rose-200/90 bg-gradient-to-br from-rose-50 via-white to-amber-50/30 p-3 shadow-sm ring-1 ring-rose-100/80 ${className}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-rose-800/90">Late fee (running)</p>
          <p className="mt-0.5 text-2xl font-bold tabular-nums text-rose-700">{formatCurrency(symbol, total)}</p>
        </div>
        <span className="shrink-0 rounded-lg bg-rose-100/90 px-2 py-1 text-base" aria-hidden>
          ⚠️
        </span>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-rose-800/85">
        {fineBreakdownText({ symbol, days, ratePerDay: rate, total })}
      </p>
      <p className="mt-1.5 text-[10px] leading-snug text-rose-700/75">
        Return the book or request a return as soon as you can — the fee adds {formatCurrency(symbol, rate)} for
        each day (or part-day) after your due time.
      </p>
    </div>
  );
}
