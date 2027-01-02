import { CRONOGRAMA } from '../../../../shared/utils/constans.jsx';
import { apiClient } from '../../../../shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

export const listarModulosDestino = async () => {
  try {
    const { data } = await apiClient.get(
      `${CRONOGRAMA}/modulos-destino`,
    );

    return data;
  } catch (error) {
    throw toApiError(error);
  }
};