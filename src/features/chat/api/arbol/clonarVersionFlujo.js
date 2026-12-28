import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';
import { CHAT } from '@/shared/utils/constans.jsx';

import { errorRespuestaInvalida } from '../errorRespuestaInvalida.js';

// RF-25C: POST /chat/admin/flujos/:id_flujo/clonar-version. Copia un flujo
// publicado o archivado en un borrador nuevo (siguiente versión).
export async function clonarVersionFlujo(idFlujo) {
  try {
    const response = await apiClient.post(
      `${CHAT}/admin/flujos/${encodeURIComponent(idFlujo)}/clonar-version`,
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
