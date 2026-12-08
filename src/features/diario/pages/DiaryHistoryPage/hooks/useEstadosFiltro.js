import { useEffect, useState } from 'react';

import { obtenerEstadosEmocionales } from '../../../api/catalogos/obtenerEstadosEmocionales.js';

// Opciones del filtro de estado, aparte de la consulta del historial: sin
// consentimiento el catálogo responde 403 y solo se oculta ese filtro (A-096).
export function useEstadosFiltro() {
  const [estados, setEstados] = useState([]);

  useEffect(() => {
    let cancelado = false;

    obtenerEstadosEmocionales()
      .then((recibidos) => {
        if (!cancelado) setEstados(recibidos);
      })
      .catch(() => {});

    return () => {
      cancelado = true;
    };
  }, []);

  return estados;
}
