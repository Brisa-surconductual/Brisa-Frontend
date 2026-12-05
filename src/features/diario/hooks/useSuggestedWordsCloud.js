import { useEffect, useState, useSyncExternalStore } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { evaluarSugerencia } from '../api/sugerencias/evaluarSugerencia.js';
import { responderSugerencia } from '../api/sugerencias/responderSugerencia.js';
import { crearControladorSugerencia } from '../services/controladorSugerencia.js';
import { EVENTO_CHAT_COMPLETADO } from '../types/diario.js';

// Interacciones que confirman que el estudiante volvió a usar la app.
// `click` y no `pointerdown`: una respuesta rápida montaría la hoja antes del
// click del mismo gesto, que la ignoraría sin haberla leído.
const INTERACCIONES = Object.freeze(['click', 'keydown']);

export function useSuggestedWordsCloud({
  origenInicial,
  pausada,
  onSesionVencida,
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [control] = useState(() =>
    crearControladorSugerencia({
      evaluar: evaluarSugerencia,
      responder: responderSugerencia,
    }),
  );
  const estado = useSyncExternalStore(
    control.suscribir,
    control.getEstado,
    control.getEstado,
  );

  useEffect(() => {
    const desactivar = control.activar();
    const alCambiarVisibilidad = () => {
      if (document.visibilityState === 'visible') control.alVolver();
    };

    window.addEventListener(EVENTO_CHAT_COMPLETADO, control.alCompletarChat);
    document.addEventListener('visibilitychange', alCambiarVisibilidad);
    INTERACCIONES.forEach((tipo) =>
      document.addEventListener(tipo, control.alInteractuar, true),
    );

    return () => {
      desactivar();
      window.removeEventListener(
        EVENTO_CHAT_COMPLETADO,
        control.alCompletarChat,
      );
      document.removeEventListener('visibilitychange', alCambiarVisibilidad);
      INTERACCIONES.forEach((tipo) =>
        document.removeEventListener(tipo, control.alInteractuar, true),
      );
    };
  }, [control]);

  useEffect(() => {
    control.alVencerSesion(onSesionVencida);
  }, [control, onSesionVencida]);

  useEffect(() => {
    control.pausar(pausada);
  }, [control, pausada]);

  useEffect(() => {
    control.entrarEnRuta(pathname, origenInicial);
  }, [control, pathname, origenInicial]);

  return {
    // Se calcula con la ruta ya registrada en el controlador.
    sugerencia:
      estado.ruta === pathname && !pausada && control.esVisible()
        ? estado.sugerencia
        : null,
    ocupada: estado.ocupada,
    ignorar: control.ignorar,
    aceptar: (palabras) => control.aceptar(palabras, navigate),
  };
}
