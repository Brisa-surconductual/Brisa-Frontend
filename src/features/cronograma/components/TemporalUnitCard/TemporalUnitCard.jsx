import {
  ArrowRight,
  CalendarDays,
  BookOpen,
  FileText,
  Lock,
  Plus,
  UserCheck,
} from 'lucide-react';

import { TemporalUnitStatusBadge } from '../TemporalUnitStatusBadge/index.js';
import { associatedContentLabel } from '../../utils/associatedContentLabel.js';

const ACTION_BASE_CLASS =
  'inline-flex min-h-[44px] items-center justify-center gap-[var(--space-2)] rounded-[var(--radius-lg)] px-[var(--space-4)] text-[length:var(--font-size-sm)] font-bold transition-colors duration-150 motion-reduce:transition-none';

/*
 * associationLockedReason: texto visible que explica por qué no se puede
 * asociar. Si llega, la acción queda bloqueada (aria-disabled + guarda real)
 * pero sigue siendo enfocable para que el lector de pantalla anuncie el motivo.
 */
export function TemporalUnitCard({
  unit,
  onViewDetails,
  onAssociateContent,
  onWriteHistory,
  associationLockedReason = null,
}) {
  const {
    nombreUnidadTemporal,
    orden,
    fechaInicio,
    fechaFin,
    status,
    esUtilizadoPorUsuario,
    cantidadContenidosAsociados,
  } = unit;

  const associatedContentText = associatedContentLabel(cantidadContenidosAsociados);

  const associationLocked = Boolean(associationLockedReason);
  const lockReasonId = `asociar-bloqueo-${unit.idUnidadTemporal ?? orden}`;

  function handleAssociateContent(event) {
    if (associationLocked) {
      event?.preventDefault();
      return;
    }

    onAssociateContent?.();
  }

  return (
    <article className="flex flex-col gap-[var(--space-4)] rounded-[var(--radius-xl)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-4)] shadow-[var(--shadow-sm)] transition-[border-color] duration-150 hover:border-[var(--brand-300)] motion-reduce:transition-none sm:flex-row sm:items-center sm:justify-between md:p-[var(--space-5)]">
      <div className="flex min-w-0 items-start gap-[var(--space-4)]">
        <span
          className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-[var(--radius-full)] border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[length:var(--font-size-md)] font-extrabold text-[var(--text-secondary)] tabular-nums"
        >
          <span className="sr-only">Orden </span>
          {orden ?? '-'}
        </span>

        <div className="flex min-w-0 flex-col gap-[var(--space-2)]">
          <div className="flex flex-wrap items-center gap-[var(--space-2)]">
            <h3 className="m-0 text-[length:var(--font-size-base)] font-bold [overflow-wrap:anywhere] text-[var(--text-primary)]">
              {nombreUnidadTemporal}
            </h3>

            <TemporalUnitStatusBadge status={status} />
          </div>

          <div className="flex flex-wrap items-center gap-x-[var(--space-4)] gap-y-[var(--space-1)] text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-[var(--space-2)] tabular-nums">
              <CalendarDays size={15} strokeWidth={1.8} className="text-[var(--text-muted)]" aria-hidden="true" />
              {fechaInicio?.split('T')[0]} — {fechaFin?.split('T')[0]}
            </span>

            {associatedContentText && (
              <span className="inline-flex items-center gap-[var(--space-2)]">
                <FileText size={15} strokeWidth={1.8} className="text-[var(--text-muted)]" aria-hidden="true" />
                {associatedContentText}
              </span>
            )}

            {esUtilizadoPorUsuario && (
              <span className="inline-flex items-center gap-[var(--space-1)] font-bold text-[var(--brand-600)]">
                <UserCheck size={15} strokeWidth={1.8} aria-hidden="true" />
                En uso
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex w-full flex-col gap-[var(--space-2)] sm:w-auto sm:shrink-0">
        <div className="flex flex-col gap-[var(--space-2)] min-[400px]:flex-row">
          <button
            type="button"
            onClick={handleAssociateContent}
            aria-disabled={associationLocked || undefined}
            aria-describedby={associationLocked ? lockReasonId : undefined}
            className={`${ACTION_BASE_CLASS} ${
              associationLocked
                ? 'cursor-not-allowed border border-dashed border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-secondary)]'
                : 'border border-transparent bg-[var(--brand-500)] text-[var(--button-primary-text)] hover:bg-[var(--brand-600)]'
            }`}
          >
            {associationLocked ? (
              <Lock size={16} strokeWidth={2} aria-hidden="true" />
            ) : (
              <Plus size={16} strokeWidth={2} aria-hidden="true" />
            )}
            Asociar contenido
            <span className="sr-only"> a {nombreUnidadTemporal}</span>
          </button>

          <button
            type="button"
            onClick={onViewDetails}
            className={`${ACTION_BASE_CLASS} border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--brand-600)] hover:bg-[var(--surface-hover)]`}
          >
            Ver detalles
            <span className="sr-only"> de {nombreUnidadTemporal}</span>
            <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {unit.tiene_historia === true && onWriteHistory && (
          <button
            type="button"
            onClick={onWriteHistory}
            className={`${ACTION_BASE_CLASS} border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--brand-600)] hover:bg-[var(--surface-hover)]`}
          >
            <BookOpen size={16} strokeWidth={2} aria-hidden="true" />
            Escribir historia
            <span className="sr-only"> de {nombreUnidadTemporal}</span>
          </button>
        )}

        {associationLocked && (
          <p
            id={lockReasonId}
            className="m-0 text-[length:var(--font-size-xs)] text-[var(--text-secondary)] sm:max-w-[320px]"
          >
            {associationLockedReason}
          </p>
        )}
      </div>
    </article>
  );
}
