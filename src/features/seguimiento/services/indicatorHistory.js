import { API_ERROR_CLIENTE } from '@/shared/utils/apiError.js';

import {
  TREND_VALUE,
  UNIT_STATE,
  VALUE_TYPE,
} from '../types/consumptionFrequency.js';
import {
  CAUSE_TEXT,
  HISTORY_ERROR_TEXT,
  HISTORY_INDICATOR as I,
  HISTORY_LOAD_STATUS as L,
  HISTORY_TEXT,
  INDICATOR_INFO,
  PROGRESS_HISTORY_TEXT as P,
  TREND_HISTORY_TEXT,
  UNKNOWN_CAUSE_TEXT,
  VALUE_TYPE_BADGE,
} from '../types/indicatorHistory.js';
import { LEVEL_TEXT, PROGRESS_LEVEL } from '../types/progressSummary.js';
import { parseIsoDay, vapeCount } from '../utils/consumptionFrequencyFormat.js';

/*
 * RF-71 y RF-76: interpreta `GET /seguimiento/me/historico`. Los valores ya
 * vienen calculados y persistidos por M05: aquí no se recalcula nada, no se
 * reordenan las unidades (el backend pone primero las de un cronograma
 * anterior) y no se oculta un valor recibido. Una respuesta que no cumple
 * el contrato se rechaza completa.
 */

const NUMBER = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 });
const PERIOD = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = (value) => typeof value === 'string' && value.trim() !== '';
const oneOf = (catalog, value) => Object.values(catalog).includes(value);
const inRange = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
const unique = (values) => new Set(values).size === values.length;

// Rango válido de `valor` por indicador; el estado emocional no usa número.
const VALUE_RANGE = Object.freeze({
  [I.CONSUMPTION]: (value) => Number.isFinite(value) && value >= 0,
  [I.ADHERENCE]: (value) => inRange(value, 0, 100),
  [I.CRAVING]: (value) => inRange(value, 1, 5),
  [I.PROGRESS]: (value) => inRange(value, 0, 100),
  [I.EMOTION]: () => false,
});

function isValidPeriod(unit) {
  const start = parseIsoDay(unit.fecha_inicio_unidad);
  const end = parseIsoDay(unit.fecha_fin_unidad);
  return start !== null && end !== null && start <= end;
}

const isLabel = (entry) => isObject(entry) && isText(entry.codigo) && isText(entry.etiqueta);

/*
 * Predominantes y distribución con etiqueta. Cada predominante está en la
 * distribución: así su etiqueta es la del catálogo y no un código suelto.
 */
function isValidEmotion(unit) {
  const { distribucion, estados_predominantes: predominant } = unit;
  if (!Array.isArray(distribucion) || !Array.isArray(predominant)) return false;
  if (!distribucion.every((entry) => isLabel(entry) && inRange(entry.porcentaje, 0, 100))) {
    return false;
  }
  if (!predominant.every(isLabel)) return false;

  const codes = distribucion.map((entry) => entry.codigo);
  // Sin predominantes no hay distribución: no se oculta una que llegue sola.
  if (predominant.length === 0 && distribucion.length > 0) return false;

  return (
    unique(codes) &&
    unique(predominant.map((entry) => entry.codigo)) &&
    predominant.every((entry) => codes.includes(entry.codigo)) &&
    unit.valor === null
  );
}

// Sin participación el backend no envía nivel (RF-70): nunca «Inicial».
const isValidProgress = (unit) =>
  typeof unit.sin_participacion === 'boolean' &&
  (unit.nivel === null || oneOf(PROGRESS_LEVEL, unit.nivel)) &&
  (!unit.sin_participacion || unit.nivel === null);

const hasData = (indicator, unit) =>
  indicator === I.EMOTION ? unit.estados_predominantes.length > 0 : unit.valor !== null;

function isValidUnit(indicator, unit) {
  if (!isObject(unit)) return false;
  if (!isText(unit.id_unidad_temporal) || typeof unit.nombre_unidad !== 'string') return false;
  if (!Number.isInteger(unit.orden_unidad) || unit.orden_unidad < 1) return false;
  if (!isValidPeriod(unit)) return false;
  if (!oneOf(VALUE_TYPE, unit.tipo_valor) || !oneOf(UNIT_STATE, unit.estado)) return false;
  if (unit.mensaje !== null && !isText(unit.mensaje)) return false;

  if (indicator === I.EMOTION && !isValidEmotion(unit)) return false;
  if (indicator === I.CONSUMPTION && !oneOf(TREND_VALUE, unit.tendencia)) return false;
  if (indicator === I.PROGRESS && !isValidProgress(unit)) return false;
  if (indicator !== I.EMOTION && unit.valor !== null && !VALUE_RANGE[indicator](unit.valor)) {
    return false;
  }

  // `CALCULADA` si y solo si hay dato; sin dato, siempre con su causa.
  const calculated = hasData(indicator, unit);
  if ((unit.estado === UNIT_STATE.CALCULATED) !== calculated) return false;
  return calculated ? unit.causa === null : isText(unit.causa);
}

export function isValidHistoryResponse(data, { indicator, lastUnits = null } = {}) {
  if (!isObject(data) || data.indicador !== indicator || !Array.isArray(data.unidades)) {
    return false;
  }
  if (data.mensaje !== null && !isText(data.mensaje)) return false;
  if (lastUnits !== null && data.unidades.length > lastUnits) return false;

  return (
    data.unidades.every((unit) => isValidUnit(indicator, unit)) &&
    unique(data.unidades.map((unit) => unit.id_unidad_temporal))
  );
}

// --- Presentación -----------------------------------------------------------

function formatPeriod(unit) {
  const start = parseIsoDay(unit.fecha_inicio_unidad);
  const end = parseIsoDay(unit.fecha_fin_unidad);
  return PERIOD.formatRange(start, end);
}

const VALUE_TEXT = Object.freeze({
  [I.CONSUMPTION]: (value) => vapeCount(value),
  [I.ADHERENCE]: (value) => `${NUMBER.format(value)} %`,
  [I.CRAVING]: (value) => `${NUMBER.format(value)} de 5`,
  [I.PROGRESS]: (value) => `${NUMBER.format(value)} de 100`,
});

// Solo claves propias: una causa no prevista nunca toma algo del prototipo.
const causeText = (cause) =>
  Object.hasOwn(CAUSE_TEXT, cause) ? CAUSE_TEXT[cause] : UNKNOWN_CAUSE_TEXT;

function progressDetails(unit) {
  if (unit.sin_participacion) return [P.noParticipation, P.noParticipationDetail];
  if (unit.nivel !== null) return [P.level(LEVEL_TEXT[unit.nivel])];
  // Con puntaje y sin nivel, el backend no pudo clasificar la unidad.
  return unit.valor !== null ? [P.notClassified] : [];
}

// Solo etiquetas del backend; los códigos no salen del servicio.
function presentEmotion(unit) {
  const predominant = new Set(unit.estados_predominantes.map((entry) => entry.codigo));

  return {
    predominantLabels: Object.freeze(unit.estados_predominantes.map((entry) => entry.etiqueta)),
    tie: unit.estados_predominantes.length > 1,
    distribution: Object.freeze(
      unit.distribucion.map((entry) =>
        Object.freeze({
          label: entry.etiqueta,
          percent: entry.porcentaje,
          percentText: `${NUMBER.format(entry.porcentaje)} %`,
          predominant: predominant.has(entry.codigo),
        }),
      ),
    ),
  };
}

function presentUnit(indicator, unit) {
  const available = hasData(indicator, unit);
  const numeric = indicator !== I.EMOTION;

  let details = [];
  if (indicator === I.CONSUMPTION) details = [TREND_HISTORY_TEXT[unit.tendencia]];
  if (indicator === I.PROGRESS) details = progressDetails(unit);

  return Object.freeze({
    id: unit.id_unidad_temporal,
    order: unit.orden_unidad,
    name: unit.nombre_unidad.trim() || HISTORY_TEXT.unitFallback(unit.orden_unidad),
    periodText: formatPeriod(unit),
    valueType: unit.tipo_valor,
    valueTypeText: VALUE_TYPE_BADGE[unit.tipo_valor],
    provisional: unit.tipo_valor === VALUE_TYPE.PROVISIONAL,
    available,
    value: numeric ? unit.valor : null,
    valueText: numeric && available ? VALUE_TEXT[indicator](unit.valor) : null,
    // La causa se conserva para las pruebas y el soporte; se muestra su texto.
    cause: unit.causa,
    causeText: available ? null : causeText(unit.causa),
    message: unit.mensaje,
    details: Object.freeze(details),
    emotion: indicator === I.EMOTION ? presentEmotion(unit) : null,
  });
}

// Escala del consumo: el mayor promedio, redondeado hacia arriba (mínimo 1).
function scaleMax(indicator, units) {
  const fixed = INDICATOR_INFO[indicator].max;
  if (fixed !== null) return fixed;

  const values = units.filter((unit) => unit.value !== null).map((unit) => unit.value);
  return Math.max(1, Math.ceil(Math.max(0, ...values)));
}

/*
 * Una columna por unidad, en el orden recibido. Un 0 válido es un círculo;
 * la falta de dato es un guion, nunca un cero. No hay líneas entre
 * unidades: no se sugiere una continuidad que no existe.
 */
function presentChart(indicator, units) {
  if (indicator === I.EMOTION || !units.some((unit) => unit.available)) return null;

  const max = scaleMax(indicator, units);
  const columns = units.map((unit) => {
    let mark = 'none';
    if (unit.value === 0) mark = 'zero';
    else if (unit.value !== null) mark = 'value';

    return Object.freeze({
      id: unit.id,
      axisLabel: String(unit.order),
      mark,
      valueLabel: unit.value === null ? null : NUMBER.format(unit.value),
      provisional: unit.provisional,
      heightPercent: unit.value === null ? 0 : Math.min(100, (unit.value / max) * 100),
      title: `${unit.name}: ${unit.valueText ?? HISTORY_TEXT.noValue} (${unit.valueTypeText})`,
    });
  });

  return Object.freeze({
    columns: Object.freeze(columns),
    maxText: indicator === I.CONSUMPTION ? NUMBER.format(max) : VALUE_TEXT[indicator](max),
    scaleText: INDICATOR_INFO[indicator].scale,
  });
}

export function interpretHistory(data, { indicator, lastUnits = null } = {}) {
  if (!isValidHistoryResponse(data, { indicator, lastUnits })) return { ok: false };

  const units = data.unidades.map((unit) => presentUnit(indicator, unit));

  return {
    ok: true,
    view: Object.freeze({
      indicator,
      isEmpty: units.length === 0,
      emptyText: data.mensaje ?? HISTORY_TEXT.empty,
      units: Object.freeze(units),
      chart: presentChart(indicator, units),
    }),
  };
}

/*
 * Errores del contrato (400 `INDICADOR_NO_VALIDO` o `PARAMETRO_INVALIDO`,
 * 401 `NO_AUTENTICADO`, 403 `ROL_NO_PERMITIDO`, 500
 * `ERROR_CONSULTA_HISTORICO`), decididos por `status` (C-ERR-9). El 403 no
 * muestra el mensaje del backend; el resto lo muestra tal cual cuando existe.
 */
export function classifyHistoryError(error) {
  const offline =
    error?.codigo === API_ERROR_CLIENTE.SIN_CONEXION || error?.status == null;

  if (offline) return { status: L.CONNECTION_ERROR, message: '', canRetry: true };
  if (error.status === 401) return { status: L.UNAUTHENTICATED, message: '', canRetry: false };
  if (error.status === 403) {
    return { status: L.DENIED, message: HISTORY_ERROR_TEXT.denied, canRetry: false };
  }

  const backendMessage =
    error.codigo === API_ERROR_CLIENTE.DESCONOCIDO ? '' : (error.mensaje ?? '');

  // Los filtros salen de catálogos cerrados: un 400 no se arregla reintentando.
  if (error.status === 400) {
    return {
      status: L.BAD_REQUEST,
      message: backendMessage || HISTORY_ERROR_TEXT.badRequest,
      canRetry: false,
    };
  }

  return {
    status: L.SERVER_ERROR,
    message: backendMessage || HISTORY_ERROR_TEXT.failure,
    canRetry: error.reintentable === true,
  };
}

export const invalidHistoryResponse = () => ({
  status: L.INVALID_RESPONSE,
  message: HISTORY_ERROR_TEXT.invalid,
  canRetry: true,
});

// Forma que espera `ApiErrorMessage` (sin conexión usa su texto común).
export const toHistoryErrorDisplay = (failure) => ({
  codigo:
    failure.status === L.CONNECTION_ERROR ? API_ERROR_CLIENTE.SIN_CONEXION : null,
  mensaje: failure.message,
  reintentable: failure.canRetry,
});
