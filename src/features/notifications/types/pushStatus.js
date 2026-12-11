// Estado de las notificaciones push en este dispositivo.
export const PUSH_STATUS = Object.freeze({
  // Permiso ya concedido: se comprueba la suscripción antes de decidir.
  CHECKING: 'CHECKING',
  // No hay forma de recibir push (navegador sin soporte o sin clave VAPID).
  UNSUPPORTED: 'UNSUPPORTED',
  // iPhone/iPad: primero hay que agregar Brisa a la pantalla de inicio.
  NEEDS_INSTALL: 'NEEDS_INSTALL',
  // La persona bloqueó el permiso: solo puede reactivarlo en el navegador.
  BLOCKED: 'BLOCKED',
  // Se puede pedir el permiso (siempre desde un toque de la persona).
  INACTIVE: 'INACTIVE',
  ACTIVATING: 'ACTIVATING',
  ACTIVE: 'ACTIVE',
  // Falló la activación; se puede reintentar.
  ERROR: 'ERROR',
});

export const PUSH_PERMISSION = Object.freeze({
  GRANTED: 'granted',
  DENIED: 'denied',
  DEFAULT: 'default',
});
