/*
 * Mensaje visible para un error de `api/` ya normalizado
 * (`toApiError`): el `mensaje` del backend o, si no hay, el
 * alternativo. Los errores lanzados localmente ya traen en
 * `message` un texto para el usuario; el de axios (por ejemplo,
 * una cancelación) es técnico y en inglés, y no se muestra.
 */
export function getApiErrorMessage(error, fallbackMessage) {
  const message =
    error?.mensaje ?? (error?.isAxiosError ? '' : error?.message);

  return typeof message === 'string' && message.trim()
    ? message
    : fallbackMessage;
}
