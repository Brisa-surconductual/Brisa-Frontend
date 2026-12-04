import { API_ERROR_CLIENTE, toApiError } from '@/shared/utils/apiError.js';

import { TEXTO_HISTORIAL } from '../types/diario.js';

import { ACCION_ERROR } from './entradaDiario.js';

export const FILTROS_VACIOS = Object.freeze({
  fechaInicio: '',
  fechaFin: '',
  codigoEstado: '',
  nivel: '',
});

export const ESTADO_LISTA = Object.freeze({
  LISTA: 'LISTA',
  VACIO: 'VACIO',
  SIN_RESULTADOS: 'SIN_RESULTADOS',
  FUERA_DE_RANGO: 'FUERA_DE_RANGO',
});

// Un año a medio teclear en un campo de fecha llega como 0002, 0020 o 0202.
const FECHA_COMPLETA = /^[1-9]\d{3}-\d{2}-\d{2}$/;
const fechaCompleta = (valor) => valor === '' || FECHA_COMPLETA.test(valor);

export const fechasCompletas = ({ fechaInicio, fechaFin }) =>
  fechaCompleta(fechaInicio) && fechaCompleta(fechaFin);

// AAAA-MM-DD se compara como texto: sin `new Date` ni zonas horarias.
export const rangoInvalido = ({ fechaInicio, fechaFin }) =>
  fechasCompletas({ fechaInicio, fechaFin }) &&
  fechaInicio !== '' &&
  fechaFin !== '' &&
  fechaInicio > fechaFin;

export const hayFiltros = (filtros) =>
  Object.keys(FILTROS_VACIOS).some((campo) => filtros[campo] !== '');

export const mismosFiltros = (a, b) =>
  Object.keys(FILTROS_VACIOS).every((campo) => a[campo] === b[campo]);

// Lista blanca: nunca `limit` (lo fija el servidor) ni `id_usuario` (RF-48).
export function construirParametrosHistorial({
  offset,
  fechaInicio,
  fechaFin,
  codigoEstado,
  nivel,
}) {
  return {
    offset,
    ...(fechaInicio ? { fecha_inicio: fechaInicio } : {}),
    ...(fechaFin ? { fecha_fin: fechaFin } : {}),
    ...(codigoEstado ? { codigo_estado: codigoEstado } : {}),
    ...(nivel ? { nivel_deseo_consumo: Number(nivel) } : {}),
  };
}

export function normalizeHistorial(data) {
  const { items, total, offset, limit } = data ?? {};

  if (
    !Array.isArray(items) ||
    !Number.isInteger(total) ||
    !Number.isInteger(offset) ||
    !Number.isInteger(limit) ||
    limit < 1
  ) {
    // Sin estos datos no se puede paginar: fallo de carga genérico.
    throw toApiError({ response: { status: 500, data: {} } });
  }

  return {
    items: items.map((item) => ({
      id: item.id_entrada,
      texto: item.contenido_texto,
      etiquetaEstado: item.estado_emocional?.etiqueta ?? '',
      nivel: item.nivel_deseo_consumo,
      noSeguro: item.deseo_no_seguro === true,
      fechaHoraRegistro: item.fecha_hora_registro,
    })),
    total,
    offset,
    limit,
  };
}

export function paginacion({ total, offset, limit }) {
  const actual = Math.floor(offset / limit) + 1;
  const totalPaginas = Math.ceil(total / limit);

  return {
    actual,
    totalPaginas,
    limit,
    hayAnterior: actual > 1,
    haySiguiente: actual < totalPaginas,
  };
}

export function estadoDeLista({ items, total }, conFiltros) {
  if (items.length > 0) return ESTADO_LISTA.LISTA;
  if (total > 0) return ESTADO_LISTA.FUERA_DE_RANGO;

  return conFiltros ? ESTADO_LISTA.SIN_RESULTADOS : ESTADO_LISTA.VACIO;
}

// Con `codigo` del backend, su `mensaje`; sin él, el texto de carga de RF-47.
export function vistaDeErrorHistorial(error) {
  const sinCodigo = Object.values(API_ERROR_CLIENTE).includes(error.codigo);

  return {
    accion: error.status === 401 ? ACCION_ERROR.LOGIN : null,
    error: {
      codigo: error.codigo,
      mensaje: sinCodigo ? TEXTO_HISTORIAL.FALLO_CARGA : error.mensaje,
      reintentable: error.reintentable,
    },
  };
}

const FORMATO_BOGOTA = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'America/Bogota',
  dateStyle: 'long',
  timeStyle: 'short',
});

export function formatearFechaHoraBogota(iso) {
  const fecha = new Date(iso);

  return Number.isNaN(fecha.getTime()) ? '' : FORMATO_BOGOTA.format(fecha);
}
