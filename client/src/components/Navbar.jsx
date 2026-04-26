import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const navItem = (active) =>
  `rounded-full px-4 py-2 text-sm font-medium transition ${
    active
      ? "bg-white/20 text-white shadow-sm"
      : "text-slate-200/95 hover:bg-white/10 hover:text-white"
  }`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  if (!user) return null;

  const isAdmin = user.role === "admin";
  const initial = (user.name || "?").charAt(0).toUpperCase();

  const links = (
    <>
      <Link
        to="/books"
        className={navItem(pathname === "/books")}
        aria-current={pathname === "/books" ? "page" : undefined}
        onClick={() => setOpen(false)}
      >
        Browse
      </Link>
      {!isAdmin && (
        <Link
          to="/my-books"
          className={navItem(pathname === "/my-books")}
          aria-current={pathname === "/my-books" ? "page" : undefined}
          onClick={() => setOpen(false)}
        >
          My books
        </Link>
      )}
      {isAdmin && (
        <Link
          to="/admin"
          className={navItem(pathname === "/admin")}
          aria-current={pathname === "/admin" ? "page" : undefined}
          onClick={() => setOpen(false)}
        >
          Admin
        </Link>
      )}
    </>
  );

  return (
    <header className="relative sticky top-0 z-40 border-b border-white/10 bg-gradient-to-r from-brand-900 via-brand-800 to-[#2a4a6e] shadow-nav">
      <a href="#main-content" className="skip-to-main">
        Skip to main content
      </a>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          to={isAdmin ? "/admin" : "/books"}
          className="flex min-w-0 items-center gap-2.5"
          onClick={() => setOpen(false)}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-lg text-white shadow-sm">
            📚
          </span>
          <div className="min-w-0">
            <span className="block truncate font-display text-base font-semibold text-white sm:text-lg">
              LibraryMS
            </span>
            <span className="hidden text-xs text-slate-300/90 sm:block">Catalog &amp; loans</span>
          </div>
        </Link>
        <nav className="hidden items-center gap-1 md:flex">{links}</nav>
        <div className="hidden items-center gap-3 md:flex">
          <div className="flex items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-sm font-semibold text-white">
              {initial}
            </span>
            <span className="max-w-[140px] truncate pr-1 text-sm text-slate-100" title={user.name}>
              {user.name}
            </span>
          </div>
          <button
            type="button"
            onClick={logout}
            className="rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/20"
          >
            Log out
          </button>
        </div>
        <div className="flex items-center gap-2 md:hidden">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-sm font-semibold text-white">
            {initial}
          </span>
          <button
            type="button"
            onClick={logout}
            className="rounded-full border border-white/30 px-3 py-1.5 text-xs font-medium text-white"
            title="Log out"
          >
            Log out
          </button>
          <button
            type="button"
            className="rounded-lg p-2 text-white"
            aria-label="Open menu"
            onClick={() => setOpen((o) => !o)}
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {open ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t border-white/10 bg-brand-900/95 px-4 py-3 md:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1">{links}</div>
        </div>
      )}
    </header>
  );
}
