import { esApiErrorNormalizado, toApiError } from '@/shared/utils/apiError.js';

import { MAX_CONTENT_LENGTH } from '../types/notificationMessages.js';

// Caracteres visibles: un emoji cuenta como uno, igual que en el servidor.
export const contentLength = (text) => [...text.trim()].length;

// Solo ayuda a escribir: la decisión la toma siempre el backend.
export function validateMessageForm({ type, content }) {
  const errors = {};

  if (!type) errors.type = 'Selecciona el tipo de mensaje.';

  if (contentLength(content) === 0) {
    errors.content = 'Escribe el contenido del mensaje.';
  } else if (contentLength(content) > MAX_CONTENT_LENGTH) {
    errors.content = `El mensaje admite máximo ${MAX_CONTENT_LENGTH} caracteres.`;
  } else if (/[{}]/.test(content)) {
    errors.content = 'El mensaje no puede incluir llaves.';
  }

  return errors;
}

export function toMessagePayload({ type, content, moments, reason }) {
  const justification = reason?.trim();

  return {
    tipo_mensaje: type,
    contenido_mensaje: content.trim(),
    momentos_entrega: moments,
    ...(justification ? { justificacion_cambio: justification } : {}),
  };
}

export const parseTerms = (text) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

const NORMALIZED = Symbol('messageError');

// `toApiError` descarta `terminos_detectados`; aquí se conserva.
export function toMessageError(error) {
  if (error?.[NORMALIZED]) return error;

  const { status, codigo, mensaje, reintentable } = toApiError(error);
  const terms = esApiErrorNormalizado(error)
    ? undefined
    : error?.response?.data?.terminos_detectados;

  return Object.freeze({
    status,
    codigo,
    mensaje,
    reintentable,
    terminos: Array.isArray(terms) ? terms : [],
    [NORMALIZED]: true,
  });
}
