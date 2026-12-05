import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import {
  construirParametrosHistorial,
  normalizeHistorial,
} from '../../services/historialDiario.js';

// RF-47: historial propio. El estudiante sale de la sesión (RF-48).
export async function listarHistorial(consulta) {
  try {
    const response = await apiClient.get('/diario/entradas', {
      params: construirParametrosHistorial(consulta),
    });

    return normalizeHistorial(response.data);
  } catch (error) {
    throw toApiError(error);
  }
}
