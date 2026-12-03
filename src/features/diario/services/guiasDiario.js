export const MAXIMO_GUIAS_POR_DEFECTO = 3;

const tieneTexto = (item) =>
  typeof item?.texto === 'string' && item.texto.trim() !== '';

// RF-41: las guías son opcionales. Una respuesta malformada deja la lista vacía
// (sin panel); `tipo` no se muestra ni filtra.
export function normalizeGuias(data) {
  if (!Array.isArray(data?.items)) return [];

  const maximo =
    Number.isInteger(data.maximo) && data.maximo >= 0
      ? data.maximo
      : MAXIMO_GUIAS_POR_DEFECTO;

  return data.items
    .filter(tieneTexto)
    .slice(0, maximo)
    .map(({ texto }) => ({ texto }));
}
