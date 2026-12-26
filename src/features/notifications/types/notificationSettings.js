/*
 * Configuración de envío (RF-87 a RF-89). Los valores conservan las claves del
 * backend: al guardar hay que devolver tal cual el valor que se consultó.
 */
export const SETTING = Object.freeze({
  DAILY_LIMIT: 'LIMITE_DIARIO',
  MIN_INTERVAL: 'INTERVALO_MINIMO',
  WINDOWS: 'FRANJAS_HORARIAS',
});

export const MAX_PER_DAY = Object.freeze({ dias_habiles: 2, fines_semana: 3 });
export const INTERVAL_HOURS = Object.freeze({ min: 3, max: 12 });

export const SEGMENT_LABELS = Object.freeze({
  MANANA: 'Mañana',
  TARDE: 'Tarde',
  NOCHE: 'Noche',
});

// Rechazos del backend que la pantalla reconoce (`status` + `codigo`).
export const SETTINGS_ERROR = Object.freeze({
  CHANGED_BY_OTHER: Object.freeze({
    status: 409,
    codigo: 'CONFIGURACION_MODIFICADA',
  }),
});
