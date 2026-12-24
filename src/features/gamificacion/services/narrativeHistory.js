import { formatAuditTimestamp } from '@/shared/utils/formatAuditTimestamp.js';

import {
  NARRATIVE_EVENT_LABEL,
  NARRATIVE_FIELD_LABEL,
  NARRATIVE_PAGE_SIZE,
  NARRATIVE_VALUE_LABEL,
} from '../types/narrativeHistory.js';

/*
 * Reglas puras del historial narrativo (RF-119): filtros, lectura de
 * cada registro y decisión ante un error.
 */
const COLOMBIA_OFFSET = '-05:00';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateDateRange({ from, to }) {
  return from && to && to < from
    ? 'La fecha final no puede ser anterior a la inicial.'
    : '';
}

export function toHistoryParams({ type, from, to }, pageIndex) {
  return {
    ...(type && { tipo_evento: type }),
    ...(from && { desde: `${from}T00:00:00.000${COLOMBIA_OFFSET}` }),
    ...(to && { hasta: `${to}T23:59:59.999${COLOMBIA_OFFSET}` }),
    offset: pageIndex * NARRATIVE_PAGE_SIZE,
    limit: NARRATIVE_PAGE_SIZE,
  };
}

// Un identificador completo no dice nada a quien lee: basta su comienzo.
const shortId = (value) => (UUID.test(value) ? value.slice(0, 8) : value);

const toText = (value) =>
  value === null || value === undefined
    ? null
    : (NARRATIVE_VALUE_LABEL[value] ?? shortId(String(value)));

export function toHistoryEntry(record) {
  const before = record.estado_anterior ?? {};
  const after = record.estado_nuevo ?? {};
  const fields = [...new Set([...Object.keys(before), ...Object.keys(after)])];

  return {
    id: record.id_evento,
    title: NARRATIVE_EVENT_LABEL[record.tipo_evento] ?? record.tipo_evento,
    when: formatAuditTimestamp(record.marca_temporal),
    resource: record.id_recurso_narrativo
      ? shortId(record.id_recurso_narrativo)
      : null,
    changes: fields.map((field) => ({
      label: NARRATIVE_FIELD_LABEL[field] ?? field,
      before: toText(before[field]),
      after: toText(after[field]),
    })),
  };
}

const ERROR_BY_STATUS = Object.freeze({
  401: Object.freeze({
    kind: 'session',
    title: 'Sesión vencida',
    fallback: 'Vuelve a iniciar sesión para consultar el historial.',
  }),
  403: Object.freeze({
    kind: 'denied',
    title: 'Acceso denegado',
    fallback: 'No tiene permisos para consultar este historial.',
  }),
  404: Object.freeze({
    kind: 'missing',
    title: 'Participante no encontrado',
    fallback: 'No encontramos un participante con ese código.',
  }),
});

const FAILED = Object.freeze({
  kind: 'failed',
  title: 'Historial no disponible',
  fallback: 'No pudimos cargar el historial. Intenta nuevamente.',
});

export function describeHistoryError(error) {
  const { kind, title, fallback } = ERROR_BY_STATUS[error?.status] ?? FAILED;

  return {
    kind,
    title,
    message: error?.mensaje || fallback,
    retryable: kind === 'failed',
  };
}
