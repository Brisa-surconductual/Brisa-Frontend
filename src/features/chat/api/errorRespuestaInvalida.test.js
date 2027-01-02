import { describe, expect, it } from 'vitest';

import { esApiErrorNormalizado, toApiError } from '@/shared/utils/apiError.js';

import { errorRespuestaInvalida } from './errorRespuestaInvalida.js';

describe('errorRespuestaInvalida', () => {
  it('conserva el status y no se confunde con SIN_CONEXION al renormalizar', () => {
    const error = errorRespuestaInvalida(200);

    expect(esApiErrorNormalizado(error)).toBe(true);
    expect(toApiError(error)).toBe(error);
    expect(error).toEqual({
      status: 200,
      codigo: 'RESPUESTA_INVALIDA',
      mensaje: '',
      campo: null,
      reintentable: false,
    });
  });

  it('sin status queda en null', () =>
    expect(errorRespuestaInvalida()).toMatchObject({
      status: null,
      codigo: 'RESPUESTA_INVALIDA',
    }));
});
