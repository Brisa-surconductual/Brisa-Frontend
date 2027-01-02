import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';
import { CHAT } from '@/shared/utils/constans.jsx';

import { errorRespuestaInvalida } from '../errorRespuestaInvalida.js';

// RF-25B: POST /chat/admin/modalidad/habilitar-personalizada. El backend
// exige `confirmacion_transicion: true`: la confirmación del administrador
// ya se pidió en la interfaz antes de llamar a esta función.
// Responde (sin `{ data }`): { modalidad, usuarios_actualizados,
// fecha_vigencia_desde, administrador_responsable }
export async function habilitarModalidadPersonalizada() {
  try {
    const response = await apiClient.post(
      `${CHAT}/admin/modalidad/habilitar-personalizada`,
      { confirmacion_transicion: true },
    );

    if (!response.data?.modalidad) {
      throw errorRespuestaInvalida(response.status);
    }

    return response.data;
  } catch (error) {
    throw toApiError(error);
  }
}
