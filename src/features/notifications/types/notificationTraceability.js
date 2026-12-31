import { MESSAGE_TYPES } from './notificationMessages.js';

// Trazabilidad de envíos (RF-165). Un código sin texto se muestra tal cual.
export const DELIVERY_STATE_LABELS = Object.freeze({
  GENERADA: 'Generadas',
  PENDIENTE: 'Pendientes',
  ENTREGADA: 'Entregadas',
  FALLIDA: 'Fallidas',
  EXPIRADA: 'Expiradas',
  NO_ENVIADA: 'No enviadas',
  CANCELADA: 'Canceladas',
});

export const DELIVERY_CAUSE_LABELS = Object.freeze({
  LIMITE_DIARIO: 'Se alcanzó el máximo del día',
  INTERVALO_MINIMO: 'No había pasado el tiempo mínimo entre envíos',
  FRANJA_HORARIA: 'Fuera de las franjas horarias',
  SIN_MENSAJE_DISPONIBLE: 'No había un mensaje disponible',
  OPT_OUT_ACTIVO: 'Notificaciones desactivadas por la persona',
  USUARIO_INACTIVO: 'Cuenta inactiva',
  SOS_ACTIVO: 'Había un SOS en curso',
  GRADUACION_SIMBOLICA: 'Silencio por graduación',
  SUSCRIPCION_NO_REGISTRADA: 'Sin dispositivo suscrito',
  SUSCRIPCION_EXPIRADA: 'La suscripción del dispositivo venció',
  SUSCRIPCION_INVALIDA: 'La suscripción del dispositivo no es válida',
  SERVICIO_PUSH_NO_DISPONIBLE: 'El servicio de envío no estaba disponible',
  PUSH_NO_CONFIGURADO: 'El envío push no está configurado',
  PUSH_RECHAZADO: 'El servicio de envío rechazó el aviso',
  MAX_REINTENTOS_ALCANZADO: 'Se agotaron los reintentos',
  PAYLOAD_INVALIDO: 'El contenido del aviso no era válido',
  TTL_SUPERADO: 'Venció antes de entregarse',
  TTL_EXPIRADO_EN_INVOCACION: 'Ya estaba vencida al intentar enviarla',
  TTL_EXPIRADO_EN_REINTENTO: 'Venció mientras se reintentaba',
  BACKLOG_OBSOLETO: 'Quedó en espera más de un día',
});

export const DELIVERY_TYPE_LABELS = Object.freeze(
  Object.fromEntries([
    ...MESSAGE_TYPES.map(({ value, label }) => [value, label]),
    ['NUEVO_ESTUDIANTE', 'Aviso al equipo: nuevo estudiante'],
  ]),
);

export const DEFAULT_PERIOD_DAYS = 14;
