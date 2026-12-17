/*
 * Parámetros globales de seguimiento de M05 configurables desde M08
 * (RF-79, RF-136). Solo metadatos de presentación y validación: los
 * valores vigentes SIEMPRE vienen de GET /admin/configuracion/umbrales.
 *
 * Los límites replican los de M05 (valor-parametro-seguimiento.ts y
 * seguimiento.fn_validar_valor_parametro); la validación final es del
 * backend.
 */
export const THRESHOLD_TYPE = Object.freeze({
  CRAVING_ELEVADO: 'CRAVING_ELEVADO',
  INACTIVIDAD: 'INACTIVIDAD',
  AUSENCIA_RUPTURA_RACHA: 'AUSENCIA_RUPTURA_RACHA',
  NIVEL_CRAVING_SOS: 'NIVEL_CRAVING_SOS',
  CLASIFICACION_PROGRESO: 'CLASIFICACION_PROGRESO',
  UMBRAL_TENDENCIA: 'UMBRAL_TENDENCIA',
  RANGO_FRECUENCIA_DIARIA: 'RANGO_FRECUENCIA_DIARIA',
  MINIMO_ENTRADAS_ANALISIS: 'MINIMO_ENTRADAS_ANALISIS',
  PESOS_ADHERENCIA: 'PESOS_ADHERENCIA',
  PESOS_PROGRESO: 'PESOS_PROGRESO',
  PUNTAJE_EMOCIONAL: 'PUNTAJE_EMOCIONAL',
  REFERENCIA_CUMPLIMIENTO_DIARIO: 'REFERENCIA_CUMPLIMIENTO_DIARIO',
  HORAS_ABANDONO_SESION: 'HORAS_ABANDONO_SESION',
});

// Editor de cada forma de valor: agregar una forma es agregar un editor.
export const THRESHOLD_EDITOR = Object.freeze({
  NUMBER: 'NUMBER',
  WEIGHTS: 'WEIGHTS',
  PROGRESS_RANGES: 'PROGRESS_RANGES',
  EMOTIONAL_SCORES: 'EMOTIONAL_SCORES',
  COMPLIANCE_REFERENCE: 'COMPLIANCE_REFERENCE',
});

// M05 usa CONSOLIDADO; el adaptador de M08 lo traduce a COMPLETADO.
export const PROGRESS_LEVELS = Object.freeze(['INICIAL', 'EN_AVANCE', 'AVANZADO', 'COMPLETADO']);

export const PROGRESS_LEVEL_LABEL = Object.freeze({
  INICIAL: 'Inicial',
  EN_AVANCE: 'En avance',
  AVANZADO: 'Avanzado',
  COMPLETADO: 'Completado',
});

export const PROGRESS_RANGE_MIN = 0;
export const PROGRESS_RANGE_MAX = 100;

export const WEIGHT_LABEL = Object.freeze({
  chat: 'Chat',
  diario: 'Diario',
  gamificacion: 'Gamificación',
  notificaciones: 'Notificaciones',
  consumo: 'Consumo',
  adherencia: 'Adherencia',
  emocional: 'Estado emocional',
});

export const COMPLIANCE_REFERENCE = Object.freeze(['OPTIMO', 'MINIMO']);

export const COMPLIANCE_REFERENCE_LABEL = Object.freeze({
  OPTIMO: 'Óptimo',
  MINIMO: 'Mínimo',
});

export const EMOTIONAL_SCORE_MIN = 0;
export const EMOTIONAL_SCORE_MAX = 100;

// Mismo formato que M05 para las claves de PUNTAJE_EMOCIONAL.
export const EMOTIONAL_CODE_PATTERN = /^[A-Z][A-Z0-9_]{1,39}$/;

// Máximo del backend para justificacion_cambio (tras recortar espacios).
export const JUSTIFICATION_MAX_LENGTH = 500;

// Unidades que el adaptador entrega sin tilde; las demás se muestran tal cual.
export const UNIT_LABEL = Object.freeze({
  dias: 'días',
  proporcion: 'proporción',
  categoria: 'categoría',
});

const number = (type, label, description, min, max, integer) =>
  Object.freeze({ type, label, description, editor: THRESHOLD_EDITOR.NUMBER, min, max, integer });

const shaped = (type, label, description, editor, extra = {}) =>
  Object.freeze({ type, label, description, editor, ...extra });

/*
 * Los 13 parámetros, en el orden del catálogo de RF-79. Ni más ni
 * menos: una respuesta que no los traiga todos exactamente una vez se
 * rechaza completa.
 */
export const THRESHOLD_PARAMETERS = Object.freeze([
  number(THRESHOLD_TYPE.CRAVING_ELEVADO, 'Craving elevado',
    'Nivel de craving desde el que un registro cuenta como episodio de craving elevado (RF-63).', 1, 4, false),
  number(THRESHOLD_TYPE.INACTIVIDAD, 'Inactividad',
    'Días sin actividad que definen un periodo de inactividad (RF-68).', 1, 60, true),
  number(THRESHOLD_TYPE.AUSENCIA_RUPTURA_RACHA, 'Ausencia que rompe la racha',
    'Días de ausencia de registros que interrumpen la racha activa (RF-59).', 2, 7, true),
  number(THRESHOLD_TYPE.NIVEL_CRAVING_SOS, 'Nivel de craving en SOS',
    'Nivel de craving de referencia para los episodios registrados desde SOS (RF-63).', 1, 5, false),
  shaped(THRESHOLD_TYPE.CLASIFICACION_PROGRESO, 'Clasificación del progreso',
    'Rangos del puntaje de progreso para cada nivel (RF-70). Cubren de 0 a 100 sin huecos ni solapamientos.',
    THRESHOLD_EDITOR.PROGRESS_RANGES),
  number(THRESHOLD_TYPE.UMBRAL_TENDENCIA, 'Umbral de tendencia',
    'Variación mínima para considerar que la tendencia de consumo o de craving cambió (RF-58, RF-62).', 1, 100, false),
  number(THRESHOLD_TYPE.RANGO_FRECUENCIA_DIARIA, 'Máximo de frecuencia diaria',
    'Máximo de episodios diarios que se aceptan en el cálculo de frecuencia de consumo (RF-57).', 1, 200, true),
  number(THRESHOLD_TYPE.MINIMO_ENTRADAS_ANALISIS, 'Mínimo de entradas para el análisis',
    'Entradas necesarias antes de analizar patrones de craving y su asociación con emociones (RF-60, RF-64).', 1, 100, true),
  shaped(THRESHOLD_TYPE.PESOS_ADHERENCIA, 'Pesos de la adherencia global',
    'Peso de cada componente en el índice de adherencia global (RF-67). Deben sumar exactamente 1.',
    THRESHOLD_EDITOR.WEIGHTS, { keys: Object.freeze(['chat', 'diario', 'gamificacion', 'notificaciones']) }),
  shaped(THRESHOLD_TYPE.PESOS_PROGRESO, 'Pesos del puntaje de progreso',
    'Peso de cada componente en el puntaje de progreso general (RF-69). Deben sumar exactamente 1.',
    THRESHOLD_EDITOR.WEIGHTS, { keys: Object.freeze(['consumo', 'adherencia', 'emocional']) }),
  shaped(THRESHOLD_TYPE.PUNTAJE_EMOCIONAL, 'Puntajes emocionales',
    'Puntaje de 0 a 100 de cada estado emocional en el componente emocional del progreso (RF-69).',
    THRESHOLD_EDITOR.EMOTIONAL_SCORES),
  shaped(THRESHOLD_TYPE.REFERENCIA_CUMPLIMIENTO_DIARIO, 'Referencia de cumplimiento diario',
    'Referencia con la que se evalúa el uso diario del diario (RF-66).',
    THRESHOLD_EDITOR.COMPLIANCE_REFERENCE),
  number(THRESHOLD_TYPE.HORAS_ABANDONO_SESION, 'Abandono de sesión',
    'Horas sin actividad tras las que una sesión de chat se considera abandonada (RF-53, RF-75).', 1, 168, true),
]);

export const THRESHOLD_BY_TYPE = Object.freeze(
  Object.fromEntries(THRESHOLD_PARAMETERS.map((parameter) => [parameter.type, parameter])),
);

// Agrupación solo de presentación; cada tipo aparece en un único grupo.
export const THRESHOLD_GROUPS = Object.freeze([
  Object.freeze({
    id: 'alertas',
    title: 'Craving, inactividad y sesiones',
    types: Object.freeze([
      THRESHOLD_TYPE.CRAVING_ELEVADO,
      THRESHOLD_TYPE.NIVEL_CRAVING_SOS,
      THRESHOLD_TYPE.INACTIVIDAD,
      THRESHOLD_TYPE.AUSENCIA_RUPTURA_RACHA,
      THRESHOLD_TYPE.HORAS_ABANDONO_SESION,
    ]),
  }),
  Object.freeze({
    id: 'analisis',
    title: 'Consumo y análisis',
    types: Object.freeze([
      THRESHOLD_TYPE.UMBRAL_TENDENCIA,
      THRESHOLD_TYPE.RANGO_FRECUENCIA_DIARIA,
      THRESHOLD_TYPE.MINIMO_ENTRADAS_ANALISIS,
      THRESHOLD_TYPE.REFERENCIA_CUMPLIMIENTO_DIARIO,
    ]),
  }),
  Object.freeze({
    id: 'progreso',
    title: 'Adherencia y progreso',
    types: Object.freeze([
      THRESHOLD_TYPE.PESOS_ADHERENCIA,
      THRESHOLD_TYPE.PESOS_PROGRESO,
      THRESHOLD_TYPE.PUNTAJE_EMOCIONAL,
      THRESHOLD_TYPE.CLASIFICACION_PROGRESO,
    ]),
  }),
]);

// Estado de la consulta GET.
export const THRESHOLD_LOAD_STATUS = Object.freeze({
  LOADING: 'LOADING',
  READY: 'READY',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  DENIED: 'DENIED',
  UNAVAILABLE: 'UNAVAILABLE',
  CONNECTION_ERROR: 'CONNECTION_ERROR',
  INVALID_RESPONSE: 'INVALID_RESPONSE',
  SERVER_ERROR: 'SERVER_ERROR',
});

// Resultado de un guardado (PATCH) de un parámetro, o de su recarga.
export const THRESHOLD_SAVE_RESULT = Object.freeze({
  APPLIED: 'APPLIED',
  UNCHANGED: 'UNCHANGED',
  INVALID_VALUE: 'INVALID_VALUE',
  REJECTED: 'REJECTED',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  DENIED: 'DENIED',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  SERVER_ERROR: 'SERVER_ERROR',
  CONNECTION_ERROR: 'CONNECTION_ERROR',
  INVALID_RESPONSE: 'INVALID_RESPONSE',
  RELOADED: 'RELOADED',
});

/*
 * Resultados tras los que no se sabe con certeza el valor vigente: el
 * parámetro no se puede volver a guardar hasta recargarlo del servidor.
 * Nunca se reintenta la escritura de forma automática.
 */
export const RELOAD_REQUIRED_RESULTS = Object.freeze([
  THRESHOLD_SAVE_RESULT.NOT_FOUND,
  THRESHOLD_SAVE_RESULT.CONFLICT,
  THRESHOLD_SAVE_RESULT.SERVER_ERROR,
  THRESHOLD_SAVE_RESULT.CONNECTION_ERROR,
  THRESHOLD_SAVE_RESULT.INVALID_RESPONSE,
]);

export const THRESHOLD_ERROR_CODE = Object.freeze({
  INVALID_VALUE: 'VALOR_UMBRAL_INVALIDO',
  NOT_FOUND: 'TIPO_UMBRAL_NO_EXISTE',
  CONFLICT: 'CONFLICTO_CONCURRENCIA_UMBRAL',
  SAVE_FAILED: 'ERROR_GUARDAR_UMBRAL',
  UNAVAILABLE: 'M05_NO_DISPONIBLE',
});
