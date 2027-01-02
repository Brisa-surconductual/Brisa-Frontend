import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';
import { CHAT } from '@/shared/utils/constans.jsx';

import { errorRespuestaInvalida } from '../errorRespuestaInvalida.js';

// RF-25: POST /chat/admin/flujos/:id_flujo/publicar. Solo un borrador puede
// publicarse; el backend valida la estructura del árbol (nodo inicial,
// huérfanos, ciclos) antes de publicar y responde 422 si no es válida.
export async function publicarFlujo(idFlujo) {
  try {
    const response = await apiClient.post(
      `${CHAT}/admin/flujos/${encodeURIComponent(idFlujo)}/publicar`,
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
