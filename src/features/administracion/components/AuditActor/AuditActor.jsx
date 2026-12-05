import { User, UserCog, UserX } from 'lucide-react';

import { AUDIT_ACTOR_ROLE } from '../../types/auditActor.js';

/*
 * Quién realizó la acción auditada (RF-123, actor visible). El personal
 * se muestra con su correo y su rol; el estudiante solo con su seudónimo.
 * Sin actor, el registro corresponde a un intento sin sesión válida. El
 * rol siempre se dice con texto.
 */
const ROLE_LABEL = Object.freeze({
  [AUDIT_ACTOR_ROLE.ADMINISTRATIVE]: 'Administrativo',
  [AUDIT_ACTOR_ROLE.PSYCHOLOGY_COORDINATOR]: 'Coordinación de psicología',
  [AUDIT_ACTOR_ROLE.STUDENT]: 'Participante',
});

const ICON_PROPS = Object.freeze({
  size: 16,
  strokeWidth: 1.8,
  className: 'mt-[2px] shrink-0 text-[var(--text-muted)]',
  'aria-hidden': 'true',
});

const IDENTITY_CLASS = 'font-semibold [overflow-wrap:anywhere] text-[var(--text-primary)]';
const ROLE_CLASS = 'text-[var(--text-muted)]';

function describeActor(actor) {
  if (!actor) {
    return { Icon: UserX, identity: 'Sin identidad: intento sin sesión válida' };
  }

  const roleLabel = ROLE_LABEL[actor.role];
  if (actor.role === AUDIT_ACTOR_ROLE.STUDENT) {
    return actor.participantCode
      ? { Icon: User, identity: actor.participantCode, mono: true, roleLabel }
      : { Icon: User, identity: 'Participante sin seudónimo' };
  }
  if (roleLabel) {
    return { Icon: UserCog, identity: actor.email ?? 'Correo no disponible', roleLabel };
  }
  return { Icon: UserCog, identity: 'Rol no reconocido', unknownRole: actor.role };
}

export function AuditActor({ actor }) {
  const { Icon, identity, mono, roleLabel, unknownRole } = describeActor(actor);

  return (
    <p className="m-0 inline-flex min-w-0 items-start gap-[var(--space-2)] text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
      <Icon {...ICON_PROPS} />
      <span className="min-w-0">
        <span className="sr-only">Realizado por: </span>
        <span className={mono ? `${IDENTITY_CLASS} font-[family-name:var(--font-mono)]` : IDENTITY_CLASS}>
          {identity}
        </span>
        {roleLabel && <span className={ROLE_CLASS}> · {roleLabel}</span>}
        {unknownRole && (
          <span className="ml-[var(--space-1)] font-[family-name:var(--font-mono)] text-[length:var(--font-size-xs)] font-semibold [overflow-wrap:anywhere] text-[var(--text-muted)]">
            {unknownRole}
          </span>
        )}
      </span>
    </p>
  );
}
