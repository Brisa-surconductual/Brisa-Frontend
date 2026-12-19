import { toApiError } from '@/shared/utils/apiError.js';

export function normalizeLoginEmail(email) {
  return email.trim().toLowerCase();
}

function positiveSeconds(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return 0;
  const seconds = Number(value);
  return Number.isSafeInteger(seconds) && seconds > 0 ? seconds : 0;
}

export function describeLoginError(error) {
  const { status, codigo, mensaje } = toApiError(error);
  const data = error?.response?.data;
  if (status === 401) {
    return {
      message:
        mensaje ||
        'Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.',
      captchaRequired: data?.captcha_requerido === true,
      retrySeconds: 0,
    };
  }
  if (status === 429) {
    const headers = error?.response?.headers;
    return {
      message:
        mensaje || 'Demasiados intentos. Intente nuevamente en unos minutos.',
      captchaRequired: false,
      retrySeconds:
        positiveSeconds(data?.reintentar_en_segundos) ||
        positiveSeconds(
          headers?.get?.('retry-after') ??
            headers?.['retry-after'] ??
            headers?.['Retry-After'],
        ),
    };
  }
  if (
    status === 422 &&
    ['CAPTCHA_REQUERIDO', 'CAPTCHA_INVALIDO'].includes(codigo)
  ) {
    return {
      message: mensaje || 'Completa la verificación para continuar.',
      captchaRequired: true,
      retrySeconds: 0,
    };
  }
  if (status === 503 && codigo === 'CAPTCHA_NO_DISPONIBLE') {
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
