import { useEffect, useState } from 'react';

import { consultarFrecuenciaConsumo } from '../../../api/consumo/consultarFrecuenciaConsumo.js';
import {
  classifyFrequencyError,
  interpretFrequency,
  invalidFrequencyResponse,
  unitOptionsFrom,
} from '../../../services/consumptionFrequency.js';
import { FREQUENCY_LOAD_STATUS as L } from '../../../types/consumptionFrequency.js';

const LOADING = Object.freeze({ status: L.LOADING, error: null });
const READY = Object.freeze({ status: L.READY, error: null });

/*
 * RF-57 y RF-58: consulta de la frecuencia y la tendencia del estudiante
 * de la sesión.
 *
 * - Cada consulta tiene su AbortController: al cambiar de unidad, recargar
 *   o desmontar, la anterior se cancela y su respuesta se ignora.
 * - El GET no recalcula: la recarga manual solo vuelve a leer lo persistido.
 * - Un error no deja datos anteriores a la vista (sin datos parciales).
 * - Los resultados solo viven en memoria: ni almacenamiento ni URL.
 */
export function useConsumptionFrequencyPage() {
  const [unitId, setUnitId] = useState(null);
  const [request, setRequest] = useState(0);
  const [load, setLoad] = useState(LOADING);
  const [view, setView] = useState(null);
  const [options, setOptions] = useState([]);

  useEffect(() => {
    const controller = new AbortController();

    async function run() {
      try {
        const data = await consultarFrecuenciaConsumo({
          idUnidadTemporal: unitId ?? undefined,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        const interpreted = interpretFrequency(data);
        if (!interpreted.ok) {
          setView(null);
          setLoad({ status: L.INVALID_RESPONSE, error: invalidFrequencyResponse() });
          return;
        }

        setView(interpreted.view);
        // Las opciones salen de la consulta sin filtro: son IDs del backend.
        if (unitId === null) setOptions(unitOptionsFrom(interpreted.view));
        setLoad(READY);
      } catch (error) {
        if (controller.signal.aborted) return;

        const failure = classifyFrequencyError(error);
        setView(null);
        setLoad({ status: failure.status, error: failure });
      }
    }

    void run();

    return () => controller.abort();
  }, [unitId, request]);

  function reload() {
    setLoad(LOADING);
    setRequest((value) => value + 1);
  }

  function selectUnit(id) {
    const next = id || null;
    // Solo IDs que el backend entregó en las opciones.
    if (next !== null && !options.some((option) => option.id === next)) return;
    if (next === unitId) return;

    setLoad(LOADING);
    setUnitId(next);
  }

  // Tras un 404 de unidad se vuelve a la consulta sin filtro.
  function showCurrentUnit() {
    setLoad(LOADING);
    if (unitId === null) setRequest((value) => value + 1);
    else setUnitId(null);
  }

  return {
    load,
    view,
    options,
    selectedUnitId: unitId,
    isLoading: load.status === L.LOADING,
    reload,
    selectUnit,
    showCurrentUnit,
  };
}
