import { formatearFechaHoraBogota } from '../../../utils/formatearFechaHoraBogota.js';

// RF-46: solo lectura. El texto va como hijo de React, nunca como HTML.
export function HistoryEntryCard({ entrada }) {
  const { texto, etiquetaEstado, nivel, noSeguro, fechaHoraRegistro } = entrada;

  return (
    <article className="flex flex-col gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-4)]">
      <time
        dateTime={fechaHoraRegistro}
        className="text-[length:var(--font-size-sm)] font-semibold text-[var(--text-secondary)]"
      >
        {formatearFechaHoraBogota(fechaHoraRegistro)}
      </time>

      <p className="m-0 break-words whitespace-pre-wrap text-[var(--text-primary)]">
        {texto}
      </p>

      <dl className="m-0 flex flex-wrap gap-[var(--space-2)] text-[length:var(--font-size-sm)] text-[var(--text-primary)]">
        {[
          ['Estado emocional', etiquetaEstado],
          ['Nivel de deseo de consumo', noSeguro ? 'No estoy seguro' : nivel],
        ].map(([nombre, valor]) => (
          <div
            key={nombre}
            className="rounded-[var(--radius-md)] border border-[var(--surface-border)] px-[var(--space-2)] py-[var(--space-1)]"
          >
            {/* En línea: a 360 px el texto fluye y no se parte en columnas. */}
            <dt className="inline text-[var(--text-secondary)]">
              {nombre}:
            </dt>{' '}
            <dd className="m-0 inline font-semibold">{valor}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
