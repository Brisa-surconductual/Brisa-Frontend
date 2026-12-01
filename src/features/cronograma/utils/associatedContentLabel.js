/*
 * Texto del contador de contenidos asociados de una unidad temporal.
 * Devuelve null si el dato no llegó o no es válido: un campo ausente o
 * erróneo no debe mostrarse como "Sin contenidos asociados".
 */
export function associatedContentLabel(count) {
  if (!Number.isInteger(count) || count < 0) return null;
  if (count === 0) return 'Sin contenidos asociados';
  return count === 1 ? '1 contenido asociado' : `${count} contenidos asociados`;
}
