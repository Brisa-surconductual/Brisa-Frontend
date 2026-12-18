/*
 * Alternativa accesible de la gráfica (RF-57): cada fecha con su valor en
 * texto. Plegada por defecto para no alargar la pantalla en móvil; el
 * `<details>` nativo se abre con teclado.
 */
export function DailyConsumptionTable({ days }) {
  return (
    <details className="rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)]">
      <summary className="cursor-pointer px-[var(--space-4)] py-[var(--space-3)] text-[length:var(--font-size-sm)] font-bold text-[var(--brand-700)]">
        Ver los valores de cada día
      </summary>

      <div className="overflow-x-auto px-[var(--space-4)] pb-[var(--space-3)]">
        <table className="w-full border-collapse text-left text-[length:var(--font-size-sm)]">
          <caption className="sr-only">Vapeos reportados en los últimos 14 días</caption>
          <thead>
            <tr className="text-[var(--text-secondary)]">
              <th scope="col" className="py-[var(--space-2)] pr-[var(--space-3)] font-semibold">
                Fecha
              </th>
              <th scope="col" className="py-[var(--space-2)] font-semibold">
                Reporte
              </th>
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <tr key={day.date} className="border-t border-[var(--surface-border)]">
                <th
                  scope="row"
                  className="py-[var(--space-2)] pr-[var(--space-3)] font-normal text-[var(--text-primary)]"
                >
                  {day.longLabel}
                </th>
                <td className="py-[var(--space-2)] text-[var(--text-primary)] tabular-nums">
                  {day.text}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
