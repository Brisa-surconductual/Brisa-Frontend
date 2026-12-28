import { nuevoUuid } from '../utils/nuevoUuid.js';

// RF-37: cada petición de la conversación lleva su `X-Request-Id`. El
// backend lo registra y lo devuelve; si no hay respuesta, el error conserva
// el enviado para correlacionarlo.
export const conIdPeticion = (config = {}) => ({
  ...config,
  headers: { ...config.headers, 'X-Request-Id': nuevoUuid() },
});
