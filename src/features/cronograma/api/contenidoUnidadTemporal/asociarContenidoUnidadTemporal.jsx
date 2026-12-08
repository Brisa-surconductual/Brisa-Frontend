import { CRONOGRAMA } from '../../../../shared/utils/constans.jsx';
import { apiClient } from '../../../../shared/utils/apiClient.jsx';

// El contenido toma las fechas de su unidad temporal: no se envían.
export const asociarContenidoUnidadTemporal = async ({
  contentId,
  temporalUnitId,
}) => {
  const { data } = await apiClient.post(
    `${CRONOGRAMA}/asociar-contenido-unidad-temporal`,
    {
      idContenido: contentId,
      idUnidadTemporal: temporalUnitId,
    },
  );

  return data;
};