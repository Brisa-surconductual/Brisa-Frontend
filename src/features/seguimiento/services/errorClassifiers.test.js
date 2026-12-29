import { describe, expect, it } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import { classifyAchievementsError, toAchievementsErrorDisplay } from './achievements.js';
import { classifyFrequencyError, toErrorDisplay } from './consumptionFrequency.js';
import { classifyHistoryError, toHistoryErrorDisplay } from './indicatorHistory.js';
import { classifySummaryError, toSummaryErrorDisplay } from './progressSummary.js';
import { classifyStreakError, toStreakErrorDisplay } from './streak.js';

/*
 * Fija lo que ve el estudiante ante cada error en las cinco consultas de
 * seguimiento. Los valores esperados van escritos a mano, sin importar las
 * constantes: así se detecta si una pantalla recibe el texto de otra.
 */

const DENIED = 'No tienes acceso a esta consulta con tu sesión actual.';
const BACKEND = 'Mensaje del backend.';
const UNIT_CODE = 'UNIDAD_TEMPORAL_NO_ENCONTRADA';

// Error con la forma real del backend; un campo sin valor no viaja.
const http = (status, codigo, mensaje) =>
  toApiError({
    response: {
      status,
      data: {
        status,
        ...(codigo !== undefined && { codigo }),
        ...(mensaje !== undefined && { mensaje }),
      },
    },
  });

// [caso, error, estado, mensaje, reintento]
const commonCases = (failureText) => [
  ['sin conexión', toApiError(new Error('Network Error')), 'CONNECTION_ERROR', '', true],
  ['error sin status', new TypeError('x is not a function'), 'CONNECTION_ERROR', '', true],
  ['sin error', undefined, 'CONNECTION_ERROR', '', true],
  ['401', http(401, 'NO_AUTENTICADO', BACKEND), 'UNAUTHENTICATED', '', false],
  ['401 con código de unidad', http(401, UNIT_CODE, BACKEND), 'UNAUTHENTICATED', '', false],
  ['403', http(403, 'ROL_NO_PERMITIDO', BACKEND), 'DENIED', DENIED, false],
  ['403 con código de unidad', http(403, UNIT_CODE, BACKEND), 'DENIED', DENIED, false],
  ['404 con otro código', http(404, 'NO_ENCONTRADO', BACKEND), 'SERVER_ERROR', BACKEND, false],
  ['404 sin código', http(404, undefined, BACKEND), 'SERVER_ERROR', failureText, false],
  ['409 sin mensaje', http(409, 'CONFLICTO'), 'SERVER_ERROR', failureText, false],
  ['500', http(500, 'ERROR_INTERNO', BACKEND), 'SERVER_ERROR', BACKEND, true],
  ['500 sin código', http(500, undefined, 'Internal server error'), 'SERVER_ERROR', failureText, true],
  ['500 sin mensaje', http(500, 'ERROR_INTERNO'), 'SERVER_ERROR', failureText, true],
  ['503 sin cuerpo', toApiError({ response: { status: 503 } }), 'SERVER_ERROR', failureText, true],
];

const badRequestIsGeneric = (failureText) => [
  ['400', http(400, 'PARAMETRO_INVALIDO', BACKEND), 'SERVER_ERROR', BACKEND, false],
  ['400 con código de unidad', http(400, UNIT_CODE, BACKEND), 'SERVER_ERROR', BACKEND, false],
  ['400 sin código', http(400, undefined, BACKEND), 'SERVER_ERROR', failureText, false],
];

const unitNotFoundIsGeneric = [
  ['404 de unidad', http(404, UNIT_CODE, BACKEND), 'SERVER_ERROR', BACKEND, false],
];

const HISTORY_BAD_REQUEST = 'No pudimos consultar el histórico con esos filtros.';
const historyBadRequest = [
  ['400', http(400, 'INDICADOR_NO_VALIDO', BACKEND), 'BAD_REQUEST', BACKEND, false],
  ['400 con código de unidad', http(400, UNIT_CODE, BACKEND), 'BAD_REQUEST', BACKEND, false],
  ['400 sin código', http(400, undefined, BACKEND), 'BAD_REQUEST', HISTORY_BAD_REQUEST, false],
  ['400 sin mensaje', http(400, 'PARAMETRO_INVALIDO'), 'BAD_REQUEST', HISTORY_BAD_REQUEST, false],
];

const UNIT_NOT_FOUND =
  'No encontramos esa unidad en tu cronograma. Puedes volver a tu unidad actual.';
const frequencyUnitNotFound = [
  ['404 de unidad', http(404, UNIT_CODE, BACKEND), 'UNIT_NOT_FOUND', UNIT_NOT_FOUND, false],
  ['404 de unidad sin mensaje', http(404, UNIT_CODE), 'UNIT_NOT_FOUND', UNIT_NOT_FOUND, false],
  ['500 con código de unidad', http(500, UNIT_CODE, BACKEND), 'SERVER_ERROR', BACKEND, true],
];

const SCREENS = [
  {
    name: 'logros',
    classify: classifyAchievementsError,
    toDisplay: toAchievementsErrorDisplay,
    cases: [
      ...commonCases('No pudimos cargar tus logros.'),
      ...badRequestIsGeneric('No pudimos cargar tus logros.'),
      ...unitNotFoundIsGeneric,
    ],
  },
  {
    name: 'racha',
    classify: classifyStreakError,
    toDisplay: toStreakErrorDisplay,
    cases: [
      ...commonCases('No pudimos cargar tu racha.'),
      ...badRequestIsGeneric('No pudimos cargar tu racha.'),
      ...unitNotFoundIsGeneric,
    ],
  },
  {
    name: 'resumen',
    classify: classifySummaryError,
    toDisplay: toSummaryErrorDisplay,
    cases: [
      ...commonCases('No pudimos cargar tu progreso.'),
      ...badRequestIsGeneric('No pudimos cargar tu progreso.'),
      ...unitNotFoundIsGeneric,
    ],
  },
  {
    name: 'histórico',
    classify: classifyHistoryError,
    toDisplay: toHistoryErrorDisplay,
    cases: [
      ...commonCases('No pudimos cargar tu histórico.'),
      ...historyBadRequest,
      ...unitNotFoundIsGeneric,
    ],
  },
  {
    name: 'frecuencia',
    classify: classifyFrequencyError,
    toDisplay: toErrorDisplay,
    cases: [
      ...commonCases('No pudimos cargar tu frecuencia de consumo.'),
      ...badRequestIsGeneric('No pudimos cargar tu frecuencia de consumo.'),
      ...frequencyUnitNotFound,
    ],
  },
];

describe.each(SCREENS)('errores de $name', ({ classify, toDisplay, cases }) => {
  it.each(cases)('%s', (_name, error, status, message, canRetry) => {
    const failure = classify(error);

    expect(failure).toEqual({ status, message, canRetry });
    // Solo la falta de conexión conserva su código: usa el texto común.
    expect(toDisplay(failure)).toEqual({
      codigo: status === 'CONNECTION_ERROR' ? 'SIN_CONEXION' : null,
      mensaje: message,
      reintentable: canRetry,
    });
  });
});
