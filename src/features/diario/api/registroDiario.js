import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import {
  normalizeEntradaRequest,
  normalizeEntradaResponse,
} from '../services/entradaDiario.js';

const DIARIO = '/diario';

// `toApiError` descarta `detalle`; el 400 por límite lo trae (RF-45) y la
// pantalla muestra el conteo y el límite del servidor.
function aError(error) {
  const detalle = error?.response?.data?.detalle;
  const normalizado = toApiError(error);

  return detalle ? { ...normalizado, detalle } : normalizado;
}

// RF-45: `limite_palabras` es el único dato que usa la pantalla.
export async function obtenerConfiguracion() {
  try {
    const response = await apiClient.get(`${DIARIO}/configuracion`);

    const limite = response.data?.limite_palabras;

    // Sin un límite válido el contador bloquearía todo el texto sin avisar.
    // Se trata como error de carga genérico (D20): sin código ni mensaje propios.
    if (!Number.isInteger(limite) || limite < 1) {
      throw toApiError({ response: { status: 500, data: {} } });
    }

    return { limitePalabras: limite };
  } catch (error) {
    throw aError(error);
  }
}

// RF-42: estados vigentes, ya ordenados por el backend.
export async function obtenerEstadosEmocionales() {
  try {
    const response = await apiClient.get(
      `${DIARIO}/catalogos/estados-emocionales`,
    );

    return response.data.items.map(({ codigo_estado, etiqueta }) => ({
      codigo: codigo_estado,
      etiqueta,
    }));
  } catch (error) {
    throw aError(error);
  }
}

// RF-40: el cuerpo lo arma `normalizeEntradaRequest` (lista blanca; nunca
// fecha, hora ni id_usuario). El X-CSRF-Token lo pone apiClient.
export async function registrarEntrada(entrada) {
  try {
    const response = await apiClient.post(
      `${DIARIO}/entradas`,
      normalizeEntradaRequest(entrada),
    );

    return normalizeEntradaResponse(response.data);
  } catch (error) {
    throw aError(error);
  }
}
