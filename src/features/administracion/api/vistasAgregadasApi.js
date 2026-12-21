import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import {
  AGGREGATE_QUERY_ERROR,
  AGGREGATE_VIEW_STATE,
  AGGREGATION_STATE,
} from '../types/behavioralAggregate.js';

function isDegradedView(data) {
  if (
    typeof data?.id_cohorte !== 'string' ||
    data.estado_agregacion !== AGGREGATION_STATE.UPDATE_ERROR
  )
    return false;

  if (data.estado === AGGREGATE_VIEW_STATE.NOT_AVAILABLE)
    return data.datos === null;

  return (
    data.estado === AGGREGATE_VIEW_STATE.STALE &&
    data.datos !== null &&
    typeof data.datos === 'object' &&
    !Array.isArray(data.datos)
  );
}

/*
 * `params`: filtros ya validados por services/aggregateFilters.js. Sin
 * filtros no se envía ningún parámetro (consulta predeterminada).
 */
async function getCohortAggregateFromApi(
  cohortId,
  path,
  { acceptBackup = true, params } = {},
) {
  try {
    const url = `/admin/cohortes/${encodeURIComponent(cohortId)}/${path}`;
    const { data } =
      params && Object.keys(params).length > 0
        ? await apiClient.get(url, { params })
        : await apiClient.get(url);
    return data;
  } catch (error) {
    const response = error?.response;
    // Las vistas agregadas conservan la envoltura en 503. El intérprete valida la cohorte.
    if (
      acceptBackup &&
      response?.status === 503 &&
      isDegradedView(response.data)
    )
      return response.data;

    const problem = toApiError(error);
    if (
      problem.status === 404 &&
      problem.codigo === 'COHORTE_ACTIVA_NO_ENCONTRADA'
    ) {
      throw Object.assign(new Error(problem.mensaje), problem, {
        code: AGGREGATE_QUERY_ERROR.COHORT_NOT_FOUND,
      });
    }
    throw problem;
  }
}

// RF-132. Admite `modalidad_terapeutica` e `id_unidad_temporal`.
export function getBehavioralAggregateFromApi(cohortId, params) {
  return getCohortAggregateFromApi(cohortId, 'vista-agregada', { params });
}

export function getNarrativeAggregateFromApi(cohortId) {
  return getCohortAggregateFromApi(cohortId, 'vistas/narrativa');
}

export function getNotificationAggregateFromApi(cohortId) {
  return getCohortAggregateFromApi(cohortId, 'vistas/notificaciones');
}

// RF-141. Admite `modalidad_terapeutica` e `incluir_historicas`; un 503
// nunca trae una serie de respaldo.
export function getCohortEvolutionFromApi(cohortId, params) {
  return getCohortAggregateFromApi(cohortId, 'evolucion', {
    acceptBackup: false,
    params,
  });
}

export async function getDashboardFromApi() {
  try {
    return (await apiClient.get('/admin/dashboard')).data;
  } catch (error) {
    const response = error?.response;
    if (
      response?.status === 503 &&
      response.data?.codigo === 'FUENTES_DASHBOARD_NO_DISPONIBLES' &&
      ['DESACTUALIZADO', 'NO_DISPONIBLE'].includes(response.data.estado)
    ) {
      return response.data;
    }
    throw toApiError(error);
  }
}
