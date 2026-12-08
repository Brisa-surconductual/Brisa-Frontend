/*
 * Consulta administrativa seudonimizada y auditada del diario (RF-48,
 * RF-52). Valores del contrato del backend
 * (GET /admin/participantes/:codigo_participante/diario, rama
 * `feat/m08-diario-admin-roles-filtros`). Los textos son de la interfaz.
 */

// Tamaño de página fijo de esta pantalla (el contrato admite de 1 a 100).
export const DIARY_PAGE_SIZE = 20;

// Formato del código de estado emocional (CHECK del catálogo del backend).
export const EMOTION_CODE_PATTERN = /^[A-Z][A-Z0-9_]{1,39}$/;

export const EMPTY_DIARY_FILTERS = Object.freeze({
  startDate: '',
  endDate: '',
  emotionCode: '',
});

/*
 * Situación de la consulta. Se decide por estado HTTP y `codigo`, nunca
 * por el texto del error.
 */
export const DIARY_QUERY_STATUS = Object.freeze({
  LOADING: 'LOADING',
  READY: 'READY',
  // Código de la ruta inválido: no se consulta nada.
  INVALID_ROUTE: 'INVALID_ROUTE',
  // 400 PARAMETRO_INVALIDO.
  INVALID_REQUEST: 'INVALID_REQUEST',
  // 401.
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  // 403 ACCESO_DENEGADO.
  DENIED: 'DENIED',
  // 404 PARTICIPANTE_NO_DISPONIBLE (inexistente o sin consentimiento).
  NOT_AVAILABLE: 'NOT_AVAILABLE',
  // 500 ERROR_REGISTRO_AUDITORIA: no se leyó el diario.
  AUDIT_FAILURE: 'AUDIT_FAILURE',
  // 503 DIARIO_CONSULTA_NO_DISPONIBLE.
  UNAVAILABLE: 'UNAVAILABLE',
  CONNECTION_ERROR: 'CONNECTION_ERROR',
  // La respuesta no corresponde a lo pedido o no cumple el contrato.
  INVALID_RESPONSE: 'INVALID_RESPONSE',
  // Cualquier otro estado.
  SERVER_ERROR: 'SERVER_ERROR',
});

export const DIARY_FILTER_ERROR = Object.freeze({
  INVALID_DATE: 'Escribe una fecha válida (AAAA-MM-DD).',
  INVALID_RANGE: 'La fecha final no puede ser anterior a la inicial.',
  INVALID_EMOTION_CODE:
    'Usa el código del estado en mayúsculas, sin espacios ni tildes (por ejemplo, ANSIOSO).',
});
