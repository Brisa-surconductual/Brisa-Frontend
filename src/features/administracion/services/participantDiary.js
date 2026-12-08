import { API_ERROR_CLIENTE } from '@/shared/utils/apiError.js';

import {
  DIARY_FILTER_ERROR,
  DIARY_PAGE_SIZE,
  DIARY_QUERY_STATUS as S,
  EMOTION_CODE_PATTERN,
} from '../types/participantDiary.js';
import { parseAuditTimestamp } from '../utils/formatAuditTimestamp.js';

/*
 * Reglas puras de la consulta administrativa del diario (RF-48, RF-52):
 * validación de filtros antes de llamar al backend, parámetros de la
 * petición, interpretación estricta de la respuesta y clasificación de
 * errores. Nunca se registra ni se copia el texto de las entradas fuera
 * de la proyección que se muestra.
 */

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// `YYYY-MM-DD` que existe en el calendario (sin 0000 ni 2026-02-30).
export function isValidDiaryDate(value) {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    year >= 1 &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

// El backend exige mayúsculas: se aceptan minúsculas y espacios al borde.
export const normalizeEmotionCode = (value) =>
  typeof value === 'string' ? value.trim().toUpperCase() : '';

/*
 * Valida el borrador de filtros. Devuelve los filtros normalizados (las
 * cadenas vacías son «sin filtro») o los errores por campo. Con errores
 * no se consulta el backend.
 */
export function validateDiaryFilters(draft) {
  const filters = Object.freeze({
    startDate: typeof draft?.startDate === 'string' ? draft.startDate.trim() : '',
    endDate: typeof draft?.endDate === 'string' ? draft.endDate.trim() : '',
    emotionCode: normalizeEmotionCode(draft?.emotionCode),
  });
  const errors = {};

  if (filters.startDate && !isValidDiaryDate(filters.startDate)) {
    errors.startDate = DIARY_FILTER_ERROR.INVALID_DATE;
  }
  if (filters.endDate && !isValidDiaryDate(filters.endDate)) {
    errors.endDate = DIARY_FILTER_ERROR.INVALID_DATE;
  }
  if (!errors.startDate && !errors.endDate && filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
    errors.endDate = DIARY_FILTER_ERROR.INVALID_RANGE;
  }
  if (filters.emotionCode && !EMOTION_CODE_PATTERN.test(filters.emotionCode)) {
    errors.emotionCode = DIARY_FILTER_ERROR.INVALID_EMOTION_CODE;
  }

  return Object.keys(errors).length === 0
    ? Object.freeze({ ok: true, filters })
    : Object.freeze({ ok: false, errors: Object.freeze(errors) });
}

export const hasActiveFilters = (filters) =>
  Boolean(filters?.startDate || filters?.endDate || filters?.emotionCode);

export const sameFilters = (a, b) =>
  a.startDate === b.startDate && a.endDate === b.endDate && a.emotionCode === b.emotionCode;

// offset = (página - 1) × 20.
export const offsetForPage = (pageNumber) => (pageNumber - 1) * DIARY_PAGE_SIZE;

// Parámetros de la petición: solo los filtros aplicados, con su nombre del contrato.
export function buildDiaryParams(filters, pageNumber) {
  const params = { offset: offsetForPage(pageNumber), limit: DIARY_PAGE_SIZE };

  if (filters.startDate) params.fecha_inicio = filters.startDate;
  if (filters.endDate) params.fecha_fin = filters.endDate;
  if (filters.emotionCode) params.codigo_estado = filters.emotionCode;

  return params;
}

const isNonNegativeInteger = (value) => Number.isInteger(value) && value >= 0;
const isNonEmptyString = (value) => typeof value === 'string' && value.trim() !== '';

// Proyección de una entrada: solo los campos del contrato; null si no lo cumple.
function interpretEntry(item) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null;

  const {
    id_entrada: id,
    estado_emocional: emotionLabel,
    codigo_estado: emotionCode,
    nivel_deseo_consumo: cravingLevel,
    deseo_no_seguro: cravingUnsure,
    fecha_hora_registro: recordedAt,
    contenido_texto: text,
    conteo_palabras: wordCount,
  } = item;

  const cravingValid =
    typeof cravingUnsure === 'boolean' &&
    (cravingUnsure
      ? cravingLevel === null
      : Number.isInteger(cravingLevel) && cravingLevel >= 1 && cravingLevel <= 5);

  if (
    !isNonEmptyString(id) ||
    !isNonEmptyString(emotionLabel) ||
    typeof emotionCode !== 'string' ||
    !EMOTION_CODE_PATTERN.test(emotionCode) ||
    !cravingValid ||
    parseAuditTimestamp(recordedAt) === null ||
    typeof text !== 'string' ||
    !isNonNegativeInteger(wordCount)
  ) {
    return null;
  }

  return Object.freeze({
    id,
    emotionLabel,
    emotionCode,
    cravingLevel,
    cravingUnsure,
    recordedAt,
    text,
    wordCount,
  });
}

const failure = (status) => Object.freeze({ ok: false, status });

/*
 * Interpreta la respuesta completa o la rechaza entera: nunca se muestra
 * contenido parcial. Debe corresponder al código, offset y limit pedidos,
 * con un total coherente y entradas en orden descendente.
 */
export function interpretParticipantDiary(data, { code, offset, limit }) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return failure(S.INVALID_RESPONSE);

  const { codigo_participante: responseCode, items, total } = data;

  if (responseCode !== code || data.offset !== offset || data.limit !== limit) {
    return failure(S.INVALID_RESPONSE);
  }
  if (!Array.isArray(items) || !isNonNegativeInteger(total) || items.length > limit) {
    return failure(S.INVALID_RESPONSE);
  }
  // Una página más allá del final llega vacía con el total real.
  if (items.length > 0 ? offset + items.length > total : offset < total) {
    return failure(S.INVALID_RESPONSE);
  }

  const entries = items.map(interpretEntry);

  if (entries.some((entry) => entry === null)) return failure(S.INVALID_RESPONSE);

  const ids = new Set(entries.map(({ id }) => id));
  const ordered = entries.every(
    (entry, index) =>
      index === 0 || parseAuditTimestamp(entries[index - 1].recordedAt) >= parseAuditTimestamp(entry.recordedAt),
  );

  if (ids.size !== entries.length || !ordered) return failure(S.INVALID_RESPONSE);

  return Object.freeze({
    ok: true,
    page: Object.freeze({ code, entries: Object.freeze(entries), total, offset, limit }),
  });
}

/*
 * Situación de un error ya normalizado por `toApiError`. Se decide por
 * estado HTTP y `codigo`; `message` es el `mensaje` del backend tal cual.
 * Reintentar solo sin respuesta o ante 5xx, y siempre por acción del
 * usuario.
 */
export function classifyDiaryError(error) {
  const message = typeof error?.mensaje === 'string' ? error.mensaje : '';
  const result = (status, canRetry = false) => Object.freeze({ status, message, canRetry });
  const status = error?.status;
  const code = error?.codigo;

  if (code === API_ERROR_CLIENTE.SIN_CONEXION) return result(S.CONNECTION_ERROR, true);
  if (status === 400) return result(S.INVALID_REQUEST);
  if (status === 401) return result(S.UNAUTHENTICATED);
  if (status === 403) return result(S.DENIED);
  if (status === 404 && code === 'PARTICIPANTE_NO_DISPONIBLE') return result(S.NOT_AVAILABLE);
  if (status === 500 && code === 'ERROR_REGISTRO_AUDITORIA') return result(S.AUDIT_FAILURE, true);
  if (status === 503 && code === 'DIARIO_CONSULTA_NO_DISPONIBLE') return result(S.UNAVAILABLE, true);

  return result(S.SERVER_ERROR, typeof status === 'number' && status >= 500);
}

// Fallo de validación de la respuesta: sin mensaje del backend.
export const responseFailure = (status) => Object.freeze({ status, message: '', canRetry: true });

// Datos de la barra de paginación para una página ya interpretada.
export function diaryPagination({ total, offset, limit, entries }) {
  const pageCount = Math.max(1, Math.ceil(total / limit));
  const pageNumber = Math.floor(offset / limit) + 1;

  return Object.freeze({
    total,
    pageNumber,
    pageCount,
    range: Object.freeze({
      from: entries.length === 0 ? 0 : offset + 1,
      to: offset + entries.length,
    }),
    canGoBack: pageNumber > 1,
    canGoForward: pageNumber < pageCount,
  });
}
