import { API_ERROR_CLIENTE } from '@/shared/utils/apiError.js';

import {
  COMPLIANCE_REFERENCE,
  EMOTIONAL_CODE_PATTERN,
  EMOTIONAL_SCORE_MAX,
  EMOTIONAL_SCORE_MIN,
  JUSTIFICATION_MAX_LENGTH,
  PROGRESS_LEVELS,
  PROGRESS_RANGE_MAX,
  PROGRESS_RANGE_MIN,
  RELOAD_REQUIRED_RESULTS,
  THRESHOLD_BY_TYPE,
  THRESHOLD_EDITOR as E,
  THRESHOLD_ERROR_CODE,
  THRESHOLD_LOAD_STATUS as L,
  THRESHOLD_PARAMETERS,
  THRESHOLD_SAVE_RESULT as R,
} from '../types/thresholdSettings.js';

/*
 * Reglas puras de la configuración de parámetros de seguimiento
 * (RF-79, RF-136): forma de las respuestas, borradores de edición,
 * validación previa (espejo de M05) y clasificación de errores. Ningún
 * valor vigente sale de aquí: todos llegan del GET.
 */

// ----------------------------------------------------------------------------
// Números decimales exactos
// ----------------------------------------------------------------------------

// Solo dígitos y, opcionalmente, punto decimal: sin signo, exponente ni coma.
const DECIMAL_TEXT = /^\d+(?:\.\d+)?$/;

const isFiniteNumber = (value) => typeof value === 'number' && Number.isFinite(value);

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

// "007.2500" → "7.25": la forma decimal mínima de un texto ya validado.
function canonicalDecimal(text) {
  const [integer, fraction = ''] = text.split('.');
  let start = 0;
  while (start < integer.length - 1 && integer[start] === '0') start += 1;
  let end = fraction.length;
  while (end > 0 && fraction[end - 1] === '0') end -= 1;
  const whole = integer.slice(start);
  return end > 0 ? `${whole}.${fraction.slice(0, end)}` : whole;
}

/*
 * Convierte el texto de un campo en número sin redondeos silenciosos:
 * si el número de JavaScript no representa exactamente el decimal
 * escrito (demasiadas cifras), se rechaza en lugar de enviar otro valor.
 */
export function parseDecimalText(text) {
  const trimmed = typeof text === 'string' ? text.trim() : '';
  if (trimmed === '') return { ok: false, reason: 'REQUIRED' };
  if (!DECIMAL_TEXT.test(trimmed)) return { ok: false, reason: 'FORMAT' };

  const value = Number(trimmed);
  const written = String(value);
  if (!Number.isFinite(value) || written.includes('e') || canonicalDecimal(trimmed) !== written) {
    return { ok: false, reason: 'PRECISION' };
  }

  return { ok: true, value };
}

// Texto editable de un número recibido del backend.
export const numberToText = (value) => String(value);

// Un número como dígitos enteros y escala decimal: 0.25 → { digits: 25n, scale: 2 }.
function toScaled(value) {
  const [mantissa, exponent = '0'] = String(value).split('e');
  const negative = mantissa.startsWith('-');
  const [integer, fraction = ''] = (negative ? mantissa.slice(1) : mantissa).split('.');
  const digits = BigInt(integer + fraction);
  return { digits: negative ? -digits : digits, scale: fraction.length - Number(exponent) };
}

// Lleva los dígitos a una escala mayor o igual (la máxima de la suma).
const rescale = ({ digits, scale }, target) => digits * 10n ** BigInt(target - scale);

function scaledToText(digits, scale) {
  const negative = digits < 0n;
  let text = (negative ? -digits : digits).toString();
  if (scale > 0) {
    text = text.padStart(scale + 1, '0');
    text = canonicalDecimal(`${text.slice(0, -scale)}.${text.slice(-scale)}`);
  } else if (scale < 0) {
    text += '0'.repeat(-scale);
  }
  return negative && text !== '0' ? `-${text}` : text;
}

/*
 * Suma decimal exacta de los pesos y su diferencia con 1, con los
 * mismos dígitos que se envían en el JSON (como M05): 0.1 + 0.2 suma
 * exactamente 0.3, sin el error binario de JavaScript.
 */
export function weightsBalance(values) {
  const parts = values.map(toScaled);
  const scale = Math.max(0, ...parts.map((part) => part.scale));
  const sum = parts.reduce((total, part) => total + rescale(part, scale), 0n);
  const one = 10n ** BigInt(scale);
  return {
    sum: scaledToText(sum, scale),
    exact: sum === one,
    // Positivo: falta para llegar a 1; negativo: sobra.
    missing: scaledToText(one - sum, scale),
    over: sum > one,
  };
}

// ----------------------------------------------------------------------------
// Forma de los valores (estructura, no rangos)
// ----------------------------------------------------------------------------

function hasExactKeys(value, keys) {
  const own = Object.keys(value);
  return own.length === keys.length && keys.every((key) => Object.hasOwn(value, key));
}

const SHAPES = Object.freeze({
  [E.NUMBER]: (value) => isFiniteNumber(value),
  [E.WEIGHTS]: (value, parameter) =>
    isPlainObject(value) &&
    hasExactKeys(value, parameter.keys) &&
    parameter.keys.every((key) => isFiniteNumber(value[key])),
  [E.PROGRESS_RANGES]: (value) =>
    Array.isArray(value) &&
    value.length === PROGRESS_LEVELS.length &&
    value.every(
      (range, index) =>
        isPlainObject(range) &&
        range.nivel === PROGRESS_LEVELS[index] &&
        isFiniteNumber(range.min) &&
        isFiniteNumber(range.max),
    ),
  [E.EMOTIONAL_SCORES]: (value) =>
    isPlainObject(value) &&
    Object.keys(value).length > 0 &&
    Object.entries(value).every(([code, score]) => EMOTIONAL_CODE_PATTERN.test(code) && isFiniteNumber(score)),
  [E.COMPLIANCE_REFERENCE]: (value) => COMPLIANCE_REFERENCE.includes(value),
});

export const hasThresholdShape = (parameter, value) => SHAPES[parameter.editor](value, parameter);

function deepFreeze(value) {
  if (value !== null && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

// Copia independiente e inmutable del valor recibido.
export const freezeCopy = (value) => deepFreeze(JSON.parse(JSON.stringify(value)));

// Igualdad JSON en profundidad; en objetos no importa el orden de las claves.
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (isPlainObject(value)) {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonical(value[key])]));
  }
  return value;
}

export const sameThresholdValue = (a, b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));

// ----------------------------------------------------------------------------
// Respuestas del backend
// ----------------------------------------------------------------------------

const ISO_WITH_ZONE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2})$/;

const isTimestamp = (value) =>
  typeof value === 'string' && ISO_WITH_ZONE.test(value) && !Number.isNaN(Date.parse(value));

const isUnit = (value) => typeof value === 'string' && value.trim() !== '';

/*
 * GET /admin/configuracion/umbrales. Se acepta completa o se rechaza
 * completa: los 13 tipos del catálogo, cada uno una sola vez, con valor
 * de la forma esperada, unidad y fecha con zona horaria.
 */
export function interpretThresholds(data) {
  if (!isPlainObject(data) || !Array.isArray(data.items)) return { ok: false };
  if (data.items.length !== THRESHOLD_PARAMETERS.length) return { ok: false };

  const byType = new Map();

  for (const item of data.items) {
    if (!isPlainObject(item)) return { ok: false };
    const parameter = THRESHOLD_BY_TYPE[item.tipo_umbral];
    if (!parameter || byType.has(parameter.type)) return { ok: false };
    if (!hasThresholdShape(parameter, item.valor)) return { ok: false };
    if (!isUnit(item.unidad_medida) || !isTimestamp(item.fecha_actualizacion)) return { ok: false };

    byType.set(parameter.type, Object.freeze({
      type: parameter.type,
      value: freezeCopy(item.valor),
      unit: item.unidad_medida,
      updatedAt: item.fecha_actualizacion,
    }));
  }

  return {
    ok: true,
    items: Object.freeze(THRESHOLD_PARAMETERS.map(({ type }) => byType.get(type))),
  };
}

// Respuesta 200 del PATCH; cualquier otra forma no confirma nada.
export function interpretUpdate(data, type) {
  const parameter = THRESHOLD_BY_TYPE[type];
  if (
    !parameter ||
    !isPlainObject(data) ||
    data.tipo_umbral !== type ||
    typeof data.cambio_aplicado !== 'boolean' ||
    !isUnit(data.unidad_medida) ||
    !hasThresholdShape(parameter, data.valor_vigente) ||
    !hasThresholdShape(parameter, data.valor_anterior)
  ) {
    return { ok: false };
  }

  return {
    ok: true,
    applied: data.cambio_aplicado,
    current: freezeCopy(data.valor_vigente),
    previous: freezeCopy(data.valor_anterior),
    unit: data.unidad_medida,
  };
}

// ----------------------------------------------------------------------------
// Borradores de edición (texto) y validación
// ----------------------------------------------------------------------------

const PROGRESS_CUTS = Object.freeze(['cut0', 'cut1', 'cut2']);
export const PROGRESS_CUT_FIELDS = PROGRESS_CUTS;

const mapEntries = (object, transform) =>
  Object.fromEntries(Object.entries(object).map(([key, value]) => [key, transform(value, key)]));

// Borrador editable a partir del valor vigente. Sin efectos sobre el original.
export function toDraft(parameter, value) {
  switch (parameter.editor) {
    case E.NUMBER:
      return numberToText(value);
    case E.WEIGHTS:
    case E.EMOTIONAL_SCORES:
      return mapEntries(value, numberToText);
    case E.PROGRESS_RANGES:
      // Tres puntos de corte internos: el primer mínimo es 0 y el último máximo 100.
      return Object.fromEntries(PROGRESS_CUTS.map((field, index) => [field, numberToText(value[index].max)]));
    case E.COMPLIANCE_REFERENCE:
      return value;
    default:
      return value;
  }
}

export const sameDraft = (a, b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));

export function updateDraft(parameter, draft, field, text) {
  if (parameter.editor === E.NUMBER || parameter.editor === E.COMPLIANCE_REFERENCE) return text;
  if (!Object.hasOwn(draft, field)) return draft;
  return { ...draft, [field]: text };
}

export const THRESHOLD_FIELD_ERROR = Object.freeze({
  REQUIRED: 'Escribe un valor.',
  FORMAT: 'Escribe un número sin signos, con punto decimal si lo necesitas (por ejemplo, 0.25).',
  INTEGER_FORMAT: 'Escribe un número entero.',
  PRECISION: 'El número tiene más cifras de las que se pueden guardar con exactitud.',
  INTEGER: 'Debe ser un número entero.',
  POSITIVE: 'Debe ser mayor que 0.',
  CUT_RANGE: 'Debe ser mayor que 0 y menor que 100.',
  REFERENCE: 'Selecciona Óptimo o Mínimo.',
  JUSTIFICATION: `La justificación admite hasta ${JUSTIFICATION_MAX_LENGTH} caracteres.`,
});

export const rangeError = (min, max) => `Debe estar entre ${min} y ${max}.`;
export const cutOrderError = (previous) => `Debe ser mayor que el límite anterior (${previous}).`;
export const WEIGHTS_SUM_ERROR = 'Los pesos deben sumar exactamente 1.';

function parseField(text, { integer = false } = {}) {
  const parsed = parseDecimalText(text);
  if (parsed.ok) return parsed;
  if (parsed.reason === 'FORMAT') {
    return { ok: false, error: integer ? THRESHOLD_FIELD_ERROR.INTEGER_FORMAT : THRESHOLD_FIELD_ERROR.FORMAT };
  }
  return { ok: false, error: THRESHOLD_FIELD_ERROR[parsed.reason] };
}

function validateNumber(parameter, draft) {
  const parsed = parseField(draft, parameter);
  if (!parsed.ok) return { errors: { value: parsed.error } };
  if (parameter.integer && !Number.isInteger(parsed.value)) return { errors: { value: THRESHOLD_FIELD_ERROR.INTEGER } };
  if (parsed.value < parameter.min || parsed.value > parameter.max) {
    return { errors: { value: rangeError(parameter.min, parameter.max) } };
  }
  return { value: parsed.value };
}

// Mismo orden de claves que el objeto vigente: se respeta su estructura.
function validateWeights(parameter, draft, original) {
  const errors = {};
  const value = {};

  for (const key of Object.keys(original)) {
    const parsed = parseField(draft[key]);
    if (!parsed.ok) errors[key] = parsed.error;
    else if (parsed.value <= 0) errors[key] = THRESHOLD_FIELD_ERROR.POSITIVE;
    else value[key] = parsed.value;
  }

  if (Object.keys(errors).length > 0) return { errors };
  if (!weightsBalance(Object.values(value)).exact) return { errors: { form: WEIGHTS_SUM_ERROR } };
  return { value };
}

function validateRanges(draft) {
  const errors = {};
  const cuts = [];
  let previous = PROGRESS_RANGE_MIN;

  for (const field of PROGRESS_CUTS) {
    const parsed = parseField(draft[field]);
    if (!parsed.ok) {
      errors[field] = parsed.error;
      previous = null;
      continue;
    }
    if (parsed.value <= PROGRESS_RANGE_MIN || parsed.value >= PROGRESS_RANGE_MAX) {
      errors[field] = THRESHOLD_FIELD_ERROR.CUT_RANGE;
    } else if (previous !== null && parsed.value <= previous) {
      errors[field] = cutOrderError(previous);
    }
    cuts.push(parsed.value);
    previous = parsed.value;
  }

  if (Object.keys(errors).length > 0) return { errors };

  const bounds = [PROGRESS_RANGE_MIN, ...cuts, PROGRESS_RANGE_MAX];
  return {
    value: PROGRESS_LEVELS.map((nivel, index) => ({ nivel, min: bounds[index], max: bounds[index + 1] })),
  };
}

// Conserva las claves recibidas: no se agregan ni quitan estados.
function validateEmotionalScores(draft, original) {
  const errors = {};
  const value = {};

  for (const code of Object.keys(original)) {
    const parsed = parseField(draft[code]);
    if (!parsed.ok) errors[code] = parsed.error;
    else if (parsed.value < EMOTIONAL_SCORE_MIN || parsed.value > EMOTIONAL_SCORE_MAX) {
      errors[code] = rangeError(EMOTIONAL_SCORE_MIN, EMOTIONAL_SCORE_MAX);
    } else value[code] = parsed.value;
  }

  return Object.keys(errors).length > 0 ? { errors } : { value };
}

function validateReference(draft) {
  return COMPLIANCE_REFERENCE.includes(draft)
    ? { value: draft }
    : { errors: { value: THRESHOLD_FIELD_ERROR.REFERENCE } };
}

const VALIDATORS = Object.freeze({
  [E.NUMBER]: (parameter, draft) => validateNumber(parameter, draft),
  [E.WEIGHTS]: (parameter, draft, original) => validateWeights(parameter, draft, original),
  [E.PROGRESS_RANGES]: (parameter, draft) => validateRanges(draft),
  [E.EMOTIONAL_SCORES]: (parameter, draft, original) => validateEmotionalScores(draft, original),
  [E.COMPLIANCE_REFERENCE]: (parameter, draft) => validateReference(draft),
});

/*
 * Valida el borrador con las reglas de M05 y construye `valor_nuevo`
 * con los números exactos escritos: no normaliza pesos ni redondea.
 */
export function validateDraft(parameter, draft, original) {
  const { value, errors } = VALIDATORS[parameter.editor](parameter, draft, original);
  return errors ? { ok: false, errors } : { ok: true, value };
}

export function validateJustification(text) {
  const trimmed = typeof text === 'string' ? text.trim() : '';
  return trimmed.length > JUSTIFICATION_MAX_LENGTH
    ? { ok: false, error: THRESHOLD_FIELD_ERROR.JUSTIFICATION }
    : { ok: true, value: trimmed };
}

/*
 * Cuerpo del PATCH. `valor_anterior_esperado` es SIEMPRE la copia
 * original recibida en el GET, nunca el borrador.
 */
export function buildUpdateBody(newValue, expectedValue, justification) {
  return {
    valor_nuevo: newValue,
    valor_anterior_esperado: expectedValue,
    ...(justification ? { justificacion_cambio: justification } : {}),
  };
}

// ----------------------------------------------------------------------------
// Estado de cada parámetro en pantalla
// ----------------------------------------------------------------------------

export function createEntry(fresh, feedback = null) {
  const parameter = THRESHOLD_BY_TYPE[fresh.type];
  return Object.freeze({
    type: fresh.type,
    original: fresh.value,
    unit: fresh.unit,
    updatedAt: fresh.updatedAt,
    draft: toDraft(parameter, fresh.value),
    justification: '',
    attempted: false,
    feedback,
  });
}

export const isDraftDirty = (entry) =>
  !sameDraft(entry.draft, toDraft(THRESHOLD_BY_TYPE[entry.type], entry.original));

export const needsReload = (entry) => Boolean(entry.feedback?.needsReload);

const RELOADED = Object.freeze({ result: R.RELOADED, message: '', needsReload: false });

/*
 * Combina una lectura nueva con lo que hay en pantalla:
 * - Parámetro bloqueado (conflicto, resultado incierto): toma el valor
 *   del servidor y descarta su borrador, como anuncia el aviso.
 * - Parámetro con cambios sin guardar: conserva el borrador Y su valor
 *   de referencia; si cambió en otra sesión, el PATCH responderá 409.
 * - Parámetro sin cambios: toma el valor del servidor y conserva un
 *   aviso de éxito previo.
 */
export function mergeThresholdEntries(previous, freshItems) {
  const before = new Map((previous ?? []).map((entry) => [entry.type, entry]));

  return Object.freeze(freshItems.map((fresh) => {
    const current = before.get(fresh.type);
    if (!current) return createEntry(fresh);
    if (needsReload(current)) return createEntry(fresh, RELOADED);
    if (isDraftDirty(current)) return current;
    return createEntry(fresh, current.feedback);
  }));
}

// ----------------------------------------------------------------------------
// Errores
// ----------------------------------------------------------------------------

const message = (error) => (typeof error?.mensaje === 'string' ? error.mensaje : '');

// Error del GET → estado de la pantalla. El mensaje del backend se conserva.
export function classifyLoadError(error) {
  const status = error?.codigo === API_ERROR_CLIENTE.SIN_CONEXION || error?.status == null ? null : error.status;

  if (status === null) return { status: L.CONNECTION_ERROR, message: '', canRetry: true };
  if (status === 401) return { status: L.UNAUTHENTICATED, message: message(error), canRetry: false };
  if (status === 403) return { status: L.DENIED, message: message(error), canRetry: false };
  if (status === 503) return { status: L.UNAVAILABLE, message: message(error), canRetry: true };
  return { status: L.SERVER_ERROR, message: message(error), canRetry: status >= 500 };
}

export const invalidLoadResponse = () => ({ status: L.INVALID_RESPONSE, message: '', canRetry: true });

function saveResult(error) {
  if (error?.codigo === API_ERROR_CLIENTE.SIN_CONEXION || error?.status == null) return R.CONNECTION_ERROR;

  const { status, codigo } = error;
  if (status === 400) return codigo === THRESHOLD_ERROR_CODE.INVALID_VALUE ? R.INVALID_VALUE : R.REJECTED;
  if (status === 401) return R.UNAUTHENTICATED;
  if (status === 403) return R.DENIED;
  if (status === 404) return R.NOT_FOUND;
  if (status === 409) return R.CONFLICT;
  if (status >= 500) return R.SERVER_ERROR;
  return R.REJECTED;
}

// Error del PATCH → aviso del parámetro. Nunca supone que se aplicó o se rechazó.
export function classifySaveError(error) {
  const result = saveResult(error);
  return Object.freeze({
    result,
    message: result === R.CONNECTION_ERROR ? '' : message(error),
    needsReload: RELOAD_REQUIRED_RESULTS.includes(result),
  });
}

export const invalidSaveResponse = () =>
  Object.freeze({ result: R.INVALID_RESPONSE, message: '', needsReload: true });
