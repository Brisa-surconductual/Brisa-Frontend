import { ESTADO_CONVERSACION } from './conversationState.js';

// RF-49: aviso al salir de una sesión completada. Las features no se
// importan entre sí: el mismo texto vive en `features/diario` y una prueba
// en cada lado lo fija.
export const EVENTO_SALIDA_COMPLETADA = 'brisa:chat-sesion-completada-salida';

export function avisarSalidaCompletada(estado, destino = window) {
  if (estado !== ESTADO_CONVERSACION.COMPLETADA) return;

  destino.dispatchEvent(new CustomEvent(EVENTO_SALIDA_COMPLETADA));
}
