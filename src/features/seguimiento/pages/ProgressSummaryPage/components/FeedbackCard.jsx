import { MessageSquareText } from 'lucide-react';

import { CARD_CLASS } from '../../../components/ConsumptionSummary/cardClass.js';

import { LastCalculation, StateBadge } from './IndicatorCard.jsx';

/*
 * RF-74 leído por RF-73: retroalimentación de la última unidad cerrada.
 * El mensaje se muestra tal cual; si la plantilla es provisional se dice.
 * No se muestran la versión de la plantilla ni identificadores.
 */
export function FeedbackCard({ feedback }) {
  return (
    <section aria-labelledby="indicador-retroalimentacion" className={CARD_CLASS}>
      <div className="flex flex-wrap items-start justify-between gap-[var(--space-2)]">
        <h2
          id="indicador-retroalimentacion"
          className="m-0 flex items-center gap-[var(--space-2)] text-[length:var(--font-size-md)] font-semibold text-[var(--text-secondary)]"
        >
          <MessageSquareText size={20} strokeWidth={1.7} aria-hidden="true" className="shrink-0 text-[var(--brand-700)]" />
          {feedback.title}
        </h2>
        <StateBadge indicator={feedback} />
      </div>

      {feedback.available ? (
        <p className="m-0 border-l-[3px] border-[var(--brand-500)] pl-[var(--space-3)] text-pretty text-[var(--text-primary)]">
          {feedback.valueText}
        </p>
      ) : (
        <p className="m-0 text-pretty text-[var(--text-secondary)]">{feedback.emptyText}</p>
      )}

      {feedback.details.map((text) => (
        <p key={text} className="m-0 text-pretty text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
          {text}
        </p>
      ))}

      <LastCalculation text={feedback.lastCalculationText} />
    </section>
  );
}
