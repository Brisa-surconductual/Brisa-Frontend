import { CRONOGRAMA } from '../../../../shared/utils/constans.jsx';
import { apiClient } from '../../../../shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

export const obtenerContenidosUnidadTemporal = async ({
  scheduleId,
  temporalUnitId,
}) => {
  try {
    const { data } = await apiClient.get(
      `${CRONOGRAMA}/${encodeURIComponent(scheduleId)}/unidades-temporales/${encodeURIComponent(temporalUnitId)}/contenidos`,
    );

    return data;
  } catch (error) {
    throw toApiError(error);
  }
};