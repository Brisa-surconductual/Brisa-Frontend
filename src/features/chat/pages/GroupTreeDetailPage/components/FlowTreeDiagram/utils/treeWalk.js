// RF-25 · Recorrido del modo presentación. Sigue las relaciones reales del
// grafo (transiciones explícitas en orden de evaluación y el avance
// implícito solo cuando la regla vigente lo define), nunca la posición
// visual ni el `orden`. Nunca elige una rama por su cuenta: con varias
// salidas, quien presenta decide cuál seguir. "Anterior" vuelve por la ruta
// realmente seguida (historial), así que ciclos y nodos compartidos no se
// confunden.
import { salidasOrdenadasDeNodo } from '../../../../../services/flujosAdmin.js';

// Tope del historial: un ciclo recorrido a mano muchas veces no crece sin fin.
export const HISTORIAL_MAX = 100;

export const RECORRIDO_INICIAL = Object.freeze({
  historial: Object.freeze([]),
});

// Salidas del nodo hacia nodos existentes, en el orden en que el motor las
// evalúa. Cada una indica si su destino ya está en la ruta seguida.
export function opcionesDeNodo(nodo, nodos, transiciones, historial = []) {
  if (!nodo) return [];
  const ids = new Set((nodos ?? []).map((n) => n.id));
  const visitados = new Set(historial);
  return salidasOrdenadasDeNodo(nodo, nodos, transiciones)
    .filter((salida) => ids.has(salida.destinoId))
    .map((salida) => ({
      ...salida,
      // Volver a un nodo ya visitado es legítimo (ciclo), pero se avisa.
      visitado: visitados.has(salida.destinoId),
      esCiclo: salida.destinoId === nodo.id,
    }));
}

// "Siguiente" solo avanza solo cuando hay exactamente una salida.
export function salidaUnica(opciones) {
  return Array.isArray(opciones) && opciones.length === 1 ? opciones[0] : null;
}

export function hojaActual(estado) {
  const { historial } = estado ?? RECORRIDO_INICIAL;
  return historial.length > 0 ? historial[historial.length - 1] : null;
}

export function puedeRetroceder(estado) {
  return (estado?.historial?.length ?? 0) > 1;
}

export function recorridoReducer(estado, accion) {
  switch (accion.type) {
    // Elegir una hoja directamente empieza una ruta nueva desde ella.
    case 'SELECCIONAR':
      return accion.id ? { historial: [accion.id] } : estado;

    // Solo se avanza a un destino que sea salida real de la hoja actual.
    case 'AVANZAR': {
      const permitidos = new Set(accion.destinosPermitidos ?? []);
      if (!hojaActual(estado) || !permitidos.has(accion.destinoId)) {
        return estado;
      }
      const historial = [...estado.historial, accion.destinoId];
      return {
        historial:
          historial.length > HISTORIAL_MAX
            ? historial.slice(historial.length - HISTORIAL_MAX)
            : historial,
      };
    }

    case 'RETROCEDER':
      return puedeRetroceder(estado)
        ? { historial: estado.historial.slice(0, -1) }
        : estado;

    case 'CERRAR':
      return RECORRIDO_INICIAL;

    // El árbol se recargó: se descartan los nodos que ya no existen. Si la
    // hoja actual desapareció, el recorrido termina.
    case 'SINCRONIZAR': {
      const existentes = new Set(accion.ids ?? []);
      const historial = estado.historial.filter((id) => existentes.has(id));
      if (historial.length === estado.historial.length) return estado;
      return existentes.has(hojaActual(estado))
        ? { historial }
        : RECORRIDO_INICIAL;
    }

    default:
      return estado;
  }
}
