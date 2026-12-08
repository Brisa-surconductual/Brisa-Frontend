import {
  MAXIMO_PALABRAS_SUGERIDAS,
  RUTAS_CON_NUBE,
  TITULO_SUGERENCIA,
} from '../types/diario.js';

const RUTA_CONVERSACION =
  /^\/app\/estudiante\/chat\/(sesion|sin-conexion)\/[^/]+/;

const esTexto = (valor) => typeof valor === 'string' && valor.trim() !== '';
const esPeso = (valor) => Number.isInteger(valor) && valor >= 1 && valor <= 5;

// Sin peso aprobado por psicología el tamaño es decorativo. Sale de la propia
// palabra para que no cambie al recargar.
function pesoDecorativo(palabra) {
  const suma = [...palabra].reduce((total, c) => total + c.codePointAt(0), 0);

  return 2 + (suma % 3);
}

// Frontera con el backend. La categoría no se conserva: no se muestra.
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

  const pesos = new Map(
    data.palabras_detalle?.map(({ palabra, peso }) => [palabra, peso]),
  );
  const maximo = data.max_seleccion ?? MAXIMO_PALABRAS_SUGERIDAS;

  return {
    idSugerencia: data.id_sugerencia,
    evento: data.evento_activacion,
    palabras: palabras.map((palabra) => {
      const peso = pesos.get(palabra);

      return { palabra, peso: esPeso(peso) ? peso : pesoDecorativo(palabra) };
    }),
    maxSeleccion: Math.min(maximo, MAXIMO_PALABRAS_SUGERIDAS),
  };
}

// RF-49: al llegar al máximo no entran más; quitar siempre se puede.
export function alternarPalabra(seleccion, palabra, maximo) {
  if (seleccion.includes(palabra)) {
    return seleccion.filter((otra) => otra !== palabra);
  }

  return seleccion.length < maximo ? [...seleccion, palabra] : seleccion;
}

// Texto inicial de «Nueva entrada». Se valida: el estado de ruta vive en el
// historial del navegador.
export function textoPrecargado(palabras) {
  const validas =
    Array.isArray(palabras) &&
    palabras.length > 0 &&
    palabras.length <= MAXIMO_PALABRAS_SUGERIDAS &&
    palabras.every(esTexto);

  return validas ? `${palabras.join(', ')} ` : '';
}

export const rutaMuestraNube = (ruta) =>
  RUTAS_CON_NUBE.includes(ruta.replace(/\/+$/, ''));

export const esConversacion = (ruta) => RUTA_CONVERSACION.test(ruta);
