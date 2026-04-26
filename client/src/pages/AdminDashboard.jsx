import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../api/axios.js";
import Navbar from "../components/Navbar.jsx";
import PageHeader from "../components/PageHeader.jsx";
import LoadingSpinner from "../components/LoadingSpinner.jsx";
import AddBookModal from "../components/AddBookModal.jsx";
import BooksByGenreWidget from "../components/BooksByGenreWidget.jsx";

function formatDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [books, setBooks] = useState([]);
  const [onLoan, setOnLoan] = useState([]);
  const [pendingBorrow, setPendingBorrow] = useState([]);
  const [pendingReturn, setPendingReturn] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editBook, setEditBook] = useState(null);
  const [imgErr, setImgErr] = useState({});
  const [pending, setPending] = useState(null);
  const [loanPolicy, setLoanPolicy] = useState(null);
  const [genreStats, setGenreStats] = useState([]);
  const [genreUpdatedAt, setGenreUpdatedAt] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [
        statsRes,
        booksRes,
        genreRes,
        borrowedRes,
        pbRes,
        prRes,
      ] = await Promise.all([
        api.get("/api/borrows/stats"),
        api.get("/api/books?page=1&limit=200"),
        api.get("/api/books/stats/by-genre"),
        api.get("/api/borrows/all?status=borrowed&page=1&limit=200"),
        api.get("/api/borrows/all?status=pending_borrow&page=1&limit=200"),
        api.get("/api/borrows/all?status=pending_return&page=1&limit=200"),
      ]);
      setStats(statsRes.data);
      setBooks(booksRes.data.books || []);
      if (booksRes.data.loanPolicy) setLoanPolicy(booksRes.data.loanPolicy);
      setGenreStats(genreRes.data.genres || []);
      setGenreUpdatedAt(genreRes.data.updatedAt || null);
      setOnLoan(borrowedRes.data.borrows || []);
      setPendingBorrow(pbRes.data.borrows || []);
      setPendingReturn(prRes.data.borrows || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openAdd = () => {
    setEditBook(null);
    setModalOpen(true);
  };

  const openEdit = (book) => {
    setEditBook(book);
    setModalOpen(true);
  };

  const onDelete = async (id) => {
    if (!window.confirm("Delete this book? This cannot be undone.")) return;
    try {
      await api.delete(`/api/books/${id}`);
      toast.success("Book removed from the catalog");
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Delete failed");
    }
  };

  if (loading && !stats) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <LoadingSpinner size="full" message="Loading dashboard…" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-12">
      <Navbar />
      <main id="main-content" tabIndex={-1} className="page-container outline-none" aria-labelledby="page-title">
        <PageHeader
          title="Admin"
          subtitle="Handle borrow and return requests, keep the catalog and stock accurate."
        />
        {stats && (
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: "Total books", value: stats.totalBooks, icon: "📖", ring: "bg-rose-100 text-rose-700" },
              { label: "Members", value: stats.totalUsers, icon: "👥", ring: "bg-sky-100 text-sky-800" },
              { label: "Out / awaiting return", value: stats.activeborrows ?? 0, icon: "📤", ring: "bg-violet-100 text-violet-800" },
              { label: "Borrow to approve", value: stats.pendingBorrowRequests ?? 0, icon: "📩", ring: "bg-amber-100 text-amber-900" },
              { label: "Returns to confirm", value: stats.pendingReturnRequests ?? 0, icon: "↩", ring: "bg-cyan-100 text-cyan-900" },
              { label: "Returned today", value: stats.returnedToday, icon: "✅", ring: "bg-emerald-100 text-emerald-800" },
            ].map((c) => (
              <div
                key={c.label}
                className="card-elevated flex items-center gap-4 p-4 sm:p-5"
              >
                <span
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-xl ${c.ring}`}
                >
                  {c.icon}
                </span>
                <div>
                  <p className="font-display text-2xl font-bold tracking-tight text-slate-900">
                    {c.value}
                  </p>
                  <p className="text-sm text-slate-600">{c.label}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-10 flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-8">
          <div className="order-2 min-w-0 flex-1 space-y-10 lg:order-1">
        <h2 className="section-title">Borrow requests</h2>
        <p className="mt-1 text-sm text-slate-600">
          When you approve, a copy leaves stock and the{" "}
          {loanPolicy ? (
            <span className="font-medium text-slate-800">
              {loanPolicy.loanPeriodDays}-day
            </span>
          ) : (
            "14-day"
          )}{" "}
          loan starts. After the due time, late fee is{" "}
          {loanPolicy ? (
            <span className="font-medium text-slate-800">
              {loanPolicy.fineRateLabel ?? `${loanPolicy.currencySymbol}${Number(loanPolicy.overdueFinePerDay).toFixed(2)}/day`}
            </span>
          ) : (
            "charged per the library policy"
          )}{" "}
          until return.
        </p>
        <div className="mt-3 overflow-x-auto overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-brand-50/90 text-slate-800">
              <tr>
                <th className="p-2">Book</th>
                <th className="p-2">User</th>
                <th className="p-2">Email</th>
                <th className="p-2">Requested</th>
                <th className="p-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pendingBorrow.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-slate-500">
                    No pending borrow requests
                  </td>
                </tr>
              ) : (
                pendingBorrow.map((br) => {
                  const book = br.bookId;
                  const user = br.userId;
                  return (
                    <tr key={br._id} className="border-t border-slate-100">
                      <td className="p-2 max-w-[200px]">{book?.title}</td>
                      <td className="p-2">{user?.name}</td>
                      <td className="p-2 max-w-[180px] truncate text-slate-600">{user?.email}</td>
                      <td className="p-2">{formatDate(br.requestedAt)}</td>
                      <td className="p-2">
                        <button
                          type="button"
                          disabled={pending === br._id}
                          onClick={async () => {
                            setPending(br._id);
                            try {
                              await api.post(`/api/borrows/approve-borrow/${br._id}`);
                              toast.success("Borrow approved");
                              await load();
                            } catch (e) {
                              toast.error(e.response?.data?.message || "Approve failed");
                            } finally {
                              setPending(null);
                            }
                          }}
                          className="mr-2 text-sm text-emerald-700 hover:underline disabled:opacity-50"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={pending === br._id}
                          onClick={async () => {
                            if (!window.confirm("Reject this borrow request?")) return;
                            setPending(br._id);
                            try {
                              await api.post(`/api/borrows/reject-borrow/${br._id}`);
                              toast.success("Request rejected");
                              await load();
                            } catch (e) {
                              toast.error(e.response?.data?.message || "Reject failed");
                            } finally {
                              setPending(null);
                            }
                          }}
                          className="text-sm text-rose-600 hover:underline disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <h2 className="section-title mt-10">Return requests</h2>
        <p className="mt-1 text-sm text-slate-600">Confirm a physical return to put the copy back in “Available”.</p>
        <div className="mt-3 overflow-x-auto overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-brand-50/90 text-slate-800">
              <tr>
                <th className="p-2">Book</th>
                <th className="p-2">User</th>
                <th className="p-2">Return requested</th>
                <th className="p-2">Due</th>
                <th className="p-2" title="Accrued: days after due × rate per day (default $1.00)">
                  Late fee
                </th>
                <th className="p-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pendingReturn.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-slate-500">
                    No pending return confirmations
                  </td>
                </tr>
              ) : (
                pendingReturn.map((br) => {
                  const book = br.bookId;
                  const user = br.userId;
                  return (
                    <tr key={br._id} className="border-t border-cyan-50 bg-cyan-50/30">
                      <td className="p-2">{book?.title}</td>
                      <td className="p-2">
                        {user?.name} <span className="text-slate-500">({user?.email})</span>
                      </td>
                      <td className="p-2">{formatDate(br.returnRequestedAt)}</td>
                      <td className={`p-2 ${br.isOverdue ? "text-rose-600" : "text-slate-600"}`}>
                        {formatDate(br.dueDate)}
                      </td>
                      <td className="p-2 tabular-nums">
                        {br.isOverdue && br.overdueFine > 0 ? (
                          <span className="font-medium text-rose-800">
                            {br.fineCurrencySymbol || "$"}
                            {Number(br.overdueFine).toFixed(2)}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="p-2">
                        <button
                          type="button"
                          disabled={pending === `ret-${br._id}`}
                          onClick={async () => {
                            setPending(`ret-${br._id}`);
                            try {
                              await api.post(`/api/borrows/approve-return/${br._id}`);
                              toast.success("Return confirmed; copy restocked");
                              await load();
                            } catch (e) {
                              toast.error(e.response?.data?.message || "Action failed");
                            } finally {
                              setPending(null);
                            }
                          }}
                          className="mr-2 text-sm text-emerald-700 hover:underline disabled:opacity-50"
                        >
                          Confirm return
                        </button>
                        <button
                          type="button"
                          disabled={pending === `ret-${br._id}`}
                          onClick={async () => {
                            if (!window.confirm("Mark as still on loan? (rejects the return request)")) return;
                            setPending(`ret-${br._id}`);
                            try {
                              await api.post(`/api/borrows/reject-return/${br._id}`);
                              toast.success("Return request rejected; user still on loan");
                              await load();
                            } catch (e) {
                              toast.error(e.response?.data?.message || "Action failed");
                            } finally {
                              setPending(null);
                            }
                          }}
                          className="text-sm text-amber-700 hover:underline disabled:opacity-50"
                        >
                          Still on loan
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="section-title">All books</h2>
          <button
            type="button"
            onClick={openAdd}
            className="btn-primary w-full sm:w-auto"
          >
            + Add new book
          </button>
        </div>
        <div className="mt-3 overflow-x-auto overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-800">
              <tr>
                <th className="p-2 w-8">#</th>
                <th className="p-2">Cover</th>
                <th className="p-2">Title</th>
                <th className="p-2">Author</th>
                <th className="p-2">Genre</th>
                <th className="p-2" title="Total copies owned">
                  Total
                </th>
                <th className="p-2" title="On the shelf">
                  In stock
                </th>
                <th className="p-2" title="Borrow requests awaiting your approval">
                  Pending
                </th>
                <th className="p-2" title="With members (on loan or return pending)">
                  On loan
                </th>
                <th className="p-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {books.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-4 text-center text-slate-500">
                    No books
                  </td>
                </tr>
              ) : (
                books.map((b, i) => (
                  <tr key={b._id} className="border-t border-slate-100">
                    <td className="p-2">{i + 1}</td>
                    <td className="p-2">
                      <div className="h-12 w-9 overflow-hidden rounded bg-slate-200">
                        {b.coverUrl && !imgErr[b._id] ? (
                          <img
                            src={b.coverUrl}
                            alt=""
                            className="h-full w-full object-cover"
                            onError={() => setImgErr((p) => ({ ...p, [b._id]: true }))}
                          />
                        ) : (
                          <div className="h-full w-full" />
                        )}
                      </div>
                    </td>
                    <td className="p-2 max-w-[120px] truncate" title={b.title}>
                      {b.title}
                    </td>
                    <td className="p-2 max-w-[100px] truncate">{b.author}</td>
                    <td className="p-2">{b.genre}</td>
                    <td className="p-2 tabular-nums">{b.totalCopies}</td>
                    <td className="p-2 font-medium tabular-nums text-emerald-800">
                      {b.inStock ?? b.availableCopies}
                    </td>
                    <td className="p-2 font-medium tabular-nums text-amber-800">
                      {b.pendingBorrowCount ?? 0}
                    </td>
                    <td className="p-2 font-medium tabular-nums text-violet-800">
                      {b.onLoanCount ?? 0}
                    </td>
                    <td className="p-2">
                      <button
                        type="button"
                        onClick={() => openEdit(b)}
                        className="mr-2 text-blue-600 hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(b._id)}
                        className="text-rose-600 hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <h2 className="section-title mt-10">On loan (approved)</h2>
        <p className="mt-1 text-sm text-slate-600">Active loans only. Pending returns are listed in “Return requests” above.</p>
        <div className="mt-3 overflow-x-auto overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-brand-50/90 text-slate-800">
              <tr>
                <th className="p-2">Book title</th>
                <th className="p-2">Borrowed by</th>
                <th className="p-2">Email</th>
                <th className="p-2">Borrowed date</th>
                <th className="p-2">Due date</th>
                <th className="p-2" title="Accrued: days after due × rate per day (default $1.00)">
                  Late fee
                </th>
                <th className="p-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {onLoan.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-4 text-center text-slate-500">
                    No active loans (or all waiting return approval in the table above)
                  </td>
                </tr>
              ) : (
                onLoan.map((br) => {
                  const book = br.bookId;
                  const user = br.userId;
                  const overdue = br.isOverdue;
                  return (
                    <tr
                      key={br._id}
                      className={
                        overdue
                          ? "border-t border-slate-100 bg-rose-50"
                          : "border-t border-slate-100"
                      }
                    >
                      <td className="p-2 max-w-[140px] truncate">{book?.title}</td>
                      <td className="p-2">{user?.name}</td>
                      <td className="p-2 max-w-[160px] truncate text-slate-600">
                        {user?.email}
                      </td>
                      <td className="p-2 text-slate-600">{formatDate(br.borrowedAt)}</td>
                      <td className={`p-2 ${overdue ? "font-medium text-rose-600" : "text-slate-600"}`}>
                        {formatDate(br.dueDate)}
                      </td>
                      <td className="p-2 tabular-nums text-rose-800">
                        {overdue && br.overdueFine > 0
                          ? `${br.fineCurrencySymbol || "$"}${Number(br.overdueFine).toFixed(2)}`
                          : "—"}
                      </td>
                      <td className="p-2">
                        {overdue ? (
                          <span className="rounded bg-rose-200 px-2 py-0.5 text-xs text-rose-900">
                            Overdue
                          </span>
                        ) : (
                          <span className="rounded bg-blue-100 px-2 py-0.5 text-xs text-blue-800">
                            On loan
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
          </div>
          <aside className="order-1 w-full shrink-0 lg:order-2 lg:sticky lg:top-20 lg:max-w-sm xl:max-w-md">
            <BooksByGenreWidget genres={genreStats} updatedAt={genreUpdatedAt} />
          </aside>
        </div>
      </main>
      <AddBookModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditBook(null);
        }}
        onSuccess={load}
        editBook={editBook}
      />
    </div>
  );
}
