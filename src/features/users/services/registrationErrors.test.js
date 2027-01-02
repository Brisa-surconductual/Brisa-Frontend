import { CanceledError } from 'axios';
import { describe, expect, it } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import {
  isCreationUncertain,
  isDuplicatedEmail,
  isRegistrationPassInvalid,
} from './registrationErrors.js';

const apiError = (status, codigo) =>
  toApiError({ response: { status, data: { codigo, message: 'Mensaje' } } });
const offline = toApiError(new Error('Network Error'));

describe('Decisiones por error en el registro', () => {
  it('solo el 409 es un correo duplicado', () => {
    expect(isDuplicatedEmail(apiError(409, 'CORREO_DUPLICADO'))).toBe(true);
    expect(isDuplicatedEmail(apiError(422, 'CAPTCHA_INVALIDO'))).toBe(false);
    expect(isDuplicatedEmail(offline)).toBe(false);
    expect(isDuplicatedEmail(new Error('Error local'))).toBe(false);
  });

  it('el pase vencido se reconoce por su código, no por el estado', () => {
    expect(
      isRegistrationPassInvalid(apiError(422, 'PASE_REGISTRO_INVALIDO')),
    ).toBe(true);
    expect(
      isRegistrationPassInvalid(apiError(400, 'PASE_REGISTRO_INVALIDO')),
    ).toBe(true);
    expect(isRegistrationPassInvalid(apiError(422, 'CODIGO_NUEVO'))).toBe(
      false,
    );
    expect(isRegistrationPassInvalid(offline)).toBe(false);
  });

  it.each([502, 503, 504])('un %i deja la creación incierta', (status) =>
    expect(isCreationUncertain(apiError(status))).toBe(true));

  it('sin respuesta o cancelada, la creación es incierta', () => {
    expect(isCreationUncertain(offline)).toBe(true);
    expect(isCreationUncertain(toApiError(new CanceledError()))).toBe(true);
  });

  it.each([400, 409, 422, 500])('un %i es un rechazo', (status) =>
    expect(isCreationUncertain(apiError(status, 'CODIGO_NUEVO'))).toBe(false));
});
