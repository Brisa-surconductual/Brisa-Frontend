import { Link, useParams } from 'react-router-dom';
import { Activity, ArrowLeft, Layers } from 'lucide-react';

import {
  AggregateFilters,
  FilterReport,
} from '../../components/AggregateFilters/index.js';
import { BehavioralAggregateView } from '../../components/BehavioralAggregateView/index.js';
import { ReadOnlyNotice } from '../../components/ReadOnlyNotice/index.js';
import { StaleBadge } from '../../components/StaleDataNotice/index.js';
import { AGGREGATE_VIEW_STATUS } from '../../types/behavioralAggregate.js';
import { COHORTS_PATH, getCohortDetailPath } from '../../utils/cohortRoutes.js';

import { useCohortAggregate } from './hooks/useCohortAggregate.js';

// Se monta de nuevo al cambiar de cohorte: la vista de otra cohorte nunca
// queda visible ni se mezcla con la nueva.
export function CohortAggregatePage() {
  const { idCohorte } = useParams();

  return <CohortAggregate key={idCohorte ?? ''} />;
}

/*
 * Vista agregada conductual de una cohorte
 * (/cohortes/:idCohorte/vista-agregada, RF-132). Solo consulta y solo
 * agregados: no muestra participantes ni enlaza a fichas individuales. La
 * página compone; el estado y los filtros viven en useCohortAggregate.
 */
function CohortAggregate() {
  const { idCohorte } = useParams();
  const cohortId = idCohorte ?? null;
  const {
    cohort,
    view,
    isLoading,
    isDemo,
    modality,
    unitId,
    unitOptions,
    unconfirmedFilters,
    setModality,
    setUnit,
    clearFilters,
    retry,
  } = useCohortAggregate({ cohortId });

  const cohortName = cohort?.name?.trim();
  const isStale = !isLoading && view?.status === AGGREGATE_VIEW_STATUS.STALE;
  const unitLabel = (id) => {
    const unit = unitOptions?.find((option) => option.id === id);
    return unit ? `${unit.position}. ${unit.label}` : null;
  };

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-[var(--space-6)] px-[var(--space-4)] py-[var(--space-6)] md:px-[var(--space-7)] md:py-[var(--space-8)]">
      <Link
        to={cohortId ? getCohortDetailPath(cohortId) : COHORTS_PATH}
        className="-ml-[var(--space-2)] inline-flex min-h-[44px] w-fit items-center gap-[var(--space-2)] rounded-[var(--radius-md)] px-[var(--space-2)] text-[length:var(--font-size-sm)] font-bold text-[var(--brand-600)] no-underline transition-colors duration-150 hover:bg-[var(--surface-hover)] motion-reduce:transition-none"
      >
        <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
        Volver a la cohorte
      </Link>

      <header className="flex flex-col gap-[var(--space-2)]">
        <p className="m-0 text-[length:var(--font-size-xs)] font-bold tracking-[var(--letter-spacing-wide)] text-[var(--brand-600)] uppercase">
          Administración · Cohortes
        </p>

        <h1 className="m-0 text-[length:var(--font-size-2xl)] leading-[var(--line-height-tight)] font-extrabold tracking-[var(--letter-spacing-tight)] text-[var(--text-primary)] md:text-[length:var(--font-size-3xl)]">
          Vista agregada conductual
        </h1>

        <p className="m-0 max-w-[680px] text-[length:var(--font-size-md)] leading-[var(--line-height-normal)] text-[var(--text-secondary)]">
          Estado agregado de la cohorte: participación, niveles de progreso,
          adherencia promedio y alertas pendientes, tal como los consolida el
          módulo de seguimiento.
        </p>
      </header>

      {cohortName && (
        <p className="m-0 flex min-w-0 items-center gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)] px-[var(--space-4)] py-[var(--space-3)]">
          <Layers
            size={20}
            strokeWidth={1.8}
            className="shrink-0 text-[var(--brand-600)]"
            aria-hidden="true"
          />
          <span className="flex min-w-0 flex-col">
            <span className="text-[length:var(--font-size-xs)] font-bold tracking-[var(--letter-spacing-wide)] text-[var(--text-muted)] uppercase">
              Cohorte consultada
            </span>
            <span className="text-[length:var(--font-size-lg)] leading-[var(--line-height-tight)] font-extrabold break-words text-[var(--text-primary)]">
              {cohortName}
            </span>
          </span>
        </p>
      )}

      <ReadOnlyNotice>
        Consulta de solo lectura: los indicadores provienen del módulo de
        seguimiento, no se recalculan ni pueden modificarse desde aquí. Solo
        se muestran agregados de la cohorte.
      </ReadOnlyNotice>

      {!isDemo && (
        <AggregateFilters
          idPrefix="vista-conductual"
          modality={modality}
          onModalityChange={setModality}
          unitOptions={unitOptions}
          unitId={unitId}
          onUnitChange={setUnit}
          onClear={clearFilters}
        />
      )}

      <section
        aria-labelledby="vista-conductual"
        aria-busy={isLoading}
        className="flex flex-col gap-[var(--space-4)]"
      >
        <h2
          id="vista-conductual"
          className="m-0 inline-flex flex-wrap items-center gap-[var(--space-2)] text-[length:var(--font-size-lg)] font-extrabold text-[var(--text-primary)]"
        >
          <Activity size={20} strokeWidth={1.8} aria-hidden="true" />
          Indicadores agregados
          {isStale && <StaleBadge />}
        </h2>

        {isLoading ? (
          <>
            <p role="status" className="sr-only">
              Cargando la vista agregada...
            </p>
            <div
              aria-hidden="true"
              className="h-[160px] animate-pulse rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)] motion-reduce:animate-none"
            />
          </>
        ) : (
          <>
            <FilterReport
              report={view?.filters}
              unconfirmed={unconfirmedFilters}
              unitLabel={unitLabel}
            />
            <BehavioralAggregateView view={view} onRetry={retry} />
          </>
        )}
      </section>
    </div>
  );
}
