import { getBehavioralAggregateFromApi } from '../api/vistasAgregadasApi.js';
import {
  AGGREGATE_QUERY_ERROR,
  AGGREGATE_SOURCE_MODE,
} from '../types/behavioralAggregate.js';
import { isCohortDemoEnabled } from '../utils/cohortDemoMode.js';

/*
 * Fuente de la vista agregada conductual (RF-132). Solo hay fuente real:
 * GET /admin/cohortes/:id/vista-agregada, con los indicadores que M-05
 * consolida (RF-75, RF-78).
 *
 * En el modo de demostración del M08 (`VITE_M08_DEMO=true`, solo
 * desarrollo) las cohortes son ficticias: no se consulta el servidor ni
 * existen indicadores conductuales ficticios. La consulta se rechaza con
 * el código DEMO_UNAVAILABLE y la pantalla lo indica.
 */
const DEMO_UNAVAILABLE =
  'La vista agregada conductual no está disponible en la demostración.';

export function getAggregateSourceMode(enabled = isCohortDemoEnabled()) {
  return enabled
    ? AGGREGATE_SOURCE_MODE.DEMO_UNAVAILABLE
    : AGGREGATE_SOURCE_MODE.API;
}

export function demoUnavailableError(message = DEMO_UNAVAILABLE) {
  return Object.assign(new Error(message), {
    code: AGGREGATE_QUERY_ERROR.DEMO_UNAVAILABLE,
  });
}

// `params`: services/aggregateFilters.js (toBehavioralParams).
export async function getBehavioralAggregate(cohortId, { params } = {}) {
  if (getAggregateSourceMode() !== AGGREGATE_SOURCE_MODE.API) {
    throw demoUnavailableError();
  }
  return getBehavioralAggregateFromApi(cohortId, params);
}
