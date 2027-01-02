import { describe, expect, it } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import { getProgramStatsErrorText } from './programStatsErrors.js';

const GENERIC = 'No pudimos cargar las estadísticas. Intenta nuevamente.';
const apiError = (status) =>
  toApiError({ response: { status, data: { codigo: 'CODIGO_NUEVO' } } });

describe('Texto de los errores de estadísticas', () => {
  it.each([
    [
      401,
      'Tu sesión expiró. Vuelve a iniciar sesión para consultar las estadísticas.',
    ],
    [403, 'No tienes permisos para consultar las estadísticas del programa.'],
    [500, GENERIC],
  ])('%i, aunque el código sea desconocido', (status, text) =>
    expect(getProgramStatsErrorText(apiError(status))).toBe(text));

  it('sin conexión o con una respuesta inválida usa el texto general', () => {
    expect(getProgramStatsErrorText(toApiError(new Error('x')))).toBe(GENERIC);
    expect(getProgramStatsErrorText(new Error('No es válida.'))).toBe(GENERIC);
  });
});
