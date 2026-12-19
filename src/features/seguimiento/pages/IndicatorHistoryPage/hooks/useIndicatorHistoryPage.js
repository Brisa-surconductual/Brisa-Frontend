import { useEffect, useState } from 'react';

import { consultarHistorico } from '../../../api/historico/consultarHistorico.js';
import {
  classifyHistoryError,
  interpretHistory,
  invalidHistoryResponse,
} from '../../../services/indicatorHistory.js';
import {
  DEFAULT_HISTORY_INDICATOR,
  HISTORY_INDICATOR,
  HISTORY_LAST_UNITS,
  HISTORY_LOAD_STATUS as L,
  HISTORY_RANGE,
} from '../../../types/indicatorHistory.js';

const LOADING = Object.freeze({ status: L.LOADING, error: null });
const READY = Object.freeze({ status: L.READY, error: null });

const lastUnitsOf = (range) => (range === HISTORY_RANGE.LAST_UNITS ? HISTORY_LAST_UNITS : null);

/*
 * RF-71 y RF-76: consulta del histórico con su indicador y su rango.
 *
 * - Cambiar un filtro, recargar o desmontar cancela la consulta anterior
 *   (un AbortController por consulta) y su respuesta tardía se ignora.
 * - Al cambiar un filtro la vista se vacía: nunca se muestran unidades de
 *   otro indicador o rango mientras carga el nuevo.
 * - Sin reintentos automáticos; un error no deja datos anteriores.
 * - Filtros y resultados solo viven en memoria de la página: otra sesión
 *   empieza en Consumo y sin datos.
 */
export function useIndicatorHistoryPage() {
  const [indicator, setIndicator] = useState(DEFAULT_HISTORY_INDICATOR);
  const [range, setRange] = useState(HISTORY_RANGE.ALL);
  const [request, setRequest] = useState(0);
  const [load, setLoad] = useState(LOADING);
  const [view, setView] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const lastUnits = lastUnitsOf(range);

    async function run() {
      try {
        const data = await consultarHistorico({
          indicador: indicator,
          ultimas: lastUnits ?? undefined,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        const interpreted = interpretHistory(data, { indicator, lastUnits });
        if (!interpreted.ok) {
          setView(null);
          setLoad({ status: L.INVALID_RESPONSE, error: invalidHistoryResponse() });
          return;
        }

        setView(interpreted.view);
        setLoad(READY);
      } catch (error) {
        if (controller.signal.aborted) return;

        const failure = classifyHistoryError(error);
        setView(null);
        setLoad({ status: failure.status, error: failure });
      }
    }

    void run();

    return () => controller.abort();
  }, [indicator, range, request]);

  function startLoading() {
    setView(null);
    setLoad(LOADING);
  }

  function selectIndicator(next) {
    if (next === indicator || !Object.values(HISTORY_INDICATOR).includes(next)) return;
    startLoading();
    setIndicator(next);
  }

  function selectRange(next) {
    if (next === range || !Object.values(HISTORY_RANGE).includes(next)) return;
    startLoading();
    setRange(next);
  }

  function reload() {
    setLoad(LOADING);
    setRequest((value) => value + 1);
  }

  return {
    indicator,
    range,
    load,
    view,
    isLoading: load.status === L.LOADING,
    selectIndicator,
    selectRange,
    reload,
  };
}
