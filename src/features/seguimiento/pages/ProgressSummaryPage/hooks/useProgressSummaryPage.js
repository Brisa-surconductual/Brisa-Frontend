import { useEffect, useState } from 'react';

import { consultarResumen } from '../../../api/resumen/consultarResumen.js';
import {
  classifySummaryError,
  interpretSummary,
  invalidSummaryResponse,
} from '../../../services/progressSummary.js';
import { SUMMARY_LOAD_STATUS as L } from '../../../types/progressSummary.js';

const LOADING = Object.freeze({ status: L.LOADING, error: null });
const READY = Object.freeze({ status: L.READY, error: null });

/*
 * RF-73 y RF-81: consulta del resumen «Mi progreso».
 *
 * - Cada consulta tiene su AbortController: recargar o desmontar cancela la
 *   anterior y su respuesta tardía se ignora.
 * - Sin reintentos automáticos; un error no deja datos anteriores a la vista.
 * - Los resultados solo viven en memoria de la página: al cerrar sesión la
 *   página se desmonta y otra sesión empieza sin datos.
 */
export function useProgressSummaryPage() {
  const [request, setRequest] = useState(0);
  const [load, setLoad] = useState(LOADING);
  const [view, setView] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function run() {
      try {
        const data = await consultarResumen({ signal: controller.signal });
        if (controller.signal.aborted) return;

        const interpreted = interpretSummary(data);
        if (!interpreted.ok) {
          setView(null);
          setLoad({ status: L.INVALID_RESPONSE, error: invalidSummaryResponse() });
          return;
        }

        setView(interpreted.view);
        setLoad(READY);
      } catch (error) {
        if (controller.signal.aborted) return;

        const failure = classifySummaryError(error);
        setView(null);
        setLoad({ status: failure.status, error: failure });
      }
    }

    void run();

    return () => controller.abort();
  }, [request]);

  function reload() {
    setLoad(LOADING);
    setRequest((value) => value + 1);
  }

  return {
    load,
    view,
    isLoading: load.status === L.LOADING,
    reload,
  };
}
