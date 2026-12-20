import { Clock, LoaderCircle, TriangleAlert } from 'lucide-react';

import { CALCULATION_STATE } from '../../types/participantTracking.js';
import { formatAuditTimestamp } from '../../utils/formatAuditTimestamp.js';

/*
 * Aviso del estado de cálculo de un indicador (RF-56). Acompaña al último
 * valor, que se sigue mostrando. Sin estado que avisar no muestra nada.
 * `calculatedAt` es la fecha del último cálculo correcto que entrega el
 * backend (ISO con zona); se muestra en hora de Colombia y, si falta o no
 * es interpretable, se omite sin inventarla.
 */
const WARNING = 'border-[var(--warning-border)] bg-[var(--warning-bg)] text-[var(--warning-text)]';
const NEUTRAL = 'border-[var(--surface-border)] bg-[var(--surface-hover)] text-[var(--text-secondary)]';

const STATE_PRESENTATION = Object.freeze({
  [CALCULATION_STATE.CALCULATING]: Object.freeze({ label: 'Calculando', Icon: LoaderCircle, tone: NEUTRAL }),
  [CALCULATION_STATE.ERROR]: Object.freeze({ label: 'Error de cálculo', Icon: TriangleAlert, tone: WARNING }),
  [CALCULATION_STATE.OUTDATED]: Object.freeze({ label: 'Desactualizado', Icon: Clock, tone: WARNING }),
});

export function IndicatorStateBadge({ state, calculatedAt = null }) {
  const presentation = STATE_PRESENTATION[state];

  if (!presentation) return null;

  const { label, Icon, tone } = presentation;
  const calculatedLabel = formatAuditTimestamp(calculatedAt);
  const badge = (
    <span className={`inline-flex w-fit items-center gap-[var(--space-1)] rounded-[var(--radius-full)] border px-[var(--space-2)] py-[2px] text-[length:var(--font-size-xs)] font-bold ${tone}`}>
      <Icon size={14} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />
      {label}
    </span>
  );

  if (!calculatedLabel) return badge;

  return (
    <span className="inline-flex flex-col gap-[2px]">
      {badge}
      <span className="text-[length:var(--font-size-xs)] text-[var(--text-muted)]">
        Último cálculo correcto: <time dateTime={calculatedAt}>{calculatedLabel}</time>
        <span className="sr-only"> (hora de Colombia)</span>
      </span>
    </span>
  );
}
