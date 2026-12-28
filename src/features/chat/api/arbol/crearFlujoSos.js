import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';
import { CHAT } from '@/shared/utils/constans.jsx';

import { errorRespuestaInvalida } from '../errorRespuestaInvalida.js';

// RF-43: POST /chat/admin/flujos-sos. Crea el borrador SOS con la siguiente
// versión; nodos, transiciones y publicación usan las rutas generales.
export async function crearFlujoSos({ nombre }) {
  try {
    const response = await apiClient.post(`${CHAT}/admin/flujos-sos`, {
      nombre,
    });
    const flujo = response.data?.data;

    if (!flujo?.id_flujo) {
      throw errorRespuestaInvalida(response.status);
    }

    return flujo;
  } catch (error) {
    throw toApiError(error);
  }
}
