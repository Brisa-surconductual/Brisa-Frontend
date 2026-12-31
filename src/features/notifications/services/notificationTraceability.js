import {
  getCurrentDateInBogota,
  parseDateOnly,
} from '@/shared/utils/dateUtils.js';

import {
  DEFAULT_PERIOD_DAYS,
  DELIVERY_CAUSE_LABELS,
  DELIVERY_STATE_LABELS,
  DELIVERY_TYPE_LABELS,
} from '../types/notificationTraceability.js';

const DAY_MS = 86_400_000;

// Los últimos 14 días, contando hoy en Bogotá.
export function defaultRange(now = new Date()) {
  const to = getCurrentDateInBogota(now);
  const from = new Date(parseDateOnly(to) - (DEFAULT_PERIOD_DAYS - 1) * DAY_MS);

  return { from: from.toISOString().slice(0, 10), to };
}

// Solo ayuda a escribir: la decisión la toma siempre el backend.
export function validateRange({ from, to }, now = new Date()) {
  const start = parseDateOnly(from);
  const end = parseDateOnly(to);

  if (start === null || end === null) return 'Elige las dos fechas.';
  if (end < start) {
    return 'La fecha final no puede ser anterior a la inicial.';
  }
  const today = parseDateOnly(getCurrentDateInBogota(now));

  if (start > today || end > today) {
    return 'El periodo no puede incluir fechas futuras.';
  }
  return '';
}

const toRows = (counts, labels) =>
  Object.entries(counts).map(([code, count]) => ({
    code,
    label: Object.hasOwn(labels, code) ? labels[code] : code,
    count,
  }));

const byCount = (rows) => rows.sort((a, b) => b.count - a.count);

export const describeTraceability = (data) => ({
  period: { from: data.periodo.fecha_inicio, to: data.periodo.fecha_fin },
  total: data.total,
  states: toRows(data.por_estado, DELIVERY_STATE_LABELS),
  causes: byCount(toRows(data.por_causa, DELIVERY_CAUSE_LABELS)),
  types: byCount(toRows(data.por_tipo, DELIVERY_TYPE_LABELS)),
});
