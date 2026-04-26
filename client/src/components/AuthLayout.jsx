import { Link } from "react-router-dom";

export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="relative flex min-h-screen flex-col">
      <div
        className="absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-brand-800/25 via-brand-600/10 to-transparent"
        aria-hidden
      />
      <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-6">
        <div className="mb-8 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-sm font-medium text-brand-800 shadow-sm ring-1 ring-slate-200/80 backdrop-blur transition hover:bg-white"
          >
            <span className="text-lg" aria-hidden>
              📚
            </span>
            LibraryMS
          </Link>
          <h1 className="mt-4 font-display text-2xl font-bold text-slate-900 sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-slate-600">{subtitle}</p>}
        </div>
        <div className="card-elevated w-full max-w-md p-8 shadow-card-lg sm:p-9">{children}</div>
        <p className="mt-8 text-center text-xs text-slate-500">LibraryMS · secure sign-in</p>
      </div>
    </div>
  );
}
