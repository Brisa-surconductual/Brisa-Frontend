import { CRONOGRAMA } from '../../../../shared/utils/constans.jsx';
import { apiClient } from '../../../../shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

export const solicitarUrlSubidaRecurso = async ({
  contentId,
  type,
  mimeType,
  sizeBytes,
}) => {
  try {
    const { data } = await apiClient.post(
      `${CRONOGRAMA}/recursos/url-subida`,
      {
        id_contenido: contentId,
        tipo_recurso: type,
        mime_type: mimeType,
        tamano_bytes: sizeBytes,
      },
    );

    return data;
  } catch (error) {
    throw toApiError(error);
  }
};