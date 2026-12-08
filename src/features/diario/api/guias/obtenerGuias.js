import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import { normalizeGuias } from '../../services/guiasDiario.js';

// RF-41: GET /diario/guias, guías opcionales de la unidad temporal vigente.
// El servidor resuelve la unidad del estudiante; la consulta no lleva
// parámetros. Sin unidad activa o sin guías responde 200 con `items: []`.
export async function obtenerGuias() {
  try {
    const response = await apiClient.get('/diario/guias');

    return normalizeGuias(response.data);
  } catch (error) {
    throw toApiError(error);
  }
}
