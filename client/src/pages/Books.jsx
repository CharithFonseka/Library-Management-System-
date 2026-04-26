import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../api/axios.js";
import { useAuth } from "../context/AuthContext.jsx";
import Navbar from "../components/Navbar.jsx";
import BookCard from "../components/BookCard.jsx";
import BookGridSkeleton from "../components/BookGridSkeleton.jsx";
import PageHeader from "../components/PageHeader.jsx";

const PAGE_SIZE = 12;

const GENRES = [
  "",
  "Fiction",
  "Non-Fiction",
  "Science",
  "Technology",
  "History",
  "Business",
  "Self-Help",
  "Psychology",
  "Biography",
  "Other",
  "General",
];

export default function Books() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [books, setBooks] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalBooks, setTotalBooks] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [genre, setGenre] = useState("");
  const [loading, setLoading] = useState(true);
  const [borrowingId, setBorrowingId] = useState(null);
  const [loanPolicy, setLoanPolicy] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const fetchBooks = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE),
        });
        if (debouncedSearch.trim()) params.set("search", debouncedSearch.trim());
        if (genre) params.set("genre", genre);
        const { data } = await api.get(`/api/books?${params}`);
        setBooks(data.books || []);
        setTotalPages(data.totalPages || 1);
        setCurrentPage(data.currentPage || 1);
        setTotalBooks(data.totalBooks ?? 0);
        if (data.loanPolicy) setLoanPolicy(data.loanPolicy);
      } catch (err) {
        toast.error(err.response?.data?.message || "Failed to load books");
        setBooks([]);
        setTotalBooks(0);
      } finally {
        setLoading(false);
      }
    },
    [debouncedSearch, genre]
  );

  useEffect(() => {
    fetchBooks(1);
  }, [fetchBooks]);

  const handlePage = (next) => {
    if (next < 1 || next > totalPages) return;
    setCurrentPage(next);
    fetchBooks(next);
  };

  const onBorrow = async (bookId) => {
    setBorrowingId(bookId);
    try {
      const { data } = await api.post("/api/borrows/borrow", { bookId });
      if (data.loanPolicy) setLoanPolicy(data.loanPolicy);
      const p = data.loanPolicy;
      if (p) {
        const sym = p.currencySymbol || "$";
        const rate = p.fineRateLabel ?? `${sym}${Number(p.overdueFinePerDay).toFixed(2)}/day`;
        toast.success(
          `Request sent. ${p.loanPeriodDays}-day loan if approved. Late fee ${rate} after the due time.`
        );
      } else {
        toast.success("Request sent. A librarian will approve it.");
      }
      await fetchBooks(currentPage);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not submit request");
    } finally {
      setBorrowingId(null);
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm("Delete this book? This cannot be undone.")) return;
    try {
      await api.delete(`/api/books/${id}`);
      toast.success("Book removed from the catalog");
      setBooks((prev) => prev.filter((b) => b._id !== id));
      setTotalBooks((t) => Math.max(0, t - 1));
    } catch (err) {
      toast.error(err.response?.data?.message || "Delete failed");
    }
  };

  const hasFilters = Boolean(debouncedSearch.trim() || genre);
  const rangeStart = totalBooks === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(currentPage * PAGE_SIZE, totalBooks);

  const clearFilters = () => {
    setSearch("");
    setGenre("");
  };

  return (
    <div className="min-h-screen pb-12">
      <Navbar />
      <main
        id="main-content"
        tabIndex={-1}
        className="page-container max-w-6xl outline-none"
        aria-busy={loading}
        aria-labelledby="page-title"
      >
        <PageHeader
          compact
          title="Discover books"
          subtitle={
            isAdmin
              ? "Review the live catalog. Borrow approvals and returns are handled on the Admin page."
              : "Filter by title, author, or genre. A borrow only starts after a librarian approves your request."
          }
        />

        {loading && books.length > 0 && (
          <p className="mt-1 text-xs text-slate-500" aria-live="polite">
            Updating results…
          </p>
        )}

        <section
          className="mt-4 card-elevated p-3 sm:p-4"
          role="search"
          aria-label="Search and filter the catalog"
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
            <div className="min-w-0 flex-1">
              <label className="label-text" htmlFor="book-search">
                Search
              </label>
              <div className="relative">
                <span
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  aria-hidden
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M21 21l-4.35-4.35M11 18a7 7 0 100-14 7 7 0 000 14z"
                    />
                  </svg>
                </span>
                <input
                  id="book-search"
                  className="input-field py-2 pl-10 text-sm"
                  placeholder="Title or author…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  autoComplete="off"
                />
              </div>
            </div>
            <div className="w-full min-w-0 sm:max-w-xs">
              <label className="label-text" htmlFor="genre-filter">
                Genre
              </label>
              <select
                id="genre-filter"
                className="input-field cursor-pointer py-2 text-sm"
                value={genre}
                onChange={(e) => {
                  setGenre(e.target.value);
                  setCurrentPage(1);
                }}
              >
                {GENRES.map((g) => (
                  <option key={g || "all"} value={g}>
                    {g || "All genres"}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {!isAdmin && loanPolicy && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-brand-200/60 bg-gradient-to-r from-brand-50/80 to-white px-3 py-2.5 text-xs text-slate-800 shadow-sm sm:text-sm">
            <span className="mt-0.5 text-base" aria-hidden>
              ℹ️
            </span>
            <p>
              <span className="font-semibold text-brand-900">Loans &amp; late fees: </span>
              {loanPolicy.loanPeriodDays}-day loan after staff approval. If you return after the due time, the late
              fee is{" "}
              <span className="font-semibold tabular-nums text-brand-900">
                {loanPolicy.fineRateLabel ?? `${loanPolicy.currencySymbol}${Number(loanPolicy.overdueFinePerDay).toFixed(2)}/day`}
              </span>{" "}
              (per day or part-day) until the book is back.
            </p>
          </div>
        )}

        {totalBooks > 0 && (
          <p className="mt-3 text-xs text-slate-600" aria-live="polite">
            <span className="font-medium text-slate-800">
              {rangeStart}–{rangeEnd} of {totalBooks}
            </span>{" "}
            {totalBooks === 1 ? "title" : "titles"}
            {hasFilters ? " (filtered)" : ""}
          </p>
        )}

        {loading && books.length === 0 ? (
          <BookGridSkeleton count={8} />
        ) : books.length === 0 ? (
          <div className="card-elevated mt-5 flex flex-col items-center py-12 text-center">
            <div
              className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-2xl"
              aria-hidden
            >
              📭
            </div>
            <h2 className="font-display text-base font-semibold text-slate-800">No books match</h2>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              {hasFilters
                ? "Try different keywords, pick another genre, or clear your filters below."
                : "There are no titles in the catalog yet, or they may be loading — check back soon."}
            </p>
            {hasFilters && (
              <button type="button" onClick={clearFilters} className="btn-secondary mt-4 text-sm">
                Clear search and filters
              </button>
            )}
          </div>
        ) : (
          <div
            className={`mt-5 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${
              loading && books.length > 0 ? "pointer-events-none opacity-60" : ""
            }`}
            aria-label="Search results"
          >
            {books.map((book) => (
              <BookCard
                key={book._id}
                book={book}
                isAdmin={isAdmin}
                loanPolicy={!isAdmin ? loanPolicy : undefined}
                isBorrowing={borrowingId === book._id}
                onBorrow={onBorrow}
                onDelete={onDelete}
              />
            ))}
          </div>
        )}

        {!loading && books.length > 0 && (
          <nav
            className="mt-6 flex flex-col items-center gap-2 sm:flex-row sm:justify-center"
            aria-label="Catalog pages"
          >
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200/80 bg-white p-1 shadow-sm">
              <button
                type="button"
                disabled={currentPage <= 1 || loading}
                onClick={() => handlePage(currentPage - 1)}
                className="rounded-xl border-0 bg-transparent px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Go to previous page"
              >
                Previous
              </button>
              <span className="px-2 text-sm font-medium text-slate-600">
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages || loading}
                onClick={() => handlePage(currentPage + 1)}
                className="rounded-xl border-0 bg-transparent px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Go to next page"
              >
                Next
              </button>
            </div>
          </nav>
        )}
      </main>
    </div>
  );
}
