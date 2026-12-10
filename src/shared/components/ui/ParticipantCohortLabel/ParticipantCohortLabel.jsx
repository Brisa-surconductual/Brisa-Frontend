import { Users } from 'lucide-react';

/*
 * Cohorte de un participante, para acompañar su correo o código. Es solo
 * presentación: `cohortName` sale de `getCohortName` (shared/utils).
 * Con `undefined` no pinta nada: el dato aún no ha llegado.
 *
 * Usa <span> para poder ir dentro de opciones, párrafos y celdas.
 */
export function ParticipantCohortLabel({ cohortName, className = '' }) {
  if (cohortName === undefined) return null;

  return (
    <span
      className={`flex min-w-0 items-start gap-[var(--space-1)] text-[length:var(--font-size-xs)] font-semibold text-[var(--text-secondary)] ${className}`}
    >
      <Users size={14} strokeWidth={1.8} className="mt-[2px] shrink-0" aria-hidden="true" />
      <span className="min-w-0 [overflow-wrap:anywhere]">
        <span className="sr-only">Cohorte: </span>
        {cohortName || 'Sin cohorte asignada'}
      </span>
    </span>
  );
}
