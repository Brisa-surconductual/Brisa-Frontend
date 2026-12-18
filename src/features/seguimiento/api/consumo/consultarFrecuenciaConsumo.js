import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';
import { SEGUIMIENTO } from '@/shared/utils/constans.jsx';

/*
 * RF-57 y RF-58: frecuencia y tendencia de consumo del estudiante de la
 * sesión. El backend toma el usuario de la cookie: nunca se envía un
 * identificador de estudiante. Sin `idUnidadTemporal`, el backend elige la
 * unidad vigente. Devuelve el cuerpo tal cual (lo valida
 * services/consumptionFrequency.js). Una cancelación se relanza sin
 * normalizar para que el llamador la ignore. Sin reintentos.
 */
export async function consultarFrecuenciaConsumo({ idUnidadTemporal, signal } = {}) {
  const params =
    typeof idUnidadTemporal === 'string' && idUnidadTemporal !== ''
      ? { id_unidad_temporal: idUnidadTemporal }
      : undefined;

  try {
    const { data } = await apiClient.get(`${SEGUIMIENTO}/me/frecuencia-consumo`, {
      params,
      signal,
    });
    return data;
  } catch (error) {
    if (signal?.aborted) throw error;
    throw toApiError(error);
  }
}
