import { Clock, LoaderCircle, TriangleAlert } from 'lucide-react';

import { CALCULATION_STATE } from '../../types/participantTracking.js';

/*
 * Aviso del estado de cálculo de un indicador (RF-56). Acompaña al último
 * valor, que se sigue mostrando. Sin estado que avisar no muestra nada.
 */
const WARNING = 'border-[var(--warning-border)] bg-[var(--warning-bg)] text-[var(--warning-text)]';
const NEUTRAL = 'border-[var(--surface-border)] bg-[var(--surface-hover)] text-[var(--text-secondary)]';

const STATE_PRESENTATION = Object.freeze({
  [CALCULATION_STATE.CALCULATING]: Object.freeze({ label: 'Calculando', Icon: LoaderCircle, tone: NEUTRAL }),
  [CALCULATION_STATE.ERROR]: Object.freeze({ label: 'Error de cálculo', Icon: TriangleAlert, tone: WARNING }),
  [CALCULATION_STATE.OUTDATED]: Object.freeze({ label: 'Desactualizado', Icon: Clock, tone: WARNING }),
});

export function IndicatorStateBadge({ state }) {
  const presentation = STATE_PRESENTATION[state];

  if (!presentation) return null;

  const { label, Icon, tone } = presentation;

  return (
    <span className={`inline-flex w-fit items-center gap-[var(--space-1)] rounded-[var(--radius-full)] border px-[var(--space-2)] py-[2px] text-[length:var(--font-size-xs)] font-bold ${tone}`}>
      <Icon size={14} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}
