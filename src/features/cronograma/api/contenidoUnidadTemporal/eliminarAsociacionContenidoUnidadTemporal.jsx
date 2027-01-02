import { CRONOGRAMA } from '../../../../shared/utils/constans.jsx';
import { apiClient } from '../../../../shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

export const eliminarAsociacionContenidoUnidadTemporal = async (
  associationId,
) => {
  try {
    const { data } = await apiClient.delete(
      `${CRONOGRAMA}/eliminar-asociacion-contenido-unidad-temporal`,
      {
        data: {
          id_contenido_cronograma: associationId,
        },
      },
    );

    return data;
  } catch (error) {
    throw toApiError(error);
  }
};