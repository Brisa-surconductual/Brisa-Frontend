import { toApiError } from '@/shared/utils/apiError.js';

import { CHAT_CLIENT_ERROR } from '../types/chatErrorCodes.js';

// El backend respondió, pero sin la forma del contrato: no es una caída de
// conexión. Lleva `response` para que `toApiError` no lo tome como
// SIN_CONEXION; ya normalizado, el `catch` de la función lo deja pasar.
export const errorRespuestaInvalida = (status = null) =>
  toApiError({
    response: {
      status,
      data: { codigo: CHAT_CLIENT_ERROR.RESPUESTA_INVALIDA },
    },
  });
