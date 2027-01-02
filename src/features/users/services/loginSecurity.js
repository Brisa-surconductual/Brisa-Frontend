import { toApiError } from '@/shared/utils/apiError.js';

import { USERS_ERROR_CODE } from '../types/apiErrorCodes.js';

const REJECTED_CAPTCHA_CODES = Object.freeze([
  USERS_ERROR_CODE.CAPTCHA_REQUIRED,
  USERS_ERROR_CODE.CAPTCHA_INVALID,
]);

export function normalizeLoginEmail(email) {
  return email.trim().toLowerCase();
}

function positiveSeconds(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return 0;
  const seconds = Number(value);
  return Number.isSafeInteger(seconds) && seconds > 0 ? seconds : 0;
}

export function describeLoginError(error) {
  const {
    status,
    codigo,
    mensaje,
    captcha_requerido: captchaRequired,
    reintentar_en_segundos: retryInSeconds,
    retryAfter,
  } = toApiError(error);
  if (status === 401) {
    return {
      message:
        mensaje ||
        'Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.',
      captchaRequired: captchaRequired === true,
      retrySeconds: 0,
    };
  }
  if (status === 429) {
    return {
      message:
        mensaje || 'Demasiados intentos. Intente nuevamente en unos minutos.',
      captchaRequired: false,
      retrySeconds:
        positiveSeconds(retryInSeconds) || positiveSeconds(retryAfter),
    };
  }
  if (status === 422 && REJECTED_CAPTCHA_CODES.includes(codigo)) {
    return {
      message: mensaje || 'Completa la verificación para continuar.',
      captchaRequired: true,
      retrySeconds: 0,
    };
  }
  if (status === 503 && codigo === USERS_ERROR_CODE.CAPTCHA_UNAVAILABLE) {
    return {
      message:
        mensaje ||
        'No fue posible verificar tu solicitud. Intenta nuevamente más tarde.',
      captchaRequired: true,
      retrySeconds: 0,
    };
  }
  return {
    message:
      'No pudimos iniciar sesión. Verifica tu conexión e intenta nuevamente.',
    captchaRequired: null,
    retrySeconds: 0,
  };
}

export function formatLoginCountdown(seconds) {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}
