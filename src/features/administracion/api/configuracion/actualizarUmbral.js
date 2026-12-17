import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import { THRESHOLDS_PATH } from './listarUmbrales.js';

/*
 * RF-79 / RF-136: cambia UN parámetro global con control optimista.
 * Usa PATCH (no el PUT heredado de RF-136) y el cliente HTTP común, que
 * envía la cookie de sesión y la cabecera X-CSRF-Token. El cuerpo lo
 * arma services/thresholdSettings.js: valor_nuevo,
 * valor_anterior_esperado y, opcional, justificacion_cambio; nunca
 * identificadores de usuarios o participantes.
 *
 * Una sola petición: sin reintentos ni cancelación (una escritura
 * abortada no dice si el servidor la aplicó).
 */
export async function actualizarUmbral(type, body) {
  try {
    const { data } = await apiClient.patch(`${THRESHOLDS_PATH}/${encodeURIComponent(type)}`, body);
    return data;
  } catch (error) {
    throw toApiError(error);
  }
}
