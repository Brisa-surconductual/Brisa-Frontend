import { API_ERROR_CLIENTE } from '@/shared/utils/apiError.js';

/*
 * Parte común de los errores al cargar una consulta de seguimiento,
 * decididos por `status` (C-ERR-9). `status` es el catálogo de estados de la
 * pantalla y `text` sus textos (`denied` y `failure`). El 403 no muestra el
 * mensaje del backend para no exponer detalles de la sesión; el resto lo
 * muestra tal cual cuando existe.
 */
export function classifyLoadError(error, status, text) {
  const offline =
    error?.codigo === API_ERROR_CLIENTE.SIN_CONEXION || error?.status == null;

  if (offline) return { status: status.CONNECTION_ERROR, message: '', canRetry: true };
  if (error.status === 401) {
    return { status: status.UNAUTHENTICATED, message: '', canRetry: false };
  }
  if (error.status === 403) {
    return { status: status.DENIED, message: text.denied, canRetry: false };
  }

  const backendMessage =
    error.codigo === API_ERROR_CLIENTE.DESCONOCIDO ? '' : (error.mensaje ?? '');

  return {
    status: status.SERVER_ERROR,
    message: backendMessage || text.failure,
    canRetry: error.reintentable === true,
  };
}

// Forma que espera `ApiErrorMessage` (sin conexión usa su texto común).
export const toLoadErrorDisplay = (failure, status) => ({
  codigo:
    failure.status === status.CONNECTION_ERROR ? API_ERROR_CLIENTE.SIN_CONEXION : null,
  mensaje: failure.message,
  reintentable: failure.canRetry,
});
