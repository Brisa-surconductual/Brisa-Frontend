import { CRONOGRAMA } from '../../../../shared/utils/constans.jsx';
import { apiClient } from '../../../../shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

export const obtenerMiContenidoVigente = async () => {
  try {
    const response = await apiClient.get(`${CRONOGRAMA}/me/contenidos-vigentes`);

    if (response.status === 204) {
      return [];
    }

    return response.data;
  } catch (error) {
    throw toApiError(error);
  }
};
