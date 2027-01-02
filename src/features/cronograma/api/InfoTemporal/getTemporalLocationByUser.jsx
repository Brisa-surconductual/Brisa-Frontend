import { CRONOGRAMA } from '../../../../shared/utils/constans';
import { apiClient } from '../../../../shared/utils/apiClient';
import { toApiError } from '@/shared/utils/apiError.js';

export const getTemporalInformationByUser = async (idUsuario) => {
  try {
    const { data } = await apiClient.get(
      `${CRONOGRAMA}/participantes/${idUsuario}/informacion-temporal`
    );
    return data;
  } catch (error) {
    throw toApiError(error);
  }
}; 