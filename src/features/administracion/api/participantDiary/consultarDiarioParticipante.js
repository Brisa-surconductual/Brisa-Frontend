import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

/*
 * RF-48 y RF-52: GET /admin/participantes/{codigo_participante}/diario.
 * Solo lectura, con la cookie de sesión (sin CSRF ni cuerpo). Cada GET
 * válido queda auditado en el backend (CONSULTA_DIARIO) antes de leer el
 * diario: aquí no se reintenta ni se precarga nada. `params` ya viene
 * validado (offset, limit y filtros opcionales). Devuelve el cuerpo sin
 * interpretar (services/participantDiary.js lo valida). Una petición
 * cancelada se relanza sin normalizar para que el llamador la ignore.
 */
export async function consultarDiarioParticipante(participantCode, { params, signal } = {}) {
  try {
    const response = await apiClient.get(
      `/admin/participantes/${encodeURIComponent(participantCode)}/diario`,
      { params, signal },
    );

    return response.data;
  } catch (error) {
    if (signal?.aborted) throw error;
    throw toApiError(error);
  }
}
