import { normalizeParticipantCode } from '../services/chatTraceabilityIds.js';

/*
 * Ruta de la consulta administrativa del diario (RF-48, RF-52). Solo
 * lleva el seudónimo A7: nunca filtros, textos, correos ni el UUID del
 * estudiante. Con un código inválido (p. ej. la referencia opaca `seg-…`
 * o un UUID) devuelve null y no se construye ningún enlace. Este archivo
 * no hace peticiones HTTP.
 */
export const PARTICIPANTS_PATH = '/app/administrativo/participantes';

export function getParticipantDiaryPath(participantCode) {
  const code = normalizeParticipantCode(participantCode);

  return code ? `${PARTICIPANTS_PATH}/${encodeURIComponent(code)}/diario` : null;
}
