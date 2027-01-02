import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';
import { CHAT } from '@/shared/utils/constans.jsx';

import { errorRespuestaInvalida } from '../errorRespuestaInvalida.js';

// RF-30B: PATCH /chat/taxonomia-variables/:codigo con { habilitada }.
// Responde `{ data: { version, variable } }`. Errores: 404
// VARIABLE_NO_ENCONTRADA, 409 VARIABLE_EN_USO_PUBLICADO.
export async function cambiarEstadoVariableTaxonomia(codigo, habilitada) {
  try {
    const response = await apiClient.patch(
      `${CHAT}/taxonomia-variables/${encodeURIComponent(codigo)}`,
      { habilitada },
    );
    const resultado = response.data?.data;

    if (!resultado?.variable?.codigo) {
      throw errorRespuestaInvalida(response.status);
    }

    return resultado;
  } catch (error) {
    throw toApiError(error);
  }
}
