import { useEffect, useState } from 'react';

import { obtenerGuias } from '../../../api/guias/obtenerGuias.js';

// RF-41: accesorio e independiente de la carga del formulario. Una consulta por
// apertura de la pantalla, sin caché (la unidad puede haber cambiado).
export function useGuiasOpcionales() {
  const [guias, setGuias] = useState([]);

  useEffect(() => {
    let cancelado = false;

    obtenerGuias()
      .then((recibidas) => {
        if (!cancelado) setGuias(recibidas);
      })
      // Cualquier error deja la pantalla sin panel; no navega ni registra nada.
      .catch(() => {});

    return () => {
      cancelado = true;
    };
  }, []);

  return guias;
}
