/*
 * Teclado del patrón WAI-ARIA Tabs con activación automática: flechas
 * (con vuelta), Inicio y Fin. Devuelve el índice de la pestaña a la que
 * se mueve el foco, o null si la tecla no es de navegación.
 */
export function nextTabIndex(key, index, count) {
  if (count < 1) return null;

  switch (key) {
    case 'ArrowRight':
      return (index + 1) % count;
    case 'ArrowLeft':
      return (index - 1 + count) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}

// Identificadores que enlazan cada pestaña con su panel (aria-controls).
export const tabId = (key) => `ficha-pestana-${key}`;
export const panelId = (key) => `ficha-panel-${key}`;
