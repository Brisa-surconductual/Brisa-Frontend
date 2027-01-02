import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';
import { CHAT } from '@/shared/utils/constans.jsx';

import { errorRespuestaInvalida } from '../errorRespuestaInvalida.js';

// RF-25: POST /chat/admin/flujos/:id_flujo/archivar. Funciona desde borrador
// o publicado; es un camino sin retorno: no hay "desarchivar" ni "despublicar".
export async function archivarFlujo(idFlujo) {
  try {
    const response = await apiClient.post(
      `${CHAT}/admin/flujos/${encodeURIComponent(idFlujo)}/archivar`,
      {},
    );
    const flujo = response.data?.data;

    if (!flujo?.id_flujo) {
      throw errorRespuestaInvalida(response.status);
    }

    return flujo;
  } catch (error) {
    throw toApiError(error);
  }
}
