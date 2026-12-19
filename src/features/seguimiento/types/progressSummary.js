import {
  CONSUMPTION_FREQUENCY_PATH,
  INDICATOR_STATE,
  NOTICE_TONE,
  VALUE_TYPE,
} from './consumptionFrequency.js';

/*
 * RF-73 y RF-81: resumen «Mi progreso» (`GET /seguimiento/me/resumen`).
 * M05 lee lo persistido sin recalcular; el frontend solo lo presenta. La
 * tendencia, los estados de cálculo, los tipos de valor y los estados de
 * la racha reutilizan los catálogos de RF-57, RF-58 y RF-59.
 */

export const PROGRESS_SUMMARY_PATH = '/app/estudiante/progreso';

/*
 * «Histórico de consumo» es la sección «Otras unidades» de la frecuencia
 * (RF-57), con este ancla. El histórico general de indicadores (RF-76) es
 * otra pantalla: `INDICATOR_HISTORY_PATH` en types/indicatorHistory.js.
 */
export const HISTORY_ANCHOR = 'historial-unidades';
export const HISTORY_PATH = `${CONSUMPTION_FREQUENCY_PATH}#${HISTORY_ANCHOR}`;

// RF-70: niveles que persiste M05 (`RF-70_v1.3`). El frontend no clasifica.
export const PROGRESS_LEVEL = Object.freeze({
  INITIAL: 'INICIAL',
  ADVANCING: 'EN_AVANCE',
  ADVANCED: 'AVANZADO',
  CONSOLIDATED: 'CONSOLIDADO',
  NOT_CLASSIFIABLE: 'NO_CLASIFICABLE',
});

// Indicadores del resumen, en el orden en que se muestran.
export const SUMMARY_INDICATOR = Object.freeze({
  STREAK: 'racha',
  TREND: 'tendencia_consumo',
  ADHERENCE: 'adherencia',
  EMOTION: 'estado_emocional_predominante',
  LAST_PROGRESS: 'ultimo_progreso',
  FEEDBACK: 'retroalimentacion',
});

export const SUMMARY_LOAD_STATUS = Object.freeze({
  LOADING: 'LOADING',
  READY: 'READY',
  INVALID_RESPONSE: 'INVALID_RESPONSE',
  CONNECTION_ERROR: 'CONNECTION_ERROR',
  SERVER_ERROR: 'SERVER_ERROR',
  DENIED: 'DENIED',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
});

export const SUMMARY_TEXT = Object.freeze({
  title: 'Mi progreso',
  description:
    'Un vistazo a cómo vas en el programa: tu racha, tu consumo, tu participación y lo que has sentido.',
  currentUnit: (name) => `Unidad actual: ${name}`,
  refresh: 'Actualizar',
  loading: 'Cargando tu progreso',
  unavailable: 'Todavía no hay datos disponibles.',
  empty:
    'Todavía no hay datos de tu progreso. A medida que participes en el programa y registres tu consumo, aquí verás cómo vas.',
  lastCalculation: (text) => `Último cálculo: ${text} (hora de Colombia).`,
  linksTitle: 'Explora tu progreso',
});

export const INDICATOR_TITLE = Object.freeze({
  [SUMMARY_INDICATOR.STREAK]: 'Racha sin vapear',
  [SUMMARY_INDICATOR.TREND]: 'Tendencia de consumo',
  [SUMMARY_INDICATOR.ADHERENCE]: 'Adherencia',
  [SUMMARY_INDICATOR.EMOTION]: 'Estado emocional predominante',
  [SUMMARY_INDICATOR.LAST_PROGRESS]: 'Último progreso',
  [SUMMARY_INDICATOR.FEEDBACK]: 'Retroalimentación',
});

export const LEVEL_TEXT = Object.freeze({
  [PROGRESS_LEVEL.INITIAL]: 'Inicial',
  [PROGRESS_LEVEL.ADVANCING]: 'En avance',
  [PROGRESS_LEVEL.ADVANCED]: 'Avanzado',
  [PROGRESS_LEVEL.CONSOLIDATED]: 'Consolidado',
  [PROGRESS_LEVEL.NOT_CLASSIFIABLE]: 'Sin clasificar',
});

export const VALUE_TYPE_TEXT = Object.freeze({
  [VALUE_TYPE.PROVISIONAL]: Object.freeze({
    label: 'Provisional',
    detail: 'La unidad sigue en curso: puede cambiar con tus próximos registros.',
  }),
  [VALUE_TYPE.FINAL]: Object.freeze({
    label: 'Definitivo',
    detail: 'La unidad ya terminó: este valor no cambiará.',
  }),
});

export const INDICATOR_DETAIL = Object.freeze({
  streakMaximum: (text) => `Máximo histórico: ${text}`,
  trendNotCalculated: 'Aún sin calcular',
  trendSupport:
    'Los cambios son parte del proceso. Si lo necesitas, el chat y el botón SOS están disponibles.',
  adherence: 'Tu participación en las actividades del programa.',
  emotionTie: 'Estos estados aparecieron con la misma frecuencia.',
  lastProgressScope: 'De tu última unidad cerrada.',
  score: (text) => `Puntaje: ${text} de 100`,
  scorePending: 'Puntaje aún no disponible',
  levelPending: 'Nivel aún no disponible',
  notClassifiable: 'No hubo información suficiente para clasificar esa unidad.',
  noParticipation: 'Sin participación registrada',
  noParticipationDetail:
    'La última unidad se cerró sin participación registrada, por eso no tiene nivel.',
  noClosure: 'Todavía no se ha cerrado ninguna unidad.',
  noFeedback: 'Todavía no hay retroalimentación de una unidad cerrada.',
  provisionalTemplate:
    'Este mensaje usa una plantilla provisional y puede cambiar cuando se revise.',
});

// Marca pequeña dentro de la tarjeta; el aviso general lo da StaleIndicatorNotice.
export const INDICATOR_STATE_BADGE = Object.freeze({
  [INDICATOR_STATE.OUTDATED]: 'Puede no estar al día',
  [INDICATOR_STATE.CALCULATING]: 'Calculando',
  [INDICATOR_STATE.CALCULATION_ERROR]: 'No se pudo actualizar',
});

/*
 * Un aviso por estado, con los indicadores afectados. Solo `CALCULANDO`
 * afirma que hay un cálculo en curso; un error no se presenta como una
 * actualización pendiente.
 */
export const STALE_NOTICE = Object.freeze({
  [INDICATOR_STATE.CALCULATING]: Object.freeze({
    tone: NOTICE_TONE.INFO,
    title: 'Estamos calculando algunos de tus datos',
    text: (names) =>
      `${names}: lo que ves es el último cálculo registrado y puede cambiar cuando termine.`,
  }),
  [INDICATOR_STATE.OUTDATED]: Object.freeze({
    tone: NOTICE_TONE.WARNING,
    title: 'Algunos datos pueden no estar al día',
    text: (names) =>
      `${names}: corresponde al último cálculo registrado y puede no incluir tus registros más recientes.`,
  }),
  [INDICATOR_STATE.CALCULATION_ERROR]: Object.freeze({
    tone: NOTICE_TONE.DANGER,
    title: 'No pudimos actualizar algunos de tus datos',
    text: (names) =>
      `${names}: se muestra el último cálculo registrado, que puede no incluir tus registros más recientes.`,
  }),
});

export const PROGRESS_LINKS_TEXT = Object.freeze({
  frequency: 'Frecuencia de consumo',
  frequencyDetail: 'Tus reportes de los últimos 14 días y tu racha.',
  achievements: 'Mis logros',
  achievementsDetail: 'Los logros que has alcanzado y los que te faltan.',
  history: 'Histórico de consumo',
  historyDetail: 'Tu promedio en las unidades anteriores.',
  indicatorHistory: 'Histórico de indicadores',
  indicatorHistoryDetail:
    'Compara tu evolución en consumo, adherencia, emociones, craving y progreso.',
});

export const SUMMARY_ERROR_TEXT = Object.freeze({
  denied: 'No tienes acceso a esta consulta con tu sesión actual.',
  failure: 'No pudimos cargar tu progreso.',
  invalid: 'Recibimos una respuesta de tu progreso que no pudimos interpretar.',
});
