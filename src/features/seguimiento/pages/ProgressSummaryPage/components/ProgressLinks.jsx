import { Link } from 'react-router-dom';
import { ChartColumn, ChartLine, ChevronRight, History, ListChecks } from 'lucide-react';

import { CONSUMPTION_FREQUENCY_PATH } from '../../../types/consumptionFrequency.js';
import { ACHIEVEMENTS_PATH } from '../../../types/achievements.js';
import { INDICATOR_HISTORY_PATH } from '../../../types/indicatorHistory.js';
import {
  HISTORY_PATH,
  PROGRESS_LINKS_TEXT as T,
  SUMMARY_TEXT,
} from '../../../types/progressSummary.js';

const LINKS = Object.freeze([
  Object.freeze({ to: CONSUMPTION_FREQUENCY_PATH, Icon: ChartLine, label: T.frequency, detail: T.frequencyDetail }),
  Object.freeze({ to: ACHIEVEMENTS_PATH, Icon: ListChecks, label: T.achievements, detail: T.achievementsDetail }),
  // Sección «Otras unidades» de la frecuencia (RF-57); se conserva tal cual.
  Object.freeze({ to: HISTORY_PATH, Icon: History, label: T.history, detail: T.historyDetail }),
  // Pantalla general del histórico por indicador (RF-76).
  Object.freeze({
    to: INDICATOR_HISTORY_PATH,
    Icon: ChartColumn,
    label: T.indicatorHistory,
    detail: T.indicatorHistoryDetail,
  }),
]);

// Accesos del módulo Progreso; no dependen de que el resumen cargue.
export function ProgressLinks() {
  return (
    <section aria-labelledby="progreso-enlaces-titulo" className="flex flex-col gap-[var(--space-3)]">
      <h2
        id="progreso-enlaces-titulo"
        className="m-0 text-[length:var(--font-size-lg)] font-bold text-[var(--text-primary)]"
      >
        {SUMMARY_TEXT.linksTitle}
      </h2>

      <ul className="m-0 flex list-none flex-col gap-[var(--space-2)] p-0">
        {LINKS.map(({ to, Icon, label, detail }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex min-h-[44px] items-center justify-between gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)] px-[var(--space-4)] py-[var(--space-3)] no-underline hover:bg-[var(--surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-600)]"
            >
              <span className="flex min-w-0 items-center gap-[var(--space-3)]">
                <Icon size={20} strokeWidth={1.8} aria-hidden="true" className="shrink-0 text-[var(--brand-700)]" />
                <span className="flex min-w-0 flex-col">
                  <span className="font-bold text-[var(--brand-700)]">{label}</span>
                  <span className="text-[length:var(--font-size-sm)] text-pretty text-[var(--text-secondary)]">{detail}</span>
                </span>
              </span>
              <ChevronRight size={20} strokeWidth={1.8} aria-hidden="true" className="shrink-0 text-[var(--brand-700)]" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
