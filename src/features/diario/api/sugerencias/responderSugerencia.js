import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import { cuerpoRespuesta } from '../../services/sugerenciaDiario.js';
import { TIEMPO_LIMITE_SUGERENCIA_MS } from '../../types/diario.js';

// RF-49: sin `palabras` la sugerencia se ignora; con ellas se acepta.
export async function responderSugerencia(idSugerencia, palabras) {
  try {
    await apiClient.patch(
      `/diario/sugerencias/${encodeURIComponent(idSugerencia)}`,
      cuerpoRespuesta(palabras),
      { timeout: TIEMPO_LIMITE_SUGERENCIA_MS },
    );
  } catch (error) {
    throw toApiError(error);
  }
}
