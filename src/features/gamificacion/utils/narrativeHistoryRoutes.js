import { normalizeParticipantCode } from '@/shared/utils/participantCode.js';

const PARTICIPANTS_PATH = '/app/administrativo/participantes';

// Solo con el seudónimo A7; con otra cosa no se construye ningún enlace.
export function getNarrativeHistoryPath(participantCode) {
  const code = normalizeParticipantCode(participantCode);

  return code ? `${PARTICIPANTS_PATH}/${encodeURIComponent(code)}/historial-narrativo` : null;
}
