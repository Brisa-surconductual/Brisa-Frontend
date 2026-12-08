import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpenText, FileQuestion, FileWarning, SearchX } from 'lucide-react';

import { CohortNotice } from '../../components/CohortNotice/index.js';
import { DiaryQueryNotice } from '../../components/DiaryQueryNotice/index.js';
import { ParticipantDiaryEntries } from '../../components/ParticipantDiaryEntries/index.js';
import { ParticipantDiaryFilters } from '../../components/ParticipantDiaryFilters/index.js';
import { ReadOnlyNotice } from '../../components/ReadOnlyNotice/index.js';
import { TrackingPagination } from '../../components/TrackingPagination/index.js';
import { diaryPagination, hasActiveFilters } from '../../services/participantDiary.js';
import { DIARY_PAGE_SIZE, DIARY_QUERY_STATUS as S } from '../../types/participantDiary.js';
import { safeAdminReturnPath } from '../../utils/chatTraceabilityRoutes.js';
import { COHORTS_PATH } from '../../utils/cohortRoutes.js';

import { useParticipantDiaryPage } from './hooks/useParticipantDiaryPage.js';

/*
 * Diario del participante
 * (/app/administrativo/participantes/:codigoParticipante/diario, RF-48 y
 * RF-52). Consulta de solo lectura por el seudónimo A7: nunca por
 * correo, nombre ni UUID del estudiante. Cada consulta la audita el
 * backend antes de devolver contenido; aquí no se registra nada.
 * Funciona con la URL directa, sin depender de la ficha de seguimiento.
 * La página solo compone; el estado vive en el hook. Se monta de nuevo
 * por cada participante para que ningún dato de otro quede visible.
 */
const LOGIN_PATH = '/login';

export function ParticipantDiaryPage() {
  const { codigoParticipante } = useParams();
  const code = codigoParticipante ?? null;

  return <ParticipantDiary key={code ?? ''} participantCode={code} />;
}

// Página pedida mientras carga otra página de los mismos filtros (sin entradas).
function pendingPagination(total, pageNumber) {
  const pageCount = Math.max(1, Math.ceil(total / DIARY_PAGE_SIZE));
  const from = (pageNumber - 1) * DIARY_PAGE_SIZE + 1;

  return {
    total,
    pageNumber,
    pageCount,
    range: { from, to: Math.min(from + DIARY_PAGE_SIZE - 1, total) },
    canGoBack: false,
    canGoForward: false,
  };
}

function ParticipantDiary({ participantCode }) {
  const location = useLocation();
  const returnTo = safeAdminReturnPath(location.state?.from);
  const {
    code,
    status,
    page,
    error,
    isLoading,
    draft,
    draftErrors,
    appliedFilters,
    pageNumber,
    knownTotal,
    headingRef,
    changeDraft,
    applyFilters,
    clearFilters,
    goToPage,
    retry,
  } = useParticipantDiaryPage({ participantCode });

  // 401: se respeta la autenticación existente.
  if (status === S.UNAUTHENTICATED) return <Navigate to={LOGIN_PATH} replace />;

  const ready = status === S.READY && page;
  const entries = ready ? page.entries : [];
  const filtered = hasActiveFilters(appliedFilters);
  const showQuery = status !== S.INVALID_ROUTE;
  // Ante denegación o participante no disponible no se ofrecen filtros.
  const showFilters = showQuery && status !== S.DENIED && status !== S.NOT_AVAILABLE;
  const pagination = ready
    ? diaryPagination(page)
    : isLoading && knownTotal !== null
      ? pendingPagination(knownTotal, pageNumber)
      : null;
  const showPagination = pagination && pagination.total > DIARY_PAGE_SIZE;

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-[var(--space-6)] px-[var(--space-4)] py-[var(--space-6)] md:px-[var(--space-7)] md:py-[var(--space-8)]">
      <Link
        to={returnTo ?? COHORTS_PATH}
        className="-ml-[var(--space-2)] inline-flex min-h-[44px] w-fit items-center gap-[var(--space-2)] rounded-[var(--radius-md)] px-[var(--space-2)] text-[length:var(--font-size-sm)] font-bold text-[var(--brand-600)] no-underline transition-colors duration-150 hover:bg-[var(--surface-hover)] motion-reduce:transition-none"
      >
        {/* Mismo patrón que las sesiones del chat: «Volver» solo a rutas administrativas. */}
        <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
        {returnTo ? 'Volver' : 'Volver a cohortes'}
      </Link>

      <header className="flex flex-col gap-[var(--space-2)]">
        <p className="m-0 text-[length:var(--font-size-xs)] font-bold tracking-[var(--letter-spacing-wide)] text-[var(--brand-600)] uppercase">
          Administración · Participantes · Diario
        </p>

        <h1
          ref={headingRef}
          tabIndex={-1}
          className="m-0 text-[length:var(--font-size-2xl)] leading-[var(--line-height-tight)] font-extrabold tracking-[var(--letter-spacing-tight)] [overflow-wrap:anywhere] text-[var(--text-primary)] md:text-[length:var(--font-size-3xl)]"
        >
          Diario del participante
          {code && (
            <span className="block font-[family-name:var(--font-mono)] text-[length:var(--font-size-xl)] text-[var(--text-secondary)] md:text-[length:var(--font-size-2xl)]">
              <span className="sr-only">Código seudonimizado: </span>
              {code}
            </span>
          )}
        </h1>

        <p className="m-0 max-w-[680px] text-[length:var(--font-size-md)] leading-[var(--line-height-normal)] text-[var(--text-secondary)]">
          Historial disponible para usuarios autorizados, de la entrada más reciente a la más
          antigua. Cada consulta queda registrada en la bitácora de auditoría.
        </p>
      </header>

      <ReadOnlyNotice>
        Consulta de solo lectura: las entradas no pueden editarse, eliminarse ni descargarse
        desde aquí. Solo se muestra el código seudonimizado del participante; el texto libre lo
        escribió el participante y puede contener información sensible.
      </ReadOnlyNotice>

      {status === S.INVALID_ROUTE && (
        <CohortNotice tone="warning" icon={FileWarning} title="Código de participante no válido" role="alert">
          El código debe tener el formato P- seguido de 8 caracteres hexadecimales (por ejemplo,
          P-1A2B3C4D). No se realizó ninguna consulta.
        </CohortNotice>
      )}

      {showFilters && (
        <ParticipantDiaryFilters
          draft={draft}
          errors={draftErrors}
          disabled={isLoading}
          onChange={changeDraft}
          onApply={applyFilters}
          onClear={clearFilters}
        />
      )}

      {isLoading && (
        <div aria-busy="true" className="flex flex-col gap-[var(--space-3)]">
          <p role="status" className="sr-only">
            Cargando las entradas del diario...
          </p>
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              aria-hidden="true"
              className="h-[140px] animate-pulse rounded-[var(--radius-xl)] border border-[var(--surface-border)] bg-[var(--surface-card)] motion-reduce:animate-none"
            />
          ))}
        </div>
      )}

      <DiaryQueryNotice error={error} onRetry={retry} disabled={isLoading} />

      {ready && entries.length === 0 && !filtered && (
        <CohortNotice tone="neutral" icon={FileQuestion} title="Sin entradas" role="status">
          El participante no tiene entradas de diario disponibles.
        </CohortNotice>
      )}

      {ready && entries.length === 0 && filtered && (
        <CohortNotice tone="neutral" icon={SearchX} title="Sin resultados" role="status">
          Ninguna entrada coincide con los filtros aplicados. Ajusta o limpia los filtros.
        </CohortNotice>
      )}

      {(ready && entries.length > 0) || showPagination ? (
        <section aria-labelledby="diario-entradas" className="flex flex-col gap-[var(--space-4)]">
          <div className="flex flex-wrap items-baseline justify-between gap-[var(--space-2)]">
            <h2
              id="diario-entradas"
              className="m-0 inline-flex items-center gap-[var(--space-2)] text-[length:var(--font-size-lg)] font-extrabold text-[var(--text-primary)]"
            >
              <BookOpenText size={20} strokeWidth={1.8} aria-hidden="true" />
              Entradas
            </h2>
            {pagination && (
              <p className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-muted)]">
                {pagination.total} {pagination.total === 1 ? 'resultado' : 'resultados'}
                {filtered ? ' con los filtros aplicados' : ''}
              </p>
            )}
          </div>

          {ready && entries.length > 0 && <ParticipantDiaryEntries entries={entries} />}

          {showPagination && (
            <TrackingPagination
              {...pagination}
              disabled={isLoading}
              onBack={() => goToPage(pagination.pageNumber - 1)}
              onForward={() => goToPage(pagination.pageNumber + 1)}
              label="Paginación del diario"
              unit={['entrada', 'entradas']}
            />
          )}
        </section>
      ) : null}
    </div>
  );
}
