import { Link, Navigate } from 'react-router-dom';
import { ArrowLeft, RefreshCw } from 'lucide-react';

import { ApiErrorMessage } from '@/shared/components/ui/ApiErrorMessage/index.js';
import { Button } from '@/shared/components/ui/Button/index.js';
import {
  LoadingRegion,
  SkeletonCard,
} from '@/shared/components/ui/Skeleton/index.js';

import { toAchievementsErrorDisplay } from '../../services/achievements.js';
import {
  ACHIEVEMENTS_LOAD_STATUS as L,
  ACHIEVEMENTS_TEXT as T,
} from '../../types/achievements.js';
import { PROGRESS_SUMMARY_PATH } from '../../types/progressSummary.js';

import { AchievementList } from './components/AchievementList.jsx';
import { useAchievementsPage } from './hooks/useAchievementsPage.js';

const LOGIN_PATH = '/login';

function AchievementsContent({ view }) {
  if (view.isEmpty) {
    return <p className="m-0 text-pretty text-[var(--text-secondary)]">{T.empty}</p>;
  }

  return (
    <div className="flex flex-col gap-[var(--space-5)]">
      <div className="flex flex-col gap-[var(--space-1)]">
        <p className="m-0 text-[length:var(--font-size-xl)] font-bold text-[var(--text-primary)]">
          {view.summaryText}
        </p>
        {view.achievedCount === 0 && (
          <p className="m-0 text-pretty text-[var(--text-secondary)]">{T.noneAchieved}</p>
        )}
      </div>

      <AchievementList id="logros-alcanzados" title={T.achievedTitle} items={view.achieved} />
      <AchievementList id="logros-pendientes" title={T.pendingTitle} items={view.pending} />
    </div>
  );
}

/*
 * RF-72: página delgada de «Mis logros». El catálogo y la evaluación son de
 * M05; aquí solo se presentan. No hay insignias ni elementos de M06.
 */
export function AchievementsPage() {
  const page = useAchievementsPage();
  const { load, view } = page;

  if (load.status === L.UNAUTHENTICATED) return <Navigate to={LOGIN_PATH} replace />;

  const hasError = load.status !== L.LOADING && load.status !== L.READY;

  return (
    <section
      aria-labelledby="logros-titulo"
      className="mx-auto flex w-full max-w-[720px] flex-col gap-[var(--space-5)]"
    >
      <Link
        to={PROGRESS_SUMMARY_PATH}
        className="inline-flex min-h-[44px] items-center gap-[var(--space-1)] self-start text-[length:var(--font-size-sm)] font-bold text-[var(--brand-700)] no-underline hover:underline"
      >
        <ArrowLeft size={18} strokeWidth={1.8} aria-hidden="true" />
        {T.back}
      </Link>

      <header className="flex flex-wrap items-end justify-between gap-[var(--space-3)]">
        <div className="flex flex-col gap-[var(--space-1)]">
          <h1
            id="logros-titulo"
            className="m-0 text-[length:var(--font-size-3xl)] leading-[var(--line-height-tight)] font-bold tracking-[var(--letter-spacing-tight)] text-[var(--text-primary)]"
          >
            {T.title}
          </h1>
          <p className="m-0 text-[var(--text-secondary)]">{T.description}</p>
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
          <div className="flex flex-col gap-[var(--space-3)]">
            <SkeletonCard height={120} />
            <SkeletonCard height={120} />
          </div>
        }
      >
        {hasError && (
          <ApiErrorMessage error={toAchievementsErrorDisplay(load.error)} onRetry={page.reload} />
        )}

        {load.status === L.READY && view && <AchievementsContent view={view} />}
      </LoadingRegion>
    </section>
  );
}
