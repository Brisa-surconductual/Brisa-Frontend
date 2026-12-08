import { CalendarClock } from 'lucide-react';

import { formatAuditTimestamp } from '../../utils/formatAuditTimestamp.js';
import { cravingLabel, wordCountLabel } from '../../utils/participantDiaryLabels.js';

/*
 * Entradas del diario de un participante (RF-48, RF-52), solo lectura.
 * Recibe las entradas ya reducidas a los campos del contrato
 * (services/participantDiary.js), en el orden del backend (de la más
 * reciente a la más antigua). En pantallas anchas, tabla accesible; en
 * las estrechas, las mismas entradas como tarjetas. El texto se muestra
 * completo y sin modificar, como texto React (nunca como HTML).
 */
const dateLabel = (value) => formatAuditTimestamp(value) ?? 'Fecha no disponible';

const TEXT_CLASS =
  'm-0 whitespace-pre-wrap [overflow-wrap:anywhere] text-[length:var(--font-size-sm)] leading-[var(--line-height-relaxed)] text-[var(--text-primary)]';

const CELL = 'px-[var(--space-3)] py-[var(--space-3)] align-top';

function EntryTable({ entries }) {
  return (
    <div className="overflow-x-auto rounded-[var(--radius-xl)] border border-[var(--surface-border)] bg-[var(--surface-card)] shadow-[var(--shadow-sm)]">
      <table className="w-full border-collapse text-left text-[length:var(--font-size-sm)]">
        <caption className="sr-only">
          Entradas del diario del participante, de la más reciente a la más antigua. Solo lectura.
        </caption>
        <thead>
          <tr className="border-b border-[var(--surface-border)] text-[length:var(--font-size-xs)] text-[var(--text-secondary)]">
            <th scope="col" className={`${CELL} w-[170px] font-bold`}>Fecha y hora (Colombia)</th>
            <th scope="col" className={`${CELL} w-[150px] font-bold`}>Estado emocional</th>
            <th scope="col" className={`${CELL} w-[140px] font-bold`}>Deseo de consumo</th>
            <th scope="col" className={`${CELL} font-bold`}>Entrada</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.id} className="border-b border-[var(--surface-border)] last:border-b-0">
              <th scope="row" className={`${CELL} font-semibold text-[var(--text-primary)] tabular-nums`}>
                <time dateTime={entry.recordedAt}>{dateLabel(entry.recordedAt)}</time>
              </th>
              <td className={`${CELL} text-[var(--text-primary)]`}>{entry.emotionLabel}</td>
              <td className={`${CELL} text-[var(--text-primary)]`}>{cravingLabel(entry)}</td>
              <td className={CELL}>
                <p className={TEXT_CLASS}>{entry.text}</p>
                <p className="mt-[var(--space-2)] mb-0 text-[length:var(--font-size-xs)] text-[var(--text-muted)]">
                  {wordCountLabel(entry.wordCount)}
                </p>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EntryCard({ entry }) {
  return (
    <article
      aria-label={`Entrada del ${dateLabel(entry.recordedAt)}`}
      className="flex flex-col gap-[var(--space-3)] rounded-[var(--radius-xl)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-4)] shadow-[var(--shadow-sm)]"
    >
      <p className="m-0 inline-flex items-center gap-[var(--space-2)] text-[length:var(--font-size-sm)] font-bold text-[var(--text-primary)] tabular-nums">
        <CalendarClock size={16} strokeWidth={1.8} aria-hidden="true" className="shrink-0 text-[var(--brand-600)]" />
        <time dateTime={entry.recordedAt}>{dateLabel(entry.recordedAt)}</time>
        <span className="sr-only"> (hora de Colombia)</span>
      </p>

      <dl className="m-0 grid grid-cols-1 gap-[var(--space-2)] text-[length:var(--font-size-sm)] min-[360px]:grid-cols-2">
        <div className="flex flex-col gap-[2px]">
          <dt className="text-[var(--text-secondary)]">Estado emocional</dt>
          <dd className="m-0 font-bold text-[var(--text-primary)]">{entry.emotionLabel}</dd>
        </div>
        <div className="flex flex-col gap-[2px]">
          <dt className="text-[var(--text-secondary)]">Deseo de consumo</dt>
          <dd className="m-0 font-bold text-[var(--text-primary)]">{cravingLabel(entry)}</dd>
        </div>
      </dl>

      <div className="flex flex-col gap-[var(--space-1)] border-t border-[var(--surface-border)] pt-[var(--space-3)]">
        <p className="m-0 text-[length:var(--font-size-xs)] font-bold text-[var(--text-secondary)]">
          Entrada · {wordCountLabel(entry.wordCount)}
        </p>
        <p className={TEXT_CLASS}>{entry.text}</p>
      </div>
    </article>
  );
}

export function ParticipantDiaryEntries({ entries }) {
  return (
    <>
      <div className="hidden lg:block">
        <EntryTable entries={entries} />
      </div>

      <ul className="m-0 flex list-none flex-col gap-[var(--space-3)] p-0 lg:hidden">
        {entries.map((entry) => (
          <li key={entry.id}>
            <EntryCard entry={entry} />
          </li>
        ))}
      </ul>
    </>
  );
}
