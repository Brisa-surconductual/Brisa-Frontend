import { Circle, CircleCheck } from 'lucide-react';

import { CARD_CLASS } from '../../../components/ConsumptionSummary/cardClass.js';

const STATUS_CLASS = Object.freeze({
  achieved:
    'border-[var(--success-border)] bg-[var(--success-bg)] text-[var(--success-text)]',
  pending:
    'border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-secondary)]',
});

/*
 * RF-72: un grupo de logros (alcanzados o por alcanzar). Nombre y
 * descripción salen del catálogo del backend; el estado se comunica con
 * ícono y texto, nunca solo con color.
 */
export function AchievementList({ id, title, items }) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby={id} className="flex flex-col gap-[var(--space-3)]">
      <h2
        id={id}
        className="m-0 text-[length:var(--font-size-lg)] font-bold text-[var(--text-primary)]"
      >
        {title}
      </h2>

      <ul className="m-0 flex list-none flex-col gap-[var(--space-3)] p-0">
        {items.map((item) => {
          const Icon = item.achieved ? CircleCheck : Circle;
          const tone = item.achieved ? STATUS_CLASS.achieved : STATUS_CLASS.pending;

          return (
            <li key={item.code} className={CARD_CLASS}>
              <div className="flex flex-col gap-[var(--space-1)]">
                <h3 className="m-0 text-[length:var(--font-size-base)] font-bold text-[var(--text-primary)]">
                  {item.name}
                </h3>
                <p className="m-0 text-pretty text-[var(--text-secondary)]">{item.description}</p>
              </div>

              <p
                className={`m-0 inline-flex items-center gap-[var(--space-1)] self-start rounded-[var(--radius-full)] border px-[var(--space-2)] py-[2px] text-[length:var(--font-size-xs)] font-bold ${tone}`}
              >
                <Icon size={14} strokeWidth={1.8} aria-hidden="true" />
                {item.statusText}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
