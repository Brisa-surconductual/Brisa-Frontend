import { useEffect, useState } from 'react';

import { consultarRacha } from '../../../api/racha/consultarRacha.js';
import {
  classifyStreakError,
  interpretStreak,
  invalidStreakResponse,
} from '../../../services/streak.js';
import { STREAK_LOAD_STATUS as L } from '../../../types/streak.js';

const LOADING = Object.freeze({ status: L.LOADING, error: null });
const READY = Object.freeze({ status: L.READY, error: null });

/*
 * RF-59: consulta de la racha, independiente de la de frecuencia. La racha
 * es global del programa: no depende de la unidad elegida y su fallo no
 * oculta la frecuencia (ni al revés).
 *
 * - Cada consulta tiene su AbortController: recargar o desmontar cancela la
 *   anterior y su respuesta tardía se ignora.
 * - El GET no recalcula; un error no deja datos anteriores a la vista.
 * - Los resultados solo viven en memoria.
 */
export function useStreakQuery() {
  const [request, setRequest] = useState(0);
  const [load, setLoad] = useState(LOADING);
  const [view, setView] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function run() {
      try {
        const data = await consultarRacha({ signal: controller.signal });
        if (controller.signal.aborted) return;

        const interpreted = interpretStreak(data);
        if (!interpreted.ok) {
          setView(null);
          setLoad({ status: L.INVALID_RESPONSE, error: invalidStreakResponse() });
          return;
        }

        setView(interpreted.view);
        setLoad(READY);
      } catch (error) {
        if (controller.signal.aborted) return;

        const failure = classifyStreakError(error);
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
