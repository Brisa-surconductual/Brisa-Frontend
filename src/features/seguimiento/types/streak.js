import { INDICATOR_STATE, NOTICE_TONE } from './consumptionFrequency.js';

/*
 * RF-59 v2.3: racha de días sin vapeo. M05 la calcula y la persiste
 * (`RachaCalculador`, `RF-59_v2.3`); el frontend solo la presenta. Ningún
 * texto interpreta clínicamente al estudiante ni lo culpa.
 */

export const STREAK_STATE = Object.freeze({
  ACTIVE: 'ACTIVA',
  PAUSED: 'EN_PAUSA',
  NONE: 'SIN_RACHA',
});

export const STREAK_BREAK_CAUSE = Object.freeze({
  CONSUMPTION: 'CONSUMO',
  PROLONGED_ABSENCE: 'AUSENCIA_PROLONGADA',
});

// Estado de la consulta de la racha, independiente de la de frecuencia.
export const STREAK_LOAD_STATUS = Object.freeze({
  LOADING: 'LOADING',
  READY: 'READY',
  INVALID_RESPONSE: 'INVALID_RESPONSE',
  CONNECTION_ERROR: 'CONNECTION_ERROR',
  SERVER_ERROR: 'SERVER_ERROR',
  DENIED: 'DENIED',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
});

// Presentación de cada situación de la racha.
export const STREAK_VIEW_KIND = Object.freeze({
  ACTIVE: 'ACTIVE',
  PAUSED: 'PAUSED',
  RESET_BY_CONSUMPTION: 'RESET_BY_CONSUMPTION',
  RESET_BY_ABSENCE: 'RESET_BY_ABSENCE',
  NOT_STARTED: 'NOT_STARTED',
  NOT_CALCULATED: 'NOT_CALCULATED',
});

const days = (count) => (count === 1 ? '1 día' : `${count} días`);

export const STREAK_TEXT = Object.freeze({
  title: 'Racha sin vapear',
  currentLabel: 'Racha actual',
  maximumLabel: 'Máximo histórico',
  days,
  lastResetLabel: 'Último reinicio',
  kind: Object.freeze({
    [STREAK_VIEW_KIND.ACTIVE]: Object.freeze({
      badge: 'Racha activa',
      message: (current) => `Llevas ${days(current)} sin vapear. Cada día cuenta.`,
    }),
    [STREAK_VIEW_KIND.PAUSED]: Object.freeze({
      badge: 'Racha en pausa',
      message: (current) =>
        `Tu racha de ${days(current)} está en pausa porque no hay registros recientes. Reportar tu consumo te ayuda a mantenerla.`,
    }),
    [STREAK_VIEW_KIND.RESET_BY_CONSUMPTION]: Object.freeze({
      badge: 'Racha reiniciada',
      message: () =>
        'Tu racha se reinició después de un reporte de consumo. Lo que has logrado no se borra: tu máximo histórico se conserva y cada día sin vapear suma para una nueva racha.',
    }),
    [STREAK_VIEW_KIND.RESET_BY_ABSENCE]: Object.freeze({
      badge: 'Racha reiniciada',
      message: () =>
        'Tu racha se reinició porque pasaron varios días sin registros. Tu máximo histórico se conserva; cuando vuelvas a reportar días sin vapear empezará una nueva racha.',
    }),
    [STREAK_VIEW_KIND.NOT_STARTED]: Object.freeze({
      badge: 'Sin racha activa',
      message: () => 'Aún no tienes una racha activa. Cada día que reportes cero vapeos suma a tu racha.',
    }),
    [STREAK_VIEW_KIND.NOT_CALCULATED]: Object.freeze({
      badge: 'Sin calcular',
      message: () =>
        'Todavía no hay una racha calculada. Cuando se calcule, aquí verás tus días sin vapear y tu máximo histórico.',
    }),
  }),
  breakCause: Object.freeze({
    [STREAK_BREAK_CAUSE.CONSUMPTION]: 'por un reporte de consumo',
    [STREAK_BREAK_CAUSE.PROLONGED_ABSENCE]: 'por varios días sin registros',
  }),
});

/*
 * Avisos del cálculo. Solo `CALCULANDO` afirma que hay un cálculo en
 * curso; sin cálculo registrado no se habla de «últimos resultados».
 */
export const STREAK_INDICATOR_NOTICE = Object.freeze({
  [INDICATOR_STATE.CALCULATING]: Object.freeze({
    withCalculation: Object.freeze({
      tone: NOTICE_TONE.INFO,
      title: 'Estamos calculando tu racha',
      text: 'Lo que ves corresponde al último cálculo registrado y puede no incluir todavía tus reportes más recientes.',
    }),
    withoutCalculation: Object.freeze({
      tone: NOTICE_TONE.INFO,
      title: 'Estamos calculando tu racha',
      text: 'Todavía no hay un cálculo registrado. Tu racha aparecerá aquí cuando termine.',
    }),
  }),
  [INDICATOR_STATE.OUTDATED]: Object.freeze({
    withCalculation: Object.freeze({
      tone: NOTICE_TONE.WARNING,
      title: 'Tu racha puede no estar al día',
      text: 'Corresponde al último cálculo registrado y puede no incluir tus reportes más recientes.',
    }),
    withoutCalculation: Object.freeze({
      tone: NOTICE_TONE.WARNING,
      title: 'Tu racha puede no estar al día',
      text: 'No hay una fecha de cálculo registrada y puede no incluir tus reportes más recientes.',
    }),
  }),
  [INDICATOR_STATE.CALCULATION_ERROR]: Object.freeze({
    withCalculation: Object.freeze({
      tone: NOTICE_TONE.DANGER,
      title: 'No pudimos actualizar tu racha',
      text: 'Se muestra la del último cálculo registrado, que puede no incluir tus reportes más recientes.',
    }),
    withoutCalculation: Object.freeze({
      tone: NOTICE_TONE.DANGER,
      title: 'No pudimos calcular tu racha',
      text: 'Todavía no hay un cálculo registrado de tu racha.',
    }),
  }),
  [INDICATOR_STATE.UPDATED]: Object.freeze({
    withCalculation: null,
    withoutCalculation: null,
  }),
});

export const STREAK_ERROR_TEXT = Object.freeze({
  denied: 'No tienes acceso a esta consulta con tu sesión actual.',
  failure: 'No pudimos cargar tu racha.',
  invalid: 'Recibimos una respuesta de la racha que no pudimos interpretar.',
});
