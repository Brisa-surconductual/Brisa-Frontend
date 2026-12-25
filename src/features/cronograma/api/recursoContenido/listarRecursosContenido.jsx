import { CRONOGRAMA } from '../../../../shared/utils/constans.jsx';
import { apiClient } from '../../../../shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

export const listarRecursosContenido = async (contentId) => {
  try {
    const { data } = await apiClient.get(
      `${CRONOGRAMA}/contenidos/${encodeURIComponent(contentId)}/recursos`,
    );

    return data;
  } catch (error) {
    throw toApiError(error);
  }
};