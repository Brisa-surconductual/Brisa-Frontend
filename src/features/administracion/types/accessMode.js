/*
 * Modalidad global de acceso individual (RF-04, RF-145). Los valores son los
 * de `administrativo.modalidad_acceso_individual_enum`.
 */
export const ACCESS_MODE = Object.freeze({
  OPEN: 'ABIERTA',
  BY_PERMISSION: 'POR_PERMISO',
});

export const ACCESS_MODE_LABEL = Object.freeze({
  [ACCESS_MODE.OPEN]: 'Acceso abierto',
  [ACCESS_MODE.BY_PERMISSION]: 'Acceso por permiso',
});

export const ACCESS_MODE_DESCRIPTION = Object.freeze({
  [ACCESS_MODE.OPEN]:
    'Todo el equipo administrativo puede consultar la información individual de los participantes.',
  [ACCESS_MODE.BY_PERMISSION]:
    'Los administrativos solo consultan la información individual de los participantes para los que tienen permiso.',
});

// Rechazos 403 del cambio, por `codigo`.
export const ACCESS_MODE_ERROR = Object.freeze({
  ROLE_NOT_ALLOWED: 'SIN_PERMISO_CAMBIAR_MODALIDAD',
  INVALID_CSRF: 'CSRF_TOKEN_INVALIDO',
});
