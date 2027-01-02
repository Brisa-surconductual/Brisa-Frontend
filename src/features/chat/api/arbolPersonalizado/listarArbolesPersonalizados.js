import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import { errorRespuestaInvalida } from '../errorRespuestaInvalida.js';

import { RUTA_ARBOLES_PERSONALIZADOS } from './rutaArbolesPersonalizados.js';

// RF-25C: GET /chat/administracion/arboles-personalizados. Responde
// `{ combinaciones: [{ tipo_dependencia, tipo_craving, publicado, versiones }] }`
// con las cuatro combinaciones de perfil, aunque no tengan árboles.
export async function listarArbolesPersonalizados() {
  try {
    const response = await apiClient.get(RUTA_ARBOLES_PERSONALIZADOS);
    const combinaciones = response.data?.combinaciones;

    if (!Array.isArray(combinaciones)) {
      throw errorRespuestaInvalida(response.status);
    }

    return combinaciones;
  } catch (error) {
    throw toApiError(error);
  }
}
