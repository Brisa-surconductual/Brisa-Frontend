/*
 * Catálogo de contenidos visto desde un cronograma concreto.
 *
 * `asociado` del backend es global (programado en cualquier cronograma); la
 * regla vigente es una vez POR cronograma, así que la disponibilidad se decide
 * con `idsCronogramasAsociados`. Si el contrato llega incompleto, el contenido
 * no se ofrece: una lista ausente no equivale a "sin cronogramas".
 */
export function mapCatalogContentForSchedule(content, scheduleId) {
  const scheduleIds = content.idsCronogramasAsociados;
  const contractValid =
    typeof content.listoParaProgramar === 'boolean' &&
    Array.isArray(scheduleIds) &&
    scheduleIds.every((id) => typeof id === 'string');

  return {
    id: content.idContenido,
    title: content.nombre,
    type: content.tipoContenido,
    associated: content.asociado,
    associationId: content.idAsociasionUnidadTemporalContenido,
    ready: content.listoParaProgramar === true,
    contractValid,
    usedInSchedule: contractValid ? scheduleIds.includes(scheduleId) : null,
  };
}

export function classifyCatalogForSchedule(catalog, takenContentIds = new Set()) {
  const verifiable = catalog.filter((item) => item.contractValid === true);
  const free = verifiable.filter(
    (item) => item.usedInSchedule === false && !takenContentIds.has(item.id),
  );

  return {
    available: free.filter((item) => item.ready),
    incomplete: free.filter((item) => !item.ready),
    unverifiable: catalog.filter((item) => item.contractValid !== true),
  };
}

export const CATALOG_CONTRACT_WARNING =
  'Algunos contenidos no se muestran porque el servidor no indicó si están listos o en qué cronogramas se usan. Recarga la página; si continúa, avisa al equipo técnico.';

// Motivo real por el que no hay opciones; vacío si se puede elegir.
export function catalogAvailabilityHint({ catalog, available, incomplete, unverifiable }) {
  if (catalog.length === 0)
    return 'Aún no hay contenidos registrados. Crea un contenido para poder asociarlo a esta unidad.';
  if (available.length > 0) return '';
  if (incomplete.length > 0)
    return 'Hay contenidos pendientes de recursos. Complétalos antes de asociarlos.';
  if (unverifiable.length > 0)
    return 'No pudimos verificar qué contenidos están disponibles. Recarga la página para intentarlo de nuevo.';
  return 'Todos los contenidos listos ya están programados en este cronograma. Cada contenido se usa una sola vez por cronograma: crea uno nuevo para continuar.';
}
