import { API_ERROR_CLIENTE } from '@/shared/utils/apiError.js';

import {
  ACCION_ERROR_ENVIO,
  CODIGO_ERROR_CONVERSACION as CODIGO,
  CODIGOS_RECUPERAR,
  CODIGOS_RESINCRONIZAR,
} from '../types/errorConversacion.js';

// Decisiones de la conversación según el error normalizado de `api/`
// (C-ERR-9). Nunca se decide por el texto.

// Qué hace la página con un error del envío.
export function clasificarErrorEnvio(error) {
  const status = error?.status ?? null;
  const codigo = error?.codigo;

  // El 401 llega sin `codigo`: se decide por estado HTTP.
  if (status === 401) return ACCION_ERROR_ENVIO.LOGIN;
  if (CODIGOS_RECUPERAR.includes(codigo)) return ACCION_ERROR_ENVIO.RECUPERAR;
  if (CODIGOS_RESINCRONIZAR.includes(codigo)) {
    return ACCION_ERROR_ENVIO.DESACTUALIZADO;
  }
  // Todo 400 es de validación salvo TIPO_ENTRADA_NO_PERMITIDO (desajuste de
  // A-014): así un código nuevo del backend no bloquea la pantalla.
  if (status === 400 && codigo !== CODIGO.TIPO_ENTRADA_NO_PERMITIDO) {
    return ACCION_ERROR_ENVIO.INLINE;
  }
  // Sin respuesta o 5xx (incluidos SIN_TRANSICION, DESTINO_INVALIDO y
  // ERROR_PERFIL): se reintenta con el mismo idRespuesta (D7).
  if (error?.reintentable === true) return ACCION_ERROR_ENVIO.REINTENTAR;
  if (status === 403 || codigo === CODIGO.SESION_NO_ENCONTRADA) {
    return ACCION_ERROR_ENVIO.VOLVER_AL_CHAT;
  }

  return ACCION_ERROR_ENVIO.VOLVER_AL_INICIO;
}

// RF-37: sin respuesta del servidor (el backend no pudo registrarlo).
export const esSinConexion = (error) =>
  error != null &&
  error.status == null &&
  error.codigo === API_ERROR_CLIENTE.SIN_CONEXION;

// §2.4 de FE-M03-03: única acción del GET que depende del `codigo`.
export const esSesionNoEncontrada = (error) =>
  error?.codigo === CODIGO.SESION_NO_ENCONTRADA;

export const esNodoDesactualizado = (error) =>
  error?.codigo === CODIGO.NODO_DESACTUALIZADO;

// RF-37: el estado se recupera con /iniciar.
export const requiereRecuperacion = (error) =>
  CODIGOS_RECUPERAR.includes(error?.codigo);
