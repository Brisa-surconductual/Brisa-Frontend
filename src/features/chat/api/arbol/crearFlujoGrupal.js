import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';
import { CHAT } from '@/shared/utils/constans.jsx';

import { MODALIDAD } from '../../types/estadosChat.js';
import { errorRespuestaInvalida } from '../errorRespuestaInvalida.js';

// RF-25: POST /chat/admin/flujos. Crea un flujo grupal en BORRADOR.
// Cada flujo pertenece a una unidad temporal.
// Para GRUPAL el backend rechaza el perfil clínico: no se envía.
export async function crearFlujoGrupal({ nombre, idUnidadTemporal }) {
  try {
    const response = await apiClient.post(`${CHAT}/admin/flujos`, {
      nombre,
      modalidad: MODALIDAD.GRUPAL,
      ...(idUnidadTemporal && { id_unidad_temporal: idUnidadTemporal }),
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
