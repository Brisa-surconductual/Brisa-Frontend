import { toApiError } from '@/shared/utils/apiError.js';

/*
 * Texto visible para un error de la API en el registro.
 *
 * - El mensaje del backend se muestra tal cual, como lo entrega
 *   `toApiError` (una lista de ValidationPipe llega unida en una frase).
 * - `data.error` no se usa: en NestJS es el nombre del estado HTTP en
 *   inglés («Bad Request»), no un mensaje para la persona usuaria.
 * - El `message` de un error de axios («Network Error», «Request failed
 *   with status code 500», «canceled») es técnico y en inglés: se usa
 *   el respaldo.
 * - Un error lanzado localmente ya trae texto para el usuario.
 */
export function getApiErrorText(error, fallbackMessage) {
  // Una cancelación pasa sin normalizar y no trae `mensaje`.
  const { mensaje } = toApiError(error);

  if (mensaje?.trim()) return mensaje;

  if (
    !error?.isAxiosError &&
    typeof error?.message === 'string' &&
    error.message.trim()
  ) {
    return error.message;
  }

  return fallbackMessage;
}
