import { useState } from "react";

const placeholder = (
  <div className="flex h-full min-h-[8rem] w-full flex-col items-center justify-center gap-0.5 bg-gradient-to-b from-slate-100 to-slate-200/80 text-slate-400">
    <span className="text-xl opacity-60">📖</span>
    <span className="text-[10px]">No cover</span>
  </div>
);

function StatPill({ icon, label, value, tone, hint }) {
  const tones = {
    stock: "bg-emerald-50 text-emerald-900 ring-emerald-200/70",
    pending: "bg-amber-50 text-amber-950 ring-amber-200/80",
    out: "bg-violet-50 text-violet-900 ring-violet-200/80",
  };
  return (
    <div
      className={`flex min-w-0 flex-1 flex-col rounded-lg px-1.5 py-1.5 text-center ring-1 ring-inset ${tones[tone]}`}
      title={hint || label}
    >
      <span className="text-xs leading-none" aria-hidden>
        {icon}
      </span>
      <span className="text-sm font-bold leading-tight tabular-nums">{value}</span>
      <span className="text-[9px] font-medium leading-tight opacity-90">{label}</span>
    </div>
  );
}

export default function BookCard({
  book,
  onBorrow,
  onDelete,
  isBorrowing,
  isAdmin,
  loanPolicy,
  borrowActionLabel = "Request to borrow",
  borrowLoadingLabel = "Sending…",
}) {
  const [imgErr, setImgErr] = useState(false);
  const inStock = book.inStock ?? book.availableCopies ?? 0;
  const pending = book.pendingBorrowCount ?? 0;
  const onLoan = book.onLoanCount ?? 0;
  const canRequest = inStock > 0;

  const coverAlt = `Cover: ${book.title}`;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white text-[13px] shadow-sm transition duration-200 hover:shadow-md">
      <div className="relative h-36 w-full overflow-hidden bg-slate-100 sm:h-40">
        {book.coverUrl && !imgErr ? (
          <img
            src={book.coverUrl}
            alt={coverAlt}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
            onError={() => setImgErr(true)}
          />
        ) : (
          placeholder
        )}
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-3.5">
        <h3 className="line-clamp-2 font-display text-sm font-semibold leading-snug text-slate-900" title={book.title}>
          {book.title}
        </h3>
        <p className="mt-0.5 line-clamp-1 text-xs text-slate-600" title={book.author}>
          {book.author}
        </p>
        <span className="mt-1.5 inline-flex w-fit rounded-md bg-brand-50 px-2 py-0.5 text-[10px] font-medium text-brand-800">
          {book.genre}
        </span>

        <div className="mt-2 grid grid-cols-3 gap-1">
          <StatPill
            icon="📦"
            label="Shelf"
            hint="Copies on the shelf, available to borrow"
            value={inStock}
            tone="stock"
          />
          <StatPill
            icon="⏳"
            label="Pending"
            hint="Borrow requests waiting for staff approval"
            value={pending}
            tone="pending"
          />
          <StatPill
            icon="📤"
            label="On loan"
            hint="Copies checked out or return not yet confirmed"
            value={onLoan}
            tone="out"
          />
        </div>
        <p className="mt-1.5 text-[9px] leading-snug text-slate-500">
          Shelf = available now. Pending = awaiting approval. On loan = with a reader.
        </p>
        {!isAdmin && loanPolicy && (
          <details className="mt-1.5 rounded-md border border-slate-200/80 bg-slate-50/80 text-[9px] text-slate-600">
            <summary className="cursor-pointer list-none rounded-t-md px-2 py-1.5 font-medium text-slate-700 marker:content-none hover:bg-slate-100/80 [&::-webkit-details-marker]:hidden">
              <span className="text-brand-800">Loan &amp; late fees</span>
            </summary>
            <div className="border-t border-slate-200/80 px-2 py-1.5 leading-snug">
              Approved loans last{" "}
              <span className="font-semibold text-slate-800">{loanPolicy.loanPeriodDays} days</span> from checkout.
              After the due time, late fee{" "}
              <span className="font-semibold text-slate-800">
                {loanPolicy.fineRateLabel ?? `${loanPolicy.currencySymbol}${Number(loanPolicy.overdueFinePerDay).toFixed(2)}/day`}
              </span>{" "}
              until return.
            </div>
          </details>
        )}

        {isAdmin ? (
          <button
            type="button"
            onClick={() => onDelete?.(book._id)}
            className="mt-3 w-full rounded-lg bg-gradient-to-b from-rose-600 to-rose-700 px-3 py-2 text-xs font-medium text-white shadow-sm transition hover:from-rose-500 hover:to-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-300/50"
          >
            Delete
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onBorrow?.(book._id)}
            disabled={!canRequest || isBorrowing}
            className="btn-primary mt-3 w-full py-2 text-sm"
          >
            {isBorrowing ? borrowLoadingLabel : borrowActionLabel}
          </button>
        )}
        {!canRequest && !isAdmin && (
          <p className="mt-1 text-center text-[10px] text-rose-600/90">No copies on shelf to request</p>
        )}
      </div>
    </article>
  );
}
