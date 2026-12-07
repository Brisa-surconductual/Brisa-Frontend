import { NotebookPen, SearchX } from 'lucide-react';

import { ESTADO_LISTA } from '../../../services/historialDiario.js';
import { TEXTO_HISTORIAL } from '../../../types/diario.js';
import { GLASS } from '../../../utils/glass.js';

// Sin entradas, sin coincidencias o página inexistente: texto de RF-47.
export function HistoryEmptyState({ lista, children }) {
  const Icon = lista === ESTADO_LISTA.VACIO ? NotebookPen : SearchX;

  return (
    <div
      className={`flex flex-col items-center gap-[var(--space-4)] rounded-[var(--radius-3xl)] px-[var(--space-5)] py-[var(--space-8)] text-center ${GLASS.panel}`}
    >
      <span
        aria-hidden="true"
        className="flex size-[var(--space-10)] items-center justify-center rounded-[var(--radius-full)] bg-[var(--brand-100)] text-[var(--brand-800)]"
      >
        <Icon size={28} strokeWidth={1.6} />
      </span>

      {/* El lector de pantalla lo recibe por el aviso de resultados. */}
      <p
        aria-hidden="true"
        className="m-0 max-w-[36ch] text-[length:var(--font-size-base)] leading-[var(--line-height-normal)] text-pretty text-[var(--text-primary)]"
      >
        {TEXTO_HISTORIAL[lista]}
      </p>

      {children}
    </div>
  );
}
