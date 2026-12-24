export { normalizeParticipantCode } from '@/shared/utils/participantCode.js';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Identificador de sesión (UUID) en minúscula, o null.
export function normalizeSessionId(value) {
  if (typeof value !== 'string') return null;

  const id = value.trim();

  return UUID_PATTERN.test(id) ? id.toLowerCase() : null;
}

export const isUuid = (value) =>
  typeof value === 'string' && UUID_PATTERN.test(value);
