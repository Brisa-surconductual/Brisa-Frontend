// Textos del interruptor de notificaciones (RF-96), en español.
export const NOTIFICATION_PREFERENCE_TEXT = Object.freeze({
  pageTitle: 'Notificaciones',
  title: 'Recibir notificaciones',
  description:
    'Decide si Brisa te envía avisos. Seguirás teniendo acceso a todo el contenido de la aplicación.',
  teamDescription:
    'Decide si recibes el aviso de cada nuevo estudiante. No afecta a tus compañeros ni a tus funciones.',
  on: 'Activadas',
  off: 'Desactivadas',
  loading: 'Consultando tu preferencia...',
  saving: 'Guardando...',
  loadError: 'No pudimos consultar tu preferencia de notificaciones.',
  retry: 'Reintentar',
  confirm: {
    title: 'Desactivar notificaciones',
    // Mensaje definido por psicología, solo para el estudiante: no se parafrasea.
    description:
      'Desactivar las notificaciones puede disminuir la eficacia de la terapia.',
    accept: 'Desactivar',
    cancel: 'Mantener activas',
  },
  saved: {
    on: 'Notificaciones activadas. Recibirás los avisos desde ahora.',
    off: 'Notificaciones desactivadas.',
    offCanceled: (count) =>
      count === 1
        ? 'Notificaciones desactivadas. Se canceló 1 aviso pendiente.'
        : `Notificaciones desactivadas. Se cancelaron ${count} avisos pendientes.`,
  },
});
