import { Navigate } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';

import { ApiErrorMessage } from '@/shared/components/ui/ApiErrorMessage/index.js';
import { Button } from '@/shared/components/ui/Button/index.js';
import {
  LoadingRegion,
  SkeletonCard,
} from '@/shared/components/ui/Skeleton/index.js';

import { CARD_CLASS } from '../../components/ConsumptionSummary/cardClass.js';
import { toSummaryErrorDisplay } from '../../services/progressSummary.js';
import {
  SUMMARY_LOAD_STATUS as L,
  SUMMARY_TEXT as T,
} from '../../types/progressSummary.js';

import { FeedbackCard } from './components/FeedbackCard.jsx';
import { IndicatorCard } from './components/IndicatorCard.jsx';
import { ProgressLinks } from './components/ProgressLinks.jsx';
import { StaleIndicatorNotice } from './components/StaleIndicatorNotice.jsx';
import { useProgressSummaryPage } from './hooks/useProgressSummaryPage.js';

const LOGIN_PATH = '/login';

function SummaryContent({ view }) {
  // Sin ningún dato no se pinta una cuadrícula de tarjetas vacías.
  if (view.isEmpty) {
    return (
      <div className={CARD_CLASS}>
        <p className="m-0 text-pretty text-[var(--text-secondary)]">{T.empty}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-[var(--space-4)]">
      <StaleIndicatorNotice notices={view.notices} />

      <div className="grid grid-cols-1 gap-[var(--space-4)] md:grid-cols-2">
        {view.indicators.map((indicator) => (
          <IndicatorCard key={indicator.id} indicator={indicator} />
        ))}
      </div>

      <FeedbackCard feedback={view.feedback} />
    </div>
  );
}

/*
 * RF-73 y RF-81: página delgada «Mi progreso», entrada del módulo. Los
 * indicadores los calcula y persiste M05; aquí solo se presentan. Los
 * accesos a frecuencia, logros y los históricos no dependen de la consulta.
 */
export function ProgressSummaryPage() {
  const page = useProgressSummaryPage();
  const { load, view } = page;

  if (load.status === L.UNAUTHENTICATED) return <Navigate to={LOGIN_PATH} replace />;

  const hasError = load.status !== L.LOADING && load.status !== L.READY;

  return (
    <section
      aria-labelledby="progreso-titulo"
      className="mx-auto flex w-full max-w-[720px] flex-col gap-[var(--space-5)]"
    >
      <header className="flex flex-wrap items-end justify-between gap-[var(--space-3)]">
        <div className="flex flex-col gap-[var(--space-1)]">
          <h1
            id="progreso-titulo"
            className="m-0 text-[length:var(--font-size-3xl)] leading-[var(--line-height-tight)] font-bold tracking-[var(--letter-spacing-tight)] text-[var(--text-primary)]"
          >
            {T.title}
          </h1>
          <p className="m-0 text-pretty text-[var(--text-secondary)]">{T.description}</p>
          {load.status === L.READY && view?.unitText && (
            <p className="m-0 text-[length:var(--font-size-sm)] font-bold text-[var(--brand-700)]">
              {view.unitText}
            </p>
          )}
        </div>

        <Button variant="secondary" onClick={page.reload} disabled={page.isLoading}>
          <RefreshCw size={16} strokeWidth={1.8} aria-hidden="true" />
          {T.refresh}
        </Button>
      </header>

      <LoadingRegion
        loading={page.isLoading}
        label={T.loading}
        skeleton={
          <div className="grid grid-cols-1 gap-[var(--space-4)] md:grid-cols-2">
            <SkeletonCard height={140} />
            <SkeletonCard height={140} />
            <SkeletonCard height={140} />
            <SkeletonCard height={140} />
          </div>
        }
      >
        {hasError && (
          <ApiErrorMessage error={toSummaryErrorDisplay(load.error)} onRetry={page.reload} />
        )}

        {load.status === L.READY && view && <SummaryContent view={view} />}
      </LoadingRegion>

      <ProgressLinks />
    </section>
  );
}
