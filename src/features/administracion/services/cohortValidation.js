import { parseDateOnly } from '@/shared/utils/dateUtils.js';

import { SCHEDULE_STATUS } from '../types/scheduleStatus.js';

/*
 * Validación del formulario de cohorte (RF-124):
 * - el nombre no puede estar vacío;
 * - las fechas de inicio y de finalización del programa son
 *   obligatorias y deben ser fechas reales (YYYY-MM-DD);
 * - la fecha de finalización no puede ser anterior a la de
 *   inicio (pueden coincidir).
 *
 * Las fechas se comparan como fechas de calendario en UTC, sin
 * la hora local del navegador, para evitar desfases por zona
 * horaria. El cronograma asociado se valida aparte
 * (validateCohortSchedule), porque depende del catálogo disponible.
 */
export function validateCohortForm({
  name = '',
  startDate = '',
  endDate = '',
}) {
  const errors = {};

  if (!name.trim()) {
    errors.name = 'El nombre de la cohorte es obligatorio.';
  }

  const start = parseDateOnly(startDate);
  const end = parseDateOnly(endDate);

  if (!startDate) {
    errors.startDate = 'La fecha de inicio del programa es obligatoria.';
  } else if (start === null) {
    errors.startDate = 'Ingresa una fecha de inicio válida.';
  }

  if (!endDate) {
    errors.endDate = 'La fecha de finalización del programa es obligatoria.';
  } else if (end === null) {
    errors.endDate = 'Ingresa una fecha de finalización válida.';
  } else if (start !== null && end < start) {
    errors.endDate =
      'La fecha de finalización del programa no puede ser anterior a la fecha de inicio.';
  }

  return errors;
}

// Cronogramas activos del catálogo (RF-124).
export function getActiveSchedules(schedules = []) {
  return schedules.filter(({ status }) => status === SCHEDULE_STATUS.ACTIVE);
}

/*
 * Un cronograma se asocia a una sola cohorte vigente y el base no se
 * asigna a ninguna (HU cronograma por cohorte). `isBase` y `cohort`
 * llegan del catálogo; si faltan, el cronograma se trata como libre y
 * la validación del backend sigue mandando.
 *
 * Devuelve el motivo, como texto para mostrar, por el que el
 * cronograma activo no se puede elegir para `cohortId`, o null si se
 * puede. La propia cohorte no cuenta como dueña de su cronograma.
 */
export function getScheduleUnavailableReason(schedule, cohortId = null) {
  if (schedule?.isBase) return 'Es el cronograma base de los estudiantes sin cohorte.';

  const owner = schedule?.cohort;
  if (owner && owner.id !== cohortId) {
    return `Pertenece a la cohorte «${owner.name?.trim() || 'sin nombre'}».`;
  }

  return null;
}

/*
 * Catálogo del selector: los cronogramas activos y libres se pueden
 * elegir; los activos que no, se listan aparte con su motivo. Los
 * inactivos no aparecen.
 */
export function partitionSchedules(schedules = [], cohortId = null) {
  const selectable = [];
  const unavailable = [];

  for (const schedule of getActiveSchedules(schedules)) {
    const reason = getScheduleUnavailableReason(schedule, cohortId);

    if (reason) {
      unavailable.push({
        id: schedule.id,
        name: schedule.name,
        reason,
        // Ocupado: lo tiene otra cohorte (el base no está ocupado).
        occupied: !schedule.isBase,
      });
    }
    else selectable.push(schedule);
  }

  return { selectable, unavailable };
}

/*
 * RF-124: toda cohorte debe asociarse a un cronograma psicoeducativo
 * activo, libre y que no sea el base. Recibe el catálogo como
 * argumento: no consulta ninguna fuente.
 */
export function validateCohortSchedule(scheduleId = '', schedules = [], cohortId = null) {
  if (!scheduleId) {
    return { scheduleId: 'Selecciona el cronograma asociado.' };
  }

  const schedule = getActiveSchedules(schedules).find(({ id }) => id === scheduleId);

  if (!schedule) {
    return { scheduleId: 'La cohorte debe asociarse a un cronograma psicoeducativo activo.' };
  }

  const name = schedule.name?.trim() || 'sin nombre';

  if (schedule.isBase) {
    return {
      scheduleId: `El cronograma «${name}» es el cronograma base y no se puede asignar a una cohorte.`,
    };
  }

  const owner = schedule.cohort;
  if (owner && owner.id !== cohortId) {
    return {
      scheduleId: `El cronograma «${name}» ya pertenece a la cohorte «${owner.name?.trim() || 'sin nombre'}».`,
    };
  }

  return {};
}
