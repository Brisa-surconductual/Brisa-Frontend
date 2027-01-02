import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';
import { CHAT } from '@/shared/utils/constans.jsx';

import { errorRespuestaInvalida } from '../errorRespuestaInvalida.js';

// RF-25: PATCH /chat/admin/nodos/:id_nodo. Edición parcial: solo se envían
// los campos que cambian (un cuerpo vacío lo rechaza el backend).
export async function actualizarNodo(idNodo, cambios) {
  try {
    const response = await apiClient.patch(
      `${CHAT}/admin/nodos/${encodeURIComponent(idNodo)}`,
      cambios,
    );
    const nodo = response.data?.data;

    if (!nodo?.id_nodo) {
      throw errorRespuestaInvalida(response.status);
    }

    return nodo;
  } catch (error) {
    throw toApiError(error);
  }
}
