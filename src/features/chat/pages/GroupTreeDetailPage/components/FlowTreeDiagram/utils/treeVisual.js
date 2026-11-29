// RF-25 · Apariencia del "Flujo del árbol": cálculos puros de estilo y de
// texto accesible. Solo usan los datos de `buildTreeLayout` y de
// `salidasOrdenadasDeNodo`; no cambian posiciones ni reglas.
import { TIPO_RAMA } from '../buildTreeLayout.js';

export const GROSOR_RAIZ = 4.5;
export const GROSOR_HOJA = 1.5;
const DESCENSO_POR_FILA = 0.6;

// Grosor de una rama según la profundidad de su origen: gruesa cerca de la
// raíz y cada vez más fina hacia las hojas, como un árbol real.
export function grosorRama(filaOrigen) {
  const fila =
    typeof filaOrigen === 'number' &&
    Number.isFinite(filaOrigen) &&
    filaOrigen > 0
      ? filaOrigen
      : 0;
  return Math.max(GROSOR_HOJA, GROSOR_RAIZ - fila * DESCENSO_POR_FILA);
}

export const TIPO_HOJA = Object.freeze({
  INICIAL: 'INICIAL',
  INTERMEDIO: 'INTERMEDIO',
  FINAL: 'FINAL',
  HUERFANO: 'HUERFANO',
});

// Sin conexión manda sobre todo lo demás: es lo que impide publicar.
export function tipoHoja(nodo, huerfano) {
  if (huerfano) return TIPO_HOJA.HUERFANO;
  if (nodo?.esNodoInicial) return TIPO_HOJA.INICIAL;
  if (nodo?.esNodoFinal) return TIPO_HOJA.FINAL;
  return TIPO_HOJA.INTERMEDIO;
}

// Rótulo visible y anunciado de cada tipo de hoja (el color nunca es la
// única señal).
export function rotuloHoja(nodo, huerfano) {
  switch (tipoHoja(nodo, huerfano)) {
    case TIPO_HOJA.HUERFANO:
      return 'Sin conexión';
    case TIPO_HOJA.INICIAL:
      return 'Nodo inicial';
    case TIPO_HOJA.FINAL:
      return 'Nodo final';
    default:
      return nodo?.tipoNodo || 'Nodo';
  }
}

// Papel de la hoja en el árbol (la tarjeta ya muestra el tipo de nodo aparte).
export function papelHoja(nodo, huerfano) {
  return tipoHoja(nodo, huerfano) === TIPO_HOJA.INTERMEDIO
    ? 'Nodo intermedio'
    : rotuloHoja(nodo, huerfano);
}

// Texto de una salida para lectores de pantalla y para la tarjeta:
// orden de evaluación, regla completa y destino.
export function describirSalida(salida) {
  if (salida.esImplicita)
    return `Automática (siguiente por orden) → ${salida.destino}`;
  if (salida.esPorDefecto)
    return `Por defecto: ${salida.regla} → ${salida.destino}`;
  return `${salida.orden}. ${salida.regla} → ${salida.destino}`;
}

export function describirSalidas(salidas, nodo) {
  if (nodo?.esNodoFinal) return 'Cierra el flujo.';
  if (!salidas || salidas.length === 0) return 'Sin transiciones de salida.';
  const total = salidas.length === 1 ? '1 salida' : `${salidas.length} salidas`;
  return `${total}: ${salidas.map(describirSalida).join('; ')}.`;
}

// Anuncio (aria-live) al seleccionar una hoja.
export function anuncioHoja(nodo, huerfano, salidas) {
  if (!nodo) return '';
  return `Hoja seleccionada: ${rotuloHoja(nodo, huerfano)}, ${nodo.etiqueta}. ${describirSalidas(salidas, nodo)}`;
}

// Regla completa de una rama (la etiqueta visible va recortada): orden de
// evaluación y tipo de transición incluidos.
export function textoCompletoRama(arista, ordenEvaluacion) {
  if (arista.tipo === TIPO_RAMA.POR_DEFECTO) {
    return `Por defecto: ${arista.titulo}`;
  }
  if (arista.tipo === TIPO_RAMA.IMPLICITA) {
    return `Automática: ${arista.titulo}`;
  }
  return Number.isInteger(ordenEvaluacion)
    ? `${ordenEvaluacion}. ${arista.titulo}`
    : arista.titulo;
}
