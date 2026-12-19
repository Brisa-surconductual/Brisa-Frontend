import { useEffect, useState } from 'react';

import { consultarLogros } from '../../../api/logros/consultarLogros.js';
import {
  classifyAchievementsError,
  interpretAchievements,
  invalidAchievementsResponse,
} from '../../../services/achievements.js';
import { ACHIEVEMENTS_LOAD_STATUS as L } from '../../../types/achievements.js';

const LOADING = Object.freeze({ status: L.LOADING, error: null });
const READY = Object.freeze({ status: L.READY, error: null });

/*
 * RF-72: consulta de «Mis logros».
 *
 * - Cada consulta tiene su AbortController: recargar o desmontar cancela la
 *   anterior y su respuesta tardía se ignora.
 * - Sin reintentos automáticos; un error no deja datos anteriores a la vista.
 * - Los resultados solo viven en memoria.
 */
export function useAchievementsPage() {
  const [request, setRequest] = useState(0);
  const [load, setLoad] = useState(LOADING);
  const [view, setView] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function run() {
      try {
        const data = await consultarLogros({ signal: controller.signal });
        if (controller.signal.aborted) return;

        const interpreted = interpretAchievements(data);
        if (!interpreted.ok) {
          setView(null);
          setLoad({ status: L.INVALID_RESPONSE, error: invalidAchievementsResponse() });
          return;
        }

        setView(interpreted.view);
        setLoad(READY);
      } catch (error) {
        if (controller.signal.aborted) return;

        const failure = classifyAchievementsError(error);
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
