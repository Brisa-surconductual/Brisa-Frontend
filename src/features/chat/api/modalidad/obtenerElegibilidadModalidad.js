import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';
import { CHAT } from '@/shared/utils/constans.jsx';

import { errorRespuestaInvalida } from '../errorRespuestaInvalida.js';

// RF-25B: GET /chat/admin/modalidad/elegibilidad. La respuesta NO viene
// envuelta en `{ data }`:
// { modalidad_actual, total_usuarios_activos, con_perfil_completo,
//   sin_perfil_completo, elegible }
export async function obtenerElegibilidadModalidad() {
  try {
    const response = await apiClient.get(
      `${CHAT}/admin/modalidad/elegibilidad`,
    );
    const elegibilidad = response.data;

    if (
      typeof elegibilidad?.elegible !== 'boolean' ||
      !Number.isInteger(elegibilidad?.total_usuarios_activos) ||
      !Number.isInteger(elegibilidad?.con_perfil_completo)
    ) {
      throw errorRespuestaInvalida(response.status);
    }

    return elegibilidad;
  } catch (error) {
    throw toApiError(error);
  }
}
