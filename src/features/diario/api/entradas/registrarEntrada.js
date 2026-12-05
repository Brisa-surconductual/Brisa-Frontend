import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import {
  normalizeEntradaRequest,
  normalizeEntradaResponse,
} from '../../services/entradaDiario.js';

// `toApiError` descarta `detalle`; el 400 por límite lo trae (RF-45) y la
// pantalla muestra el conteo y el límite del servidor.
function aError(error) {
  const detalle = error?.response?.data?.detalle;
  const normalizado = toApiError(error);

  return detalle ? { ...normalizado, detalle } : normalizado;
}

// RF-40: el cuerpo lo arma `normalizeEntradaRequest` (lista blanca; nunca
// fecha, hora ni id_usuario). El X-CSRF-Token lo pone apiClient.
export async function registrarEntrada(entrada) {
  try {
    const response = await apiClient.post(
      '/diario/entradas',
      normalizeEntradaRequest(entrada),
    );

    return normalizeEntradaResponse(response.data);
  } catch (error) {
    throw aError(error);
  }
}
