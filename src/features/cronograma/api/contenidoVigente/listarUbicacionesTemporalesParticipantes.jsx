import { CRONOGRAMA } from '../../../../shared/utils/constans.jsx';
import { apiClient } from '../../../../shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

export const listarUbicacionesTemporalesParticipantes = async ({
  page = 1,
  pageSize = 50,
} = {}) => {
  try {
    const { data } = await apiClient.get(`${CRONOGRAMA}/ubicaciones-temporales`, {
      params: {
        page,
        page_size: pageSize,
      },
    });

    return data;
  } catch (error) {
    throw toApiError(error);
  }
};
