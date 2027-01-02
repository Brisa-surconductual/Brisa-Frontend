import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';
import { CHAT } from '@/shared/utils/constans.jsx';

import { errorRespuestaInvalida } from '../errorRespuestaInvalida.js';

// RF-25: GET /chat/admin/flujos. Responde `{ data: { items }, meta }`
// (sin envoltorio adicional). Filtros: modalidad, estado,
// id_unidad_temporal, page, page_size.
export async function listarFlujos({
  modalidad,
  estado,
  idUnidadTemporal,
  page = 1,
  pageSize = 10,
} = {}) {
  try {
    const params = { page, page_size: pageSize };

    if (modalidad) params.modalidad = modalidad;
    if (estado) params.estado = estado;
    if (idUnidadTemporal) params.id_unidad_temporal = idUnidadTemporal;

    const response = await apiClient.get(`${CHAT}/admin/flujos`, { params });
    const { data, meta } = response.data ?? {};

    if (!Array.isArray(data?.items) || !meta) {
      throw errorRespuestaInvalida(response.status);
    }

    return { items: data.items, meta };
  } catch (error) {
    throw toApiError(error);
  }
}
