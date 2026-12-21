import { fetchCohortExportCsv } from '../api/cohortExportApi.js';
import { EXPORT_SOURCE_MODE } from '../types/cohortExport.js';
import { isCohortDemoEnabled } from '../utils/cohortDemoMode.js';

const DEMO_UNAVAILABLE =
  'La exportación de indicadores no está disponible en la demostración.';

/*
 * Fuente de la exportación CSV de indicadores de la cohorte activa
 * (RF-144): el backend genera el archivo con su lista blanca y su
 * auditoría. En la demostración del M08 las cohortes son ficticias y la
 * vista conductual no tiene indicadores ficticios: no se pide ningún
 * archivo al servidor ni se genera un CSV en el navegador.
 */
export function getExportSourceMode(enabled = isCohortDemoEnabled()) {
  return enabled ? EXPORT_SOURCE_MODE.DEMO_UNAVAILABLE : EXPORT_SOURCE_MODE.API;
}

export async function exportCohortIndicatorsCsv(cohortId, request = {}) {
  if (getExportSourceMode() !== EXPORT_SOURCE_MODE.API) {
    throw new Error(DEMO_UNAVAILABLE);
  }
  return fetchCohortExportCsv(cohortId, request);
}
