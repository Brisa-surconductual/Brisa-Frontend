import { CRONOGRAMA } from '../../../../shared/utils/constans.jsx';
import { apiClient } from '../../../../shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

// El contenido toma las fechas de su unidad temporal: no se envían.
export const asociarContenidoUnidadTemporal = async ({
  contentId,
  temporalUnitId,
}) => {
  try {
    const { data } = await apiClient.post(
      `${CRONOGRAMA}/asociar-contenido-unidad-temporal`,
      {
        idContenido: contentId,
        idUnidadTemporal: temporalUnitId,
      },
    );

    return data;
  } catch (error) {
    throw toApiError(error);
  }
};