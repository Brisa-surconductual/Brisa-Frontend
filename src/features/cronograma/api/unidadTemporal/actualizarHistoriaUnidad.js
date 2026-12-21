import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

export async function actualizarHistoriaUnidad(idUnidad, tieneHistoria) {
  try {
    const { data } = await apiClient.patch(
      `/v1/m04/unidades/${encodeURIComponent(idUnidad)}`,
      { tiene_historia: tieneHistoria },
    );
    return data;
  } catch (error) {
    throw toApiError(error);
  }
}
