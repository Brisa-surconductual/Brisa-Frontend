import { Link, Navigate } from 'react-router-dom';
import { ArrowLeft, RefreshCw } from 'lucide-react';

import { ApiErrorMessage } from '@/shared/components/ui/ApiErrorMessage/index.js';
import { Button } from '@/shared/components/ui/Button/index.js';
import {
  LoadingRegion,
  SkeletonCard,
} from '@/shared/components/ui/Skeleton/index.js';

import { CARD_CLASS } from '../../components/ConsumptionSummary/cardClass.js';
import { toHistoryErrorDisplay } from '../../services/indicatorHistory.js';
import {
  HISTORY_LOAD_STATUS as L,
  HISTORY_TEXT as T,
  INDICATOR_INFO,
} from '../../types/indicatorHistory.js';
import { PROGRESS_SUMMARY_PATH } from '../../types/progressSummary.js';

import { HistoryFilters } from './components/HistoryFilters.jsx';
import { NumericHistoryChart } from './components/NumericHistoryChart.jsx';
import { UnitHistoryItem } from './components/UnitHistoryItem.jsx';
import { useIndicatorHistoryPage } from './hooks/useIndicatorHistoryPage.js';

const LOGIN_PATH = '/login';

function HistoryContent({ view }) {
  // `unidades: []` no es un error: se muestra el mensaje, sin una gráfica vacía.
  if (view.isEmpty) {
    return (
      <div className={CARD_CLASS}>
        <p className="m-0 text-pretty text-[var(--text-secondary)]">{view.emptyText}</p>
      </div>
    );
  }

  const title = INDICATOR_INFO[view.indicator].label;

  return (
    <div className="flex flex-col gap-[var(--space-5)]">
      {view.chart ? (
        <section aria-labelledby="historico-grafica-titulo" className={CARD_CLASS}>
          <h2
            id="historico-grafica-titulo"
            className="m-0 text-[length:var(--font-size-lg)] font-bold text-[var(--text-primary)]"
          >
            {T.chartTitle} · {title}
          </h2>
          <NumericHistoryChart chart={view.chart} />
        </section>
      ) : (
        view.units.every((unit) => !unit.available) && (
          <p className="m-0 text-pretty text-[var(--text-secondary)]">{T.noValues}</p>
        )
      )}

      <section aria-labelledby="historico-detalle-titulo" className="flex flex-col gap-[var(--space-3)]">
        <h2
          id="historico-detalle-titulo"
          className="m-0 text-[length:var(--font-size-lg)] font-bold text-[var(--text-primary)]"
        >
          {T.detailTitle} · {title}
        </h2>
        {/* La lista es el equivalente en texto de la gráfica, en el mismo orden. */}
        <ol className="m-0 flex list-none flex-col gap-[var(--space-3)] p-0">
          {view.units.map((unit) => (
            <UnitHistoryItem key={unit.id} indicator={view.indicator} unit={unit} />
          ))}
        </ol>
      </section>
    </div>
  );
}

/*
 * RF-71 y RF-76: página delgada «Histórico de indicadores», subruta de
 * Progreso. Los valores por unidad los calcula y persiste M05; aquí solo se
 * presentan. Es distinta de «Histórico de consumo», que lleva a la sección
 * «Otras unidades» de la frecuencia (RF-57).
 */
export function IndicatorHistoryPage() {
  const page = useIndicatorHistoryPage();
  const { load, view } = page;

  if (load.status === L.UNAUTHENTICATED) return <Navigate to={LOGIN_PATH} replace />;

  const hasError = load.status !== L.LOADING && load.status !== L.READY;

  return (
    <section
      aria-labelledby="historico-titulo"
      className="mx-auto flex w-full min-w-0 max-w-[720px] flex-col gap-[var(--space-5)]"
    >
      <Link
        to={PROGRESS_SUMMARY_PATH}
        className="inline-flex min-h-[44px] items-center gap-[var(--space-1)] self-start text-[length:var(--font-size-sm)] font-bold text-[var(--brand-700)] no-underline hover:underline"
      >
        <ArrowLeft size={18} strokeWidth={1.8} aria-hidden="true" />
        {T.back}
      </Link>

      <header className="flex flex-wrap items-end justify-between gap-[var(--space-3)]">
        <div className="flex min-w-0 flex-col gap-[var(--space-1)]">
          <h1
            id="historico-titulo"
            className="m-0 text-[length:var(--font-size-3xl)] leading-[var(--line-height-tight)] font-bold tracking-[var(--letter-spacing-tight)] text-[var(--text-primary)]"
          >
            {T.title}
          </h1>
          <p className="m-0 text-pretty text-[var(--text-secondary)]">{T.description}</p>
        </div>

        <Button variant="secondary" onClick={page.reload} disabled={page.isLoading}>
          <RefreshCw size={16} strokeWidth={1.8} aria-hidden="true" />
          {T.refresh}
        </Button>
      </header>

      <HistoryFilters
        indicator={page.indicator}
        range={page.range}
        onIndicator={page.selectIndicator}
        onRange={page.selectRange}
      />

      <LoadingRegion
        loading={page.isLoading}
        label={T.loading}
        skeleton={
          <div className="flex flex-col gap-[var(--space-4)]">
            <SkeletonCard height={220} />
            <SkeletonCard height={120} />
            <SkeletonCard height={120} />
          </div>
        }
      >
        {hasError && (
          <ApiErrorMessage error={toHistoryErrorDisplay(load.error)} onRetry={page.reload} />
        )}

        {load.status === L.READY && view && <HistoryContent view={view} />}
      </LoadingRegion>
    </section>
  );
}
