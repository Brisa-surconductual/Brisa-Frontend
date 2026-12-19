import { API_ERROR_CLIENTE } from '@/shared/utils/apiError.js';

import {
  ACHIEVEMENTS_ERROR_TEXT,
  ACHIEVEMENTS_LOAD_STATUS as L,
  ACHIEVEMENTS_TEXT,
} from '../types/achievements.js';
import { parseIsoDay } from '../utils/consumptionFrequencyFormat.js';

/*
 * RF-72: interpreta `GET /seguimiento/me/logros`. La evaluación de los
 * logros es de M05: aquí no se revisa ninguna condición. Una respuesta que
 * no cumple el contrato se rechaza completa, sin logros parciales.
 */

// Día civil de Colombia ya resuelto por el backend: se formatea en UTC
// para que la zona del dispositivo no lo mueva de día.
const ACHIEVED_DAY = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const isCount = (value) => Number.isInteger(value) && value >= 0;
const isText = (value) => typeof value === 'string' && value.trim() !== '';

/*
 * Un logro alcanzado trae su fecha y su condición (ambas NOT NULL en
 * `hitos_logro`); uno pendiente las trae en null. Otra combinación
 * contradice el contrato.
 */
function isValidAchievement(item) {
  if (!isObject(item)) return false;

  const { alcanzado, fecha_cumplimiento: date, condicion } = item;
  const coherent = alcanzado
    ? parseIsoDay(date) !== null && isText(condicion)
    : date === null && condicion === null;

  return (
    isText(item.codigo) &&
    isText(item.nombre) &&
    isText(item.descripcion) &&
    typeof alcanzado === 'boolean' &&
    coherent
  );
}

// Los totales son los oficiales, pero deben coincidir con la lista recibida.
export function isValidAchievementsResponse(data) {
  if (!isObject(data) || !Array.isArray(data.logros)) return false;

  const { logros, total_catalogo: total, total_alcanzados: achieved } = data;
  if (!isCount(total) || !isCount(achieved)) return false;
  if (!logros.every(isValidAchievement)) return false;

  const codes = new Set(logros.map((item) => item.codigo));

  return (
    total === logros.length &&
    achieved === logros.filter((item) => item.alcanzado).length &&
    codes.size === logros.length
  );
}

// Solo lo que se muestra: la condición técnica nunca sale de aquí.
function toItem(item) {
  const date = item.alcanzado ? parseIsoDay(item.fecha_cumplimiento) : null;

  return Object.freeze({
    code: item.codigo,
    name: item.nombre,
    description: item.descripcion,
    achieved: item.alcanzado,
    statusText: item.alcanzado
      ? ACHIEVEMENTS_TEXT.achievedOn(ACHIEVED_DAY.format(date))
      : ACHIEVEMENTS_TEXT.pending,
  });
}

export function interpretAchievements(data) {
  if (!isValidAchievementsResponse(data)) return { ok: false };

  const items = data.logros.map(toItem);

  return {
    ok: true,
    view: Object.freeze({
      achievedCount: data.total_alcanzados,
      // Cero logros alcanzados no es un catálogo vacío.
      isEmpty: data.total_catalogo === 0,
      summaryText: ACHIEVEMENTS_TEXT.summary(data.total_alcanzados, data.total_catalogo),
      achieved: Object.freeze(items.filter((item) => item.achieved)),
      pending: Object.freeze(items.filter((item) => !item.achieved)),
    }),
  };
}

/*
 * Errores del contrato (401 `NO_AUTENTICADO`, 403 `ROL_NO_PERMITIDO`),
 * decididos por `status` (C-ERR-9). El 403 no muestra el mensaje del
 * backend; el resto lo muestra tal cual cuando existe.
 */
export function classifyAchievementsError(error) {
  const offline =
    error?.codigo === API_ERROR_CLIENTE.SIN_CONEXION || error?.status == null;

  if (offline) return { status: L.CONNECTION_ERROR, message: '', canRetry: true };
  if (error.status === 401) return { status: L.UNAUTHENTICATED, message: '', canRetry: false };
  if (error.status === 403) {
    return { status: L.DENIED, message: ACHIEVEMENTS_ERROR_TEXT.denied, canRetry: false };
  }

  const backendMessage =
    error.codigo === API_ERROR_CLIENTE.DESCONOCIDO ? '' : (error.mensaje ?? '');

  return {
    status: L.SERVER_ERROR,
    message: backendMessage || ACHIEVEMENTS_ERROR_TEXT.failure,
    canRetry: error.reintentable === true,
  };
}

export const invalidAchievementsResponse = () => ({
  status: L.INVALID_RESPONSE,
  message: ACHIEVEMENTS_ERROR_TEXT.invalid,
  canRetry: true,
});

// Forma que espera `ApiErrorMessage` (sin conexión usa su texto común).
export const toAchievementsErrorDisplay = (failure) => ({
  codigo:
    failure.status === L.CONNECTION_ERROR ? API_ERROR_CLIENTE.SIN_CONEXION : null,
  mensaje: failure.message,
  reintentable: failure.canRetry,
});
