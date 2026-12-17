import {
  CircleAlert,
  CircleCheck,
  CloudOff,
  Info,
  RefreshCw,
  ServerCrash,
  ShieldX,
  TriangleAlert,
  WifiOff,
} from 'lucide-react';

import {
  THRESHOLD_LOAD_STATUS as L,
  THRESHOLD_SAVE_RESULT as R,
} from '../types/thresholdSettings.js';

/*
 * Avisos de la configuración de parámetros (RF-79, RF-136). Cuando el
 * backend envía `message`/`mensaje`, se muestra tal cual (`backend`);
 * `fallback` solo se usa si no llegó texto. `note` es una aclaración
 * propia que se muestra aparte, sin alterar el mensaje del backend.
 */
const notice = (tone, icon, title, fallback, note = '') =>
  Object.freeze({ tone, icon, title, fallback, note });

const RELOAD_NOTE = 'Recarga para ver el valor vigente antes de volver a guardar.';

export const LOAD_NOTICE = Object.freeze({
  [L.DENIED]: notice('danger', ShieldX, 'Sin acceso a la configuración',
    'Tu rol o tu sesión no permiten consultar esta configuración.'),
  [L.UNAVAILABLE]: notice('warning', CloudOff, 'Seguimiento no disponible',
    'El módulo de seguimiento no está disponible en este momento.'),
  [L.CONNECTION_ERROR]: notice('warning', WifiOff, 'Sin conexión',
    'No se pudo contactar al servidor. Revisa tu conexión e inténtalo de nuevo.'),
  [L.INVALID_RESPONSE]: notice('danger', TriangleAlert, 'Respuesta no válida',
    'La respuesta del servidor no trae los 13 parámetros con el formato esperado, así que no se usa.'),
  [L.SERVER_ERROR]: notice('danger', ServerCrash, 'No se pudo cargar la configuración',
    'Ocurrió un error al consultar los parámetros.'),
});

// Con valores ya a la vista, una recarga fallida no los borra.
export const STALE_VALUES_NOTE = 'Los valores mostrados son los de la última consulta correcta.';

export const SAVE_NOTICE = Object.freeze({
  [R.APPLIED]: notice('success', CircleCheck, 'Cambio guardado',
    'El nuevo valor está vigente para los cálculos y evaluaciones posteriores.'),
  [R.UNCHANGED]: notice('info', Info, 'Sin cambios', 'El valor ya estaba vigente.'),
  [R.INVALID_VALUE]: notice('danger', CircleAlert, 'Valor no válido',
    'El valor ingresado no es válido para este umbral.'),
  [R.REJECTED]: notice('danger', CircleAlert, 'No se guardó el cambio',
    'El servidor rechazó la solicitud.'),
  [R.DENIED]: notice('danger', ShieldX, 'Sin permiso para guardar',
    'Tu rol o tu sesión no permiten cambiar esta configuración.'),
  [R.NOT_FOUND]: notice('warning', TriangleAlert, 'Parámetro no disponible',
    'El tipo de umbral seleccionado no existe.', RELOAD_NOTE),
  [R.CONFLICT]: notice('warning', TriangleAlert, 'La configuración cambió en otra sesión',
    'El valor del parámetro cambió.',
    'Recarga para ver el valor vigente; se descartará el valor que escribiste para este parámetro.'),
  [R.SERVER_ERROR]: notice('danger', ServerCrash, 'No se pudo confirmar el cambio',
    'Ocurrió un error en el servidor.', RELOAD_NOTE),
  [R.CONNECTION_ERROR]: notice('warning', WifiOff, 'No se pudo confirmar el cambio',
    'Se perdió la conexión antes de recibir respuesta: el cambio pudo aplicarse o no.', RELOAD_NOTE),
  [R.INVALID_RESPONSE]: notice('danger', TriangleAlert, 'No se pudo confirmar el cambio',
    'La respuesta del servidor no tiene el formato esperado.', RELOAD_NOTE),
  [R.RELOADED]: notice('info', RefreshCw, 'Valor recargado',
    'Se cargó el valor vigente del servidor. Revísalo antes de volver a guardar.'),
});

// Texto principal: el del backend si llegó; si no, el propio.
export const noticeText = (definition, backendMessage) =>
  typeof backendMessage === 'string' && backendMessage.trim() !== '' ? backendMessage : definition.fallback;
