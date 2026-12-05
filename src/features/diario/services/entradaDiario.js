import { API_ERROR_CLIENTE } from '@/shared/utils/apiError.js';

import { CODIGO_DIARIO, ESCALA_DESEO, TEXTO_DIARIO } from '../types/diario.js';

import { contarPalabras } from './conteoPalabras.js';

// Mismos textos que el RF, antes de enviar (RF-40, RF-42, RF-45, RF-103).
export function validarEntrada({
  texto,
  codigoEstado,
  nivel,
  noSeguro,
  limite,
}) {
  const palabras = contarPalabras(texto);
  const errores = {};

  if (palabras === 0) errores.texto = TEXTO_DIARIO.VACIO;
  else if (palabras > limite) errores.texto = TEXTO_DIARIO.SOBRE_LIMITE;

  if (!codigoEstado) errores.estado = TEXTO_DIARIO.SIN_ESTADO;

  if (!noSeguro && !ESCALA_DESEO.includes(nivel)) {
    errores.deseo = TEXTO_DIARIO.SIN_DESEO;
  }

  return errores;
}

// Frontera con el backend: solo viajan estos campos (RF-44: nunca fecha,
// hora ni id_usuario). Con «No estoy seguro» no se envía nivel (RF-103).
export function normalizeEntradaRequest({
  texto,
  codigoEstado,
  nivel,
  noSeguro,
  idSugerencia,
}) {
  const contenido = String(texto ?? '').normalize('NFC');

  return {
    contenido_texto: contenido,
    codigo_estado: codigoEstado,
    ...(noSeguro ? {} : { nivel_deseo_consumo: nivel }),
    deseo_no_seguro: Boolean(noSeguro),
    id_sugerencia: idSugerencia ?? null,
    conteo_cliente_palabras: contarPalabras(contenido),
  };
}

export function normalizeEntradaResponse(data) {
  return {
    idEntrada: data?.id_entrada ?? null,
    fechaHoraRegistro: data?.fecha_hora_registro ?? null,
  };
}

export const ACCION_ERROR = Object.freeze({
  LOGIN: 'LOGIN',
  CONSENTIMIENTO: 'CONSENTIMIENTO',
});

// ADR-0004: se decide por `codigo`; el `mensaje` es el del backend. Solo
// hay textos propios sin respuesta (RF-46, en el envío) o si el 400 viene
// del pipe de validación, cuyo texto es técnico.
export function vistaDeError(error, { enEnvio = false } = {}) {
  const { status, codigo, detalle } = error;
  let mensaje = error.mensaje;
  let accion = null;

  if (status === 401) accion = ACCION_ERROR.LOGIN;
  else if (codigo === CODIGO_DIARIO.CONSENTIMIENTO_NO_VIGENTE) {
    accion = ACCION_ERROR.CONSENTIMIENTO;
  } else if (codigo === API_ERROR_CLIENTE.SIN_CONEXION && enEnvio) {
    mensaje = TEXTO_DIARIO.SIN_CONEXION;
  } else if (status === 400 && codigo === API_ERROR_CLIENTE.DESCONOCIDO) {
    mensaje = '';
  } else if (
    codigo === CODIGO_DIARIO.TEXTO_FUERA_DE_LIMITE &&
    detalle?.palabras > 0
  ) {
    mensaje = `${mensaje} (${detalle.palabras} palabras; límite: ${detalle.limite}).`;
  }

  return { accion, error: { ...error, mensaje } };
}
