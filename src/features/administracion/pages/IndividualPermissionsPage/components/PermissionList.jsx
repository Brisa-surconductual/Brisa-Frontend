import { Button } from '@/shared/components/ui/Button/index.js';

import { PERMISSION_SCOPE_LABEL } from '../../../types/permissionScope.js';
import { formatCohortDate } from '../../../utils/formatCohortDate.js';

export function PermissionList({ permissions, discarded, busy, onRevoke }) {
  return (
    <section
      aria-labelledby="vigentes-titulo"
      className="flex flex-col gap-[var(--space-3)]"
    >
      <h2
        id="vigentes-titulo"
        className="m-0 text-[length:var(--font-size-md)] font-extrabold text-[var(--text-primary)]"
      >
        Permisos vigentes
      </h2>

      {discarded > 0 && (
        <p
          role="alert"
          className="m-0 text-[length:var(--font-size-sm)] text-[var(--warning-text)]"
        >
          Hay {discarded} permisos que no se pudieron leer.
        </p>
      )}

      {permissions.length === 0 && discarded === 0 && (
        <p className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
          Nadie tiene permisos vigentes sobre este participante.
        </p>
      )}

      <ul className="m-0 flex list-none flex-col gap-[var(--space-2)] p-0">
        {permissions.map((permission) => (
          <li
            key={permission.id}
            className="flex flex-col gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-4)] sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
              <p className="m-0 font-bold [overflow-wrap:anywhere] text-[var(--text-primary)]">
                {permission.beneficiaryEmail ?? 'Correo no disponible'}
              </p>
              <p className="m-0">{PERMISSION_SCOPE_LABEL[permission.scope]}</p>
              <p className="m-0">
                {permission.endDate
                  ? `Vigente hasta ${formatCohortDate(permission.endDate)}`
                  : 'Sin fecha de fin'}
              </p>
            </div>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => onRevoke(permission)}
            >
              Revocar
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
