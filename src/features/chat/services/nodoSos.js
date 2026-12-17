/*
 * RF-43: el primer nodo del flujo SOS es la pregunta fija del deseo de vapear.
 * El backend lo crea con el borrador y rechaza la publicación si cambia de
 * forma, así que el editor la bloquea.
 */
import { NODO_INICIAL_SOS } from '../types/sos.js';

const SIN_BLOQUEOS = Object.freeze({ respuesta: false, marcas: false });

function tieneFormaFija(nodo) {
  const { entrada, variable } = nodo.contenido ?? {};

  return (
    nodo.esNodoFinal !== true &&
    entrada?.tipo === NODO_INICIAL_SOS.tipo &&
    entrada.min === NODO_INICIAL_SOS.min &&
    entrada.max === NODO_INICIAL_SOS.max &&
    entrada.obligatorio === false &&
    variable?.codigo === NODO_INICIAL_SOS.variable
  );
}

/*
 * `nodo` es el que se está editando (`null` al crear). `respuesta` bloquea la
 * pregunta y su variable; `marcas`, las casillas inicial y final; `inicial`,
 * solo la casilla inicial porque el flujo ya tiene uno.
 */
export function bloqueosNodoSos({ esSos, nodos = [], nodo = null }) {
  if (!esSos) return SIN_BLOQUEOS;

  if (nodo?.esNodoInicial) {
    // Mal configurado: debe poder corregirse.
    return tieneFormaFija(nodo)
      ? Object.freeze({ respuesta: true, marcas: true })
      : SIN_BLOQUEOS;
  }

  return nodos.some((item) => item.esNodoInicial)
    ? Object.freeze({ ...SIN_BLOQUEOS, inicial: true })
    : SIN_BLOQUEOS;
}
