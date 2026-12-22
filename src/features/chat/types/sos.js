/*
 * RF-43: protocolo SOS «Tengo ganas de vapear». Valores del contrato del
 * backend (Brisa-Backend, docs/CONTRATO_RF43_SOS_CRAVING.md). Los textos
 * son de la interfaz; los valores, del backend.
 */

export const SOS_PATH = '/app/estudiante/sos';

export const SOS_ADMIN_PATH = '/app/administrativo/chat/sos';

// Modalidad del flujo SOS en el backend. No es una modalidad del estudiante,
// por eso no está en MODALIDAD.
export const MODALIDAD_FLUJO_SOS = 'SOS';

// Forma fija del primer nodo (contrato RF-43 del backend).
export const NODO_INICIAL_SOS = Object.freeze({
  tipo: 'ESCALA',
  min: 0,
  max: 10,
  variable: 'NIVEL_CRAVING',
});

export const GUIA_FLUJO_SOS = Object.freeze([
  'El primer nodo ya viene creado: «Del 0 al 10, ¿qué tan fuerte es tu deseo de vapear ahora?», con escala de 0 a 10, que el estudiante puede no contestar. Puedes cambiar su texto.',
  'Desde ese nodo crea una transición hacia el primer ejercicio, para cualquier respuesta.',
  'Sigue con los ejercicios cortos (respiración, distracción, recordatorio de motivos) y marca el último como nodo final.',
  'Todo el recorrido dura como máximo 60 segundos, incluida la pregunta.',
  'El flujo SOS no usa contenido del cronograma ni captura el perfil clínico.',
]);

// Ampliación B: módulo desde el que se oprimió el botón.
export const MODULO_ORIGEN_SOS = Object.freeze({
  CHAT: 'CHAT',
  DIARIO: 'DIARIO',
  CRONOGRAMA: 'CRONOGRAMA',
  CONTENIDO: 'CONTENIDO',
  PERFIL: 'PERFIL',
  OTRO: 'OTRO',
});

// Motivo con el que el cliente pide el cierre. El estado final lo decide
// el backend (con su reloj y el estado real de la sesión SOS).
export const MOTIVO_FINALIZACION_SOS = Object.freeze({
  COMPLETADA: 'COMPLETADA',
  CERRADA_POR_USUARIO: 'CERRADA_POR_USUARIO',
  TIEMPO_AGOTADO: 'TIEMPO_AGOTADO',
});

// RF-43 v2.0: estados finales del contrato. EXPIRADA ya no existe (el
// cierre por tiempo devuelve INCOMPLETA).
export const ESTADO_INTERVENCION_SOS = Object.freeze({
  COMPLETA: 'COMPLETA',
  INCOMPLETA: 'INCOMPLETA',
});

export const ESTADO_INTERVENCION_SOS_LABEL = Object.freeze({
  [ESTADO_INTERVENCION_SOS.COMPLETA]: 'Ejercicio completado',
  [ESTADO_INTERVENCION_SOS.INCOMPLETA]: 'Ejercicio terminado antes del final',
});

// RF-43 v2.0: acción explícita para no contestar la pregunta inicial del
// deseo de vapear (escala opcional). Envía `valor: null`; el frontend
// nunca supone un nivel.
export const TEXTO_OMITIR_DESEO_SOS = 'Prefiero no responder';

// Códigos de error del contrato RF-43 (se decide por `codigo`).
export const CODIGO_ERROR_SOS = Object.freeze({
  SIN_FLUJO_SOS: 'SIN_FLUJO_SOS',
  INTERVENCION_EN_CURSO: 'INTERVENCION_EN_CURSO',
  INTERVENCION_NO_ENCONTRADA: 'INTERVENCION_NO_ENCONTRADA',
  INTERVENCION_FINALIZADA: 'INTERVENCION_FINALIZADA',
  TIEMPO_AGOTADO: 'TIEMPO_AGOTADO',
});

// Situación de la intervención en la interfaz.
export const FASE_SOS = Object.freeze({
  // La pestaña no tiene una intervención en memoria (p. ej. tras F5).
  SIN_INTERVENCION: 'SIN_INTERVENCION',
  ACTIVANDO: 'ACTIVANDO',
  ERROR_ACTIVACION: 'ERROR_ACTIVACION',
  EN_CURSO: 'EN_CURSO',
  FINALIZANDO: 'FINALIZANDO',
  ERROR_FINALIZACION: 'ERROR_FINALIZACION',
  FINALIZADA: 'FINALIZADA',
});

// Qué hace la pantalla con un error al enviar una respuesta.
export const ACCION_ERROR_ENVIO_SOS = Object.freeze({
  // 400: el formulario sigue editable con el mensaje del backend.
  INLINE: 'INLINE',
  // Sin respuesta o 5xx: se reenvía el mismo cuerpo (mismo id_interaccion).
  REINTENTAR: 'REINTENTAR',
  // Cualquier otro: no se puede seguir respondiendo; queda cerrar.
  BLOQUEADO: 'BLOQUEADO',
});
