import { SESSION_END_REASON } from '../config/sessionConfig.js';

/*
 * M07: el dispositivo deja de recibir notificaciones solo si la persona cierra
 * sesión a propósito. Los cierres por inactividad o sesión vencida conservan la
 * suscripción: los recordatorios son justamente para quien no ha vuelto.
 */
export function shouldRemovePushSubscription(reason) {
  return reason === SESSION_END_REASON.MANUAL;
}
