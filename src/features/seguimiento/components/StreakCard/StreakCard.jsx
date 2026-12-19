import {
  CalendarCheck,
  CirclePause,
  Hourglass,
  RotateCcw,
  Sprout,
} from 'lucide-react';

import { STREAK_TEXT, STREAK_VIEW_KIND as K } from '../../types/streak.js';
import { CalculationNotices } from '../CalculationNotices/index.js';
import { CARD_CLASS } from '../ConsumptionSummary/cardClass.js';

const KIND_ICON = Object.freeze({
  [K.ACTIVE]: CalendarCheck,
  [K.PAUSED]: CirclePause,
  [K.RESET_BY_CONSUMPTION]: RotateCcw,
  [K.RESET_BY_ABSENCE]: RotateCcw,
  [K.NOT_STARTED]: Sprout,
  [K.NOT_CALCULATED]: Hourglass,
});

function Stat({ label, value }) {
  return (
    <div className="flex flex-col gap-[2px]">
      <dt className="text-[length:var(--font-size-xs)] text-[var(--text-secondary)]">{label}</dt>
      <dd className="m-0 text-[length:var(--font-size-2xl)] font-bold text-[var(--text-primary)] tabular-nums">
        {value}
      </dd>
    </div>
  );
}

/*
 * RF-59 v2.3: racha de días sin vapeo tal como la persiste M05. El estado
 * se comunica con ícono y texto, nunca solo con color. Sin cálculo previo
 * no se muestran cifras ni se habla de reinicio.
 */
export function StreakCard({ view }) {
  const Icon = KIND_ICON[view.kind];
  const hasCalculationInfo = Boolean(view.lastCalculationText) || view.notices.length > 0;

  return (
    <section aria-labelledby="racha-titulo" className={CARD_CLASS}>
      <div className="flex items-start justify-between gap-[var(--space-3)]">
        <h2
          id="racha-titulo"
          className="m-0 text-[length:var(--font-size-lg)] font-bold text-[var(--text-primary)]"
        >
          {STREAK_TEXT.title}
        </h2>

        <span className="inline-flex shrink-0 items-center gap-[var(--space-1)] rounded-[var(--radius-full)] border border-[var(--brand-200)] bg-[var(--brand-50)] px-[var(--space-2)] py-[2px] text-[length:var(--font-size-xs)] font-bold text-[var(--brand-700)]">
          <Icon size={14} strokeWidth={1.8} aria-hidden="true" />
          {view.badge}
        </span>
      </div>

      {view.showValues && (
        <dl className="m-0 grid grid-cols-2 gap-[var(--space-3)]">
          <Stat label={STREAK_TEXT.currentLabel} value={view.currentText} />
          <Stat label={STREAK_TEXT.maximumLabel} value={view.maximumText} />
        </dl>
      )}

      <p className="m-0 text-pretty text-[var(--text-primary)]">{view.message}</p>

      {view.lastResetText && (
        <p className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
          {STREAK_TEXT.lastResetLabel}: {view.lastResetText}.
        </p>
      )}

      {hasCalculationInfo && (
        <CalculationNotices
          label="Estado del cálculo de la racha"
          lastCalculationText={view.lastCalculationText}
          notices={view.notices}
        />
      )}
    </section>
  );
}
