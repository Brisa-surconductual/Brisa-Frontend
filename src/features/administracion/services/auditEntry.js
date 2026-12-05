import { AUDIT_ACTOR_ROLE, STAFF_ACTOR_ROLES } from '../types/auditActor.js';

/*
 * Registro de auditoría tal como lo presenta la interfaz (RF-123).
 *
 * LISTA EXPLÍCITA de campos permitidos: id (solo como clave interna,
 * nunca se muestra), action, resource, timestamp, status y actor.
 * Cualquier otro campo de la fuente se descarta aquí: dirección IP,
 * sesión, identificador del recurso, nombres, documentos, datos
 * clínicos o de consumo, cuerpos de solicitud o user-agent.
 *
 * El actor sigue el contrato RF-123 «actor visible»: del personal solo
 * su rol y correo; del estudiante solo su rol y seudónimo. El correo de
 * un estudiante se descarta aunque llegue.
 *
 * El adaptador HTTP proyecta el contrato RF-123. Aquí se mantiene la
 * misma lista de campos para las fuentes HTTP y de demostración.
 */
const asText = (value) => (typeof value === 'string' ? value : '');
const asOptionalText = (value) => (typeof value === 'string' && value.trim() ? value : null);

export function toAuditActor(actor) {
  const role = asOptionalText(actor?.role);
  if (!role) return null;
  if (role === AUDIT_ACTOR_ROLE.STUDENT) {
    return Object.freeze({ role, participantCode: asOptionalText(actor.participantCode) });
  }
  if (STAFF_ACTOR_ROLES.includes(role)) {
    return Object.freeze({ role, email: asOptionalText(actor.email) });
  }
  return Object.freeze({ role });
}

export function toAuditEntry(record) {
  return Object.freeze({
    id: asText(record?.id),
    action: asText(record?.action),
    resource: asText(record?.resource),
    timestamp: asText(record?.timestamp),
    status: asText(record?.status),
    actor: toAuditActor(record?.actor),
  });
}

// Conserva el orden recibido de la fuente: no ordena ni filtra.
export function toAuditEntries(records) {
  return Object.freeze((Array.isArray(records) ? records : []).map(toAuditEntry));
}
