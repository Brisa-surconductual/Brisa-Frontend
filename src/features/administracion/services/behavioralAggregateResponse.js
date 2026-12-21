import {
  AGGREGATE_QUERY_ERROR,
  AGGREGATE_VIEW_STATUS,
  PROGRESS_LEVEL,
} from '../types/behavioralAggregate.js';
import { isAdherence } from '../utils/formatAdherence.js';

import { hasAppliedFilters, readFilterReport } from './aggregateFilters.js';
import {
  aggregateViewFromError,
  count,
  interpretAggregateEnvelope,
  text,
  timestamp,
} from './aggregateViewEnvelope.js';

/*
 * Interpreta la respuesta de la vista agregada conductual (RF-132, datos
 * de M-05 según RF-78 v1.3). Pura. El aislamiento por cohorte y la
 * situación de la vista los resuelve la envoltura común
 * (services/aggregateViewEnvelope.js); aquí solo se aplica la lista
 * explícita de campos oficiales de `datos`: cualquier otro campo,
 * incluido cualquier dato individual, se descarta.
 *
 * Ningún valor se calcula, suma, redondea, reescala ni completa: un dato
 * ausente o inválido es «no disponible» (null), nunca cero.
 * - `tasa_adherencia_promedio` está en escala 0–100 (RF-67); fuera de esa
 *   escala no se muestra.
 * - `total_sin_participacion` es el valor del backend: nunca se deduce
 *   restando niveles.
 */
const LEVELS = Object.freeze(Object.values(PROGRESS_LEVEL));

const adherence = (value) => (isAdherence(value) ? value : null);

/*
 * Distribución por nivel oficial (INICIAL, EN_AVANCE, AVANZADO,
 * COMPLETADO; el backend ya traduce CONSOLIDADO a COMPLETADO), en el
 * orden del catálogo y solo con los niveles que llegan. Una lista vacía
 * es válida: ningún participante tiene nivel calculado todavía. Una
 * lista sin ningún nivel reconocible, o que no es lista, es null.
 */
function distribution(value) {
  if (!Array.isArray(value)) return null;
  if (value.length === 0) return Object.freeze([]);

  const levels = LEVELS.map((level) => {
    const item = value.find((entry) => entry?.nivel === level);

    return item
      ? Object.freeze({ level, users: count(item.total_usuarios) })
      : null;
  }).filter(Boolean);

  return levels.length > 0 ? Object.freeze(levels) : null;
}

function data(value) {
  return Object.freeze({
    activeUsers: count(value.total_usuarios_activos),
    noParticipationUsers: count(value.total_sin_participacion),
    progressDistribution: distribution(value.distribucion_niveles_progreso),
    averageAdherence: adherence(value.tasa_adherencia_promedio),
    pendingInactivityAlerts: count(value.alertas_inactividad_pendientes),
    pendingCravingAlerts: count(value.alertas_craving_pendientes),
    updatedAt: timestamp(value.fecha_actualizacion),
  });
}

export function interpretBehavioralAggregate(response, requestedCohortId) {
  const view = interpretAggregateEnvelope(response, requestedCohortId, data);

  if (view.status === AGGREGATE_VIEW_STATUS.INCONSISTENT) return view;

  const filters = readFilterReport(response);
  // Con filtros aplicados, «sin consolidar» significa que la combinación
  // no tiene datos (mensaje del backend), no que la cohorte no los tenga.
  const status =
    view.status === AGGREGATE_VIEW_STATUS.NOT_CONSOLIDATED &&
    hasAppliedFilters(filters)
      ? AGGREGATE_VIEW_STATUS.NO_FILTER_RESULTS
      : view.status;

  return Object.freeze({ ...view, status, filters });
}

const FILTER_NOT_FOUND = 'UNIDAD_TEMPORAL_NO_ENCONTRADA';

// Situación ante un rechazo de la fuente; por estado y código, nunca por
// texto. El mensaje visible es el del backend.
export function behavioralViewFromError(error) {
  const message = text(error?.mensaje);

  if (error?.code === AGGREGATE_QUERY_ERROR.DEMO_UNAVAILABLE) {
    return Object.freeze({
      status: AGGREGATE_VIEW_STATUS.DEMO_UNAVAILABLE,
      data: null,
    });
  }
  if (error?.status === 401 || error?.status === 403) {
    return Object.freeze({
      status: AGGREGATE_VIEW_STATUS.FORBIDDEN,
      data: null,
      message,
    });
  }
  if (
    error?.status === 400 ||
    (error?.status === 404 && error.codigo === FILTER_NOT_FOUND)
  ) {
    return Object.freeze({
      status: AGGREGATE_VIEW_STATUS.FILTER_ERROR,
      data: null,
      message,
    });
  }
  return aggregateViewFromError(error);
}

export { aggregateStatusFromError } from './aggregateViewEnvelope.js';
