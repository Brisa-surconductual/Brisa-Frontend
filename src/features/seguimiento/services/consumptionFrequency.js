import { API_ERROR_CLIENTE } from '@/shared/utils/apiError.js';

import {
  DAILY_WINDOW_DAYS,
  FREQUENCY_ERROR_CODE,
  FREQUENCY_LOAD_STATUS as L,
  INDICATOR_STATE,
  NOTICE_TONE,
  REPORT_TYPE,
  TREND_CAUSE,
  TREND_REFERENCE,
  TREND_VALUE,
  UNIT_STATE,
  VALUE_TYPE,
  WARNING_CODE,
} from '../types/consumptionFrequency.js';
import {
  formatAverage,
  formatCalculationTime,
  formatDayLong,
  formatDayShort,
  formatPercent,
  parseIsoDay,
  vapeCount,
} from '../utils/consumptionFrequencyFormat.js';

/*
 * RF-57 y RF-58: interpreta la respuesta de
 * `GET /seguimiento/me/frecuencia-consumo` para la pantalla. No calcula
 * promedios ni tendencias (los persiste M05) y nunca convierte un valor
 * ausente en cero. Una respuesta que no cumple el contrato se rechaza
 * completa: no se muestran datos parciales.
 */

const DAY_MS = 86_400_000;

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const isCount = (value) => Number.isInteger(value) && value >= 0;
const isAmount = (value) => Number.isFinite(value) && value >= 0;
const isNullableAmount = (value) => value === null || isAmount(value);
const oneOf = (catalog, value) => Object.values(catalog).includes(value);
const isNonEmptyText = (value) => typeof value === 'string' && value !== '';

function validDay(day) {
  if (!isObject(day) || !parseIsoDay(day.fecha)) return false;

  switch (day.tipo_reporte) {
    case REPORT_TYPE.POSITIVE:
      return Number.isFinite(day.valor) && day.valor > 0;
    case REPORT_TYPE.ZERO:
      return day.valor === 0;
    case REPORT_TYPE.NOT_REPORTED:
      return day.valor === null;
    default:
      return false;
  }
}

// Exactamente 14 fechas consecutivas y en orden, como las entrega el backend.
function validDays(days) {
  if (!Array.isArray(days) || days.length !== DAILY_WINDOW_DAYS) return false;
  if (!days.every(validDay)) return false;

  return days.every(
    (day, i) =>
      i === 0 ||
      parseIsoDay(day.fecha) - parseIsoDay(days[i - 1].fecha) === DAY_MS,
  );
}

const validUnit = (unit) =>
  unit === null ||
  (isObject(unit) &&
    isNonEmptyText(unit.id_unidad_temporal) &&
    typeof unit.nombre_unidad === 'string' &&
    isNullableAmount(unit.promedio) &&
    isCount(unit.dias_reportados) &&
    isCount(unit.dias_sin_reporte) &&
    oneOf(UNIT_STATE, unit.estado));

const validHistoryEntry = (entry) =>
  isObject(entry) &&
  isNonEmptyText(entry.id_unidad_temporal) &&
  Number.isInteger(entry.orden_unidad) &&
  entry.orden_unidad > 0 &&
  isNullableAmount(entry.promedio) &&
  oneOf(UNIT_STATE, entry.estado);

const validTrend = (trend) =>
  isObject(trend) &&
  oneOf(TREND_VALUE, trend.valor) &&
  (trend.variacion_porcentual === null ||
    Number.isFinite(trend.variacion_porcentual)) &&
  (trend.origen_referencia === null ||
    oneOf(TREND_REFERENCE, trend.origen_referencia)) &&
  (trend.causa === null || oneOf(TREND_CAUSE, trend.causa));

export function isValidFrequencyResponse(data) {
  return (
    isObject(data) &&
    validDays(data.frecuencias_diarias) &&
    validUnit(data.frecuencia_unidad) &&
    Array.isArray(data.historial_unidades) &&
    data.historial_unidades.every(validHistoryEntry) &&
    isCount(data.total_dias_reportados) &&
    validTrend(data.tendencia) &&
    Array.isArray(data.advertencias) &&
    data.advertencias.every((code) => typeof code === 'string') &&
    oneOf(INDICATOR_STATE, data.estado_indicador) &&
    oneOf(VALUE_TYPE, data.tipo_valor) &&
    (data.fecha_ultimo_calculo === null ||
      typeof data.fecha_ultimo_calculo === 'string')
  );
}

// --- Días -----------------------------------------------------------------

const DAY_TEXT = Object.freeze({
  [REPORT_TYPE.ZERO]: 'Reportaste cero vapeos',
  [REPORT_TYPE.NOT_REPORTED]: 'Sin reporte',
});

/*
 * La altura de cada barra es proporcional al mayor valor positivo de la
 * ventana. Un cero explícito y un día sin reporte no tienen barra: se
 * distinguen por su marcador y su texto, nunca solo por el color.
 */
function presentDays(days) {
  const max = Math.max(
    0,
    ...days.filter((day) => day.tipo_reporte === REPORT_TYPE.POSITIVE).map((day) => day.valor),
  );

  return days.map((day) => {
    const date = parseIsoDay(day.fecha);
    const positive = day.tipo_reporte === REPORT_TYPE.POSITIVE;

    return Object.freeze({
      date: day.fecha,
      // Eje de la gráfica: solo el número del día.
      axisLabel: String(date.getUTCDate()),
      shortLabel: formatDayShort(date),
      longLabel: formatDayLong(date),
      type: day.tipo_reporte,
      value: day.valor,
      text: positive ? vapeCount(day.valor) : DAY_TEXT[day.tipo_reporte],
      heightPercent: positive ? (day.valor / max) * 100 : 0,
    });
  });
}

// --- Unidad ---------------------------------------------------------------

export const UNIT_FALLBACK_NAME = 'Unidad del programa';

const UNIT_STATE_TEXT = Object.freeze({
  [UNIT_STATE.CALCULATED]: 'Promedio calculado',
  [UNIT_STATE.NOT_CALCULATED]: 'Promedio no calculado',
});

// Sin promedio: «Sin datos suficientes» si no hubo reportes; si los hubo,
// el promedio todavía no está calculado. Nunca se muestra 0.
function averageText(average, daysReported) {
  if (average !== null) return formatAverage(average);
  return daysReported === 0 ? 'Sin datos suficientes' : 'No calculado';
}

function presentUnit(unit) {
  if (unit === null) return null;

  return Object.freeze({
    id: unit.id_unidad_temporal,
    name: unit.nombre_unidad.trim() || UNIT_FALLBACK_NAME,
    hasAverage: unit.promedio !== null,
    averageText: averageText(unit.promedio, unit.dias_reportados),
    daysReported: unit.dias_reportados,
    daysWithoutReport: unit.dias_sin_reporte,
    state: unit.estado,
    stateText: UNIT_STATE_TEXT[unit.estado],
  });
}

// Solo las unidades anteriores que el backend entregó; no es un catálogo
// completo del cronograma.
function presentHistory(entries) {
  return [...entries]
    .sort((a, b) => a.orden_unidad - b.orden_unidad)
    .map((entry) =>
      Object.freeze({
        id: entry.id_unidad_temporal,
        order: entry.orden_unidad,
        label: `Unidad ${entry.orden_unidad}`,
        averageText:
          entry.promedio === null ? 'No calculado' : formatAverage(entry.promedio),
        stateText: UNIT_STATE_TEXT[entry.estado],
      }),
    );
}

// --- Tendencia --------------------------------------------------------------

// También lo usa el resumen «Mi progreso» (RF-73).
export const TREND_TITLE = Object.freeze({
  [TREND_VALUE.REDUCTION]: 'Tu consumo disminuyó',
  [TREND_VALUE.STABLE]: 'Tu consumo se mantiene',
  [TREND_VALUE.INCREASE]: 'Tu consumo aumentó',
  [TREND_VALUE.NOT_CALCULATED]: 'Tendencia aún no disponible',
});

const REFERENCE_TEXT = Object.freeze({
  [TREND_REFERENCE.PREVIOUS_UNIT]: 'Comparado con la unidad anterior',
  [TREND_REFERENCE.BASELINE]: 'Comparado con tu línea base',
});

const CAUSE_TEXT = Object.freeze({
  [TREND_CAUSE.INSUFFICIENT_DATA]:
    'Todavía no hay reportes suficientes para comparar esta unidad.',
  [TREND_CAUSE.NO_REFERENCE_PERIOD]:
    'Aún no hay un periodo de referencia con el cual comparar esta unidad.',
});

const CAUSE_FALLBACK = 'Por ahora no es posible comparar esta unidad.';

// Acompaña un aumento sin juzgar: el proceso no es lineal.
const INCREASE_SUPPORT =
  'Los cambios son parte del proceso. Si lo necesitas, el chat y el botón SOS están disponibles.';

function presentTrend(trend) {
  const calculated = trend.valor !== TREND_VALUE.NOT_CALCULATED;
  const hasPercent = calculated && trend.variacion_porcentual !== null;

  return Object.freeze({
    value: trend.valor,
    title: TREND_TITLE[trend.valor],
    // Solo el porcentaje que entregó el backend; un aumento desde una
    // referencia en cero llega sin porcentaje y así se muestra.
    percentText: hasPercent ? formatPercent(trend.variacion_porcentual) : null,
    noPercentText:
      calculated && !hasPercent
        ? 'Sin variación porcentual para esta comparación.'
        : null,
    referenceText: REFERENCE_TEXT[trend.origen_referencia] ?? null,
    causeText: calculated ? null : (CAUSE_TEXT[trend.causa] ?? CAUSE_FALLBACK),
    supportText: trend.valor === TREND_VALUE.INCREASE ? INCREASE_SUPPORT : null,
  });
}

// --- Estado del cálculo -------------------------------------------------

const VALUE_TYPE_TEXT = Object.freeze({
  [VALUE_TYPE.PROVISIONAL]: Object.freeze({
    label: 'Valor provisional',
    detail: 'La unidad sigue en curso: el valor puede cambiar con tus próximos reportes.',
  }),
  [VALUE_TYPE.FINAL]: Object.freeze({
    label: 'Valor definitivo',
    detail: 'La unidad ya terminó: este valor no cambiará.',
  }),
});

/*
 * El contrato no dice si hay un trabajo de cálculo en curso salvo con
 * `CALCULANDO`: `DESACTUALIZADO` y `ERROR_CALCULO` no prometen una
 * actualización. Sin `fecha_ultimo_calculo` no se habla de «últimos
 * resultados»: todavía no existe ninguno.
 */
const INDICATOR_NOTICE = Object.freeze({
  [INDICATOR_STATE.CALCULATING]: Object.freeze({
    withCalculation: Object.freeze({
      tone: NOTICE_TONE.INFO,
      title: 'Estamos calculando tus resultados',
      text: 'Lo que ves corresponde al último cálculo registrado y puede no incluir todavía tus reportes más recientes.',
    }),
    withoutCalculation: Object.freeze({
      tone: NOTICE_TONE.INFO,
      title: 'Estamos calculando tus resultados',
      text: 'Todavía no hay un cálculo registrado. Tus resultados aparecerán aquí cuando termine.',
    }),
  }),
  [INDICATOR_STATE.OUTDATED]: Object.freeze({
    withCalculation: Object.freeze({
      tone: NOTICE_TONE.WARNING,
      title: 'Tus resultados pueden no estar al día',
      text: 'Corresponden al último cálculo registrado y pueden no incluir tus reportes más recientes.',
    }),
    withoutCalculation: Object.freeze({
      tone: NOTICE_TONE.INFO,
      title: 'Aún no hay resultados calculados',
      text: 'Todavía no hay un cálculo registrado de tu consumo.',
    }),
  }),
  [INDICATOR_STATE.CALCULATION_ERROR]: Object.freeze({
    withCalculation: Object.freeze({
      tone: NOTICE_TONE.DANGER,
      title: 'No pudimos actualizar tus resultados',
      text: 'Se muestran los del último cálculo registrado, que pueden no incluir tus reportes más recientes.',
    }),
    withoutCalculation: Object.freeze({
      tone: NOTICE_TONE.DANGER,
      title: 'No pudimos calcular tus resultados',
      text: 'Todavía no hay un cálculo registrado de tu consumo.',
    }),
  }),
  [INDICATOR_STATE.UPDATED]: Object.freeze({
    withCalculation: null,
    withoutCalculation: Object.freeze({
      tone: NOTICE_TONE.INFO,
      title: 'Aún no hay resultados calculados',
      text: 'Todavía no hay un cálculo registrado de tu consumo.',
    }),
  }),
});

// Sin unidad no hay promedio ni tendencia que consultar; no se afirma que
// exista una unidad en curso.
const NO_UNIT_NOTICE = Object.freeze({
  id: 'SIN_UNIDAD',
  tone: NOTICE_TONE.INFO,
  title: 'Todavía no hay una unidad disponible',
  text: 'Aún no hay una unidad del programa con la cual consultar tu promedio y tu tendencia. Mientras tanto, puedes ver tus reportes de los últimos 14 días.',
});

const WARNING_NOTICE = Object.freeze({
  [WARNING_CODE.EXCLUDED_BY_RANGE]: Object.freeze({
    tone: NOTICE_TONE.INFO,
    title: 'Algunos registros no se tuvieron en cuenta',
    text: 'Se excluyeron algunos registros porque sus valores estaban fuera del rango permitido.',
  }),
});

function presentNotices({ hasUnit, hasCalculation, indicatorState, warnings }) {
  const notices = hasUnit ? [] : [NO_UNIT_NOTICE];
  const variants = INDICATOR_NOTICE[indicatorState];
  const indicator = hasCalculation ? variants.withCalculation : variants.withoutCalculation;
  if (indicator) notices.push({ id: indicatorState, ...indicator });

  // Una advertencia que el frontend no conoce no se inventa ni se muestra.
  for (const code of new Set(warnings)) {
    if (WARNING_NOTICE[code]) notices.push({ id: code, ...WARNING_NOTICE[code] });
  }

  return notices.map((notice) => Object.freeze(notice));
}

// --- Respuesta completa ---------------------------------------------------

export function interpretFrequency(data) {
  if (!isValidFrequencyResponse(data)) return { ok: false };

  const hasUnit = data.frecuencia_unidad !== null;
  const lastCalculationText = formatCalculationTime(data.fecha_ultimo_calculo) || null;

  return {
    ok: true,
    view: Object.freeze({
      days: presentDays(data.frecuencias_diarias),
      unit: presentUnit(data.frecuencia_unidad),
      history: presentHistory(data.historial_unidades),
      totalDaysReported: data.total_dias_reportados,
      trend: presentTrend(data.tendencia),
      notices: presentNotices({
        hasUnit,
        hasCalculation: lastCalculationText !== null,
        indicatorState: data.estado_indicador,
        warnings: data.advertencias,
      }),
      indicatorState: data.estado_indicador,
      // Provisional o definitivo describe el valor de una unidad: sin unidad
      // no se muestra.
      valueType: hasUnit
        ? Object.freeze({ value: data.tipo_valor, ...VALUE_TYPE_TEXT[data.tipo_valor] })
        : null,
      lastCalculationText,
    }),
  };
}

// --- Opciones de unidad ---------------------------------------------------

/*
 * Opciones del selector: la unidad que el backend eligió sin filtro y las
 * unidades anteriores que entregó en esa misma respuesta. Solo IDs reales;
 * se toman de la consulta sin filtro para que no cambien al navegar.
 */
export function unitOptionsFrom(view) {
  if (view.unit === null) return [];

  return [
    Object.freeze({ id: null, label: `${view.unit.name} (actual)` }),
    ...view.history
      .filter((entry) => entry.id !== view.unit.id)
      .map((entry) => Object.freeze({ id: entry.id, label: entry.label })),
  ];
}

// --- Errores ----------------------------------------------------------------

const DENIED_TEXT = 'No tienes acceso a esta consulta con tu sesión actual.';
const UNIT_NOT_FOUND_TEXT =
  'No encontramos esa unidad en tu cronograma. Puedes volver a tu unidad actual.';
const FAILURE_TEXT = 'No pudimos cargar tu frecuencia de consumo.';

/*
 * Decide por `status` + `codigo` (C-ERR-9). El 403 no muestra el mensaje
 * del backend para no exponer detalles de la sesión; el resto lo muestra
 * tal cual cuando existe.
 */
export function classifyFrequencyError(error) {
  const offline =
    error?.codigo === API_ERROR_CLIENTE.SIN_CONEXION || error?.status == null;

  if (offline) return { status: L.CONNECTION_ERROR, message: '', canRetry: true };

  const { status, codigo } = error;
  if (status === 401) return { status: L.UNAUTHENTICATED, message: '', canRetry: false };
  if (status === 403) return { status: L.DENIED, message: DENIED_TEXT, canRetry: false };
  if (status === 404 && codigo === FREQUENCY_ERROR_CODE.UNIT_NOT_FOUND) {
    return { status: L.UNIT_NOT_FOUND, message: UNIT_NOT_FOUND_TEXT, canRetry: false };
  }

  const backendMessage =
    codigo === API_ERROR_CLIENTE.DESCONOCIDO ? '' : (error.mensaje ?? '');

  return {
    status: L.SERVER_ERROR,
    message: backendMessage || FAILURE_TEXT,
    canRetry: error.reintentable === true,
  };
}

// Forma que espera `ApiErrorMessage` (sin conexión usa su texto común).
export const toErrorDisplay = (failure) => ({
  codigo:
    failure.status === L.CONNECTION_ERROR ? API_ERROR_CLIENTE.SIN_CONEXION : null,
  mensaje: failure.message,
  reintentable: failure.canRetry,
});

export const invalidFrequencyResponse = () => ({
  status: L.INVALID_RESPONSE,
  message: 'Recibimos una respuesta que no pudimos interpretar.',
  canRetry: true,
});
