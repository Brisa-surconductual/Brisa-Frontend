import { CalendarRange, Clock, Layers, ListTree, TriangleAlert } from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';
import { SelectField } from '@/shared/components/ui/SelectField/index.js';
import { TextField } from '@/shared/components/ui/TextField/index.js';

import { formatDurationDays } from '../../services/cohortScheduleDuration.js';
import { formatCohortDate } from '../../utils/formatCohortDate.js';
import { CohortNotice } from '../CohortNotice/index.js';

/*
 * Formulario de cohorte (RF-124): nombre, periodo del programa y
 * cronograma activo asociado. Presentacional: recibe valores, errores
 * y manejadores; no sabe de dónde vienen los datos ni cómo se guardan.
 *
 * Cronograma por cohorte: solo se pueden elegir los cronogramas libres;
 * los de otra cohorte aparecen como «Ocupado», sin poder elegirse, y con
 * el base se listan aparte con su motivo. Junto a las fechas se muestra la duración de la plantilla
 * del cronograma elegido y se avisa si el periodo no coincide.
 */
/*
 * Duración de la plantilla junto a las fechas. `duration`: { scheduleName,
 * days, expectedEndDate, matches } (ver describeCohortDuration).
 */
function TemplateDuration({ duration }) {
  const days = formatDurationDays(duration.days);
  const expected = formatCohortDate(duration.expectedEndDate);

  if (duration.matches === false) {
    return (
      <CohortNotice tone="warning" icon={TriangleAlert} title="Las fechas no coinciden con el cronograma" role="status">
        El cronograma «{duration.scheduleName}» dura {days}, de la primera a la
        última unidad. Si el programa inicia en la fecha elegida, debe
        terminar el {expected}.
      </CohortNotice>
    );
  }

  return (
    <p
      id="cohort-template-duration"
      role="status"
      className="m-0 flex items-start gap-[var(--space-2)] text-[length:var(--font-size-sm)] leading-[var(--line-height-normal)] text-[var(--text-secondary)]"
    >
      <Clock size={16} strokeWidth={1.8} className="mt-[2px] shrink-0 text-[var(--brand-600)]" aria-hidden="true" />
      <span>
        El cronograma «{duration.scheduleName}» dura {days}, de la primera a la
        última unidad.
        {expected && <> Con esta fecha de inicio, el programa termina el {expected}.</>}
      </span>
    </p>
  );
}

// Cronogramas activos que no se pueden elegir, cada uno con su motivo.
function UnavailableSchedules({ schedules }) {
  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      <h4
        id="cohort-unavailable-schedules"
        className="m-0 text-[length:var(--font-size-sm)] font-bold text-[var(--text-primary)]"
      >
        Cronogramas no disponibles
      </h4>
      <ul
        aria-labelledby="cohort-unavailable-schedules"
        className="m-0 flex list-none flex-col gap-[var(--space-1)] p-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]"
      >
        {schedules.map(({ id, name, reason, occupied }) => (
          <li key={id} className="[overflow-wrap:anywhere]">
            <span className="font-semibold text-[var(--text-primary)]">{name?.trim() || 'Sin nombre'}</span>
            {' · '}
            {occupied && (
              <span className="mr-[var(--space-1)] inline-flex rounded-[var(--radius-full)] border border-[var(--warning-border)] bg-[var(--warning-bg)] px-[var(--space-2)] text-[length:var(--font-size-xs)] font-bold text-[var(--warning-text)]">
                Ocupado
              </span>
            )}
            {reason}
          </li>
        ))}
      </ul>
    </div>
  );
}

function SectionTitle({ icon: Icon, id, children }) {
  return (
    <div className="flex items-center gap-[var(--space-2)]">
      <Icon size={18} strokeWidth={1.8} className="shrink-0 text-[var(--brand-600)]" aria-hidden="true" />
      <h3 id={id} className="m-0 text-[length:var(--font-size-md)] font-bold text-[var(--text-primary)]">
        {children}
      </h3>
    </div>
  );
}

export function CohortForm({
  form,
  errors = {},
  scheduleOptions = [],
  hasActiveSchedules = true,
  replacedSchedule = null,
  unavailableSchedules = [],
  scheduleDuration = null,
  isSubmitting = false,
  submitText,
  loadingText,
  statusHint,
  onChange,
  onSubmit,
  onCancel,
}) {
  return (
    <form
      className="rounded-[var(--radius-xl)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-4)] shadow-[var(--shadow-sm)] sm:p-[var(--space-5)] md:p-[var(--space-6)]"
      onSubmit={onSubmit}
      aria-busy={isSubmitting}
      aria-labelledby="cohort-form-title"
      noValidate
    >
      <fieldset
        disabled={isSubmitting}
        className="m-0 flex min-w-0 flex-col gap-[var(--space-6)] border-0 p-0"
      >
        <div className="flex items-start gap-[var(--space-3)]">
          <span
            className="flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--brand-50)] text-[var(--brand-700)]"
            aria-hidden="true"
          >
            <Layers size={18} strokeWidth={1.8} />
          </span>

          <div className="min-w-0">
            <h2
              id="cohort-form-title"
              className="m-0 text-[length:var(--font-size-lg)] font-extrabold text-[var(--text-primary)]"
            >
              Información de la cohorte
            </h2>
            <p className="mt-[var(--space-1)] mb-0 text-[length:var(--font-size-sm)] leading-[var(--line-height-normal)] text-[var(--text-secondary)]">
              Los campos con * son obligatorios.
              {statusHint && <> {statusHint}</>}
            </p>
          </div>
        </div>

        <TextField
          id="cohort-name"
          name="name"
          label="Nombre de la cohorte"
          placeholder="Ej. Cohorte 2026-1"
          autoComplete="off"
          value={form.name}
          error={errors.name}
          onChange={onChange}
          required
        />

        <section aria-labelledby="cohort-period-title" className="flex flex-col gap-[var(--space-3)]">
          <SectionTitle icon={CalendarRange} id="cohort-period-title">
            Periodo del programa
          </SectionTitle>

          <div className="grid grid-cols-1 gap-[var(--space-4)] sm:grid-cols-2">
            <TextField
              id="cohort-start-date"
              name="startDate"
              type="date"
              label="Fecha de inicio"
              value={form.startDate}
              error={errors.startDate}
              onChange={onChange}
              required
            />

            <TextField
              id="cohort-end-date"
              name="endDate"
              type="date"
              label="Fecha de finalización"
              hint="Puede coincidir con la fecha de inicio, pero no ser anterior."
              value={form.endDate}
              error={errors.endDate}
              onChange={onChange}
              required
            />
          </div>

          {scheduleDuration && <TemplateDuration duration={scheduleDuration} />}
        </section>

        <section aria-labelledby="cohort-schedule-title" className="flex flex-col gap-[var(--space-3)]">
          <SectionTitle icon={ListTree} id="cohort-schedule-title">
            Cronograma psicoeducativo
          </SectionTitle>

          {replacedSchedule && (
            <CohortNotice tone="warning" icon={TriangleAlert} title="Cronograma actual no disponible" role="status">
              El cronograma asociado, «{replacedSchedule.name}», ya no se puede
              usar: {replacedSchedule.reason} Selecciona un cronograma
              disponible para guardar los cambios.
            </CohortNotice>
          )}

          {hasActiveSchedules ? (
            <SelectField
              id="cohort-schedule"
              name="scheduleId"
              label="Cronograma asociado"
              placeholder="Selecciona un cronograma disponible"
              hint="Los cronogramas de otra cohorte aparecen como «Ocupado» y no se pueden elegir. El cronograma base no se asigna a cohortes."
              options={[
                ...scheduleOptions,
                ...unavailableSchedules
                  .filter(({ occupied }) => occupied)
                  .map(({ id, name, reason }) => ({
                    value: id,
                    label: `${name?.trim() || 'Sin nombre'} (Ocupado. ${reason})`,
                    disabled: true,
                  })),
              ]}
              value={form.scheduleId}
              error={errors.scheduleId}
              onChange={onChange}
              required
            />
          ) : unavailableSchedules.length > 0 ? (
            <CohortNotice tone="warning" icon={TriangleAlert} title="No hay cronogramas disponibles" role="alert">
              Todos los cronogramas activos ya pertenecen a otra cohorte o son
              el cronograma base. Activa o crea un cronograma libre antes de
              continuar.
            </CohortNotice>
          ) : (
            <CohortNotice tone="warning" icon={TriangleAlert} title="No hay cronogramas activos" role="alert">
              Una cohorte debe asociarse a un cronograma psicoeducativo activo.
              Activa un cronograma antes de continuar.
            </CohortNotice>
          )}

          {unavailableSchedules.length > 0 && <UnavailableSchedules schedules={unavailableSchedules} />}
        </section>

        <div className="flex flex-col-reverse gap-[var(--space-3)] border-t border-[var(--surface-border)] pt-[var(--space-4)] sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancelar
          </Button>

          <Button
            type="submit"
            disabled={!hasActiveSchedules}
            loading={isSubmitting}
            loadingText={loadingText}
          >
            {submitText}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
