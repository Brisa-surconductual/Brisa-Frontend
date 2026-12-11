import { API_ERROR_CLIENTE } from '@/shared/utils/apiError.js';

import { ACCESS_MODE, ACCESS_MODE_ERROR } from '../types/accessMode.js';

const MODES = Object.values(ACCESS_MODE);

const ERROR_MESSAGE = Object.freeze({
  [ACCESS_MODE_ERROR.ROLE_NOT_ALLOWED]:
    'Solo la coordinación de psicología puede cambiar la modalidad.',
  [ACCESS_MODE_ERROR.INVALID_CSRF]:
    'Tu sesión no es válida. Vuelve a iniciar sesión.',
  [API_ERROR_CLIENTE.SIN_CONEXION]:
    'No hay conexión con el servidor. Inténtalo de nuevo.',
});

const UNKNOWN_ERROR = 'No se pudo completar la operación con la modalidad.';

// GET del backend → modalidad de la interfaz. Lanza si no la reconoce.
export function normalizeAccessMode(raw) {
  if (!MODES.includes(raw?.modalidad))
    throw new Error('La modalidad de acceso recibida no es válida.');

  return Object.freeze({
    mode: raw.modalidad,
    updatedAt: raw.fecha_actualizacion ?? null,
    updatedBy: raw.actualizado_por ?? null,
  });
}

export const otherAccessMode = (mode) =>
  mode === ACCESS_MODE.OPEN ? ACCESS_MODE.BY_PERMISSION : ACCESS_MODE.OPEN;

const CONFIRMATION = Object.freeze({
  [ACCESS_MODE.BY_PERMISSION]: Object.freeze({
    title: '¿Exigir permiso para el acceso individual?',
    description:
      'Los administrativos sin permiso vigente perderán el acceso de inmediato a la información individual de los participantes.',
    confirmText: 'Exigir permiso',
  }),
  [ACCESS_MODE.OPEN]: Object.freeze({
    title: '¿Abrir el acceso individual?',
    description:
      'Todo el equipo administrativo podrá consultar de inmediato la información individual. Los permisos otorgados se conservan.',
    confirmText: 'Abrir acceso',
  }),
});

export const confirmationFor = (targetMode) => CONFIRMATION[targetMode];

export function accessModeErrorMessage(error) {
  const text = typeof error?.mensaje === 'string' ? error.mensaje.trim() : '';
  if (text && error.codigo !== API_ERROR_CLIENTE.DESCONOCIDO) return text;
  return ERROR_MESSAGE[error?.codigo] ?? UNKNOWN_ERROR;
}
