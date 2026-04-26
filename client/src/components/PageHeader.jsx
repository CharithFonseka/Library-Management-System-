export default function PageHeader({ title, subtitle, children, className = "", compact = false }) {
  return (
    <div
      className={`flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between ${className}`}
    >
      <div>
        <h1
          id="page-title"
          className={`font-display font-bold tracking-tight text-slate-900 ${
            compact ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl"
          }`}
        >
          {title}
        </h1>
        {subtitle && (
          <p
            className={`mt-1 max-w-2xl text-slate-600 leading-relaxed ${
              compact ? "text-xs sm:text-sm" : "text-sm"
            }`}
          >
            {subtitle}
          </p>
        )}
      </div>
      {children ? <div className="shrink-0">{children}</div> : null}
    </div>
  );
}
