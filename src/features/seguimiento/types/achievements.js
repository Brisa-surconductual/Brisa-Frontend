/*
 * RF-72: «Mis logros». El catálogo, la evaluación de cada logro y su fecha
 * los define y persiste M05 (`GET /seguimiento/me/logros`). El frontend
 * solo los presenta: no evalúa condiciones ni muestra la condición técnica.
 */

export const ACHIEVEMENTS_PATH = '/app/estudiante/progreso/logros';
export const PROGRESS_PATH = '/app/estudiante/progreso/frecuencia';

// Estado de la consulta en la pantalla.
export const ACHIEVEMENTS_LOAD_STATUS = Object.freeze({
  LOADING: 'LOADING',
  READY: 'READY',
  INVALID_RESPONSE: 'INVALID_RESPONSE',
  CONNECTION_ERROR: 'CONNECTION_ERROR',
  SERVER_ERROR: 'SERVER_ERROR',
  DENIED: 'DENIED',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
});

export const ACHIEVEMENTS_TEXT = Object.freeze({
  title: 'Mis logros',
  description:
    'Los logros que has alcanzado en el programa y los que todavía tienes por delante.',
  back: 'Volver a Progreso',
  link: 'Ver mis logros',
  refresh: 'Actualizar',
  loading: 'Cargando tus logros',
  summary: (achieved, total) =>
    `${achieved} de ${total} ${total === 1 ? 'logro alcanzado' : 'logros alcanzados'}`,
  noneAchieved:
    'Todavía no has alcanzado logros. Cada paso que das en el programa cuenta.',
  empty: 'Por ahora no hay logros disponibles en el programa.',
  achievedTitle: 'Alcanzados',
  pendingTitle: 'Por alcanzar',
  achievedOn: (date) => `Alcanzado el ${date}`,
  pending: 'Por alcanzar',
});

export const ACHIEVEMENTS_ERROR_TEXT = Object.freeze({
  denied: 'No tienes acceso a esta consulta con tu sesión actual.',
  failure: 'No pudimos cargar tus logros.',
  invalid: 'Recibimos una respuesta de los logros que no pudimos interpretar.',
});
