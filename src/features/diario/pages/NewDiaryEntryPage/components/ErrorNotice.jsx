import { Link } from 'react-router-dom';

import { ApiErrorMessage } from '@/shared/components/ui/ApiErrorMessage/index.js';

import { ACCION_ERROR } from '../../../services/entradaDiario.js';

const CONSENT_PATH = '/registro/consentimiento';

const enfocar = (nodo) => nodo?.focus();

// Aviso de error con su acción. Con `conFoco`, el foco llega al aviso al
// aparecer (error de envío); se vuelve a montar en cada intento.
// Ante el 403 de consentimiento: mensaje del backend y enlace a la ruta a la
// que la app ya lleva con consentimiento pendiente (A-087).
export function ErrorNotice({ error, accion, onRetry, conFoco = false }) {
  return (
    <div
      ref={conFoco ? enfocar : undefined}
      tabIndex={conFoco ? -1 : undefined}
      className="flex flex-col gap-[var(--space-3)]"
    >
      <ApiErrorMessage error={error} onRetry={onRetry} />

      {accion === ACCION_ERROR.CONSENTIMIENTO && (
        <Link
          to={CONSENT_PATH}
          className="inline-flex min-h-[44px] items-center self-start rounded-[var(--radius-md)] border border-[var(--button-secondary-border)] bg-[var(--button-secondary-bg)] px-[var(--space-4)] font-semibold text-[var(--text-primary)] focus-visible:outline-[2.5px] focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-500)]"
        >
          Ir al consentimiento informado
        </Link>
      )}
    </div>
  );
}
