import { describe, expect, it } from 'vitest';
import { AxiosError, CanceledError } from 'axios';

import { toApiError } from '@/shared/utils/apiError.js';

import { getApiErrorMessage } from './apiErrorMessage.js';

const FALLBACK = 'No pudimos guardar el recurso.';

const backendError = (status, message) =>
  toApiError({ response: { status, data: { statusCode: status, message } } });

describe('Mensaje de error de API para recursos', () => {
  it('muestra el mensaje string del backend tal cual', () =>
    expect(
      getApiErrorMessage(
        backendError(403, 'El recurso ya está en uso.'),
        FALLBACK,
      ),
    ).toBe('El recurso ya está en uso.'));

  it('muestra las partes de un arreglo como las une toApiError', () =>
    expect(
      getApiErrorMessage(
        backendError(400, [
          'mime_type no es válido.',
          'tamano_bytes debe ser mayor que 0.',
        ]),
        FALLBACK,
      ),
    ).toBe('mime_type no es válido. tamano_bytes debe ser mayor que 0.'));

  it('usa el alternativo si el arreglo no trae detalles', () => {
    expect(getApiErrorMessage(backendError(400, []), FALLBACK)).toBe(FALLBACK);
    expect(getApiErrorMessage(backendError(400, ['', null]), FALLBACK)).toBe(
      FALLBACK,
    );
  });

  it('usa el alternativo si el backend no envía mensaje', () =>
    expect(getApiErrorMessage(backendError(500, undefined), FALLBACK)).toBe(
      FALLBACK,
    ));

  it('usa el alternativo sin conexión', () =>
    expect(
      getApiErrorMessage(toApiError(new AxiosError('Network Error')), FALLBACK),
    ).toBe(FALLBACK));

  it('no muestra el mensaje técnico de una cancelación', () =>
    expect(
      getApiErrorMessage(toApiError(new CanceledError('canceled')), FALLBACK),
    ).toBe(FALLBACK));

  it('conserva los errores locales con texto para el usuario', () =>
    expect(
      getApiErrorMessage(
        new Error('El archivo no tiene un tipo MIME válido.'),
        FALLBACK,
      ),
    ).toBe('El archivo no tiene un tipo MIME válido.'));

  it('usa el alternativo ante un error indefinido', () =>
    expect(getApiErrorMessage(undefined, FALLBACK)).toBe(FALLBACK));
});
