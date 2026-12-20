// Banco de mensajes de notificación (RF-84 a RF-86).
export const MESSAGE_TYPES = Object.freeze([
  { value: 'RECORDATORIO_USO', label: 'Recordatorio de uso' },
  { value: 'PREVENCION_RECAIDA', label: 'Prevención de recaída' },
  { value: 'MOTIVACIONAL', label: 'Motivacional' },
  { value: 'ACOMPANAMIENTO_EMOCIONAL', label: 'Acompañamiento emocional' },
  { value: 'RACHA_EN_PAUSA', label: 'Racha en pausa' },
  { value: 'CELEBRACION_LOGRO', label: 'Celebración de logro' },
]);

export const DELIVERY_MOMENTS = Object.freeze([
  { value: 'MANANA', label: 'Mañana' },
  { value: 'TARDE', label: 'Tarde' },
  { value: 'NOCHE', label: 'Noche' },
  { value: 'FIN_DE_SEMANA', label: 'Fin de semana' },
]);

export const MESSAGE_STATE = Object.freeze({
  ACTIVE: 'ACTIVO',
  INACTIVE: 'INACTIVO',
});

export const MAX_CONTENT_LENGTH = 160;
// Regla de voz (RF-84). El push se ve completo con el celular bloqueado y no
// hay texto alternativo: todo mensaje debe ser apto para verse así.
export const CONTENT_HELP_TEXT =
  'Escribe como Brisa: en primera persona, tuteando y con frases cortas, ' +
  'sin culpa, regaño, presión ni urgencia. El mensaje se ve completo con el ' +
  'celular bloqueado: no menciones vapeo, consumo, recaída, días sin ' +
  'consumo ni estado de ánimo.';
export const PAGE_SIZE = 20;
