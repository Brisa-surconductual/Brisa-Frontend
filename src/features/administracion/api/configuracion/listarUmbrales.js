import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

export const THRESHOLDS_PATH = '/admin/configuracion/umbrales';

/*
 * RF-136: parámetros vigentes de seguimiento (GET, sin caché en el
 * backend). Devuelve el cuerpo tal cual; lo valida
 * services/thresholdSettings.js. Una cancelación se relanza sin
 * normalizar para que el llamador la ignore. Sin reintentos.
 */
export async function listarUmbrales({ signal } = {}) {
  try {
    const { data } = await apiClient.get(THRESHOLDS_PATH, { signal });
    return data;
  } catch (error) {
    if (signal?.aborted) throw error;
    throw toApiError(error);
  }
}
