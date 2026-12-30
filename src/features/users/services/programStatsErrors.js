import { toApiError } from '@/shared/utils/apiError.js';

// Texto de las estadísticas del programa. Una respuesta inválida (error
// local, sin estado) usa el texto general.
export function getProgramStatsErrorText(error) {
  const { status } = toApiError(error);

  if (status === 401) {
    return 'Tu sesión expiró. Vuelve a iniciar sesión para consultar las estadísticas.';
  }
  if (status === 403) {
    return 'No tienes permisos para consultar las estadísticas del programa.';
  }
  return 'No pudimos cargar las estadísticas. Intenta nuevamente.';
}
