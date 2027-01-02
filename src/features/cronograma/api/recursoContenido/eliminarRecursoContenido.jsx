import { CRONOGRAMA } from '../../../../shared/utils/constans.jsx';
import { apiClient } from '../../../../shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

export const eliminarRecursoContenido = async (resourceId) => {
  try {
    await apiClient.delete(
      `${CRONOGRAMA}/recursos/${encodeURIComponent(resourceId)}`,
    );
  } catch (error) {
    throw toApiError(error);
  }
};