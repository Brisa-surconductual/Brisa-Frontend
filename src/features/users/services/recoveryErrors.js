import { toApiError } from '@/shared/utils/apiError.js';

// Texto al restablecer la contraseña con el código de recuperación.
export function getPasswordResetErrorText(error) {
  const { status } = toApiError(error);

  if (status === 400) {
    return 'El código de recuperación no es válido o ha expirado. Verifica el código e intenta nuevamente.';
  }
  if (status === 429) {
    return 'Has realizado demasiados intentos. Intenta nuevamente más tarde.';
  }
  return 'No pudimos restablecer tu contraseña en este momento. Intenta nuevamente.';
}
