import { listScheduleUnits } from '../api/cohortesApi.js';
import { getCohortEvolutionFromApi } from '../api/vistasAgregadasApi.js';
import { AGGREGATE_SOURCE_MODE } from '../types/behavioralAggregate.js';
import { EVOLUTION_QUERY_ERROR } from '../types/cohortEvolution.js';
import { isCohortDemoEnabled } from '../utils/cohortDemoMode.js';

/*
 * Fuente de la evolución temporal (RF-141): GET /admin/cohortes/:id/
 * evolucion y el catálogo de unidades del cronograma de la cohorte
 * (RF-55), que da el orden y el nombre visibles de cada unidad.
 *
 * En el modo de demostración del M08 las cohortes son ficticias: no se
 * consulta el servidor ni existe una serie ficticia. Las consultas se
 * rechazan con el código DEMO_UNAVAILABLE.
 */
const DEMO_UNAVAILABLE =
  'La evolución temporal no está disponible en la demostración.';

export function getEvolutionSourceMode(enabled = isCohortDemoEnabled()) {
  return enabled
    ? AGGREGATE_SOURCE_MODE.DEMO_UNAVAILABLE
    : AGGREGATE_SOURCE_MODE.API;
}

function assertRealSource() {
  if (getEvolutionSourceMode() !== AGGREGATE_SOURCE_MODE.API) {
    throw Object.assign(new Error(DEMO_UNAVAILABLE), {
      code: EVOLUTION_QUERY_ERROR.DEMO_UNAVAILABLE,
    });
  }
}

export async function getScheduleUnits(cohortId, cohort) {
  assertRealSource();

  if (cohort?.id !== cohortId || !cohort.scheduleId) {
    throw new Error('No se pudo identificar el cronograma de la cohorte.');
  }

  return listScheduleUnits(cohort.scheduleId);
}

// `params`: services/aggregateFilters.js (toEvolutionParams).
export async function getCohortEvolution(cohortId, { params } = {}) {
  assertRealSource();

  return getCohortEvolutionFromApi(cohortId, params);
}
