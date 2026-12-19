import { Link, Navigate } from 'react-router-dom';
import { ArrowLeft, ChevronRight, ListChecks, RefreshCw } from 'lucide-react';

import { ApiErrorMessage } from '@/shared/components/ui/ApiErrorMessage/index.js';
import { Button } from '@/shared/components/ui/Button/index.js';
import {
  LoadingRegion,
  SkeletonCard,
} from '@/shared/components/ui/Skeleton/index.js';

import { CalculationNotices } from '../../components/CalculationNotices/index.js';
import { DailyConsumptionChart } from '../../components/DailyConsumptionChart/index.js';
import {
  TrendCard,
  UnitSummaryCard,
} from '../../components/ConsumptionSummary/index.js';
import { toErrorDisplay } from '../../services/consumptionFrequency.js';
import {
  ACHIEVEMENTS_PATH,
  ACHIEVEMENTS_TEXT,
} from '../../types/achievements.js';
import { FREQUENCY_LOAD_STATUS as L } from '../../types/consumptionFrequency.js';
import { PROGRESS_SUMMARY_PATH } from '../../types/progressSummary.js';
import { STREAK_LOAD_STATUS } from '../../types/streak.js';

import { StreakSection } from './components/StreakSection.jsx';
import { UnitHistoryList } from './components/UnitHistoryList.jsx';
import { UnitSelector } from './components/UnitSelector.jsx';
import { useConsumptionFrequencyPage } from './hooks/useConsumptionFrequencyPage.js';
import { useHistoryAnchorScroll } from './hooks/useHistoryAnchorScroll.js';
import { useStreakQuery } from './hooks/useStreakQuery.js';

const LOGIN_PATH = '/login';

function FrequencyContent({ view }) {
  return (
    <div className="flex flex-col gap-[var(--space-5)]">
      <CalculationNotices
        valueType={view.valueType}
        lastCalculationText={view.lastCalculationText}
        notices={view.notices}
      />

      <section aria-labelledby="dias-titulo" className="flex flex-col gap-[var(--space-3)]">
        <h2
          id="dias-titulo"
          className="m-0 text-[length:var(--font-size-lg)] font-bold text-[var(--text-primary)]"
        >
          Últimos 14 días
        </h2>
        <DailyConsumptionChart days={view.days} />
      </section>

      {/* Sin unidad, el aviso lo da CalculationNotices: no hay promedio ni tendencia. */}
      {view.unit && (
        <>
          <UnitSummaryCard unit={view.unit} totalDaysReported={view.totalDaysReported} />
          <TrendCard trend={view.trend} />
        </>
      )}

      {/* Siempre presente: es el destino «Histórico de consumo» de Mi progreso (RF-73). */}
      <UnitHistoryList history={view.history} />
    </div>
  );
}

/*
 * RF-57, RF-58 y RF-59: página delgada. Frecuencia y racha se consultan por
 * separado: el fallo de una no oculta la otra y la unidad elegida solo
 * filtra la frecuencia (la racha es global del programa). RF-72 solo
 * aporta el enlace a «Mis logros»; RF-73, el regreso a «Mi progreso» y el
 * ancla del histórico de consumo.
 */
export function ConsumptionFrequencyPage() {
  const page = useConsumptionFrequencyPage();
  const streak = useStreakQuery();
  const { load, view } = page;
  useHistoryAnchorScroll(load.status === L.READY);

  const unauthenticated =
    load.status === L.UNAUTHENTICATED ||
    streak.load.status === STREAK_LOAD_STATUS.UNAUTHENTICATED;
  if (unauthenticated) return <Navigate to={LOGIN_PATH} replace />;

  function reloadAll() {
    page.reload();
    streak.reload();
  }

  const hasError = load.status !== L.LOADING && load.status !== L.READY;

  return (
    <section
      aria-labelledby="frecuencia-titulo"
      className="mx-auto flex w-full max-w-[720px] flex-col gap-[var(--space-5)]"
    >
      <Link
        to={PROGRESS_SUMMARY_PATH}
        className="inline-flex min-h-[44px] items-center gap-[var(--space-1)] self-start text-[length:var(--font-size-sm)] font-bold text-[var(--brand-700)] no-underline hover:underline"
      >
        <ArrowLeft size={18} strokeWidth={1.8} aria-hidden="true" />
        Volver a Progreso
      </Link>

      <header className="flex flex-wrap items-end justify-between gap-[var(--space-3)]">
        <div className="flex flex-col gap-[var(--space-1)]">
          <h1
            id="frecuencia-titulo"
            className="m-0 text-[length:var(--font-size-3xl)] leading-[var(--line-height-tight)] font-bold tracking-[var(--letter-spacing-tight)] text-[var(--text-primary)]"
          >
            Mi frecuencia de consumo
          </h1>
          <p className="m-0 text-[var(--text-secondary)]">
            Tu racha de días sin vapear, cuántos vapeos reportaste en los
            últimos 14 días y cómo va tu consumo en cada unidad del programa.
          </p>
        </div>

        <Button
          variant="secondary"
          onClick={reloadAll}
          disabled={page.isLoading || streak.isLoading}
        >
          <RefreshCw size={16} strokeWidth={1.8} aria-hidden="true" />
          Actualizar
        </Button>
      </header>

      {/* RF-72: acceso a «Mis logros». Es solo un enlace: no consulta nada aquí. */}
      <Link
        to={ACHIEVEMENTS_PATH}
        className="flex min-h-[44px] items-center justify-between gap-[var(--space-2)] rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)] px-[var(--space-4)] py-[var(--space-3)] font-bold text-[var(--brand-700)] no-underline hover:bg-[var(--surface-hover)]"
      >
        <span className="inline-flex items-center gap-[var(--space-2)]">
          <ListChecks size={20} strokeWidth={1.8} aria-hidden="true" />
          {ACHIEVEMENTS_TEXT.link}
        </span>
        <ChevronRight size={20} strokeWidth={1.8} aria-hidden="true" />
      </Link>

      <StreakSection streak={streak} />

      {page.options.length > 1 && (
        <UnitSelector
          options={page.options}
          selectedUnitId={page.selectedUnitId}
          disabled={page.isLoading}
          onSelect={page.selectUnit}
        />
      )}

      <LoadingRegion
        loading={page.isLoading}
        label="Cargando tu frecuencia de consumo"
        skeleton={
          <div className="flex flex-col gap-[var(--space-3)]">
            <SkeletonCard height={220} />
            <SkeletonCard height={140} />
          </div>
        }
      >
        {hasError && (
          <div className="flex flex-col gap-[var(--space-3)]">
            <ApiErrorMessage error={toErrorDisplay(load.error)} onRetry={page.reload} />
            {load.status === L.UNIT_NOT_FOUND && (
              <Button variant="secondary" size="large" onClick={page.showCurrentUnit} className="self-start">
                Ver mi unidad actual
              </Button>
            )}
          </div>
        )}

        {load.status === L.READY && view && <FrequencyContent view={view} />}
      </LoadingRegion>
    </section>
  );
}
