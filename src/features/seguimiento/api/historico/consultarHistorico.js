import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';
import { SEGUIMIENTO } from '@/shared/utils/constans.jsx';

/*
 * RF-71 y RF-76: histórico por unidad de un indicador del estudiante de la
 * sesión. El backend toma el usuario de la cookie: solo se envían
 * `indicador` (obligatorio) y `ultimas` (opcional, entero de 1 a 52; sin él
 * es todo el programa). Lee lo persistido; no recalcula. Devuelve el cuerpo
 * tal cual (lo valida services/indicatorHistory.js). Una cancelación se
 * relanza sin normalizar para que el llamador la ignore. Sin reintentos.
 */
export async function consultarHistorico({ indicador, ultimas, signal } = {}) {
  const params = Number.isInteger(ultimas) ? { indicador, ultimas } : { indicador };

  try {
    const { data } = await apiClient.get(`${SEGUIMIENTO}/me/historico`, { params, signal });
    return data;
  } catch (error) {
    if (signal?.aborted) throw error;
    throw toApiError(error);
  }
}
