import { useMemo } from "react";
import { formatCurrency } from "../lib/formatFine.js";

const MS_DAY = 86400000;

/**
 * @param {object} [fine]
 * @param {number} fine.total
 * @param {number} [fine.days]
 * @param {number} [fine.ratePerDay]
 * @param {string} [fine.symbol]
 */

/**
 * Bar fills as the due date approaches (0% = just borrowed, 100% = due or overdue).
 * Optional `fine` shows calculated late fee when overdue ($/day from server).
 */
function computeState(borrowedAt, dueDate) {
  const start = new Date(borrowedAt).getTime();
  const end = new Date(dueDate).getTime();
  const now = Date.now();
  const total = end - start;

  if (Number.isNaN(start) || Number.isNaN(end) || total <= 0) {
    return {
      pct: 0,
      overdue: false,
      label: "—",
      sub: "",
      barClass: "bg-slate-400",
    };
  }

  const overdue = now > end;
  let pct = ((now - start) / total) * 100;
  pct = Math.max(0, Math.min(100, pct));
  if (overdue) pct = 100;

  const daysLeft = Math.ceil((end - now) / MS_DAY);
  const daysOver = overdue ? Math.floor((now - end) / MS_DAY) : 0;

  let label;
  let sub;
  if (overdue) {
    label = daysOver <= 0 ? "Due now — return soon" : `${daysOver} day${daysOver === 1 ? "" : "s"} overdue`;
    sub = "Late fee applies for each day after the due time.";
  } else if (daysLeft <= 0) {
    label = "Due today";
    sub = "Last day of your loan — return on time to avoid late fees after the due time.";
  } else if (daysLeft === 1) {
    label = "1 day left";
    sub = "Due tomorrow — return on time to avoid late fees.";
  } else {
    label = `${daysLeft} days left`;
    sub = `Due ${new Date(dueDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}.`;
  }

  let barClass;
  if (overdue) {
    barClass = "bg-gradient-to-r from-rose-500 to-rose-600";
  } else if (pct >= 90) {
    barClass = "bg-gradient-to-r from-amber-500 to-orange-500";
  } else if (pct >= 70) {
    barClass = "bg-gradient-to-r from-amber-400 to-amber-500";
  } else if (pct >= 45) {
    barClass = "bg-gradient-to-r from-sky-400 to-brand-500";
  } else {
    barClass = "bg-gradient-to-r from-emerald-400 to-emerald-600";
  }

  return { pct, overdue, label, sub, barClass, daysLeft, daysOver };
}

export default function LoanProgressBar({ borrowedAt, dueDate, fine, className = "" }) {
  const { pct, overdue, label, sub, barClass } = useMemo(
    () => computeState(borrowedAt, dueDate),
    [borrowedAt, dueDate]
  );

  const hasFine = overdue && fine && Number(fine.total) > 0;
  const sym = fine?.symbol || "$";
  const rate = fine?.ratePerDay != null ? Number(fine.ratePerDay) : 1;

  return (
    <div className={className} role="status" aria-live="polite">
      <div className="mb-1.5 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Loan timeline</p>
          <p className={`mt-0.5 text-sm font-semibold ${overdue ? "text-rose-700" : "text-slate-800"}`}>{label}</p>
        </div>
        <p className="max-w-[min(100%,12rem)] text-right text-xs leading-snug text-slate-500">{sub}</p>
      </div>
      <div
        className="relative h-3 w-full overflow-hidden rounded-full bg-slate-200/90 shadow-inner ring-1 ring-slate-200/80"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        aria-label={overdue ? "Loan overdue" : `Loan period ${Math.round(pct)} percent elapsed`}
      >
        <div
          className={`h-full rounded-full transition-all duration-700 ease-out ${barClass} ${
            overdue ? "animate-pulse" : ""
          }`}
          style={{ width: `${pct}%` }}
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/25 to-transparent"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] text-slate-400">
        <span>Checked out</span>
        <span>Due {dueDate ? new Date(dueDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "—"}</span>
      </div>
      {hasFine && (
        <div className="mt-3 flex flex-col gap-1 rounded-lg border border-rose-200/80 bg-rose-50/90 px-3 py-2.5 text-left">
          <p className="text-[10px] font-bold uppercase tracking-wide text-rose-800">Accrued late fee</p>
          <p className="text-lg font-bold tabular-nums text-rose-700">
            {formatCurrency(sym, fine.total)}
            <span className="ml-1.5 text-xs font-medium text-rose-600/90">
              (
              {fine.days != null ? (
                <>
                  {fine.days} day{fine.days === 1 ? "" : "s"} × {formatCurrency(sym, rate)}/day
                </>
              ) : (
                <>{formatCurrency(sym, rate)}/day</>
              )}
              )
            </span>
          </p>
        </div>
      )}
    </div>
  );
}
