import { useEffect, useMemo, useReducer } from 'react';

import {
  hojaActual,
  opcionesDeNodo,
  puedeRetroceder,
  RECORRIDO_INICIAL,
  recorridoReducer,
  salidaUnica,
} from '../utils/treeWalk.js';

/*
 * RF-25 · Modo presentación: hoja seleccionada y ruta seguida. Toda la
 * lógica está en `recorridoReducer` (puro); este hook solo la conecta con
 * los nodos y transiciones actuales.
 */
export function useTreePresentation({ nodos, transiciones }) {
  const [estado, dispatch] = useReducer(recorridoReducer, RECORRIDO_INICIAL);

  const porId = useMemo(
    () => new Map((nodos ?? []).map((nodo) => [nodo.id, nodo])),
    [nodos],
  );

  // Tras recargar el árbol (p. ej. después de editar), la ruta conserva
  // solo los nodos que siguen existiendo.
  useEffect(() => {
    dispatch({ type: 'SINCRONIZAR', ids: [...porId.keys()] });
  }, [porId]);

  const nodo = porId.get(hojaActual(estado)) ?? null;
  const opciones = useMemo(
    () => opcionesDeNodo(nodo, nodos, transiciones, estado.historial),
    [nodo, nodos, transiciones, estado.historial],
  );

  return {
    nodo,
    historial: estado.historial,
    opciones,
    siguiente: salidaUnica(opciones),
    puedeRetroceder: puedeRetroceder(estado),
    seleccionar: (id) => dispatch({ type: 'SELECCIONAR', id }),
    avanzar: (destinoId) =>
      dispatch({
        type: 'AVANZAR',
        destinoId,
        destinosPermitidos: opciones.map((opcion) => opcion.destinoId),
      }),
    retroceder: () => dispatch({ type: 'RETROCEDER' }),
    cerrar: () => dispatch({ type: 'CERRAR' }),
  };
}
