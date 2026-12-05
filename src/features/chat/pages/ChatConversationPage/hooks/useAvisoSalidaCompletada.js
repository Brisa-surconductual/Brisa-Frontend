import { useEffect, useRef } from 'react';

import { avisarSalidaCompletada } from '../utils/salidaCompletada.js';

// RF-49: al salir de una sesión completada se avisa al resto de la app.
export function useAvisoSalidaCompletada(estado) {
  const estadoRef = useRef(estado);

  useEffect(() => {
    estadoRef.current = estado;
  }, [estado]);

  useEffect(() => () => avisarSalidaCompletada(estadoRef.current), []);
}
