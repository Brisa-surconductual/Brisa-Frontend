import { useSyncExternalStore } from 'react';

// Proporción de referencia del lienzo para organizar el árbol: apaisada
// desde `md` (el lienzo es ancho) y vertical en móvil. Solo cambia al cruzar
// ese punto de corte, así que el layout no se recalcula al mover la cámara.
export const CONSULTA_APAISADO = '(min-width: 768px)';
export const PROPORCION_APAISADA = 16 / 9;
export const PROPORCION_VERTICAL = 3 / 4;

function suscribir(avisar) {
  const consulta = globalThis.window?.matchMedia?.(CONSULTA_APAISADO);
  consulta?.addEventListener?.('change', avisar);
  return () => consulta?.removeEventListener?.('change', avisar);
}

function leer() {
  return globalThis.window?.matchMedia?.(CONSULTA_APAISADO).matches ?? true;
}

export function useLienzoApaisado() {
  const apaisado = useSyncExternalStore(suscribir, leer, () => true);
  return apaisado ? PROPORCION_APAISADA : PROPORCION_VERTICAL;
}
