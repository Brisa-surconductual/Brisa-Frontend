// Evolución temporal de indicadores de la cohorte por unidad del
// cronograma (RF-141, datos de M-05 vía RF-78 segmentados por RF-55). Los
// niveles de progreso son los de RF-70
// (types/behavioralAggregate.js: PROGRESS_LEVEL).

// Situación de la vista para la interfaz.
export const EVOLUTION_STATUS = Object.freeze({
  // Unidades presentables y al menos una con datos.
  READY: 'READY',
  // HTTP 200 con estado PENDIENTE: M-05 aún no consolida la evolución.
  PENDING: 'PENDING',
  // Menos de dos unidades transcurridas: estado funcional (HTTP 200).
  INSUFFICIENT_UNITS: 'INSUFFICIENT_UNITS',
  // Ninguna unidad de la serie tiene datos consolidados.
  NO_DATA: 'NO_DATA',
  // Con un filtro de modalidad aplicado, ninguna unidad tiene datos.
  NO_FILTER_RESULTS: 'NO_FILTER_RESULTS',
  // El backend rechazó los parámetros (400 FILTROS_RF135_NO_DISPONIBLES).
  FILTER_ERROR: 'FILTER_ERROR',
  // Cohorte activa inexistente (404).
  NOT_FOUND: 'NOT_FOUND',
  // Sin sesión o sin permisos (401, 403).
  FORBIDDEN: 'FORBIDDEN',
  // M-05 no disponible (503): nunca una serie parcial ni de respaldo.
  UNAVAILABLE: 'UNAVAILABLE',
  // No fue posible construir una serie coherente (500 o respuesta
  // inconsistente).
  ERROR: 'ERROR',
  // Modo de demostración: la evolución no se consulta ni se simula.
  DEMO_UNAVAILABLE: 'DEMO_UNAVAILABLE',
});

// Códigos con los que la fuente rechaza la consulta.
export const EVOLUTION_QUERY_ERROR = Object.freeze({
  COHORT_NOT_FOUND: 'COHORT_NOT_FOUND',
  FORBIDDEN: 'FORBIDDEN',
  SOURCE_UNAVAILABLE: 'M05_UNAVAILABLE',
  BUILD_ERROR: 'SERIES_BUILD_ERROR',
  DEMO_UNAVAILABLE: 'DEMO_UNAVAILABLE',
});

// `estado` de la respuesta HTTP 200 de RF-141.
export const EVOLUTION_RESPONSE_STATE = Object.freeze({
  UPDATED: 'ACTUALIZADO',
  PENDING: 'PENDIENTE',
});

// RF-141: la evolución requiere al menos dos unidades transcurridas.
export const EVOLUTION_MIN_UNITS = 2;

/*
 * Tiempo límite de cada consulta HTTP de la pantalla (red, auditoría y
 * respuesta completa). No es el límite del backend hacia M-05 (unos
 * 1,5 s en RF-141), que el servidor ya convierte en 503: este solo evita
 * que una petición sin respuesta bloquee la pantalla. Superarlo equivale
 * a que la fuente no responde.
 */
export const EVOLUTION_QUERY_TIMEOUT_MS = 8000;
