import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

// GET /admin/participantes/:codigo/historial-narrativo (RF-119).
export async function consultarHistorialParticipante(codigo, { params, signal } = {}) {
  let response;
  try {
    response = await apiClient.get(
      `/admin/participantes/${encodeURIComponent(codigo)}/historial-narrativo`,
      { params, signal },
    );
  } catch (error) {
    throw toApiError(error);
  }

  if (!Array.isArray(response.data?.registros)) throw toApiError({ response });

  return response.data;
}
