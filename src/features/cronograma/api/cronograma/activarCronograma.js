import { CRONOGRAMA } from '@/shared/utils/constans.jsx';
import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

export async function activarCronograma(idCronograma) {
  try {
    const { data } = await apiClient.post(
      `${CRONOGRAMA}/${encodeURIComponent(idCronograma)}/activar`,
      { confirmacion_activacion: true },
    );
    return data;
  } catch (error) {
    throw toApiError(error);
  }
}
