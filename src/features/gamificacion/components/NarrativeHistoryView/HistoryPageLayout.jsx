// Marco común de las dos páginas de historial.
export function HistoryPageLayout({ title, description, children }) {
  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-[var(--space-6)] px-[var(--space-4)] py-[var(--space-6)] md:px-[var(--space-7)] md:py-[var(--space-8)]">
      <header className="flex flex-col gap-[var(--space-1)]">
        <p className="m-0 text-[length:var(--font-size-xs)] font-bold tracking-[var(--letter-spacing-wide)] text-[var(--brand-600)] uppercase">
          Administración
        </p>
        <h1 className="m-0 text-[length:var(--font-size-2xl)] font-extrabold text-[var(--text-primary)] md:text-[length:var(--font-size-3xl)]">
          {title}
        </h1>
        <p className="m-0 max-w-[640px] text-[length:var(--font-size-md)] text-[var(--text-secondary)]">
          {description}
        </p>
      </header>
      {children}
    </div>
  );
}
