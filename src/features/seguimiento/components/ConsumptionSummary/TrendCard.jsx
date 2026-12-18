import { CircleHelp, MoveRight, TrendingDown, TrendingUp } from 'lucide-react';

import { TREND_VALUE } from '../../types/consumptionFrequency.js';

import { CARD_CLASS } from './cardClass.js';

const TREND_ICON = Object.freeze({
  [TREND_VALUE.REDUCTION]: TrendingDown,
  [TREND_VALUE.STABLE]: MoveRight,
  [TREND_VALUE.INCREASE]: TrendingUp,
  [TREND_VALUE.NOT_CALCULATED]: CircleHelp,
});

/*
 * RF-58: tendencia que calculó M05. El porcentaje se muestra solo si el
 * backend lo entregó; la referencia (unidad anterior o línea base) siempre
 * acompaña a una tendencia calculada.
 */
export function TrendCard({ trend }) {
  const Icon = TREND_ICON[trend.value];

  return (
    <section aria-labelledby="tendencia-titulo" className={CARD_CLASS}>
      <h2
        id="tendencia-titulo"
        className="m-0 text-[length:var(--font-size-md)] font-semibold text-[var(--text-secondary)]"
      >
        Tendencia
      </h2>

      <div className="flex items-start gap-[var(--space-3)]">
        <span
          aria-hidden="true"
          className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--brand-50)] text-[var(--brand-700)]"
        >
          <Icon size={20} strokeWidth={1.7} />
        </span>

        <div className="flex min-w-0 flex-col gap-[var(--space-1)]">
          <p className="m-0 text-[length:var(--font-size-lg)] font-bold text-[var(--text-primary)]">
            {trend.title}
          </p>

          {trend.percentText && (
            <p className="m-0 text-[var(--text-primary)] tabular-nums">
              Variación: {trend.percentText}
            </p>
          )}

          {trend.noPercentText && (
            <p className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
              {trend.noPercentText}
            </p>
          )}

          {trend.referenceText && (
            <p className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
              {trend.referenceText}
            </p>
          )}

          {trend.causeText && (
            <p className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
              {trend.causeText}
            </p>
          )}
        </div>
      </div>

      {trend.supportText && (
        <p className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
          {trend.supportText}
        </p>
      )}
    </section>
  );
}
