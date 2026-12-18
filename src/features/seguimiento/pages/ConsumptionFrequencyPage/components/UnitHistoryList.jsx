/*
 * Unidades anteriores con promedio calculado, tal como las entrega el
 * backend (RF-57). No incluye unidades sin datos: no se presenta como la
 * lista completa del programa.
 */
export function UnitHistoryList({ history }) {
  return (
    <section aria-labelledby="historial-unidades-titulo" className="flex flex-col gap-[var(--space-3)]">
      <div className="flex flex-col gap-[var(--space-1)]">
        <h2
          id="historial-unidades-titulo"
          className="m-0 text-[length:var(--font-size-lg)] font-bold text-[var(--text-primary)]"
        >
          Otras unidades
        </h2>
        <p className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
          Unidades con promedio calculado. Las unidades sin datos no aparecen aquí.
        </p>
      </div>

      <ul className="m-0 flex list-none flex-col gap-[var(--space-2)] p-0">
        {history.map((entry) => (
          <li
            key={entry.id}
            className="flex items-center justify-between gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)] px-[var(--space-4)] py-[var(--space-3)]"
          >
            <span className="font-semibold text-[var(--text-primary)]">{entry.label}</span>
            <span className="text-right text-[length:var(--font-size-sm)] text-[var(--text-secondary)] tabular-nums">
              Promedio: {entry.averageText}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
