import {
  AGGREGATE_FILTER_FIELD_LABEL,
  EVOLUTION_SCOPE,
  THERAPY_MODALITY,
} from '../types/aggregateFilters.js';

import { text } from './aggregateViewEnvelope.js';

/*
 * Filtros de las vistas agregadas (RF-132, RF-141). Puro. El frontend
 * nunca filtra datos: solo traduce la selección de la pantalla a los
 * parámetros que el backend admite y lee lo que el servidor informa que
 * aplicó (`filtros_aplicados`) u omitió (`filtros_omitidos`,
 * `advertencia`). Un valor desconocido no se envía.
 */
const MODALITIES = Object.freeze(Object.values(THERAPY_MODALITY));
const FIELDS = Object.freeze(Object.keys(AGGREGATE_FILTER_FIELD_LABEL));

export const isTherapyModality = (value) => MODALITIES.includes(value);

// Parámetros de GET /vista-agregada. La unidad solo si es del catálogo.
export function toBehavioralParams({ modality, unitId } = {}, unitIds = []) {
  return Object.freeze({
    ...(isTherapyModality(modality) && { modalidad_terapeutica: modality }),
    ...(typeof unitId === 'string' &&
      unitIds.includes(unitId) && { id_unidad_temporal: unitId }),
  });
}

/*
 * Opciones del filtro de unidad temporal a partir del catálogo real del
 * cronograma (RF-55), en su orden oficial. null si el catálogo no es
 * válido: entonces el filtro no se ofrece.
 */
export function toUnitOptions(catalog) {
  if (!Array.isArray(catalog)) return null;

  const items = catalog.map((item) => ({
    id: text(item?.id_unidad_temporal),
    label: text(item?.etiqueta),
    order: item?.orden,
  }));

  if (
    items.some(
      ({ id, label, order }) => !id || !label || !Number.isInteger(order),
    ) ||
    new Set(items.map(({ id }) => id)).size !== items.length
  ) {
    return null;
  }

  return Object.freeze(
    [...items]
      .sort((a, b) => a.order - b.order)
      .map(({ id, label }, index) =>
        Object.freeze({ id, label, position: index + 1 }),
      ),
  );
}

// Parámetros de GET /evolucion: sin unidad temporal ni fechas (RF-141).
export function toEvolutionParams({ modality, scope } = {}) {
  return Object.freeze({
    ...(isTherapyModality(modality) && { modalidad_terapeutica: modality }),
    ...(scope === EVOLUTION_SCOPE.LATEST && { incluir_historicas: 'false' }),
  });
}

function appliedValue(field, value) {
  if (field === 'incluir_historicas') {
    return typeof value === 'boolean' ? value : undefined;
  }
  return text(value) ?? undefined;
}

/*
 * Lo que el servidor informa sobre los filtros de la respuesta, o null si
 * no informa nada. Solo campos conocidos: el resto se descarta.
 */
export function readFilterReport(response) {
  const applied = response?.filtros_aplicados;
  const omitted = response?.filtros_omitidos;
  const warning = text(response?.advertencia);
  const hasApplied =
    applied !== null && typeof applied === 'object' && !Array.isArray(applied);

  if (!hasApplied && !Array.isArray(omitted) && !warning) return null;

  const appliedEntries = hasApplied
    ? FIELDS.flatMap((field) => {
        const value = appliedValue(field, applied[field]);
        return value === undefined ? [] : [[field, value]];
      })
    : [];

  return Object.freeze({
    applied: Object.freeze(Object.fromEntries(appliedEntries)),
    omitted: Object.freeze(
      Array.isArray(omitted)
        ? [...new Set(omitted.filter((field) => FIELDS.includes(field)))]
        : [],
    ),
    warning,
  });
}

// Algún filtro de la respuesta reduce el conjunto consultado.
export const hasAppliedFilters = (report) =>
  Boolean(report) && Object.keys(report.applied).length > 0;

/*
 * Filtros pedidos que el servidor no confirma como aplicados ni como
 * omitidos. Nunca se presentan como aplicados.
 */
export function unconfirmedFilters(params, report) {
  const requested = Object.keys(params ?? {});
  const applied = report?.applied ?? {};
  const omitted = report?.omitted ?? [];

  return Object.freeze(
    requested.filter((field) => {
      if (omitted.includes(field)) return false;
      if (field === 'incluir_historicas') {
        return applied[field] !== (params[field] === 'true');
      }
      return applied[field] !== params[field];
    }),
  );
}
