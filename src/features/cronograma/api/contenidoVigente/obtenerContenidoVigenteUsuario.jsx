import { CRONOGRAMA } from '../../../../shared/utils/constans.jsx';
import { apiClient } from '../../../../shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

export const obtenerContenidoVigenteUsuario = async (userId) => {
  try {
    const response = await apiClient.get(
      `${CRONOGRAMA}/usuarios/${encodeURIComponent(userId)}/contenidos-vigentes`,
    );

    if (response.status === 204) {
      return [];
    }

    return response.data;
  } catch (error) {
    throw toApiError(error);
  }
};