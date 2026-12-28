import { CanceledError } from 'axios';
import { describe, expect, it } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import { errorRespuestaInvalida } from '../api/errorRespuestaInvalida.js';
import { ACCION_ERROR_ENVIO as A } from '../types/errorConversacion.js';

import {
  clasificarErrorEnvio,
  esNodoDesactualizado,
  esSesionNoEncontrada,
  esSinConexion,
  requiereRecuperacion,
} from './errorConversacion.js';

// Lo que lanza `api/`. Sin `codigo` queda DESCONOCIDO, como con el guard.
const error = (status, codigo) =>
  toApiError({ response: { status, data: { codigo, mensaje: 'Motivo.' } } });
const sinConexion = toApiError(new Error('Network Error'));

describe('clasificarErrorEnvio (tabla 2.5)', () => {
  it.each([
    [400, 'RESPUESTA_OBLIGATORIA', A.INLINE],
    [400, 'VALOR_NO_PERMITIDO', A.INLINE],
    [400, 'CODIGO_NUEVO', A.INLINE],
    [400, 'TIPO_ENTRADA_NO_PERMITIDO', A.VOLVER_AL_INICIO],
    [401, undefined, A.LOGIN],
    [403, undefined, A.VOLVER_AL_CHAT],
    [404, 'SESION_NO_ENCONTRADA', A.VOLVER_AL_CHAT],
    // RF-37: se recupera con /iniciar.
    [409, 'NODO_DESACTUALIZADO', A.RECUPERAR],
    [409, 'ESTADO_INCONSISTENTE', A.RECUPERAR],
    // Otros 409 no se reintentan ni se recuperan.
    [409, 'ID_INTERACCION_REUTILIZADA', A.VOLVER_AL_INICIO],
    // RF-24/RF-22: se resincroniza y la recarga muestra la espera.
    [409, 'NODO_EN_ESPERA_CRONOGRAMA', A.DESACTUALIZADO],
    [409, 'NODO_TERMINAL', A.DESACTUALIZADO],
    [409, 'SESION_NO_ACTIVA', A.DESACTUALIZADO],
    [409, 'SECUENCIA_FUERA_DE_ORDEN', A.DESACTUALIZADO],
    [422, 'INTERACCION_INCOMPLETA', A.VOLVER_AL_INICIO],
    [409, 'CAPTURA_FUERA_DE_GRUPAL', A.VOLVER_AL_INICIO],
    [500, 'SIN_TRANSICION', A.REINTENTAR],
  ])('%s %s → %s', (status, codigo, accion) => {
    expect(clasificarErrorEnvio(error(status, codigo))).toBe(accion);
  });

  it('sin respuesta → REINTENTAR', () => {
    expect(clasificarErrorEnvio(sinConexion)).toBe(A.REINTENTAR);
  });
});

describe('esSinConexion (reporte RF-37)', () => {
  it('solo es verdadero cuando no hubo respuesta', () => {
    expect(esSinConexion(sinConexion)).toBe(true);
  });

  it.each([
    ['un 500', error(500, 'ERROR_PERSISTENCIA')],
    ['un 503 sin codigo', error(503)],
    ['un 200 con forma inesperada', errorRespuestaInvalida(200)],
    ['una cancelación', toApiError(new CanceledError('canceled'))],
    ['ningún error', null],
  ])('%s no se reporta', (_caso, valor) => {
    expect(esSinConexion(valor)).toBe(false);
  });
});

describe('preguntas por codigo', () => {
  it.each([
    ['SESION_NO_ENCONTRADA', 404, [true, false, false]],
    ['NODO_DESACTUALIZADO', 409, [false, true, true]],
    ['ESTADO_INCONSISTENTE', 409, [false, false, true]],
    ['OTRO', 409, [false, false, false]],
  ])('%s', (codigo, status, esperado) => {
    const e = error(status, codigo);

    expect([
      esSesionNoEncontrada(e),
      esNodoDesactualizado(e),
      requiereRecuperacion(e),
    ]).toEqual(esperado);
  });

  it('sin error responden falso', () => {
    expect(
      [esSesionNoEncontrada, esNodoDesactualizado, requiereRecuperacion].map(
        (pregunta) => pregunta(null),
      ),
    ).toEqual([false, false, false]);
  });
});
