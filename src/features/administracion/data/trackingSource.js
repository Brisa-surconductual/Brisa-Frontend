import { listCohortParticipants } from '../api/participantesCohorteApi.js';
import {
  fetchCohortParticipantIndicators,
  fetchParticipantAlertHistory,
  fetchParticipantTrackingProfile,
} from '../api/seguimientoParticipantesApi.js';
import { normalizeParticipantCode } from '../services/chatTraceabilityIds.js';
import { TRACKING_CLIENT_ERROR, trackingError } from '../services/trackingErrors.js';
import { toTrackingParams } from '../services/trackingQuery.js';
import { PARTICIPATION_STATUS } from '../types/participantStatus.js';
import { TRACKING_SOURCE_MODE } from '../types/participantTracking.js';
import { isCohortDemoEnabled } from '../utils/cohortDemoMode.js';

/*
 * Fuente del seguimiento de participantes: listado por cohorte (RF-142),
 * ficha individual (RF-128) e historial de alertas (RF-129). Solo hay
 * fuente real: los endpoints del backend (api/seguimientoParticipantesApi.js).
 *
 * En el modo de demostración del M08 (`VITE_M08_DEMO=true`, solo
 * desarrollo) las cohortes son ficticias: una cohorte inventada nunca debe
 * combinarse con una consulta real de seguimiento, así que estas
 * funciones no consultan y las pantallas muestran que el seguimiento no
 * está disponible en la demostración. No hay simulador de seguimiento ni
 * se responde con datos ficticios.
 */
const DEMO_UNAVAILABLE = 'El seguimiento de participantes no está disponible en la demostración.';

export function getTrackingSourceMode(enabled = isCohortDemoEnabled()) {
  return enabled ? TRACKING_SOURCE_MODE.DEMO_UNAVAILABLE : TRACKING_SOURCE_MODE.API;
}

// Ninguna consulta real sale con el modo de demostración activo.
function assertRealSource() {
  if (getTrackingSourceMode() !== TRACKING_SOURCE_MODE.API) throw new Error(DEMO_UNAVAILABLE);
}

/*
 * Página del listado. `query` es la consulta normalizada
 * (services/trackingQuery.js). Devuelve el cuerpo del contrato o rechaza
 * con { status, codigo }.
 */
export async function listCohortTracking(cohortId, query, options) {
  assertRealSource();

  return fetchCohortParticipantIndicators(cohortId, toTrackingParams(query), options);
}

/*
 * Pertenencia a la cohorte. El perfil individual no declara la cohorte,
 * así que antes de pedirlo se comprueba con una fuente autorizada que ya
 * existe: las membresías de la cohorte (`GET /admin/cohortes/:id/participantes`,
 * mismos roles que el listado y sin datos individuales de seguimiento).
 * Solo un miembro ACTIVO, como en el listado, abre la ficha. El estado de
 * navegación del navegador no se usa para esta comprobación.
 */
async function assertActiveMember(cohortId, code) {
  const members = await listCohortParticipants(cohortId);

  if (members === null) throw trackingError(404, 'COHORTE_NO_ENCONTRADA');

  const member = members.find((item) => normalizeParticipantCode(item.code) === code);

  if (!member || member.participationStatus !== PARTICIPATION_STATUS.ACTIVE) {
    throw trackingError(null, TRACKING_CLIENT_ERROR.OUTSIDE_COHORT);
  }
}

/*
 * Ficha individual. Solo se acepta un seudónimo A7: con cualquier otro
 * identificador (referencia `seg-…`, UUID, correo, código ficticio) no se
 * hace ninguna petición. Devuelve el cuerpo del contrato, null (204) o
 * rechaza con { status, codigo }.
 */
export async function getParticipantTrackingProfile(cohortId, participantCode, options) {
  assertRealSource();

  const code = normalizeParticipantCode(participantCode);
  if (!code) throw trackingError(null, TRACKING_CLIENT_ERROR.INVALID_CODE);

  await assertActiveMember(cohortId, code);

  return fetchParticipantTrackingProfile(code, options);
}

/*
 * Historial de alertas del participante (RF-129). `page` es
 * { offset, limit }. Solo se acepta un seudónimo A7 (con otro
 * identificador no se hace ninguna petición) y no se repite la
 * comprobación de pertenencia: la ficha ya la hizo y la consulta solo se
 * habilita después de ella. Devuelve el cuerpo del contrato, null (204) o
 * rechaza con { status, codigo, mensaje }.
 */
export async function getParticipantAlertHistory(cohortId, participantCode, page, options) {
  assertRealSource();

  const code = normalizeParticipantCode(participantCode);
  if (!code) throw trackingError(null, TRACKING_CLIENT_ERROR.INVALID_CODE);

  return fetchParticipantAlertHistory(code, page, options);
}
