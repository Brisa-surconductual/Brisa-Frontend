import { AlertTriangle, CircleAlert, Clock, Info } from 'lucide-react';

import { NOTICE_TONE } from '../../types/consumptionFrequency.js';

const TONE = Object.freeze({
  [NOTICE_TONE.INFO]: Object.freeze({
    Icon: Info,
    className: 'border-[var(--info-border)] bg-[var(--info-bg)] text-[var(--info-text)]',
  }),
  [NOTICE_TONE.WARNING]: Object.freeze({
    Icon: AlertTriangle,
    className: 'border-[var(--warning-border)] bg-[var(--warning-bg)] text-[var(--warning-text)]',
  }),
  [NOTICE_TONE.DANGER]: Object.freeze({
    Icon: CircleAlert,
    className: 'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]',
  }),
});

function Notice({ notice }) {
  const { Icon, className } = TONE[notice.tone];

  return (
    <li className={`flex items-start gap-[var(--space-2)] rounded-[var(--radius-lg)] border p-[var(--space-3)] ${className}`}>
      <Icon size={20} strokeWidth={1.7} aria-hidden="true" className="shrink-0" />
      <div className="flex flex-col gap-[2px]">
        <p className="m-0 font-bold">{notice.title}</p>
        <p className="m-0 text-[length:var(--font-size-sm)] text-pretty">{notice.text}</p>
      </div>
    </li>
  );
}

/*
 * Estado del cálculo (RF-57 y RF-58): tipo de valor (solo con unidad),
 * fecha del último cálculo en hora de Colombia (solo si existe) y avisos
 * preparados por el servicio: sin unidad, estado del indicador o ausencia
 * de cálculo, y registros excluidos. El GET no recalcula.
 */
// `label` distingue la región cuando hay más de un indicador en la página.
export function CalculationNotices({
  valueType = null,
  lastCalculationText,
  notices,
  label = 'Estado del cálculo',
}) {
  const hasDetails = Boolean(valueType || lastCalculationText);

  return (
    <section aria-label={label} className="flex flex-col gap-[var(--space-3)]">
      {hasDetails && (
        <div className="flex flex-col gap-[var(--space-1)] text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
          {valueType && (
            <p className="m-0">
              <span className="inline-flex items-center rounded-[var(--radius-full)] border border-[var(--surface-border)] bg-[var(--surface-bg)] px-[var(--space-2)] py-[2px] text-[length:var(--font-size-xs)] font-bold text-[var(--text-primary)]">
                {valueType.label}
              </span>{' '}
              {valueType.detail}
            </p>
          )}

          {lastCalculationText && (
            <p className="m-0 flex items-center gap-[var(--space-1)]">
              <Clock size={16} strokeWidth={1.7} aria-hidden="true" className="shrink-0" />
              Último cálculo: {lastCalculationText} (hora de Colombia).
            </p>
          )}
        </div>
      )}

      {notices.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-[var(--space-2)] p-0">
          {notices.map((notice) => (
            <Notice key={notice.id} notice={notice} />
          ))}
        </ul>
      )}
    </section>
  );
}
