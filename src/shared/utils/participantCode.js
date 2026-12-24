// Seudónimo A7 de un participante.
export const PARTICIPANT_CODE_PATTERN = /^P-[0-9A-F]{8}$/;

/*
 * Seudónimo A7 en mayúscula, o null si no tiene el formato. Un UUID, un
 * correo o una referencia opaca de M08 (p. ej. `seg-…`) nunca son un
 * código válido: no se derivan ni se completan.
 */
export function normalizeParticipantCode(value) {
  if (typeof value !== 'string') return null;

  const code = value.trim().toUpperCase();

  return PARTICIPANT_CODE_PATTERN.test(code) ? code : null;
}
