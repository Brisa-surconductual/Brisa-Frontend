import { Navigate } from 'react-router-dom';
import { Globe, History, RefreshCw } from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';
import { Skeleton } from '@/shared/components/ui/Skeleton/index.js';

import { CohortNotice } from '../../components/CohortNotice/index.js';
import { ThresholdParameterCard } from '../../components/ThresholdParameterCard/index.js';
import {
  THRESHOLD_GROUPS,
  THRESHOLD_LOAD_STATUS as L,
} from '../../types/thresholdSettings.js';
import {
  LOAD_NOTICE,
  STALE_VALUES_NOTE,
  noticeText,
} from '../../utils/thresholdSettingsMessages.js';

import { useThresholdSettingsPage } from './hooks/useThresholdSettingsPage.js';

const LOGIN_PATH = '/login';

/*
 * Parámetros globales de seguimiento (/administrativo/configuracion/
 * umbrales, RF-79 y RF-136), para ADMINISTRATIVO y COORDINADOR_PSI con
 * sesión completa. La página solo compone; el estado vive en
 * useThresholdSettingsPage. La autorización final es del backend.
 */
export function ThresholdSettingsPage() {
  const {
    status, error, isLoading, items, hasEntries, savingType, isBusy, headingRef,
    reload, changeDraft, changeJustification, reset, save,
  } = useThresholdSettingsPage();

  if (status === L.UNAUTHENTICATED) return <Navigate to={LOGIN_PATH} replace />;

  const loadNotice = error ? LOAD_NOTICE[status] : null;
  const itemsByType = new Map(items.map((item) => [item.type, item]));

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-[var(--space-6)] px-[var(--space-4)] py-[var(--space-6)] md:px-[var(--space-7)] md:py-[var(--space-8)]">
      <header className="flex flex-col gap-[var(--space-3)] sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 flex-col gap-[var(--space-1)]">
          <p className="m-0 text-[length:var(--font-size-xs)] font-bold tracking-[var(--letter-spacing-wide)] text-[var(--brand-600)] uppercase">
            Administración
          </p>

          <h1
            ref={headingRef}
            tabIndex={-1}
            className="m-0 text-[length:var(--font-size-2xl)] leading-[var(--line-height-tight)] font-extrabold tracking-[var(--letter-spacing-tight)] text-[var(--text-primary)] focus:outline-none md:text-[length:var(--font-size-3xl)]"
          >
            Parámetros de seguimiento
          </h1>

          <p className="mt-[var(--space-1)] mb-0 max-w-[720px] text-[length:var(--font-size-md)] leading-[var(--line-height-normal)] text-[var(--text-secondary)]">
            Umbrales, pesos y rangos con los que el módulo de seguimiento calcula
            indicadores, niveles y alertas. Son de alcance global: aplican a todos
            los participantes y no existen valores por participante.
          </p>
        </div>

        {(hasEntries || error?.canRetry) && (
          <Button variant="secondary" onClick={reload} disabled={isBusy} className="shrink-0">
            <RefreshCw size={16} strokeWidth={1.8} aria-hidden="true" />
            Recargar valores
          </Button>
        )}
      </header>

      <CohortNotice tone="warning" icon={History} title="Los cambios no son retroactivos" role="note">
        Un cambio guardado se aplica a los cálculos y evaluaciones posteriores; no
        reescribe los resultados históricos ya registrados. Cada parámetro se guarda
        por separado y queda registrado con su valor anterior, el nuevo valor, la
        fecha y quién lo hizo.
      </CohortNotice>

      {loadNotice && (
        <CohortNotice tone={loadNotice.tone} icon={loadNotice.icon} title={loadNotice.title} role="alert">
          <span>{noticeText(loadNotice, error.message)}</span>
          {hasEntries && <span className="mt-[var(--space-1)] block">{STALE_VALUES_NOTE}</span>}
        </CohortNotice>
      )}

      {isLoading && (
        <p role="status" className="sr-only">
          {hasEntries ? 'Recargando parámetros...' : 'Cargando parámetros...'}
        </p>
      )}

      {isLoading && !hasEntries && (
        <div aria-hidden="true" className="grid grid-cols-1 gap-[var(--space-4)] lg:grid-cols-2">
          {[0, 1, 2, 3].map((key) => (
            <div key={key} className="flex flex-col gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-5)]">
              <Skeleton width="55%" height="20px" />
              <Skeleton width="80%" height="14px" />
              <Skeleton width="100%" height="44px" />
            </div>
          ))}
        </div>
      )}

      {hasEntries && (
        <div className="flex flex-col gap-[var(--space-8)]" aria-busy={isLoading}>
          <p className="m-0 inline-flex items-start gap-[var(--space-2)] text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
            <Globe size={16} strokeWidth={1.8} className="mt-[2px] shrink-0" aria-hidden="true" />
            Fechas en hora de Colombia. Los números se escriben con punto decimal.
          </p>

          {THRESHOLD_GROUPS.map((group) => (
            <section key={group.id} aria-labelledby={`grupo-${group.id}`} className="flex flex-col gap-[var(--space-4)]">
              <h2 id={`grupo-${group.id}`} className="m-0 text-[length:var(--font-size-lg)] font-extrabold text-[var(--text-primary)]">
                {group.title}
              </h2>

              <div className="grid grid-cols-1 items-start gap-[var(--space-4)] lg:grid-cols-2">
                {group.types.map((type) => {
                  const item = itemsByType.get(type);
                  if (!item) return null;

                  return (
                    <ThresholdParameterCard
                      key={type}
                      item={item}
                      saving={savingType === type}
                      busy={isBusy}
                      onChangeDraft={changeDraft}
                      onChangeJustification={changeJustification}
                      onReset={reset}
                      onSave={save}
                      onReload={reload}
                    />
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
