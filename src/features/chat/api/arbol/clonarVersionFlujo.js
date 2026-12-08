import { apiClient } from '@/shared/utils/apiClient.jsx';
import { CHAT } from '@/shared/utils/constans.jsx';

import {
  CHAT_CLIENT_ERROR,
  createChatApiError,
  toChatApiError,
} from '../chatApiUtils.js';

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
