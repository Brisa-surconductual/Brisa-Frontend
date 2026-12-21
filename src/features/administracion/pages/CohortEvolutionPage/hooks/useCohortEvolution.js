import { useEffect, useState } from 'react';

import { getCohort } from '../../../data/cohortSource.js';
import {
  getCohortEvolution,
  getEvolutionSourceMode,
  getScheduleUnits,
} from '../../../data/cohortEvolutionSource.js';
import {
  isTherapyModality,
  toEvolutionParams,
  unconfirmedFilters,
} from '../../../services/aggregateFilters.js';
import { withTimeout } from '../../../services/cohortDashboard.js';
import {
  evolutionViewFromError,
  interpretCohortEvolution,
} from '../../../services/cohortEvolutionResponse.js';
import {
  ALL_OPTION,
  EVOLUTION_SCOPE,
} from '../../../types/aggregateFilters.js';
import { AGGREGATE_SOURCE_MODE } from '../../../types/behavioralAggregate.js';
import {
  EVOLUTION_QUERY_TIMEOUT_MS,
  EVOLUTION_STATUS,
} from '../../../types/cohortEvolution.js';

const DEFAULT_SOURCE = Object.freeze({
  getMode: getEvolutionSourceMode,
  getCohort,
  getUnits: getScheduleUnits,
  getEvolution: getCohortEvolution,
});

// Situaciones en las que la respuesta informa sus filtros aplicados.
const REPORTS_FILTERS = Object.freeze([
  EVOLUTION_STATUS.READY,
  EVOLUTION_STATUS.NO_DATA,
  EVOLUTION_STATUS.NO_FILTER_RESULTS,
  EVOLUTION_STATUS.INSUFFICIENT_UNITS,
]);

const DEMO_VIEW = Object.freeze({
  status: EVOLUTION_STATUS.DEMO_UNAVAILABLE,
  units: Object.freeze([]),
});

/*
 * Estado de la evolución temporal (RF-141). Los filtros (modalidad y
 * alcance de unidades) se envían al backend; el frontend no filtra la
 * serie. Cada consulta queda ligada a su cohorte y a sus filtros: al
 * cambiar cualquiera, la vista anterior se descarta y una respuesta
 * tardía de otra consulta nunca se muestra.
 *
 * El catálogo del cronograma se pide siempre que la serie trae al menos
 * una unidad, incluida la única unidad de `incluir_historicas=false`,
 * para mostrar su nombre y posición reales.
 *
 * En el modo de demostración del M08 no se consulta nada: la evolución
 * no está disponible en la demostración.
 */
export function useCohortEvolution({
  cohortId,
  source = DEFAULT_SOURCE,
  timeoutMs = EVOLUTION_QUERY_TIMEOUT_MS,
} = {}) {
  const [mode] = useState(() => source.getMode());
  const isDemo = mode === AGGREGATE_SOURCE_MODE.DEMO_UNAVAILABLE;
  const [cohort, setCohort] = useState(null);
  const [modality, setModalityState] = useState(ALL_OPTION);
  const [scope, setScopeState] = useState(EVOLUTION_SCOPE.ALL);
  const [outcome, setOutcome] = useState(null);
  const [isLoading, setIsLoading] = useState(!isDemo);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    // El detalle identifica la cohorte de la cabecera y su cronograma.
    const cohortRequest = withTimeout(
      Promise.resolve().then(() => source.getCohort(cohortId)),
      timeoutMs,
    ).then((value) => (value?.id === cohortId ? value : null));
    void cohortRequest.then(
      (value) => {
        if (active) setCohort(value);
      },
      () => {
        if (active) setCohort(null);
      },
    );

    if (isDemo) {
      return () => {
        active = false;
      };
    }

    const params = toEvolutionParams({ modality, scope });

    async function load() {
      setIsLoading(true);
      setOutcome(null);

      let view;
      try {
        const response = await withTimeout(
          Promise.resolve().then(() =>
            source.getEvolution(cohortId, { params }),
          ),
          timeoutMs,
        );
        const ids = response?.serie_unidades_temporales;
        let catalog = [];
        if (active && Array.isArray(ids) && ids.length > 0) {
          const currentCohort = await cohortRequest;
          if (!active) return;
          catalog = await withTimeout(
            Promise.resolve().then(() =>
              source.getUnits(cohortId, currentCohort),
            ),
            timeoutMs,
          );
        }
        view = interpretCohortEvolution(response, catalog, cohortId);
      } catch (error) {
        view = evolutionViewFromError(error);
      }

      if (active) {
        setOutcome({ view, params });
        setIsLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [attempt, cohortId, isDemo, modality, scope, source, timeoutMs]);

  const view = isDemo ? DEMO_VIEW : (outcome?.view ?? null);
  const unconfirmed =
    !isLoading && outcome && REPORTS_FILTERS.includes(outcome.view.status)
      ? unconfirmedFilters(outcome.params, outcome.view.filters)
      : Object.freeze([]);

  return {
    cohort,
    view,
    isLoading: isDemo ? false : isLoading,
    isDemo,
    modality,
    scope,
    unconfirmedFilters: unconfirmed,
    setModality: (value) =>
      setModalityState(isTherapyModality(value) ? value : ALL_OPTION),
    setScope: (value) =>
      setScopeState(
        value === EVOLUTION_SCOPE.LATEST
          ? EVOLUTION_SCOPE.LATEST
          : EVOLUTION_SCOPE.ALL,
      ),
    clearFilters: () => {
      setModalityState(ALL_OPTION);
      setScopeState(EVOLUTION_SCOPE.ALL);
    },
    retry: () => setAttempt((value) => value + 1),
  };
}
