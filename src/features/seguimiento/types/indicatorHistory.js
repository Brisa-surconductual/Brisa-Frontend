import { TREND_VALUE, VALUE_TYPE } from './consumptionFrequency.js';

/*
 * RF-71 y RF-76: histórico de indicadores del estudiante
 * (`GET /seguimiento/me/historico`). M05 lee lo persistido por unidad y no
 * recalcula; el frontend solo lo presenta. Los tipos de valor, el estado
 * por unidad, la tendencia y los niveles reutilizan los catálogos de RF-57,
 * RF-58 y RF-70.
 */

// Pantalla general del histórico (RF-76). Distinta de la sección «Otras
// unidades» de la frecuencia (RF-57), a la que lleva «Histórico de consumo».
export const INDICATOR_HISTORY_PATH = '/app/estudiante/progreso/historico';

// Valores exactos de `indicador` que acepta el backend, en el orden del selector.
export const HISTORY_INDICATOR = Object.freeze({
  CONSUMPTION: 'CONSUMO',
  ADHERENCE: 'ADHERENCIA',
  EMOTION: 'ESTADO_EMOCIONAL',
  CRAVING: 'CRAVING',
  PROGRESS: 'PROGRESO',
});

export const DEFAULT_HISTORY_INDICATOR = HISTORY_INDICATOR.CONSUMPTION;

// «Todo el programa» no envía `ultimas`; «Últimas 4 unidades» envía `ultimas=4`.
export const HISTORY_RANGE = Object.freeze({
  ALL: 'ALL',
  LAST_UNITS: 'LAST_UNITS',
});

export const HISTORY_LAST_UNITS = 4;

/*
 * Causas de un valor no calculado: `causa_no_calculada_enum` de M05 y las
 * dos propias del histórico (`UNIDAD_EN_CURSO`, `CIERRE_PENDIENTE`). Nunca
 * se muestran tal cual; una causa no prevista usa un texto genérico.
 */
export const HISTORY_CAUSE = Object.freeze({
  INSUFFICIENT_DATA: 'DATOS_INSUFICIENTES',
  NO_REFERENCE_PERIOD: 'PERIODO_SIN_REFERENCIA',
  NO_SIGNIFICANT_CRAVING: 'AUSENCIA_CRAVING_SIGNIFICATIVO',
  NO_CATEGORIES: 'SIN_CATEGORIAS_DEFINIDAS',
  NO_SCHEDULED_SESSIONS: 'SIN_SESIONES_PROGRAMADAS',
  NO_UNIT: 'SIN_UNIDAD_TEMPORAL',
  SOURCE_INDICATORS_UNAVAILABLE: 'INDICADORES_FUENTE_NO_DISPONIBLES',
  MODULE_DISABLED: 'MODULO_DESACTIVADO',
  NO_CHAPTER: 'SIN_CAPITULO_ASIGNADO',
  SOURCE_UNAVAILABLE: 'FUENTE_NO_DISPONIBLE',
  OPT_OUT: 'OPT_OUT',
  NO_NOTIFICATIONS: 'SIN_NOTIFICACIONES_ENTREGADAS',
  UNIT_IN_PROGRESS: 'UNIDAD_EN_CURSO',
  CLOSURE_PENDING: 'CIERRE_PENDIENTE',
});

export const HISTORY_LOAD_STATUS = Object.freeze({
  LOADING: 'LOADING',
  READY: 'READY',
  INVALID_RESPONSE: 'INVALID_RESPONSE',
  CONNECTION_ERROR: 'CONNECTION_ERROR',
  SERVER_ERROR: 'SERVER_ERROR',
  BAD_REQUEST: 'BAD_REQUEST',
  DENIED: 'DENIED',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
});

/*
 * Textos y escalas por indicador. `max` fija la escala de la gráfica
 * (consumo no tiene máximo: se usa el mayor promedio recibido).
 */
export const INDICATOR_INFO = Object.freeze({
  [HISTORY_INDICATOR.CONSUMPTION]: Object.freeze({
    label: 'Consumo',
    valueLabel: 'Promedio de vapeos',
    scale: 'Promedio de vapeos de cada unidad.',
    max: null,
  }),
  [HISTORY_INDICATOR.ADHERENCE]: Object.freeze({
    label: 'Adherencia',
    valueLabel: 'Adherencia',
    scale: 'Porcentaje de participación, de 0 a 100 %.',
    max: 100,
  }),
  [HISTORY_INDICATOR.EMOTION]: Object.freeze({
    label: 'Estado emocional',
    valueLabel: 'Estado predominante',
    scale: 'Cómo se repartieron los estados que registraste en cada unidad.',
    max: null,
  }),
  [HISTORY_INDICATOR.CRAVING]: Object.freeze({
    label: 'Craving',
    valueLabel: 'Deseo de consumo promedio',
    scale: 'Deseo de consumo promedio, en una escala de 1 a 5.',
    max: 5,
  }),
  [HISTORY_INDICATOR.PROGRESS]: Object.freeze({
    label: 'Progreso',
    valueLabel: 'Puntaje',
    scale: 'Puntaje de progreso de cada unidad cerrada, de 0 a 100.',
    max: 100,
  }),
});

export const HISTORY_RANGE_TEXT = Object.freeze({
  [HISTORY_RANGE.ALL]: 'Todo el programa',
  [HISTORY_RANGE.LAST_UNITS]: `Últimas ${HISTORY_LAST_UNITS} unidades`,
});

export const HISTORY_TEXT = Object.freeze({
  title: 'Histórico de indicadores',
  description:
    'Compara cómo has cambiado de una unidad a otra en tu consumo, tu participación, tus emociones, tu deseo de consumo y tu progreso.',
  back: 'Volver a Progreso',
  refresh: 'Actualizar',
  loading: 'Cargando tu histórico',
  indicatorLegend: 'Indicador',
  rangeLegend: 'Periodo',
  chartTitle: 'Evolución por unidad',
  detailTitle: 'Detalle por unidad',
  // Equivalente de presentación si el backend no envía su mensaje.
  empty: 'Aún no hay métricas históricas disponibles.',
  noValues: 'Ninguna de estas unidades tiene un valor calculado todavía.',
  noValue: 'Sin dato',
  unitFallback: (order) => `Unidad ${order}`,
  period: (text) => `Periodo: ${text}`,
});

export const VALUE_TYPE_BADGE = Object.freeze({
  [VALUE_TYPE.PROVISIONAL]: 'Provisional',
  [VALUE_TYPE.FINAL]: 'Definitivo',
});

// La tendencia de cada unidad, en pasado (RF-58).
export const TREND_HISTORY_TEXT = Object.freeze({
  [TREND_VALUE.REDUCTION]: 'Tendencia: disminuyó',
  [TREND_VALUE.STABLE]: 'Tendencia: se mantuvo',
  [TREND_VALUE.INCREASE]: 'Tendencia: aumentó',
  [TREND_VALUE.NOT_CALCULATED]: 'Tendencia: sin calcular',
});

export const PROGRESS_HISTORY_TEXT = Object.freeze({
  level: (text) => `Nivel: ${text}`,
  notClassified: 'Nivel: sin clasificar',
  noParticipation: 'Sin participación registrada en esta unidad',
  noParticipationDetail:
    'Como no hubo participación, la unidad no tiene nivel. Su puntaje es el que registró el programa al cerrarla.',
});

export const EMOTION_HISTORY_TEXT = Object.freeze({
  predominant: 'Predominante',
  tie: 'Estos estados empataron como predominantes.',
  distribution: 'Distribución de estados',
});

export const CAUSE_TEXT = Object.freeze({
  [HISTORY_CAUSE.INSUFFICIENT_DATA]: 'No hubo datos suficientes en esta unidad para calcularlo.',
  [HISTORY_CAUSE.NO_REFERENCE_PERIOD]: 'No había un periodo anterior con el cual comparar.',
  [HISTORY_CAUSE.NO_SIGNIFICANT_CRAVING]:
    'No registraste un deseo de consumo significativo en esta unidad.',
  [HISTORY_CAUSE.NO_CATEGORIES]: 'No había estados emocionales definidos para calcularlo.',
  [HISTORY_CAUSE.NO_SCHEDULED_SESSIONS]: 'No había sesiones programadas en esta unidad.',
  [HISTORY_CAUSE.NO_UNIT]: 'No había una unidad del programa asignada.',
  [HISTORY_CAUSE.SOURCE_INDICATORS_UNAVAILABLE]:
    'Faltaban otros indicadores necesarios para calcularlo.',
  [HISTORY_CAUSE.MODULE_DISABLED]: 'Una de las actividades que lo alimentan estaba desactivada.',
  [HISTORY_CAUSE.NO_CHAPTER]: 'No había un capítulo asignado en esta unidad.',
  [HISTORY_CAUSE.SOURCE_UNAVAILABLE]: 'Una de las fuentes de datos no estaba disponible.',
  [HISTORY_CAUSE.OPT_OUT]: 'Desactivaste una de las actividades que se usan para calcularlo.',
  [HISTORY_CAUSE.NO_NOTIFICATIONS]: 'No se te entregaron notificaciones en esta unidad.',
  [HISTORY_CAUSE.UNIT_IN_PROGRESS]: 'El puntaje se calcula cuando se cierra la unidad.',
  [HISTORY_CAUSE.CLOSURE_PENDING]: 'Estará disponible cuando se cierre la unidad.',
});

export const UNKNOWN_CAUSE_TEXT = 'No se pudo calcular para esta unidad.';

export const CHART_LEGEND_TEXT = Object.freeze({
  final: 'Barra llena: definitivo',
  provisional: 'Barra con borde punteado: provisional',
  zero: 'Círculo con 0: valor cero',
  none: 'Guion: sin dato',
});

export const HISTORY_ERROR_TEXT = Object.freeze({
  denied: 'No tienes acceso a esta consulta con tu sesión actual.',
  failure: 'No pudimos cargar tu histórico.',
  invalid: 'Recibimos una respuesta de tu histórico que no pudimos interpretar.',
  badRequest: 'No pudimos consultar el histórico con esos filtros.',
});
