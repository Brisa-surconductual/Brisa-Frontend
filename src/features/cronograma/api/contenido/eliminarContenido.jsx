import { CRONOGRAMA } from '../../../../shared/utils/constans.jsx';
import { apiClient } from '../../../../shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

export const eliminarContenido = async (contentId) => {
  try {
    const { data } = await apiClient.delete(
      `${CRONOGRAMA}/contenidos/${encodeURIComponent(contentId)}`,
    );

    return data;
  } catch (error) {
    throw toApiError(error);
  }
};