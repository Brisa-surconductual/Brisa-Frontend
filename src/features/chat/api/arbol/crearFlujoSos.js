import { apiClient } from '@/shared/utils/apiClient.jsx';
import { CHAT } from '@/shared/utils/constans.jsx';

import {
  CHAT_CLIENT_ERROR,
  createChatApiError,
  toChatApiError,
} from '../chatApiUtils.js';

// RF-43: POST /chat/admin/flujos-sos. Crea el borrador SOS con la siguiente
// versión; nodos, transiciones y publicación usan las rutas generales.
export async function crearFlujoSos({ nombre }) {
  try {
    const response = await apiClient.post(`${CHAT}/admin/flujos-sos`, {
      nombre,
    });
    const flujo = response.data?.data;

    if (!flujo?.id_flujo) {
      throw createChatApiError({
        code: CHAT_CLIENT_ERROR.RESPUESTA_INVALIDA,
        status: response.status,
      });
    }

    return flujo;
  } catch (error) {
    throw toChatApiError(error);
  }
}
