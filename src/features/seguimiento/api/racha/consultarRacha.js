import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';
import { SEGUIMIENTO } from '@/shared/utils/constans.jsx';

/*
 * RF-59: racha de días sin vapeo del estudiante de la sesión. El backend
 * toma el usuario de la cookie: sin parámetros ni identificadores. Lee lo
 * persistido; no recalcula. Devuelve el cuerpo tal cual (lo valida
 * services/streak.js). Una cancelación se relanza sin normalizar para que
 * el llamador la ignore. Sin reintentos.
 */
export async function consultarRacha({ signal } = {}) {
  try {
    const { data } = await apiClient.get(`${SEGUIMIENTO}/me/racha`, { signal });
    return data;
  } catch (error) {
    if (signal?.aborted) throw error;
    throw toApiError(error);
  }
}
