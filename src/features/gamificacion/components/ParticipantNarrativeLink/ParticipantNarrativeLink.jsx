import { Link } from 'react-router-dom';
import { ScrollText } from 'lucide-react';

import { getNarrativeHistoryPath } from '../../utils/narrativeHistoryRoutes.js';

/*
 * Acceso desde la ficha al historial narrativo (RF-119). Mismo criterio
 * que el diario: solo con un código A7 auténtico. Abrirlo no consulta
 * nada; la consulta, auditada, la hace la página de destino.
 */
export function ParticipantNarrativeLink({ participantCode, authentic = false }) {
  const path = authentic ? getNarrativeHistoryPath(participantCode) : null;

  if (!path) return null;

  return (
    <Link
      to={path}
      className="inline-flex min-h-[44px] w-fit items-center gap-[var(--space-2)] rounded-[var(--radius-md)] border-[1.5px] border-[var(--button-secondary-border)] bg-[var(--button-secondary-bg)] px-[var(--space-4)] text-[length:var(--font-size-sm)] font-bold text-[var(--text-primary)] no-underline transition-colors duration-150 hover:border-[var(--button-secondary-hover-border)] hover:bg-[var(--button-secondary-hover-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-500)] motion-reduce:transition-none"
    >
      <ScrollText size={18} strokeWidth={1.8} aria-hidden="true" />
      Historial narrativo
    </Link>
  );
}
