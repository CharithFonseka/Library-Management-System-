export default function LoadingSpinner({ size = "md", message = "Loading…" }) {
  if (size === "full") {
    return (
      <div className="flex min-h-[36vh] flex-col items-center justify-center gap-3 py-10" role="status">
        <div
          className="h-10 w-10 animate-spin rounded-full border-2 border-brand-100 border-t-brand-600"
          aria-hidden
        />
        <p className="text-sm font-medium text-slate-600">{message}</p>
      </div>
    );
  }
  const dim = size === "sm" ? "h-4 w-4 border" : "h-6 w-6 border-2";
  return (
    <div
      className={`${dim} inline-block animate-spin rounded-full border-brand-200 border-t-brand-700 align-middle`}
      role="presentation"
      aria-hidden
    />
  );
}
