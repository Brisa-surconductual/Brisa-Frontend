import { toApiError } from '@/shared/utils/apiError.js';

import { USERS_ERROR_CODE } from '../types/apiErrorCodes.js';

/*
 * Decisiones del registro según el error del backend. El texto que se
 * muestra es siempre el suyo (`getApiErrorText`).
 */

// Respuestas de un intermediario: el backend pudo haber procesado.
const GATEWAY_STATUSES = Object.freeze([502, 503, 504]);

export const isDuplicatedEmail = (error) => toApiError(error).status === 409;

// El pase que se obtuvo al verificar el correo ya no sirve: se decide
// solo por el código.
export const isRegistrationPassInvalid = (error) =>
  toApiError(error).codigo === USERS_ERROR_CODE.REGISTRATION_PASS_INVALID;

// Sin respuesta (red, cancelación, pasarela) no se sabe si la cuenta
// quedó creada.
export function isCreationUncertain(error) {
  const { status } = toApiError(error);

  return !status || GATEWAY_STATUSES.includes(status);
}
