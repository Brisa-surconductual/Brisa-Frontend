import { CRONOGRAMA } from '../../../../shared/utils/constans.jsx';
import { apiClient } from '../../../../shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

export const obtenerUbicacionTemporalParticipante = async (userId) => {
  try {
    const { data } = await apiClient.get(`${CRONOGRAMA}/ubicaciones-temporales`, {
      params: {
        id_usuario: userId,
        page: 1,
        page_size: 1,
      },
    });

    return data?.participantes?.[0] ?? null;
  } catch (error) {
    throw toApiError(error);
  }
};
