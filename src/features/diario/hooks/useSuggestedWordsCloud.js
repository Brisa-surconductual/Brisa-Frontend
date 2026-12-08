import { useEffect, useState, useSyncExternalStore } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import {
  evaluarSugerencia,
  responderSugerencia,
} from '../api/sugerencias/sugerencias.js';
import { crearControladorNube } from '../services/controladorNube.js';
import { rutaMuestraNube } from '../services/sugerenciaDiario.js';

const NUEVA_PATH = '/app/estudiante/diario/nueva';

export function useSuggestedWordsCloud() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [nube] = useState(() =>
    crearControladorNube({
      evaluar: evaluarSugerencia,
      responder: responderSugerencia,
    }),
  );
  const { sugerencia, ocupada, error } = useSyncExternalStore(
    nube.suscribir,
    nube.getEstado,
    nube.getEstado,
  );

  useEffect(() => {
    // Evaluar no renueva la sesión en el backend: no hay que esperar a que
    // el estudiante toque algo.
    function alCambiarVisibilidad() {
      if (document.visibilityState === 'visible') nube.alVolver();
    }

    document.addEventListener('visibilitychange', alCambiarVisibilidad);

    return () => {
      document.removeEventListener('visibilitychange', alCambiarVisibilidad);
      nube.salir();
    };
  }, [nube]);

  useEffect(() => {
    nube.entrarEnRuta(pathname);
  }, [nube, pathname]);

  async function escribir(palabras) {
    const precarga = await nube.aceptar(palabras);

    if (precarga) navigate(NUEVA_PATH, { state: precarga });
  }

  return {
    // En las demás pantallas queda pendiente, sin contarse como ignorada.
    sugerencia: rutaMuestraNube(pathname) ? sugerencia : null,
    ocupada,
    error,
    escribir,
    ignorar: nube.ignorar,
  };
}
