import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';
import { CRONOGRAMA } from '@/shared/utils/constans.jsx';

/*
 * RF-22B: GET /cronograma/usuarios/{id_usuario}/cronograma-asignado.
 * Solo lectura, con la cookie de sesión (sin CSRF ni cuerpo). Devuelve el
 * JSON sin interpretar (services/assignedScheduleForPause.js lo lee). Una
 * petición cancelada se relanza sin normalizar para que el llamador la
 * ignore.
 */
export async function obtenerCronogramaAsignado(idUsuario, { signal } = {}) {
  try {
    const { data } = await apiClient.get(
      `${CRONOGRAMA}/usuarios/${encodeURIComponent(idUsuario)}/cronograma-asignado`,
      { signal },
    );
    return data;
  } catch (error) {
    if (signal?.aborted) throw error;
    throw toApiError(error);
  }
}
