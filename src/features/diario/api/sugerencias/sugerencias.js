import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import { normalizarSugerencia } from '../../services/sugerenciaDiario.js';

// `apiClient` no tiene límite: sin este, la nube podría quedar ocupada.
const OPCIONES = Object.freeze({ timeout: 10000 });

// RF-49: la nube que corresponde mostrar, o `null` (204: ninguna).
export async function evaluarSugerencia(origen) {
  try {
    const response = await apiClient.post(
      '/diario/sugerencias/evaluar',
      { origen },
      OPCIONES,
    );

    return normalizarSugerencia(response.data);
  } catch (error) {
    throw toApiError(error);
  }
}

// RF-49: con palabras se acepta; sin ellas se ignora (el backend rechaza
// `palabras_seleccionadas` al ignorar, aunque vaya vacía).
export async function responderSugerencia(idSugerencia, palabras = null) {
  try {
    await apiClient.patch(
      `/diario/sugerencias/${encodeURIComponent(idSugerencia)}`,
      palabras
        ? { estado: 'ACEPTADA', palabras_seleccionadas: palabras }
        : { estado: 'IGNORADA' },
      OPCIONES,
    );
  } catch (error) {
    throw toApiError(error);
  }
}
