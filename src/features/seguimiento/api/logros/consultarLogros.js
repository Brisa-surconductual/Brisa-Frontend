import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';
import { SEGUIMIENTO } from '@/shared/utils/constans.jsx';

/*
 * RF-72: catálogo de logros del estudiante de la sesión. El backend toma
 * el usuario de la cookie: sin parámetros ni identificadores. Devuelve el
 * cuerpo tal cual (lo valida services/achievements.js). Una cancelación se
 * relanza sin normalizar para que el llamador la ignore. Sin reintentos.
 */
export async function consultarLogros({ signal } = {}) {
  try {
    const { data } = await apiClient.get(`${SEGUIMIENTO}/me/logros`, { signal });
    return data;
  } catch (error) {
    if (signal?.aborted) throw error;
    throw toApiError(error);
  }
}
