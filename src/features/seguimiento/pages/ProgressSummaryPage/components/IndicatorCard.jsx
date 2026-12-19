import {
  CalendarCheck,
  Clock,
  Gauge,
  Heart,
  Info,
  Target,
  TrendingUp,
} from 'lucide-react';

import { CARD_CLASS } from '../../../components/ConsumptionSummary/cardClass.js';
import { INDICATOR_STATE } from '../../../types/consumptionFrequency.js';
import {
  SUMMARY_INDICATOR as I,
  SUMMARY_TEXT,
} from '../../../types/progressSummary.js';

const ICON = Object.freeze({
  [I.STREAK]: CalendarCheck,
  [I.TREND]: TrendingUp,
  [I.ADHERENCE]: Target,
  [I.EMOTION]: Heart,
  [I.LAST_PROGRESS]: Gauge,
});

// El estado se comunica con texto e ícono, nunca solo con color.
const STATE_TONE = Object.freeze({
  [INDICATOR_STATE.OUTDATED]:
    'border-[var(--warning-border)] bg-[var(--warning-bg)] text-[var(--warning-text)]',
  [INDICATOR_STATE.CALCULATING]:
    'border-[var(--info-border)] bg-[var(--info-bg)] text-[var(--info-text)]',
  [INDICATOR_STATE.CALCULATION_ERROR]:
    'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]',
});

const PILL =
  'inline-flex items-center gap-[var(--space-1)] rounded-[var(--radius-full)] border px-[var(--space-2)] py-[2px] text-[length:var(--font-size-xs)] font-bold';

export function StateBadge({ indicator }) {
  if (!indicator.stateBadge) return null;

  return (
    <span className={`${PILL} shrink-0 ${STATE_TONE[indicator.state]}`}>
      <Info size={14} strokeWidth={1.8} aria-hidden="true" />
      {indicator.stateBadge}
    </span>
  );
}

export function LastCalculation({ text }) {
  if (!text) return null;

  return (
    <p className="m-0 mt-auto flex items-start gap-[var(--space-1)] text-[length:var(--font-size-xs)] text-[var(--text-secondary)]">
      <Clock size={14} strokeWidth={1.7} aria-hidden="true" className="mt-[2px] shrink-0" />
      {SUMMARY_TEXT.lastCalculation(text)}
    </p>
  );
}

function IndicatorValue({ indicator }) {
  if (indicator.emptyText) {
    return <p className="m-0 text-pretty text-[var(--text-secondary)]">{indicator.emptyText}</p>;
  }

  return (
    <>
      {indicator.valueText && (
        <p className="m-0 text-[length:var(--font-size-xl)] font-bold text-[var(--text-primary)] tabular-nums">
          {indicator.valueText}
        </p>
      )}

      {indicator.chips.length > 0 && (
        <ul className="m-0 flex list-none flex-wrap gap-[var(--space-2)] p-0">
          {indicator.chips.map((label) => (
            <li
              key={label}
              className="rounded-[var(--radius-full)] border border-[var(--brand-200)] bg-[var(--brand-50)] px-[var(--space-3)] py-[var(--space-1)] font-bold text-[var(--brand-700)]"
            >
              {label}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/*
 * RF-73: un indicador del resumen tal como lo persiste M05. Muestra el
 * valor, si es provisional o definitivo, su estado de cálculo y la fecha
 * del último cálculo solo cuando existe. Sin datos, lo dice sin ceros.
 */
export function IndicatorCard({ indicator }) {
  const Icon = ICON[indicator.id];
  const titleId = `indicador-${indicator.id}`;

  return (
    <section aria-labelledby={titleId} className={CARD_CLASS}>
      <div className="flex flex-wrap items-start justify-between gap-[var(--space-2)]">
        <h2
          id={titleId}
          className="m-0 flex items-center gap-[var(--space-2)] text-[length:var(--font-size-md)] font-semibold text-[var(--text-secondary)]"
        >
          <Icon size={20} strokeWidth={1.7} aria-hidden="true" className="shrink-0 text-[var(--brand-700)]" />
          {indicator.title}
        </h2>
        <StateBadge indicator={indicator} />
      </div>

      <div className="flex flex-col gap-[var(--space-2)]">
        <IndicatorValue indicator={indicator} />

        {indicator.badge && (
          <span className={`${PILL} self-start border-[var(--brand-200)] bg-[var(--brand-50)] text-[var(--brand-700)]`}>
            {indicator.badge}
          </span>
        )}

        {indicator.valueType && (
          <p className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
            <span className={`${PILL} border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-primary)]`}>
              {indicator.valueType.label}
            </span>{' '}
            {indicator.valueType.detail}
          </p>
        )}

        {indicator.details.map((text) => (
          <p key={text} className="m-0 text-pretty text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
            {text}
          </p>
        ))}
      </div>

      <LastCalculation text={indicator.lastCalculationText} />
    </section>
  );
}
