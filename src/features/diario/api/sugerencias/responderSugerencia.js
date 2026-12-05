import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import { cuerpoRespuesta } from '../../services/sugerenciaDiario.js';

// RF-49: sin `palabras` la sugerencia se ignora; con ellas se acepta.
export async function responderSugerencia(idSugerencia, palabras) {
  try {
    await apiClient.patch(
      `/diario/sugerencias/${encodeURIComponent(idSugerencia)}`,
      cuerpoRespuesta(palabras),
    );
  } catch (error) {
    throw toApiError(error);
  }
}
