import { CircleCheck, Hourglass, Info } from 'lucide-react';

import {
  EMOTION_HISTORY_TEXT as E,
  HISTORY_TEXT as T,
  INDICATOR_INFO,
} from '../../../types/indicatorHistory.js';

const PILL =
  'inline-flex shrink-0 items-center gap-[var(--space-1)] rounded-[var(--radius-full)] border px-[var(--space-2)] py-[2px] text-[length:var(--font-size-xs)] font-bold';

// Provisional o definitivo con texto e ícono, no solo con color.
function ValueTypeBadge({ unit }) {
  const Icon = unit.provisional ? Hourglass : CircleCheck;
  const tone = unit.provisional
    ? 'border-[var(--info-border)] bg-[var(--info-bg)] text-[var(--info-text)]'
    : 'border-[var(--brand-200)] bg-[var(--brand-50)] text-[var(--brand-700)]';

  return (
    <span className={`${PILL} ${tone}`}>
      <Icon size={14} strokeWidth={1.8} aria-hidden="true" />
      {unit.valueTypeText}
    </span>
  );
}

/*
 * Distribución de estados de la unidad, en el orden del backend (mayor
 * porcentaje primero). Los predominantes se marcan con texto y peso, no
 * solo con color; con empate se marcan todos.
 */
function EmotionDistribution({ emotion }) {
  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      <p className="m-0 font-bold text-[var(--text-primary)]">
        {emotion.predominantLabels.join(', ')}
      </p>
      {emotion.tie && (
        <p className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">{E.tie}</p>
      )}

      {emotion.distribution.length > 0 && (
        <ul aria-label={E.distribution} className="m-0 flex list-none flex-col gap-[var(--space-2)] p-0">
          {emotion.distribution.map((entry, index) => (
            // Lista fija de una respuesta: el índice es estable.
            <li key={`${index}-${entry.label}`} className="flex flex-col gap-[2px]">
              <span className="flex items-baseline justify-between gap-[var(--space-2)] text-[length:var(--font-size-sm)]">
                <span
                  className={
                    entry.predominant
                      ? 'font-bold text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)]'
                  }
                >
                  {entry.label}
                  {entry.predominant && (
                    <span className="ml-[var(--space-1)] text-[length:var(--font-size-xs)] font-bold text-[var(--brand-700)]">
                      · {E.predominant}
                    </span>
                  )}
                </span>
                <span className="text-[var(--text-primary)] tabular-nums">{entry.percentText}</span>
              </span>
              <span aria-hidden="true" className="h-[6px] w-full rounded-[var(--radius-full)] bg-[var(--neutral-100)]">
                <span
                  className={`block h-full rounded-[var(--radius-full)] ${
                    entry.predominant ? 'bg-[var(--brand-600)]' : 'bg-[var(--brand-300)]'
                  }`}
                  style={{ width: `${entry.percent}%` }}
                />
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function UnitValue({ indicator, unit }) {
  if (!unit.available) {
    return (
      <div className="flex flex-col gap-[2px]">
        <p className="m-0 font-bold text-[var(--text-secondary)]">{T.noValue}</p>
        <p className="m-0 text-[length:var(--font-size-sm)] text-pretty text-[var(--text-secondary)]">
          {unit.causeText}
        </p>
      </div>
    );
  }

  if (unit.emotion) return <EmotionDistribution emotion={unit.emotion} />;

  return (
    <p className="m-0 flex flex-wrap items-baseline gap-x-[var(--space-2)]">
      <span className="text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
        {INDICATOR_INFO[indicator].valueLabel}:
      </span>
      <span className="text-[length:var(--font-size-lg)] font-bold text-[var(--text-primary)] tabular-nums">
        {unit.valueText}
      </span>
    </p>
  );
}

export function UnitHistoryItem({ indicator, unit }) {
  return (
    <li className="flex flex-col gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-4)]">
      <div className="flex flex-wrap items-start justify-between gap-[var(--space-2)]">
        <div className="flex min-w-0 flex-col">
          <h3 className="m-0 text-[length:var(--font-size-md)] font-bold break-words text-[var(--text-primary)]">
            {unit.name}
          </h3>
          <p className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
            {T.period(unit.periodText)}
          </p>
        </div>
        <ValueTypeBadge unit={unit} />
      </div>

      <UnitValue indicator={indicator} unit={unit} />

      {unit.details.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-[2px] p-0 text-[length:var(--font-size-sm)] text-pretty text-[var(--text-secondary)]">
          {unit.details.map((detail) => (
            <li key={detail}>{detail}</li>
          ))}
        </ul>
      )}

      {unit.message && (
        <p className="m-0 flex items-start gap-[var(--space-1)] text-[length:var(--font-size-sm)] text-pretty text-[var(--text-secondary)]">
          <Info size={16} strokeWidth={1.7} aria-hidden="true" className="mt-[2px] shrink-0" />
          {unit.message}
        </p>
      )}
    </li>
  );
}
