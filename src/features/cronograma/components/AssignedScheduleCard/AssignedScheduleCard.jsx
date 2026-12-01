import { CalendarCheck, CalendarClock, CircleAlert } from 'lucide-react';

import { ApiErrorMessage } from '@/shared/components/ui/ApiErrorMessage/ApiErrorMessage.jsx';

import { formatPauseDate } from '../../services/assignedScheduleForPause.js';
import { ASSIGNED_SCHEDULE_STATUS as S } from '../../types/administrativePauseErrors.js';
import { PanelNotice } from '../PanelNotice/index.js';
import { ScheduleStatusBadge } from '../ScheduleStatusBadge/index.js';

const BOX_CLASS =
  'flex flex-col gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-bg)] px-[var(--space-4)] py-[var(--space-3)] text-[length:var(--font-size-sm)] leading-[var(--line-height-normal)] text-[var(--text-secondary)]';

function ScheduleDate({ label, value }) {
  const text = formatPauseDate(value);

  return (
    <p className="m-0 inline-flex flex-wrap items-center gap-[var(--space-2)]">
      <CalendarClock
        size={15}
        strokeWidth={1.8}
        className="shrink-0 text-[var(--text-muted)]"
        aria-hidden="true"
      />
      {label}:{' '}
      {text ? (
        <time dateTime={value} className="font-semibold text-[var(--text-primary)]">
          {text}
        </time>
      ) : (
        <span className="font-semibold text-[var(--text-primary)]">Sin definir</span>
      )}
    </p>
  );
}

function ScheduleDetails({ schedule }) {
  return (
    <div className="flex items-start gap-[var(--space-3)]">
      <CalendarCheck
        size={20}
        strokeWidth={1.8}
        className="mt-[2px] shrink-0 text-[var(--brand-600)]"
        aria-hidden="true"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-[var(--space-1)]">
        <h3 className="m-0 text-[length:var(--font-size-sm)] font-bold text-[var(--text-primary)]">
          Cronograma asignado
        </h3>
        <p className="m-0 font-semibold [overflow-wrap:anywhere] text-[var(--text-primary)]">
          {schedule.nombre}
        </p>
        <span className="w-fit">
          <ScheduleStatusBadge status={schedule.estado} />
        </span>
        <ScheduleDate label="Inicio" value={schedule.fechaInicio} />
        <ScheduleDate label="Fin" value={schedule.fechaFin} />
      </div>
    </div>
  );
}

/*
 * Cronograma del participante elegido (RF-22B). Muestra con qué fechas
 * validará el backend la pausa. Cuando no se puede registrar, el motivo es
 * el texto del backend, tal cual (C-ERR-1).
 */
export function AssignedScheduleCard({ status, schedule = null, error = null, onRetry }) {
  if (status === S.IDLE) return null;

  if (status === S.LOADING) {
    return (
      <div className={BOX_CLASS} aria-busy="true">
        <p role="status" className="m-0">
          Consultando el cronograma del participante…
        </p>
      </div>
    );
  }

  if (status === S.ERROR) {
    return <ApiErrorMessage error={error} onRetry={onRetry} />;
  }

  if (!schedule) return null;

  return (
    <section className="flex flex-col gap-[var(--space-3)]" aria-label="Cronograma del participante">
      {schedule.tieneCronograma && (
        <div className={BOX_CLASS}>
          <ScheduleDetails schedule={schedule} />
        </div>
      )}

      {!schedule.puedeRegistrarPausa && (
        <PanelNotice
          tone="warning"
          icon={CircleAlert}
          title="No se puede registrar una pausa"
          role="status"
        >
          {schedule.mensajeNoDisponible}
        </PanelNotice>
      )}
    </section>
  );
}
