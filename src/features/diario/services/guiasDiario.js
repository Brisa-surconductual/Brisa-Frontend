// RF-41: como máximo tres guías por unidad, aunque el servidor anuncie más.
export const MAXIMO_GUIAS = 3;

const tieneTexto = (item) =>
  typeof item?.texto === 'string' && item.texto.trim() !== '';

// RF-41: las guías son opcionales. Una respuesta malformada deja la lista vacía
// (sin panel). Solo se descartan ítems sin texto utilizable; `tipo` no se
// muestra ni filtra, y el texto se conserva tal como llega, en el mismo orden.
export function normalizeGuias(data) {
  if (!Array.isArray(data?.items)) return [];

  const maximo =
    Number.isInteger(data.maximo) && data.maximo >= 0
      ? Math.min(data.maximo, MAXIMO_GUIAS)
      : MAXIMO_GUIAS;

  return data.items
    .filter(tieneTexto)
    .slice(0, maximo)
    .map(({ texto }) => ({ texto }));
}
