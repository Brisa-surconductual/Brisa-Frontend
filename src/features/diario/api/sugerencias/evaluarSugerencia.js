import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import { normalizarSugerencia } from '../../services/sugerenciaDiario.js';
import { TIEMPO_LIMITE_SUGERENCIA_MS } from '../../types/diario.js';

// RF-49: devuelve la sugerencia a mostrar, o `null` (204: nada que mostrar).
export async function evaluarSugerencia(origen) {
  try {
    const response = await apiClient.post(
      '/diario/sugerencias/evaluar',
      { origen },
      { timeout: TIEMPO_LIMITE_SUGERENCIA_MS },
    );

    return normalizarSugerencia(response.data);
  } catch (error) {
    throw toApiError(error);
  }
}
