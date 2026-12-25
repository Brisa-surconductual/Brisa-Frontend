import { getApiErrorMessage } from './apiErrorMessage.js';

const ASSOCIATE_FALLBACK =
  'No pudimos asociar el contenido a la unidad temporal. Intenta nuevamente.';

export function associationErrorMessage(error, fallback = ASSOCIATE_FALLBACK) {
  if (error?.status === 401)
    return 'Tu sesión terminó. Inicia sesión nuevamente para asociar el contenido.';
  if ([400, 403, 404, 409, 422].includes(error?.status))
    return getApiErrorMessage(error, fallback);
  return fallback;
}
