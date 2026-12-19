import { API_ERROR_CLIENTE } from '@/shared/utils/apiError.js';

import { INDICATOR_STATE } from '../types/consumptionFrequency.js';
import {
  STREAK_BREAK_CAUSE,
  STREAK_ERROR_TEXT,
  STREAK_INDICATOR_NOTICE,
  STREAK_LOAD_STATUS as L,
  STREAK_STATE,
  STREAK_TEXT,
  STREAK_VIEW_KIND as K,
} from '../types/streak.js';
import {
  formatCalculationTime,
  formatDayLong,
  parseIsoDay,
} from '../utils/consumptionFrequencyFormat.js';

/*
 * RF-59 v2.3: interpreta `GET /seguimiento/me/racha` para la tarjeta. La
 * racha, el máximo y las rupturas los calcula y persiste M05: aquí no se
 * clasifica ningún día ni se usa el reloj del navegador. Una respuesta
 * que no cumple el contrato se rechaza completa.
 */

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const isCount = (value) => Number.isInteger(value) && value >= 0;
const oneOf = (catalog, value) => Object.values(catalog).includes(value);
const isNullableDay = (value) => value === null || parseIsoDay(value) !== null;

/*
 * Además de los tipos, se exigen las invariantes que el backend garantiza
 * y sin las cuales la tarjeta se contradiría: `SIN_RACHA` si y solo si la
 * racha es 0, y un máximo nunca menor que la racha activa.
 */
export function isValidStreakResponse(data) {
  if (!isObject(data)) return false;

  const {
    racha_activa: current,
    estado_racha: state,
    maximo_historico_racha: maximum,
  } = data;

  return (
    isCount(current) &&
    isCount(maximum) &&
    maximum >= current &&
    oneOf(STREAK_STATE, state) &&
    (state === STREAK_STATE.NONE) === (current === 0) &&
    isNullableDay(data.fecha_ultimo_consumo) &&
    isNullableDay(data.fecha_ultima_ruptura) &&
    (data.causa_ultima_ruptura === null ||
      oneOf(STREAK_BREAK_CAUSE, data.causa_ultima_ruptura)) &&
    oneOf(INDICATOR_STATE, data.estado_indicador) &&
    (data.fecha_ultimo_calculo === null ||
      typeof data.fecha_ultimo_calculo === 'string')
  );
}

/*
 * «Sin cálculo previo» es la lectura por defecto del backend: sin fecha de
 * cálculo, racha y máximo en 0 y sin ruptura. No se presenta como un
 * reinicio ni como una recaída.
 */
function viewKind(data, hasCalculation) {
  if (data.estado_racha === STREAK_STATE.ACTIVE) return K.ACTIVE;
  if (data.estado_racha === STREAK_STATE.PAUSED) return K.PAUSED;

  const neverCalculated =
    !hasCalculation &&
    data.maximo_historico_racha === 0 &&
    data.causa_ultima_ruptura === null;
  if (neverCalculated) return K.NOT_CALCULATED;

  if (data.causa_ultima_ruptura === STREAK_BREAK_CAUSE.CONSUMPTION) return K.RESET_BY_CONSUMPTION;
  if (data.causa_ultima_ruptura === STREAK_BREAK_CAUSE.PROLONGED_ABSENCE) return K.RESET_BY_ABSENCE;
  return K.NOT_STARTED;
}

// Último reinicio, solo si el backend entregó la fecha; la causa, si existe.
function lastResetText(data) {
  const date = parseIsoDay(data.fecha_ultima_ruptura);
  if (!date) return null;

  const cause = STREAK_TEXT.breakCause[data.causa_ultima_ruptura];
  return cause ? `${formatDayLong(date)}, ${cause}` : formatDayLong(date);
}

function indicatorNotices(indicatorState, hasCalculation, kind) {
  // Sin cálculo previo el mensaje de la tarjeta ya lo explica; solo se
  // avisa si hay un cálculo en curso o si el último falló.
  const redundant =
    kind === K.NOT_CALCULATED && indicatorState === INDICATOR_STATE.OUTDATED;
  if (redundant) return [];

  const variants = STREAK_INDICATOR_NOTICE[indicatorState];
  const notice = hasCalculation ? variants.withCalculation : variants.withoutCalculation;

  return notice ? [Object.freeze({ id: indicatorState, ...notice })] : [];
}

export function interpretStreak(data) {
  if (!isValidStreakResponse(data)) return { ok: false };

  const lastCalculationText = formatCalculationTime(data.fecha_ultimo_calculo) || null;
  const hasCalculation = lastCalculationText !== null;
  const kind = viewKind(data, hasCalculation);
  const texts = STREAK_TEXT.kind[kind];
  const isReset = kind === K.RESET_BY_CONSUMPTION || kind === K.RESET_BY_ABSENCE;

  return {
    ok: true,
    view: Object.freeze({
      kind,
      state: data.estado_racha,
      badge: texts.badge,
      message: texts.message(data.racha_activa),
      // Sin cálculo previo no se muestran cifras: serían ceros sin sentido.
      showValues: kind !== K.NOT_CALCULATED,
      currentText: STREAK_TEXT.days(data.racha_activa),
      maximumText: STREAK_TEXT.days(data.maximo_historico_racha),
      lastResetText: isReset ? lastResetText(data) : null,
      lastCalculationText,
      notices: indicatorNotices(data.estado_indicador, hasCalculation, kind),
    }),
  };
}

/*
 * Errores del contrato (401 `NO_AUTENTICADO`, 403 `ROL_NO_PERMITIDO`),
 * decididos por `status` (C-ERR-9). El 403 no muestra el mensaje del
 * backend; el resto lo muestra tal cual cuando existe.
 */
export function classifyStreakError(error) {
  const offline =
    error?.codigo === API_ERROR_CLIENTE.SIN_CONEXION || error?.status == null;

  if (offline) return { status: L.CONNECTION_ERROR, message: '', canRetry: true };
  if (error.status === 401) return { status: L.UNAUTHENTICATED, message: '', canRetry: false };
  if (error.status === 403) {
    return { status: L.DENIED, message: STREAK_ERROR_TEXT.denied, canRetry: false };
  }

  const backendMessage =
    error.codigo === API_ERROR_CLIENTE.DESCONOCIDO ? '' : (error.mensaje ?? '');

  return {
    status: L.SERVER_ERROR,
    message: backendMessage || STREAK_ERROR_TEXT.failure,
    canRetry: error.reintentable === true,
  };
}

export const invalidStreakResponse = () => ({
  status: L.INVALID_RESPONSE,
  message: STREAK_ERROR_TEXT.invalid,
  canRetry: true,
});

// Forma que espera `ApiErrorMessage` (sin conexión usa su texto común).
export const toStreakErrorDisplay = (failure) => ({
  codigo:
    failure.status === L.CONNECTION_ERROR ? API_ERROR_CLIENTE.SIN_CONEXION : null,
  mensaje: failure.message,
  reintentable: failure.canRetry,
});
