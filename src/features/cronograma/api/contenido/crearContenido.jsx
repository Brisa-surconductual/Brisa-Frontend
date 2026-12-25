import { CRONOGRAMA } from '../../../../shared/utils/constans.jsx';
import { apiClient } from '../../../../shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

export const crearContenido = async ({
  name,
  type,
}) => {
  try {
    const { data } = await apiClient.post(
      `${CRONOGRAMA}/contenidos`,
      {
        nombre_contenido: name,
        tipo_contenido: type,
      },
    );

    return data;
  } catch (error) {
    throw toApiError(error);
  }
};