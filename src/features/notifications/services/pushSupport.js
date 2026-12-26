import { API_ERROR_CLIENTE } from '@/shared/utils/apiError.js';

import { PUSH_PERMISSION, PUSH_STATUS } from '../types/pushStatus.js';

const IOS_PATTERN = /iPad|iPhone|iPod/;

// ¿La activación falló por falta de conexión o por otra causa?
export const isOfflineError = (errorCode) =>
  errorCode === API_ERROR_CLIENTE.SIN_CONEXION;

// iPadOS 13+ se identifica como Mac con pantalla táctil.
export function isIos(win) {
  const navigator = win?.navigator;

  if (!navigator) return false;

  return (
    IOS_PATTERN.test(navigator.userAgent ?? '') ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function isStandalone(win) {
  return (
    win?.navigator?.standalone === true ||
    win?.matchMedia?.('(display-mode: standalone)')?.matches === true
  );
}

// Estado inicial sin consultar la suscripción (eso es asíncrono).
// En iOS el push solo existe en la PWA agregada a la pantalla de inicio
// (16.4+), así que ahí se pide instalar antes que cualquier otra cosa.
export function getInitialPushStatus(win, vapidPublicKey) {
  if (!vapidPublicKey || !win) return PUSH_STATUS.UNSUPPORTED;

  if (isIos(win) && !isStandalone(win)) return PUSH_STATUS.NEEDS_INSTALL;

  const supported =
    'serviceWorker' in (win.navigator ?? {}) &&
    'PushManager' in win &&
    'Notification' in win;

  if (!supported) return PUSH_STATUS.UNSUPPORTED;

  switch (win.Notification.permission) {
    case PUSH_PERMISSION.DENIED:
      return PUSH_STATUS.BLOCKED;
    case PUSH_PERMISSION.GRANTED:
      return PUSH_STATUS.CHECKING;
    default:
      return PUSH_STATUS.INACTIVE;
  }
}
