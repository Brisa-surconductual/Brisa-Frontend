/*
 * RF-57 y RF-58: valores que define el backend (`Brisa-Backend/develop`,
 * `RF-57_v1.3` y `RF-58_v2.1`). El frontend solo los presenta: no calcula
 * promedios ni tendencias.
 */

export const REPORT_TYPE = Object.freeze({
  POSITIVE: 'EXPLICITO_POSITIVO',
  ZERO: 'EXPLICITO_CERO',
  NOT_REPORTED: 'NO_REPORTADO',
});

export const TREND_VALUE = Object.freeze({
  REDUCTION: 'REDUCCION',
  STABLE: 'ESTABLE',
  INCREASE: 'INCREMENTO',
  NOT_CALCULATED: 'NO_CALCULADA',
});

export const TREND_REFERENCE = Object.freeze({
  PREVIOUS_UNIT: 'UNIDAD_ANTERIOR',
  BASELINE: 'LINEA_BASE',
});

export const TREND_CAUSE = Object.freeze({
  INSUFFICIENT_DATA: 'DATOS_INSUFICIENTES',
  NO_REFERENCE_PERIOD: 'PERIODO_SIN_REFERENCIA',
});

export const INDICATOR_STATE = Object.freeze({
  UPDATED: 'ACTUALIZADO',
  CALCULATING: 'CALCULANDO',
  CALCULATION_ERROR: 'ERROR_CALCULO',
  OUTDATED: 'DESACTUALIZADO',
});

export const VALUE_TYPE = Object.freeze({
  PROVISIONAL: 'PROVISIONAL',
  FINAL: 'DEFINITIVO',
});

export const UNIT_STATE = Object.freeze({
  CALCULATED: 'CALCULADA',
  NOT_CALCULATED: 'NO_CALCULADA',
});

export const WARNING_CODE = Object.freeze({
  EXCLUDED_BY_RANGE: 'REGISTROS_EXCLUIDOS_POR_RANGO',
});

// El backend siempre entrega una ventana de 14 fechas (RF-57).
export const DAILY_WINDOW_DAYS = 14;

// Códigos de error del contrato de `GET /seguimiento/me/frecuencia-consumo`.
export const FREQUENCY_ERROR_CODE = Object.freeze({
  UNAUTHENTICATED: 'NO_AUTENTICADO',
  ROLE_NOT_ALLOWED: 'ROL_NO_PERMITIDO',
  UNIT_NOT_FOUND: 'UNIDAD_TEMPORAL_NO_ENCONTRADA',
});

// Estado de la consulta en la pantalla.
export const FREQUENCY_LOAD_STATUS = Object.freeze({
  LOADING: 'LOADING',
  READY: 'READY',
  INVALID_RESPONSE: 'INVALID_RESPONSE',
  CONNECTION_ERROR: 'CONNECTION_ERROR',
  SERVER_ERROR: 'SERVER_ERROR',
  DENIED: 'DENIED',
  UNIT_NOT_FOUND: 'UNIT_NOT_FOUND',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
});

// Tono visual de un aviso; cada tono usa los tokens de `tokens.css`.
export const NOTICE_TONE = Object.freeze({
  INFO: 'INFO',
  WARNING: 'WARNING',
  DANGER: 'DANGER',
});

export const STUDENT_HOME_PATH = '/app/estudiante';
export const CONSUMPTION_FREQUENCY_PATH = '/app/estudiante/progreso/frecuencia';
