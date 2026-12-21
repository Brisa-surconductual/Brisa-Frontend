import { EVOLUTION_SCOPE } from '../types/aggregateFilters.js';
import { PROGRESS_LEVEL } from '../types/behavioralAggregate.js';
import { DASHBOARD_TIMEOUT_CODE } from '../types/cohortDashboard.js';
import {
  EVOLUTION_MIN_UNITS,
  EVOLUTION_QUERY_ERROR,
  EVOLUTION_RESPONSE_STATE as STATE,
  EVOLUTION_STATUS as S,
} from '../types/cohortEvolution.js';
import { isAdherence } from '../utils/formatAdherence.js';

import { readFilterReport } from './aggregateFilters.js';
import { text, timestamp } from './aggregateViewEnvelope.js';

/*
 * Interpreta y valida la respuesta HTTP de RF-141 frente al catálogo de
 * unidades del cronograma (RF-55). Pura. Nada se calcula, interpola ni
 * reordena: si la serie no es coherente, no se presenta (ERROR, «no fue
 * posible construir la evolución»), en lugar de mostrar una secuencia
 * engañosa.
 *
 * Estados de la respuesta 200 (por campos estructurados, nunca por el
 * texto de `mensaje`):
 * - PENDIENTE: M-05 aún no consolida la evolución; series vacías y el
 *   `mensaje` funcional del backend.
 * - ACTUALIZADO: la serie. `filtros_aplicados.incluir_historicas === false`
 *   significa que el backend devolvió a propósito solo la última unidad
 *   transcurrida: una sola unidad no es entonces «unidades
 *   insuficientes». Sin ese filtro, la serie trae todas las unidades
 *   transcurridas y menos de dos es INSUFFICIENT_UNITS.
 *
 * Validaciones:
 * 1. La respuesta declara la cohorte pedida.
 * 2. Las tres series tienen la misma longitud que serie_unidades_temporales
 *    (sin identificadores vacíos ni repetidos).
 * 3. unidades_con_datos_insuficientes es un subconjunto de la serie, y
 *    esas unidades no traen valores.
 * 4. Cada unidad existe en el catálogo; la serie completa empieza en la
 *    primera unidad, sigue el orden oficial y no omite unidades. La última
 *    unidad coincide con datos.id_ultima_unidad_transcurrida. El orden y la
 *    etiqueta visibles salen del catálogo, nunca del UUID.
 * 5. Valores originales: adherencia 0–100 (RF-67), craving número finito,
 *    o null («sin datos», nunca 0). Una distribución vacía es null, nunca
 *    una distribución de ceros.
 *
 * LISTA EXPLÍCITA de campos del contrato HTTP de RF-141; todo lo demás
 * (incluidos los indicadores internos de alertas) se descarta.
 */
const LEVELS = Object.freeze(Object.values(PROGRESS_LEVEL));

const isCount = (value) => Number.isInteger(value) && value >= 0;
const isFiniteOrNull = (value) =>
  value === null || (typeof value === 'number' && Number.isFinite(value));
const isAdherenceOrNull = (value) => value === null || isAdherence(value);

const result = (status, fields = {}) =>
  Object.freeze({
    status,
    units: Object.freeze([]),
    updatedAt: null,
    filters: null,
    scope: EVOLUTION_SCOPE.ALL,
    hasGaps: false,
    message: null,
    ...fields,
  });

// Catálogo ordenado: id → { position, label }; null si no es válido.
function catalogIndex(catalog) {
  if (!Array.isArray(catalog)) return null;

  const items = catalog.map((item) => ({
    id: text(item?.id_unidad_temporal),
    label: text(item?.etiqueta),
    order: item?.orden,
  }));

  if (
    items.some(
      ({ id, label, order }) => !id || !label || !Number.isInteger(order),
    ) ||
    new Set(items.map(({ id }) => id)).size !== items.length ||
    new Set(items.map(({ order }) => order)).size !== items.length
  ) {
    return null;
  }

  const sorted = [...items].sort((a, b) => a.order - b.order);

  return new Map(
    sorted.map(({ id, label }, position) => [id, { position, label }]),
  );
}

// Distribución de RF-70; undefined si no es válida.
function distributionOf(value) {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'object' || Array.isArray(value)) return undefined;

  if (!LEVELS.some((level) => Object.hasOwn(value, level))) return null;

  if (
    LEVELS.some(
      (level) =>
        value[level] !== undefined &&
        value[level] !== null &&
        !isCount(value[level]),
    )
  ) {
    return undefined;
  }

  return Object.freeze(
    LEVELS.map((level) =>
      Object.freeze({
        level,
        users: isCount(value[level]) ? value[level] : null,
      }),
    ),
  );
}

const SERIES = Object.freeze([
  'serie_unidades_temporales',
  'serie_adherencia_promedio',
  'serie_nivel_progreso_distribucion',
  'serie_craving_promedio',
  'unidades_con_datos_insuficientes',
]);

function pendingResult(response, filters) {
  if (
    response.datos !== null ||
    SERIES.some(
      (key) => !Array.isArray(response[key]) || response[key].length > 0,
    )
  ) {
    return result(S.ERROR);
  }

  return result(S.PENDING, { filters, message: text(response.mensaje) });
}

// La última unidad de la serie debe ser la última transcurrida.
function matchesLastUnit(datos, ids) {
  if (!datos || typeof datos !== 'object') return false;

  const last = datos.id_ultima_unidad_transcurrida;

  return ids.length === 0 ? last === null : last === ids.at(-1);
}

export function interpretCohortEvolution(response, catalog, requestedCohortId) {
  if (!response || typeof response !== 'object') return result(S.ERROR);

  if (text(response.id_cohorte) !== requestedCohortId) {
    return result(S.ERROR);
  }

  const filters = readFilterReport(response);

  if (response.estado === STATE.PENDING) {
    return pendingResult(response, filters);
  }
  if (response.estado !== STATE.UPDATED) return result(S.ERROR);

  const ids = response.serie_unidades_temporales;

  if (
    !Array.isArray(ids) ||
    ids.some((id) => !text(id)) ||
    new Set(ids).size !== ids.length ||
    !matchesLastUnit(response.datos, ids)
  ) {
    return result(S.ERROR);
  }

  const adherence = response.serie_adherencia_promedio;
  const distribution = response.serie_nivel_progreso_distribucion;
  const craving = response.serie_craving_promedio;

  if (
    [adherence, distribution, craving].some(
      (series) => !Array.isArray(series) || series.length !== ids.length,
    )
  ) {
    return result(S.ERROR);
  }

  const insufficient = response.unidades_con_datos_insuficientes;

  if (
    !Array.isArray(insufficient) ||
    insufficient.some((id) => !ids.includes(id))
  ) {
    return result(S.ERROR);
  }

  const updatedAt = timestamp(response.fecha_actualizacion);
  const message = text(response.mensaje);
  const scope =
    filters?.applied.incluir_historicas === false
      ? EVOLUTION_SCOPE.LATEST
      : EVOLUTION_SCOPE.ALL;
  const base = { updatedAt, filters, scope, message };

  if (scope === EVOLUTION_SCOPE.LATEST) {
    // Solo la última unidad transcurrida: una o ninguna.
    if (ids.length > 1) return result(S.ERROR);
    if (ids.length === 0) return result(S.INSUFFICIENT_UNITS, base);
  } else if (ids.length < EVOLUTION_MIN_UNITS) {
    return result(S.INSUFFICIENT_UNITS, base);
  }

  const index = catalogIndex(catalog);
  const positions = ids.map((id) => index?.get(id)?.position);

  if (
    positions.some((position) => position === undefined) ||
    (scope === EVOLUTION_SCOPE.ALL && positions[0] !== 0) ||
    positions.some((position, i) => i > 0 && position !== positions[i - 1] + 1)
  ) {
    return result(S.ERROR);
  }

  const units = [];

  for (const [i, id] of ids.entries()) {
    const unitDistribution = distributionOf(distribution[i]);
    const isInsufficient = insufficient.includes(id);

    if (
      !isAdherenceOrNull(adherence[i]) ||
      !isFiniteOrNull(craving[i]) ||
      unitDistribution === undefined ||
      (isInsufficient &&
        (adherence[i] !== null ||
          craving[i] !== null ||
          unitDistribution !== null))
    ) {
      return result(S.ERROR);
    }

    units.push(
      Object.freeze({
        id,
        label: index.get(id).label,
        position: index.get(id).position + 1,
        insufficient: isInsufficient,
        adherence: adherence[i],
        craving: craving[i],
        distribution: unitDistribution,
      }),
    );
  }

  const hasData = units.some(
    ({ adherence: a, craving: c, distribution: d }) =>
      a !== null || c !== null || d !== null,
  );

  if (!hasData) {
    return result(
      filters?.applied.modalidad_terapeutica ? S.NO_FILTER_RESULTS : S.NO_DATA,
      { ...base, units: Object.freeze(units) },
    );
  }

  return result(S.READY, {
    ...base,
    units: Object.freeze(units),
    hasGaps: units.some(({ insufficient: gap }) => gap),
  });
}

// Situación ante un rechazo de la fuente; por estado y código, nunca por
// texto.
export function evolutionStatusFromError(error) {
  if (error?.code === EVOLUTION_QUERY_ERROR.DEMO_UNAVAILABLE) {
    return S.DEMO_UNAVAILABLE;
  }
  if (error?.status === 401 || error?.status === 403) return S.FORBIDDEN;
  if (error?.status === 400) return S.FILTER_ERROR;
  if (error?.status === 503 && error.codigo === 'SEGUIMIENTO_NO_DISPONIBLE') {
    return S.UNAVAILABLE;
  }
  switch (error?.code) {
    case EVOLUTION_QUERY_ERROR.COHORT_NOT_FOUND:
      return S.NOT_FOUND;
    case EVOLUTION_QUERY_ERROR.FORBIDDEN:
      return S.FORBIDDEN;
    case EVOLUTION_QUERY_ERROR.SOURCE_UNAVAILABLE:
    case DASHBOARD_TIMEOUT_CODE:
      return S.UNAVAILABLE;
    default:
      return S.ERROR;
  }
}

// Vista ante un rechazo: sin unidades y, si el backend lo envía, con su
// mensaje (C-ERR-1).
export function evolutionViewFromError(error) {
  return result(evolutionStatusFromError(error), {
    message: text(error?.mensaje),
  });
}
