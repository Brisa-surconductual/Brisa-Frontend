import { API_ERROR_CLIENTE } from '@/shared/utils/apiError.js';

import {
  INDICATOR_STATE,
  TREND_VALUE,
  VALUE_TYPE,
} from '../types/consumptionFrequency.js';
import {
  INDICATOR_DETAIL as D,
  INDICATOR_STATE_BADGE,
  INDICATOR_TITLE,
  LEVEL_TEXT,
  PROGRESS_LEVEL,
  STALE_NOTICE,
  SUMMARY_ERROR_TEXT,
  SUMMARY_INDICATOR as I,
  SUMMARY_LOAD_STATUS as L,
  SUMMARY_TEXT,
  VALUE_TYPE_TEXT,
} from '../types/progressSummary.js';
import { formatCalculationTime } from '../utils/consumptionFrequencyFormat.js';

import { TREND_TITLE } from './consumptionFrequency.js';
import { interpretStreak, isValidStreakResponse } from './streak.js';

/*
 * RF-73 y RF-81: interpreta `GET /seguimiento/me/resumen`. Cada indicador
 * ya viene calculado y persistido por M05: aquí no se recalcula el puntaje
 * ni se clasifica el nivel. Una respuesta que no cumple el contrato se
 * rechaza completa, sin indicadores parciales.
 */

const SHARE = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 });
const NAMES = new Intl.ListFormat('es', { type: 'conjunction' });

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = (value) => typeof value === 'string' && value.trim() !== '';
const isCount = (value) => Number.isInteger(value) && value >= 0;
const isPercent = (value) => Number.isFinite(value) && value >= 0 && value <= 100;
const oneOf = (catalog, value) => Object.values(catalog).includes(value);
const isNullableId = (value) => value == null || isText(value);

function isCalculationDate(value) {
  return value === null || (typeof value === 'string' && formatCalculationTime(value) !== '');
}

// Campos que acompañan a cada indicador (criterio 2).
const hasCalculationState = (item) =>
  isObject(item) &&
  typeof item.disponible === 'boolean' &&
  oneOf(INDICATOR_STATE, item.estado_indicador) &&
  isCalculationDate(item.fecha_ultimo_calculo);

function isValidUnit(unit) {
  return (
    unit === null ||
    (isObject(unit) &&
      isText(unit.id_unidad_temporal) &&
      isText(unit.nombre_unidad) &&
      Number.isInteger(unit.orden_unidad) &&
      unit.orden_unidad >= 1)
  );
}

// Forma de `GET /seguimiento/me/racha` (RF-59), para reutilizar su servicio.
const asStreakResponse = (item) => ({
  racha_activa: item.valor,
  estado_racha: item.estado_racha,
  maximo_historico_racha: item.maximo_historico,
  fecha_ultimo_consumo: null,
  fecha_ultima_ruptura: null,
  causa_ultima_ruptura: null,
  estado_indicador: item.estado_indicador,
  fecha_ultimo_calculo: item.fecha_ultimo_calculo,
});

/*
 * Mismas invariantes que RF-59 (`SIN_RACHA` si y solo si 0, máximo no
 * menor que la racha); además, disponible si y solo si hay un cálculo.
 */
function isValidStreak(item) {
  return (
    hasCalculationState(item) &&
    isValidStreakResponse(asStreakResponse(item)) &&
    item.disponible === (item.fecha_ultimo_calculo !== null)
  );
}

// `NO_CALCULADA` es un valor permitido, pero nunca disponible.
function isValidTrend(item) {
  if (!hasCalculationState(item) || !oneOf(TREND_VALUE, item.valor)) return false;
  if (item.disponible !== (item.valor !== TREND_VALUE.NOT_CALCULATED)) return false;
  return item.disponible
    ? oneOf(VALUE_TYPE, item.tipo_valor)
    : item.tipo_valor === null || oneOf(VALUE_TYPE, item.tipo_valor);
}

function isValidAdherence(item) {
  if (!hasCalculationState(item)) return false;
  if (item.disponible !== (item.valor !== null)) return false;
  return item.disponible
    ? isPercent(item.valor) && oneOf(VALUE_TYPE, item.tipo_valor)
    : item.tipo_valor === null || oneOf(VALUE_TYPE, item.tipo_valor);
}

// Puede haber varias etiquetas por empate; los códigos no se repiten.
function isValidEmotion(item) {
  if (!hasCalculationState(item) || !Array.isArray(item.valor)) return false;

  const valid = item.valor.every(
    (entry) => isObject(entry) && isText(entry.codigo) && isText(entry.etiqueta),
  );
  const codes = new Set(item.valor.map((entry) => entry?.codigo));

  return (
    valid &&
    codes.size === item.valor.length &&
    item.disponible === (item.valor.length > 0)
  );
}

/*
 * Sin cierre no hay puntaje, nivel ni marca de participación. Una unidad
 * cerrada sin participación llega sin nivel: no se presenta como INICIAL.
 */
function isValidLastProgress(item) {
  if (!hasCalculationState(item) || typeof item.sin_participacion !== 'boolean') return false;
  if (!isNullableId(item.id_unidad_temporal)) return false;

  const scoreOk = item.puntaje === null || isPercent(item.puntaje);
  const levelOk = item.nivel === null || oneOf(PROGRESS_LEVEL, item.nivel);
  if (!scoreOk || !levelOk) return false;

  if (!item.disponible) {
    return item.puntaje === null && item.nivel === null && !item.sin_participacion;
  }
  return !item.sin_participacion || item.nivel === null;
}

function isValidFeedback(item) {
  if (!hasCalculationState(item) || !isNullableId(item.id_unidad_temporal)) return false;

  if (!item.disponible) return item.mensaje === null;

  return (
    isText(item.mensaje) &&
    typeof item.provisional === 'boolean' &&
    (item.version_plantilla === null || isCount(item.version_plantilla))
  );
}

export function isValidSummaryResponse(data) {
  return (
    isObject(data) &&
    isValidUnit(data.unidad_actual) &&
    isValidStreak(data[I.STREAK]) &&
    isValidTrend(data[I.TREND]) &&
    isValidAdherence(data[I.ADHERENCE]) &&
    isValidEmotion(data[I.EMOTION]) &&
    isValidLastProgress(data[I.LAST_PROGRESS]) &&
    isValidFeedback(data[I.FEEDBACK])
  );
}

// --- Presentación -----------------------------------------------------------

/*
 * La marca de la tarjeta solo aparece si el estado dice algo útil: un
 * indicador sin datos y sin registro de estado llega `DESACTUALIZADO`
 * por defecto (RF-56) y no se convierte en una alarma.
 */
function stateBadge(item) {
  const quietDefault =
    !item.disponible && item.estado_indicador === INDICATOR_STATE.OUTDATED;
  return quietDefault ? null : (INDICATOR_STATE_BADGE[item.estado_indicador] ?? null);
}

function base(id, item) {
  return {
    id,
    title: INDICATOR_TITLE[id],
    available: item.disponible,
    state: item.estado_indicador,
    stateBadge: stateBadge(item),
    lastCalculationText: formatCalculationTime(item.fecha_ultimo_calculo) || null,
    valueText: null,
    badge: null,
    valueType: null,
    chips: [],
    details: [],
    emptyText: null,
  };
}

const valueTypeOf = (type) => VALUE_TYPE_TEXT[type] ?? null;

// Reutiliza la presentación de RF-59 (insignia y mensaje) sin repetirla.
function presentStreak(item) {
  const streak = interpretStreak(asStreakResponse(item));
  const view = base(I.STREAK, item);
  if (!item.disponible) return { ...view, emptyText: streak.view.message };

  return {
    ...view,
    valueText: streak.view.currentText,
    badge: streak.view.badge,
    details: [D.streakMaximum(streak.view.maximumText), streak.view.message],
  };
}

function presentTrend(item) {
  const view = base(I.TREND, item);
  if (!item.disponible) return { ...view, valueText: D.trendNotCalculated };

  return {
    ...view,
    valueText: TREND_TITLE[item.valor],
    valueType: valueTypeOf(item.tipo_valor),
    details: item.valor === TREND_VALUE.INCREASE ? [D.trendSupport] : [],
  };
}

// Un 0 % disponible es un valor real: no se confunde con «sin datos».
function presentAdherence(item) {
  const view = base(I.ADHERENCE, item);
  if (!item.disponible) return { ...view, emptyText: SUMMARY_TEXT.unavailable };

  return {
    ...view,
    valueText: `${SHARE.format(item.valor)} %`,
    valueType: valueTypeOf(item.tipo_valor),
    details: [D.adherence],
  };
}

// Solo la etiqueta del backend; el código crudo nunca se muestra.
function presentEmotion(item) {
  const view = base(I.EMOTION, item);
  if (!item.disponible) return { ...view, emptyText: SUMMARY_TEXT.unavailable };

  return {
    ...view,
    chips: item.valor.map((entry) => entry.etiqueta),
    details: item.valor.length > 1 ? [D.emotionTie] : [],
  };
}

// El puntaje es el de la última unidad cerrada, no el de la unidad actual.
function presentLastProgress(item) {
  const view = base(I.LAST_PROGRESS, item);
  if (!item.disponible) return { ...view, emptyText: D.noClosure };

  // Sin participación no se muestra un puntaje que parezca un resultado.
  if (item.sin_participacion) {
    return {
      ...view,
      valueText: D.noParticipation,
      details: [D.lastProgressScope, D.noParticipationDetail],
    };
  }

  const score = item.puntaje === null ? D.scorePending : D.score(SHARE.format(item.puntaje));
  const details = [D.lastProgressScope, score];
  if (item.nivel === PROGRESS_LEVEL.NOT_CLASSIFIABLE) details.push(D.notClassifiable);

  return {
    ...view,
    valueText: LEVEL_TEXT[item.nivel] ?? D.levelPending,
    details,
  };
}

function presentFeedback(item) {
  const view = base(I.FEEDBACK, item);
  if (!item.disponible) return { ...view, emptyText: D.noFeedback };

  return {
    ...view,
    // El mensaje se muestra tal cual lo entrega el backend.
    valueText: item.mensaje,
    details: item.provisional ? [D.provisionalTemplate] : [],
  };
}

/*
 * Un aviso por estado problemático, con los indicadores disponibles que
 * lo tienen. Los indicadores sin datos no generan avisos generales.
 */
function staleNotices(indicators) {
  const order = [
    INDICATOR_STATE.CALCULATION_ERROR,
    INDICATOR_STATE.OUTDATED,
    INDICATOR_STATE.CALCULATING,
  ];

  return order.flatMap((state) => {
    const names = indicators
      .filter((indicator) => indicator.available && indicator.state === state)
      .map((indicator) => indicator.title);
    if (names.length === 0) return [];

    const notice = STALE_NOTICE[state];
    return [
      Object.freeze({
        id: state,
        tone: notice.tone,
        title: notice.title,
        text: notice.text(NAMES.format(names)),
      }),
    ];
  });
}

const freeze = (indicator) =>
  Object.freeze({
    ...indicator,
    chips: Object.freeze(indicator.chips),
    details: Object.freeze(indicator.details),
  });

export function interpretSummary(data) {
  if (!isValidSummaryResponse(data)) return { ok: false };

  const indicators = [
    presentStreak(data[I.STREAK]),
    presentTrend(data[I.TREND]),
    presentAdherence(data[I.ADHERENCE]),
    presentEmotion(data[I.EMOTION]),
    presentLastProgress(data[I.LAST_PROGRESS]),
  ].map(freeze);
  const feedback = freeze(presentFeedback(data[I.FEEDBACK]));
  const all = [...indicators, feedback];

  return {
    ok: true,
    view: Object.freeze({
      // Solo el nombre: sin unidad vigente no se inventa ninguna.
      unitText: data.unidad_actual
        ? SUMMARY_TEXT.currentUnit(data.unidad_actual.nombre_unidad)
        : null,
      isEmpty: all.every((indicator) => !indicator.available),
      notices: Object.freeze(staleNotices(all)),
      indicators: Object.freeze(indicators),
      feedback,
    }),
  };
}

/*
 * Errores del contrato (401 `NO_AUTENTICADO`, 403 `ROL_NO_PERMITIDO`),
 * decididos por `status` (C-ERR-9). El 403 no muestra el mensaje del
 * backend; el resto lo muestra tal cual cuando existe.
 */
export function classifySummaryError(error) {
  const offline =
    error?.codigo === API_ERROR_CLIENTE.SIN_CONEXION || error?.status == null;

  if (offline) return { status: L.CONNECTION_ERROR, message: '', canRetry: true };
  if (error.status === 401) return { status: L.UNAUTHENTICATED, message: '', canRetry: false };
  if (error.status === 403) {
    return { status: L.DENIED, message: SUMMARY_ERROR_TEXT.denied, canRetry: false };
  }

  const backendMessage =
    error.codigo === API_ERROR_CLIENTE.DESCONOCIDO ? '' : (error.mensaje ?? '');

  return {
    status: L.SERVER_ERROR,
    message: backendMessage || SUMMARY_ERROR_TEXT.failure,
    canRetry: error.reintentable === true,
  };
}

export const invalidSummaryResponse = () => ({
  status: L.INVALID_RESPONSE,
  message: SUMMARY_ERROR_TEXT.invalid,
  canRetry: true,
});

// Forma que espera `ApiErrorMessage` (sin conexión usa su texto común).
export const toSummaryErrorDisplay = (failure) => ({
  codigo:
    failure.status === L.CONNECTION_ERROR ? API_ERROR_CLIENTE.SIN_CONEXION : null,
  mensaje: failure.message,
  reintentable: failure.canRetry,
});
