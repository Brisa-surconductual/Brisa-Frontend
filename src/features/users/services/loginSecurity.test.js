import { describe, expect, it } from 'vitest';
import {
  describeLoginError,
  formatLoginCountdown,
  normalizeLoginEmail,
} from './loginSecurity.js';

const error = (status, data, headers) => ({
  response: { status, data, headers },
});

describe('Contrato de seguridad del login RF-02', () => {
  it('interpreta el 401 sin revelar si existe la cuenta', () => {
    const message =
      'Credenciales inválidas. Verifique su correo electrónico y contraseña.';
    expect(
      describeLoginError(error(401, { message, captcha_requerido: false })),
    ).toEqual({ message, captchaRequired: false, retrySeconds: 0 });
    expect(
      describeLoginError(error(401, { message, captcha_requerido: true })),
    ).toEqual({ message, captchaRequired: true, retrySeconds: 0 });
  });

  it('usa el tiempo devuelto por el backend y Retry-After como respaldo', () => {
    expect(
      describeLoginError(
        error(
          429,
          { codigo: 'DEMASIADOS_INTENTOS', reintentar_en_segundos: 900 },
          { 'retry-after': '899' },
        ),
      ).retrySeconds,
    ).toBe(900);
    expect(
      describeLoginError(error(429, {}, { 'retry-after': '30' })).retrySeconds,
    ).toBe(30);
    expect(
      describeLoginError(
        error(
          429,
          { reintentar_en_segundos: -1 },
          { 'retry-after': 'inválido' },
        ),
      ).retrySeconds,
    ).toBe(0);
    expect(describeLoginError(error(429, {})).captchaRequired).toBe(false);
  });

  it.each([
    [422, 'CAPTCHA_REQUERIDO'],
    [422, 'CAPTCHA_INVALIDO'],
    [503, 'CAPTCHA_NO_DISPONIBLE'],
  ])('conserva el desafío en HTTP %i %s', (status, codigo) => {
    expect(
      describeLoginError(error(status, { codigo, message: 'Verificación' })),
    ).toEqual({
      message: 'Verificación',
      captchaRequired: true,
      retrySeconds: 0,
    });
  });

  it('un código desconocido usa el texto general y no toca el captcha', () => {
    for (const status of [422, 503]) {
      expect(
        describeLoginError(
          error(status, { codigo: 'CODIGO_NUEVO', message: 'Otro mensaje' }),
        ),
      ).toEqual({
        message:
          'No pudimos iniciar sesión. Verifica tu conexión e intenta nuevamente.',
        captchaRequired: null,
        retrySeconds: 0,
      });
    }
  });

  it('no se inventa un plazo ante errores de red', () => {
    expect(describeLoginError(new Error('network'))).toMatchObject({
      captchaRequired: null,
      retrySeconds: 0,
    });
    expect(formatLoginCountdown(900)).toBe('15:00');
    expect(formatLoginCountdown(59)).toBe('00:59');
    expect(normalizeLoginEmail(' QA@EXAMPLE.COM ')).toBe('qa@example.com');
  });
});
