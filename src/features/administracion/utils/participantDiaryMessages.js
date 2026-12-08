import {
  AlertTriangle,
  CloudOff,
  FileWarning,
  ServerCrash,
  ShieldAlert,
  ShieldX,
  UserX,
} from 'lucide-react';

import { DIARY_QUERY_STATUS as S } from '../types/participantDiary.js';

/*
 * Avisos de los estados sin datos de la consulta del diario (RF-48,
 * RF-52). El título es de la interfaz; el texto visible es el `mensaje`
 * del backend cuando llega y, si no, el texto de respaldo. Ninguno
 * incluye contenido del diario.
 */
const TEXT_NO_CONNECTION = 'No hay conexión. Revisa tu internet e inténtalo de nuevo.';
const TEXT_UNEXPECTED = 'Ocurrió un error inesperado. Inténtalo de nuevo.';

const notice = (tone, icon, title, fallback) => Object.freeze({ tone, icon, title, fallback });

export const DIARY_NOTICE = Object.freeze({
  [S.INVALID_REQUEST]: notice(
    'warning', FileWarning, 'Parámetros no válidos',
    'Los parámetros de la consulta del diario no son válidos. Revisa los filtros.',
  ),
  [S.DENIED]: notice(
    'warning', ShieldX, 'Acceso denegado',
    'No tiene permiso para consultar esta información.',
  ),
  // Mismo aviso para participante inexistente y sin consentimiento vigente.
  [S.NOT_AVAILABLE]: notice(
    'neutral', UserX, 'Participante no disponible',
    'El participante no está disponible.',
  ),
  [S.AUDIT_FAILURE]: notice(
    'danger', ShieldAlert, 'Consulta no registrada',
    'No fue posible registrar la consulta en la bitácora de auditoría. Por eso no se muestra ninguna entrada.',
  ),
  [S.UNAVAILABLE]: notice(
    'warning', ServerCrash, 'Consulta temporalmente no disponible',
    'No fue posible consultar el diario en este momento.',
  ),
  [S.CONNECTION_ERROR]: notice('warning', CloudOff, 'Sin conexión', TEXT_NO_CONNECTION),
  [S.INVALID_RESPONSE]: notice(
    'danger', AlertTriangle, 'Respuesta no válida',
    'La respuesta del servidor no corresponde a la consulta o no tiene el formato esperado. Por seguridad no se muestra información parcial.',
  ),
  [S.SERVER_ERROR]: notice('danger', AlertTriangle, 'Consulta no disponible', TEXT_UNEXPECTED),
});

// Errores del cliente (conexión o respuesta inválida) usan siempre su texto propio.
const CLIENT_STATUSES = Object.freeze([S.CONNECTION_ERROR, S.INVALID_RESPONSE]);

export function diaryNoticeText(status, message) {
  const fallback = DIARY_NOTICE[status]?.fallback ?? TEXT_UNEXPECTED;

  if (CLIENT_STATUSES.includes(status)) return fallback;

  return typeof message === 'string' && message.trim() !== '' ? message : fallback;
}
