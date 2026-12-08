import { Link } from 'react-router-dom';
import { BookOpenText } from 'lucide-react';

import { getParticipantDiaryPath } from '../../utils/participantDiaryRoutes.js';

/*
 * Acceso desde la ficha de M08 a la consulta del diario del participante
 * (RF-48, RF-52). Mismo criterio que «Sesiones del chat»: solo se ofrece
 * con un código A7 AUTÉNTICO (`authentic` lo decide quien lo monta: una
 * fuente real, nunca la demostración) y el código debe tener el formato
 * A7. La referencia opaca de la ficha (`seg-…`) nunca se usa ni se
 * convierte en código. Abrir el enlace no consulta nada: la consulta
 * (auditada) la hace la página de destino.
 */
export function ParticipantDiaryLink({ participantCode, authentic = false, returnTo = null }) {
  const path = authentic ? getParticipantDiaryPath(participantCode) : null;

  if (!path) return null;

  return (
    <Link
      to={path}
      state={returnTo ? { from: returnTo } : null}
      className="inline-flex min-h-[44px] w-fit items-center gap-[var(--space-2)] rounded-[var(--radius-md)] border-[1.5px] border-[var(--button-secondary-border)] bg-[var(--button-secondary-bg)] px-[var(--space-4)] text-[length:var(--font-size-sm)] font-bold text-[var(--text-primary)] no-underline transition-colors duration-150 hover:border-[var(--button-secondary-hover-border)] hover:bg-[var(--button-secondary-hover-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-500)] motion-reduce:transition-none"
    >
      <BookOpenText size={18} strokeWidth={1.8} aria-hidden="true" />
      Consultar diario
    </Link>
  );
}
