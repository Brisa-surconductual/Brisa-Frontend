import { CRONOGRAMA } from '../../../../shared/utils/constans.jsx';
import { apiClient } from '../../../../shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

export const reordenarRecursosContenido = async ({
  contentId,
  resourceIds,
}) => {
  try {
    const { data } = await apiClient.patch(
      `${CRONOGRAMA}/contenidos/${encodeURIComponent(contentId)}/recursos/orden`,
      {
        id_recursos: resourceIds,
      },
    );

    return data;
  } catch (error) {
    throw toApiError(error);
  }
};