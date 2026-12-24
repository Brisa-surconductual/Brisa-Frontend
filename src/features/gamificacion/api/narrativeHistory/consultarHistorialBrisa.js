import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

// GET /admin/narrativa/brisa/historial (RF-119).
export async function consultarHistorialBrisa({ params, signal } = {}) {
  let response;
  try {
    response = await apiClient.get('/admin/narrativa/brisa/historial', { params, signal });
  } catch (error) {
    throw toApiError(error);
  }

  if (!Array.isArray(response.data?.registros)) throw toApiError({ response });

  return response.data;
}
