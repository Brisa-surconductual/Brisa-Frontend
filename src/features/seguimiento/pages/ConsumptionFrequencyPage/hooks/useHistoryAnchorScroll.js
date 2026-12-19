import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

import { HISTORY_ANCHOR } from '../../../types/progressSummary.js';

/*
 * RF-73: «Histórico de consumo» abre esta pantalla con `#historial-unidades`.
 * `BrowserRouter` no desplaza hasta un ancla y la sección solo existe cuando
 * la frecuencia cargó: al estar lista, se lleva la vista y el foco a ella.
 * Una sola vez por navegación: cambiar de unidad o actualizar vuelve a
 * cargar la frecuencia, pero no debe devolver la vista al histórico.
 */
export function useHistoryAnchorScroll(isReady) {
  const { hash, key } = useLocation();
  const handledKey = useRef(null);

  useEffect(() => {
    if (!isReady || hash !== `#${HISTORY_ANCHOR}` || handledKey.current === key) return;

    const target = document.getElementById(HISTORY_ANCHOR);
    if (!target) return;

    handledKey.current = key;
    target.scrollIntoView({ block: 'start' });
    target.focus({ preventScroll: true });
  }, [isReady, hash, key]);
}
