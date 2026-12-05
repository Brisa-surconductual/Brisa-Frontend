import {
  INTERVALO_EVALUACION_MS,
  MAXIMO_PALABRAS_SUGERIDAS,
  ORIGEN_EVALUACION,
  RUTAS_CON_NUBE,
  RUTAS_CRONOGRAMA,
  RUTA_SOS,
  TITULO_SUGERENCIA,
} from '../types/diario.js';

const esTexto = (valor) => typeof valor === 'string' && valor.trim() !== '';
const sinBarraFinal = (ruta) => ruta.replace(/\/+$/, '');

// Frontera con el backend. Un evento sin título no se muestra ni se responde:
// no se inventan textos. La categoría no se conserva: no se muestra.
export function normalizarSugerencia(data) {
  const palabras = data?.palabras;

  if (
    !esTexto(data?.id_sugerencia) ||
    !Object.hasOwn(TITULO_SUGERENCIA, data.evento_activacion) ||
    !Array.isArray(palabras) ||
    palabras.length === 0 ||
    !palabras.every(esTexto)
  ) {
    return null;
  }

  const maximo = Number.isInteger(data.max_seleccion)
    ? data.max_seleccion
    : MAXIMO_PALABRAS_SUGERIDAS;

  return {
    idSugerencia: data.id_sugerencia,
    evento: data.evento_activacion,
    palabras,
    maxSeleccion: Math.min(Math.max(maximo, 1), MAXIMO_PALABRAS_SUGERIDAS),
  };
}

// El backend rechaza `palabras_seleccionadas` en IGNORADA, aunque vaya vacía.
export function cuerpoRespuesta(palabras) {
  return palabras
    ? { estado: 'ACEPTADA', palabras_seleccionadas: palabras }
    : { estado: 'IGNORADA' };
}

// Al llegar al máximo no entran más; quitar siempre se puede.
export function alternarPalabra(seleccion, palabra, maximo) {
  if (seleccion.includes(palabra)) {
    return seleccion.filter((otra) => otra !== palabra);
  }

  return seleccion.length < maximo ? [...seleccion, palabra] : seleccion;
}

export function textoPrecarga(palabras) {
  return palabras.length ? `${palabras.join(' ')} ` : '';
}

// Lo que «Nueva entrada» recibe por estado de ruta (se valida: viene del
// historial del navegador).
export function leerPrecarga(estado) {
  const palabras = estado?.palabrasSugeridas;
  const validas =
    Array.isArray(palabras) &&
    palabras.length <= MAXIMO_PALABRAS_SUGERIDAS &&
    palabras.every(esTexto);

  return {
    texto: validas ? textoPrecarga(palabras) : '',
    idSugerencia: esTexto(estado?.idSugerencia) ? estado.idSugerencia : null,
  };
}

export function debeEvaluar(origen, ahora, ultima) {
  return (
    ultima === null ||
    origen === ORIGEN_EVALUACION.LOGIN ||
    origen === ORIGEN_EVALUACION.CHAT ||
    ahora - ultima >= INTERVALO_EVALUACION_MS
  );
}

export const rutaPermiteNube = (ruta) =>
  RUTAS_CON_NUBE.includes(sinBarraFinal(ruta));

export const esRutaCronograma = (ruta) =>
  RUTAS_CRONOGRAMA.includes(sinBarraFinal(ruta));

export const esRutaSos = (ruta) => sinBarraFinal(ruta) === RUTA_SOS;
