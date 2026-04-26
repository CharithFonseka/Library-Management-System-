import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../api/axios.js";
import Navbar from "../components/Navbar.jsx";
import PageHeader from "../components/PageHeader.jsx";
import LoanProgressBar from "../components/LoanProgressBar.jsx";
import OverdueFinePanel from "../components/OverdueFinePanel.jsx";
import LoadingSpinner from "../components/LoadingSpinner.jsx";

function formatDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function SectionCard({ borderClass, icon, title, count, children }) {
  return (
    <section className="mt-6 first:mt-0">
      <div className={`card-elevated overflow-hidden border-l-4 p-5 sm:p-6 ${borderClass}`}>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="text-xl" aria-hidden>
            {icon}
          </span>
          <h2 className="section-title flex-1">{title}</h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
            {count}
          </span>
        </div>
        {children}
      </div>
    </section>
  );
}

export default function MyBooks() {
  const [pendingApproval, setPendingApproval] = useState([]);
  const [active, setActive] = useState([]);
  const [returnPending, setReturnPending] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [returning, setReturning] = useState(null);
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [imgErr, setImgErr] = useState({});
  const [loanPolicy, setLoanPolicy] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/api/borrows/mine");
      if (data.loanPolicy) setLoanPolicy(data.loanPolicy);
      setPendingApproval(data.pendingApproval || []);
      setActive(data.active || []);
      setReturnPending(data.returnPending || []);
      setHistory(data.history || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onRequestReturn = async (borrowId) => {
    setReturning(borrowId);
    try {
      await api.post(`/api/borrows/return/${borrowId}`);
      toast.success("Return request sent. A librarian will confirm it.");
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Request failed");
    } finally {
      setReturning(null);
    }
  };

  const showHistory = history.length <= 5 || showAllHistory ? history : history.slice(0, 5);

  return (
    <div className="min-h-screen pb-12">
      <Navbar />
      <main
        id="main-content"
        tabIndex={-1}
        className="page-container max-w-5xl outline-none"
        aria-labelledby="page-title"
      >
        <PageHeader
          compact
          title="My books & requests"
          subtitle={
            loanPolicy
              ? `Loans are ${loanPolicy.loanPeriodDays} days from checkout. After the due time, late fees accrue at ${loanPolicy.fineRateLabel ?? `${loanPolicy.currencySymbol}${Number(loanPolicy.overdueFinePerDay).toFixed(2)}/day`} until return.`
              : "See pending requests, what you are reading, returns waiting for staff, and your history — all in one place."
          }
        />
        {loanPolicy && !loading && (
          <div className="mt-4 flex flex-col gap-1 rounded-xl border border-amber-200/70 bg-gradient-to-r from-amber-50/90 to-white px-4 py-3 text-sm text-amber-950 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <p>
              <span className="font-semibold text-amber-900">Late-fee rule: </span>
              <span className="text-amber-950/90">
                {loanPolicy.fineRateLabel ?? `${loanPolicy.currencySymbol}${Number(loanPolicy.overdueFinePerDay).toFixed(2)}/day`}{" "}
                for each day (or part-day) after your due time. Totals update here while the book is out.
              </span>
            </p>
          </div>
        )}
        {loading ? (
          <div className="mt-6">
            <LoadingSpinner size="full" message="Loading your loans and requests…" />
          </div>
        ) : (
          <>
            <SectionCard
              borderClass="border-amber-400"
              icon="⏳"
              title="Awaiting approval — borrow"
              count={pendingApproval.length}
            >
              {pendingApproval.length === 0 ? (
                <p className="text-sm text-slate-500">No pending borrow requests.</p>
              ) : (
                <ul className="space-y-3">
                  {pendingApproval.map((b) => {
                    const book = b.bookId;
                    if (!book) return null;
                    return (
                      <li
                        key={b._id}
                        className="flex flex-col gap-3 rounded-xl border border-amber-100/80 bg-amber-50/50 p-3 sm:flex-row sm:items-center"
                      >
                        <div className="h-24 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-200 ring-1 ring-slate-200/60">
                          {book.coverUrl && !imgErr[b._id] ? (
                            <img
                              src={book.coverUrl}
                              alt={`Cover: ${book.title}`}
                              className="h-full w-full object-cover"
                              onError={() => setImgErr((p) => ({ ...p, [b._id]: true }))}
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-xs">—</div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-display font-semibold text-slate-900">{book.title}</p>
                          <p className="text-sm text-slate-600">{book.author}</p>
                          <p className="mt-1 text-xs text-slate-500">Requested {formatDate(b.requestedAt)}</p>
                          <span className="mt-2 inline-flex rounded-md bg-amber-200/90 px-2 py-0.5 text-xs font-medium text-amber-950">
                            With librarian
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </SectionCard>

            <SectionCard
              borderClass="border-brand-500"
              icon="📖"
              title="On loan"
              count={active.length}
            >
              {active.length === 0 ? (
                <div className="rounded-xl bg-slate-50/80 p-4 text-slate-600">
                  {pendingApproval.length === 0 && returnPending.length === 0 ? (
                    <p>
                      Nothing on loan yet.{" "}
                      <Link to="/books" className="link-on-light">
                        Browse the library
                      </Link>
                    </p>
                  ) : (
                    <p className="text-sm">You don’t have active loans, or you only have open requests in the sections above.</p>
                  )}
                </div>
              ) : (
                <ul className="space-y-3">
                  {active.map((b) => {
                    const book = b.bookId;
                    if (!book) return null;
                    return (
                      <li
                        key={b._id}
                        className="flex flex-col gap-4 rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm sm:flex-row sm:items-stretch"
                      >
                        <div className="h-28 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-200 ring-1 ring-slate-200/50">
                          {book.coverUrl && !imgErr[b._id] ? (
                            <img
                              src={book.coverUrl}
                              alt={`Cover: ${book.title}`}
                              className="h-full w-full object-cover"
                              onError={() => setImgErr((p) => ({ ...p, [b._id]: true }))}
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-xs text-slate-500">
                              No cover
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-display font-semibold text-slate-900 line-clamp-1">
                            {book.title}
                          </p>
                          <p className="text-sm text-slate-600">{book.author}</p>
                          <p className="mt-1 text-xs text-slate-500">
                            Out since {formatDate(b.borrowedAt)}
                          </p>
                          <LoanProgressBar
                            borrowedAt={b.borrowedAt}
                            dueDate={b.dueDate}
                            className="mt-3"
                            fine={
                              b.isOverdue && Number(b.overdueFine) > 0
                                ? {
                                    total: b.overdueFine,
                                    days: b.overdueDays,
                                    ratePerDay: b.overdueRatePerDay ?? loanPolicy?.overdueFinePerDay ?? 1,
                                    symbol: b.fineCurrencySymbol || "$",
                                  }
                                : undefined
                            }
                          />
                        </div>
                        <button
                          type="button"
                          disabled={returning === b._id}
                          onClick={() => onRequestReturn(b._id)}
                          className="btn-primary h-fit w-full shrink-0 sm:w-auto sm:self-center"
                        >
                          {returning === b._id ? "Working…" : "Request return"}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </SectionCard>

            <SectionCard
              borderClass="border-cyan-500"
              icon="↩"
              title="Return — awaiting admin"
              count={returnPending.length}
            >
              {returnPending.length === 0 ? (
                <p className="text-sm text-slate-500">No returns waiting for staff confirmation.</p>
              ) : (
                <ul className="space-y-2">
                  {returnPending.map((b) => {
                    const book = b.bookId;
                    return (
                      <li
                        key={b._id}
                        className="flex flex-col gap-1 rounded-xl border border-cyan-100 bg-cyan-50/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <span className="font-medium text-slate-900">
                            {book?.title}
                            <span className="mt-0.5 block text-sm font-normal text-slate-500 sm:mt-0 sm:inline sm:before:content-['—_']">
                              Requested {formatDate(b.returnRequestedAt)}
                            </span>
                          </span>
                          <p className="mt-1 text-xs text-slate-500">Due was {formatDate(b.dueDate)}</p>
                          {b.isOverdue && Number(b.overdueFine) > 0 && (
                            <OverdueFinePanel
                              className="mt-2"
                              symbol={b.fineCurrencySymbol || "$"}
                              daysOverdue={b.overdueDays}
                              ratePerDay={b.overdueRatePerDay ?? loanPolicy?.overdueFinePerDay ?? 1}
                              totalFine={b.overdueFine}
                            />
                          )}
                        </div>
                        <span className="w-fit rounded-md bg-cyan-200/90 px-2.5 py-1 text-xs font-medium text-cyan-950">
                          Awaiting staff
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </SectionCard>

            <SectionCard borderClass="border-slate-300" icon="📜" title="History" count={history.length}>
              {history.length === 0 ? (
                <p className="text-sm text-slate-500">No returned or rejected items yet.</p>
              ) : (
                <>
                  <ul className="space-y-2">
                    {showHistory.map((b) => {
                      const book = b.bookId;
                      return (
                        <li
                          key={b._id}
                          className="flex flex-col gap-2 rounded-xl border border-slate-200/80 bg-slate-50/50 p-3 sm:flex-row sm:items-center"
                        >
                          <div className="h-20 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-200">
                            {book?.coverUrl && !imgErr[`h${b._id}`] ? (
                              <img
                                src={book.coverUrl}
                                alt={book?.title ? `Cover: ${book.title}` : "Book cover"}
                                className="h-full w-full object-cover"
                                onError={() => setImgErr((p) => ({ ...p, [`h${b._id}`]: true }))}
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-xs">—</div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-slate-800 line-clamp-1">{book?.title}</p>
                            <p className="text-sm text-slate-600">{book?.author}</p>
                            {b.status === "returned" && (
                              <p className="text-xs text-slate-500">
                                {formatDate(b.borrowedAt)} → {formatDate(b.returnedAt)}
                              </p>
                            )}
                            {b.status === "rejected" && (
                              <p className="text-xs text-rose-600">Borrow request was not approved</p>
                            )}
                          </div>
                          <span
                            className={`w-fit rounded-lg px-2.5 py-1 text-xs font-medium ${
                              b.status === "returned"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-rose-100 text-rose-800"
                            }`}
                          >
                            {b.status === "returned" ? "Returned" : "Rejected"}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                  {history.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setShowAllHistory((s) => !s)}
                      className="mt-3 text-sm font-medium text-brand-800 underline decoration-brand-200 underline-offset-2"
                    >
                      {showAllHistory ? "Show less" : "View all history"}
                    </button>
                  )}
                </>
              )}
            </SectionCard>
          </>
        )}
      </main>
    </div>
  );
}
