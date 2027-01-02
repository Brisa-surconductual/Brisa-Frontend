import { describe, expect, it } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import { getPasswordResetErrorText } from './recoveryErrors.js';

const GENERIC =
  'No pudimos restablecer tu contraseña en este momento. Intenta nuevamente.';
const apiError = (status) =>
  toApiError({ response: { status, data: { codigo: 'CODIGO_NUEVO' } } });

describe('Texto de los errores al restablecer la contraseña', () => {
  it.each([
    [
      400,
      'El código de recuperación no es válido o ha expirado. Verifica el código e intenta nuevamente.',
    ],
    [429, 'Has realizado demasiados intentos. Intenta nuevamente más tarde.'],
    [500, GENERIC],
  ])('%i, aunque el código sea desconocido', (status, text) =>
    expect(getPasswordResetErrorText(apiError(status))).toBe(text));

  it('sin conexión usa el texto general', () =>
    expect(getPasswordResetErrorText(toApiError(new Error('x')))).toBe(
      GENERIC,
    ));
});
