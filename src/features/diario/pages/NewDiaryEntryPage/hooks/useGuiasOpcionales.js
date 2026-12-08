import { useEffect, useState } from 'react';

import { obtenerGuias } from '../../../api/guias/obtenerGuias.js';

// RF-41: accesorio e independiente de la carga del formulario (configuración y
// catálogo). Una consulta por apertura de la pantalla y sin caché: la unidad
// temporal la decide el servidor y puede haber cambiado desde la última vez.
export function useGuiasOpcionales() {
  const [guias, setGuias] = useState([]);

  useEffect(() => {
    let cancelado = false;

    obtenerGuias()
      .then((recibidas) => {
        if (!cancelado) setGuias(recibidas);
      })
      // Recurso opcional: cualquier error deja la pantalla sin panel, sin
      // mensajes, sin navegar y sin registrar nada.
      .catch(() => {});

    return () => {
      cancelado = true;
    };
  }, []);

  return guias;
}
