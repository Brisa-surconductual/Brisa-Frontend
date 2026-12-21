import { useEffect, useState } from 'react';

import {
  getAggregateSourceMode,
  getBehavioralAggregate,
} from '../../../data/behavioralAggregateSource.js';
import { getScheduleUnits } from '../../../data/cohortEvolutionSource.js';
import { getCohort } from '../../../data/cohortSource.js';
import {
  isTherapyModality,
  toBehavioralParams,
  toUnitOptions,
  unconfirmedFilters,
} from '../../../services/aggregateFilters.js';
import {
  behavioralViewFromError,
  interpretBehavioralAggregate,
} from '../../../services/behavioralAggregateResponse.js';
import { ALL_OPTION } from '../../../types/aggregateFilters.js';
import {
  AGGREGATE_SOURCE_MODE,
  AGGREGATE_VIEW_STATUS,
} from '../../../types/behavioralAggregate.js';

const DEFAULT_SOURCE = Object.freeze({
  getMode: getAggregateSourceMode,
  getCohort,
  getUnits: getScheduleUnits,
  getAggregate: getBehavioralAggregate,
});

const NO_FILTERS = Object.freeze([]);
const DEMO_VIEW = Object.freeze({
  status: AGGREGATE_VIEW_STATUS.DEMO_UNAVAILABLE,
  data: null,
});

/*
 * Estado de la vista agregada conductual (RF-132). La consulta de
 * indicadores no depende de la carga del nombre de la cohorte.
 *
 * Filtros (RF-135 confirmados para RF-132): modalidad terapéutica y
 * unidad temporal del catálogo real del cronograma. Se envían al backend;
 * el frontend nunca filtra ni recalcula. Cada consulta queda ligada a su
 * cohorte y a sus filtros: al cambiarlos, la vista anterior se descarta y
 * una respuesta tardía nunca se muestra como la actual.
 *
 * En el modo de demostración del M08 no se consulta nada: la vista
 * conductual no está disponible en la demostración.
 */
export function useCohortAggregate({ cohortId, source = DEFAULT_SOURCE } = {}) {
  const [mode] = useState(() => source.getMode());
  const isDemo = mode === AGGREGATE_SOURCE_MODE.DEMO_UNAVAILABLE;
  const [cohort, setCohort] = useState(null);
  const [unitOptions, setUnitOptions] = useState(null);
  const [modality, setModalityState] = useState(ALL_OPTION);
  const [unitId, setUnitIdState] = useState(ALL_OPTION);
  const [outcome, setOutcome] = useState(null);
  const [isLoading, setIsLoading] = useState(!isDemo);
  const [attempt, setAttempt] = useState(0);
  const scheduleCohort = cohort?.scheduleId ? cohort : null;

  useEffect(() => {
    let active = true;
    const update = (value) => {
      if (active) setCohort(value?.id === cohortId ? value : null);
    };

    void Promise.resolve()
      .then(() => source.getCohort(cohortId))
      .then(update, () => update(null));

    return () => {
      active = false;
    };
  }, [attempt, cohortId, source]);

  // Catálogo de unidades del cronograma de la cohorte (filtro de unidad).
  useEffect(() => {
    if (isDemo || !scheduleCohort) return undefined;
    let active = true;

    void Promise.resolve()
      .then(() => source.getUnits(cohortId, scheduleCohort))
      .then(
        (catalog) => {
          if (active) setUnitOptions(toUnitOptions(catalog));
        },
        () => {
          if (active) setUnitOptions(null);
        },
      );

    return () => {
      active = false;
    };
  }, [cohortId, isDemo, scheduleCohort, source]);

  useEffect(() => {
    if (isDemo) return undefined;
    let active = true;
    const params = toBehavioralParams(
      { modality, unitId },
      unitId ? [unitId] : [],
    );

    async function load() {
      setIsLoading(true);
      setOutcome(null);

      let view;
      try {
        view = interpretBehavioralAggregate(
          await source.getAggregate(cohortId, { params }),
          cohortId,
        );
      } catch (error) {
        view = behavioralViewFromError(error);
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
  }, [attempt, cohortId, isDemo, modality, unitId, source]);

  const view = isDemo ? DEMO_VIEW : (outcome?.view ?? null);
  const unconfirmed =
    !isLoading && outcome && 'filters' in outcome.view
      ? unconfirmedFilters(outcome.params, outcome.view.filters)
      : NO_FILTERS;

  return {
    cohort,
    view,
    isLoading: isDemo ? false : isLoading,
    isDemo,
    modality,
    unitId,
    unitOptions,
    unconfirmedFilters: unconfirmed,
    setModality: (value) =>
      setModalityState(isTherapyModality(value) ? value : ALL_OPTION),
    setUnit: (value) =>
      setUnitIdState(
        unitOptions?.some(({ id }) => id === value) ? value : ALL_OPTION,
      ),
    clearFilters: () => {
      setModalityState(ALL_OPTION);
      setUnitIdState(ALL_OPTION);
    },
    retry: () => setAttempt((value) => value + 1),
  };
}
