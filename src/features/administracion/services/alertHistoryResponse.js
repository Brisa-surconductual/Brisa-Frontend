import { ALERT_HISTORY_OUTCOME, ALERT_HISTORY_PAGE_SIZE, READ_ONLY_MODE } from '../types/participantTracking.js';

import { sortAlertsChronologically } from './alertHistory.js';

/*
 * Interpretación de la respuesta del historial de alertas (RF-129). Pura.
 *
 * Forma del contrato v1.0 (CONTRATO_RF128_RF129_SEGUIMIENTO_INDIVIDUAL.md):
 *   { modo_consulta, total, offset, limit, items: [{ id_alerta,
 *     tipo_alerta, fuente_alerta, fecha_generacion, estado_resolucion,
 *     fecha_resolucion }] }
 *
 * 1. 204 (`null`/`undefined`): sin alertas. Un 200 con `items: []` y
 *    `total > 0` es una página fuera de rango (OUT_OF_RANGE), no un
 *    historial vacío.
 * 2. La autorización y el aislamiento los dan el 403 y el 409 del
 *    backend (llegan como error, no por el cuerpo).
 * 3. `modo_consulta` distinto de SOLO_LECTURA, `items` que no es arreglo
 *    o un elemento sin los cuatro campos obligatorios: respuesta mal
 *    formada, sin registros.
 * 4. LISTA EXPLÍCITA de campos por alerta; `id_alerta` solo sirve de
 *    `key` y cualquier otro dato se descarta.
 * 5. Orden descendente por fecha de generación (services/alertHistory).
 */
const text = (value) => (typeof value === 'string' && value.trim() ? value.trim() : null);

const count = (value, fallback) => (Number.isInteger(value) && value >= 0 ? value : fallback);

const toAlert = (item) => Object.freeze({
  id: text(item.id_alerta),
  type: text(item.tipo_alerta),
  source: text(item.fuente_alerta),
  generatedAt: text(item.fecha_generacion),
  status: text(item.estado_resolucion),
  resolvedAt: text(item.fecha_resolucion),
});

const isValidItem = (item) =>
  Boolean(item) &&
  typeof item === 'object' &&
  Boolean(text(item.id_alerta) && text(item.tipo_alerta) && text(item.fecha_generacion) && text(item.estado_resolucion));

const emptyPage = Object.freeze({ total: 0, offset: 0, limit: ALERT_HISTORY_PAGE_SIZE, count: 0 });
const empty = Object.freeze({ outcome: ALERT_HISTORY_OUTCOME.EMPTY, alerts: Object.freeze([]), page: emptyPage });
const malformed = Object.freeze({ outcome: ALERT_HISTORY_OUTCOME.MALFORMED });
const outOfRange = Object.freeze({ outcome: ALERT_HISTORY_OUTCOME.OUT_OF_RANGE });

export function interpretAlertHistoryResponse(response) {
  if (response === null || response === undefined) return empty;

  if (typeof response !== 'object' || response.modo_consulta !== READ_ONLY_MODE) return malformed;

  if (!Array.isArray(response.items) || !response.items.every(isValidItem)) return malformed;

  // Con `total > 0` hay alertas en otras páginas: no es un historial vacío.
  if (response.items.length === 0) return count(response.total, 0) > 0 ? outOfRange : empty;

  const alerts = sortAlertsChronologically(response.items.map(toAlert));

  return Object.freeze({
    outcome: ALERT_HISTORY_OUTCOME.OK,
    alerts: Object.freeze(alerts),
    page: Object.freeze({
      total: count(response.total, alerts.length),
      offset: count(response.offset, 0),
      limit: count(response.limit, ALERT_HISTORY_PAGE_SIZE) || ALERT_HISTORY_PAGE_SIZE,
      count: alerts.length,
    }),
  });
}
