// Rol de quien realizó una acción auditada (RF-123, actor.rol). El personal
// se identifica por su correo; el estudiante solo por su seudónimo.
export const AUDIT_ACTOR_ROLE = Object.freeze({
  ADMINISTRATIVE: 'ADMINISTRATIVO',
  PSYCHOLOGY_COORDINATOR: 'COORDINADOR_PSI',
  STUDENT: 'ESTUDIANTE',
});

export const STAFF_ACTOR_ROLES = Object.freeze([
  AUDIT_ACTOR_ROLE.ADMINISTRATIVE,
  AUDIT_ACTOR_ROLE.PSYCHOLOGY_COORDINATOR,
]);
