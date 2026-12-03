import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import { normalizeGuias } from '../../services/guiasDiario.js';

// RF-41: GET /diario/guias, guías opcionales de la unidad vigente. La resuelve
// el servidor, sin parámetros. El endpoint aún no existe (A-092).
export async function obtenerGuias() {
  try {
    const response = await apiClient.get('/diario/guias');

    return normalizeGuias(response.data);
  } catch (error) {
    throw toApiError(error);
  }
}
