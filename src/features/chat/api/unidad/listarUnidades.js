import { apiClient } from '@/shared/utils/apiClient.jsx';
import { CRONOGRAMA } from '@/shared/utils/constans.jsx';

import {
  CHAT_CLIENT_ERROR,
  createChatApiError,
  toChatApiError,
} from '../chatApiUtils.js';

function exigirLista(response) {
  if (!Array.isArray(response.data)) {
    throw createChatApiError({
      code: CHAT_CLIENT_ERROR.RESPUESTA_INVALIDA,
      status: response.status,
    });
  }
  return response.data;
}

// Unidades temporales de todos los cronogramas (cada flujo grupal pertenece
// a una). El backend las entrega por cronograma:
// GET /cronograma/obtener-cronogramas y
// GET /cronograma/obtener-unidades-temporales/:idCronograma.
export async function listarUnidades() {
  try {
    const cronogramas = exigirLista(
      await apiClient.get(`${CRONOGRAMA}/obtener-cronogramas`),
    );
    const porCronograma = await Promise.all(
      cronogramas.map(async (cronograma) => {
        const unidades = exigirLista(
          await apiClient.get(
            `${CRONOGRAMA}/obtener-unidades-temporales/${encodeURIComponent(cronograma.idCronograma)}`,
          ),
        );
        return unidades.map((unidad) => ({ cronograma, unidad }));
      }),
    );

    return porCronograma.flat();
  } catch (error) {
    throw toChatApiError(error);
  }
}
