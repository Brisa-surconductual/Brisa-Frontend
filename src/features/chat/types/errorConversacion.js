// Tabla 2.5 del brief: qué hace la página con cada error del envío. El
// texto siempre es el `mensaje` del backend (ADR-0004).
export const ACCION_ERROR_ENVIO = Object.freeze({
  INLINE: 'INLINE',
  DESACTUALIZADO: 'DESACTUALIZADO',
  // RF-37: el estado se recupera con POST /chat/sesiones/iniciar (RF-32).
  RECUPERAR: 'RECUPERAR',
  LOGIN: 'LOGIN',
  REINTENTAR: 'REINTENTAR',
  VOLVER_AL_CHAT: 'VOLVER_AL_CHAT',
  VOLVER_AL_INICIO: 'VOLVER_AL_INICIO',
});

// `codigo` del backend que cambian lo que hace la conversación.
export const CODIGO_ERROR_CONVERSACION = Object.freeze({
  TIPO_ENTRADA_NO_PERMITIDO: 'TIPO_ENTRADA_NO_PERMITIDO',
  SESION_NO_ENCONTRADA: 'SESION_NO_ENCONTRADA',
  NODO_DESACTUALIZADO: 'NODO_DESACTUALIZADO',
});

// RF-30 y RF-32: el estado local ya no coincide con el del servidor. Se
// descarta la respuesta y se vuelven a pedir el nodo actual y el
// historial, que traen la secuencia y la posición vigentes.
export const CODIGOS_RESINCRONIZAR = Object.freeze([
  'SECUENCIA_FUERA_DE_ORDEN',
  'NODO_TERMINAL',
  'SESION_NO_ACTIVA',
  // RF-24/RF-22: el nodo aún no se habilita; al recargar se muestra la espera.
  'NODO_EN_ESPERA_CRONOGRAMA',
]);

// RF-37: la conversación en curso ya no coincide con la guardada. No se
// repite la respuesta: se pide a /iniciar el último estado válido (RF-32).
export const CODIGOS_RECUPERAR = Object.freeze([
  CODIGO_ERROR_CONVERSACION.NODO_DESACTUALIZADO,
  'ESTADO_INCONSISTENTE',
]);
