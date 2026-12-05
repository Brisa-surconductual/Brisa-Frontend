import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

// RF-42: estados vigentes, ya ordenados por el backend.
export async function obtenerEstadosEmocionales() {
  try {
    const response = await apiClient.get(
      '/diario/catalogos/estados-emocionales',
    );

    return response.data.items.map(({ codigo_estado, etiqueta }) => ({
      codigo: codigo_estado,
      etiqueta,
    }));
  } catch (error) {
    throw toApiError(error);
  }
}
