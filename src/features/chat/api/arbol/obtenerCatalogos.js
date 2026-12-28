import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';
import { CHAT } from '@/shared/utils/constans.jsx';

import { errorRespuestaInvalida } from '../errorRespuestaInvalida.js';

// RF-25: GET /chat/admin/catalogos. Responde `{ data: { tipos_nodo,
// tipos_entrada, contenidos_cronograma, contenidos, enums } }`.
// `contenidos` (RF-25/RF-24): cada contenido con sus programaciones por
// cronograma (unidad y fechas); es el que usa el editor de nodos.
// `contenidos_cronograma`: contenido ya asociado a una unidad temporal de
// un cronograma, disponible para vincular a un nodo.
// Con `idUnidadTemporal`, solo los contenidos de esa unidad con al menos un
// recurso para el chat.
export async function obtenerCatalogos({ idUnidadTemporal } = {}) {
  try {
    const response = await apiClient.get(
      `${CHAT}/admin/catalogos`,
      ...(idUnidadTemporal
        ? [{ params: { id_unidad_temporal: idUnidadTemporal } }]
        : []),
    );
    const catalogos = response.data?.data;

    if (!catalogos?.enums) {
      throw errorRespuestaInvalida(response.status);
    }

    return catalogos;
  } catch (error) {
    throw toApiError(error);
  }
}
