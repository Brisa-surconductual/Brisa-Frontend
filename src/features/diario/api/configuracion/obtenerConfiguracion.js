import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

// RF-45: `limite_palabras` es el único dato que usa la pantalla.
export async function obtenerConfiguracion() {
  try {
    const response = await apiClient.get('/diario/configuracion');

    const limite = response.data?.limite_palabras;

    // Sin un límite válido el contador bloquearía todo el texto sin avisar.
    // Se trata como error de carga genérico (D20): sin código ni mensaje propios.
    if (!Number.isInteger(limite) || limite < 1) {
      throw toApiError({ response: { status: 500, data: {} } });
    }

    return { limitePalabras: limite };
  } catch (error) {
    throw toApiError(error);
  }
}
