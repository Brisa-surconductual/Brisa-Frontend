import { HISTORY_ANCHOR } from '../../../types/progressSummary.js';

/*
 * Unidades anteriores con promedio calculado, tal como las entrega el
 * backend (RF-57). No incluye unidades sin datos: no se presenta como la
 * lista completa del programa. Es también el destino «Histórico de
 * consumo» de «Mi progreso» (RF-73), por eso existe aunque esté vacía.
 */
export function UnitHistoryList({ history }) {
  return (
    <section
      id={HISTORY_ANCHOR}
      tabIndex={-1}
      aria-labelledby="historial-unidades-titulo"
      className="flex scroll-mt-[88px] flex-col gap-[var(--space-3)] focus:outline-none"
    >
      <div className="flex flex-col gap-[var(--space-1)]">
        <h2
          id="historial-unidades-titulo"
          className="m-0 text-[length:var(--font-size-lg)] font-bold text-[var(--text-primary)]"
        >
          Otras unidades
        </h2>
        <p className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
          {history.length > 0
            ? 'Unidades con promedio calculado. Las unidades sin datos no aparecen aquí.'
            : 'Todavía no hay otras unidades con promedio calculado.'}
        </p>
      </div>

      {history.length > 0 && (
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
      )}
    </section>
  );
}
