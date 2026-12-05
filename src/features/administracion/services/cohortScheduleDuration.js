import { parseDateOnly } from '@/shared/utils/dateUtils.js';

import { formatCohortDate } from '../utils/formatCohortDate.js';

const MS_PER_DAY = 86_400_000;

/*
 * Duración del programa según la plantilla del cronograma (HU
 * cronograma por cohorte): la cohorte recorre la plantilla desde su
 * fecha de inicio, así que el programa dura lo mismo que la plantilla,
 * de la primera a la última unidad:
 *
 *   fin del programa = inicio del programa + (fin − inicio de la plantilla)
 *
 * La fecha de fin de una unidad es su último día (inclusivo), así que la
 * plantilla dura (fin − inicio + 1) días: es el número que se muestra.
 *
 * `templateStart` y `templateEnd` (YYYY-MM-DD) llegan del catálogo. Si
 * faltan, no hay duración que comparar. Es una validación previa: la
 * del backend (FECHAS_COHORTE_NO_COINCIDEN_CRONOGRAMA) sigue mandando.
 */
export function getTemplateDurationDays(schedule) {
  const start = parseDateOnly(schedule?.templateStart);
  const end = parseDateOnly(schedule?.templateEnd);

  if (start === null || end === null || end < start) return null;

  return Math.round((end - start) / MS_PER_DAY);
}

// Fecha (YYYY-MM-DD) en que termina un programa que inicia en `startDate`.
export function getExpectedEndDate(startDate, days) {
  const start = parseDateOnly(startDate);

  if (start === null || !Number.isInteger(days)) return null;

  return new Date(start + days * MS_PER_DAY).toISOString().slice(0, 10);
}

/*
 * Resumen para mostrar junto a las fechas: { scheduleName, days
 * (días de la plantilla, contando el primero y el último),
 * expectedEndDate, matches }, o null si el cronograma no tiene
 * plantilla. `expectedEndDate` es null mientras no haya fecha de inicio
 * válida, y `matches` es null mientras no se pueda comparar.
 */
export function describeCohortDuration({ startDate, endDate }, schedule) {
  const span = getTemplateDurationDays(schedule);

  if (span === null) return null;

  const expectedEndDate = getExpectedEndDate(startDate, span);

  return {
    scheduleName: schedule.name?.trim() || 'sin nombre',
    days: span + 1,
    expectedEndDate,
    matches:
      expectedEndDate && parseDateOnly(endDate) !== null ? endDate === expectedEndDate : null,
  };
}

export function formatDurationDays(days) {
  return `${days} ${days === 1 ? 'día' : 'días'}`;
}

// Error del campo de fin si el periodo no coincide con la plantilla.
export function validateCohortDuration(form, schedule) {
  const duration = describeCohortDuration(form, schedule);

  if (!duration || duration.matches !== false) return {};

  return {
    endDate: `Las fechas no coinciden con el cronograma «${duration.scheduleName}», que dura ${formatDurationDays(duration.days)}: si el programa inicia el ${formatCohortDate(form.startDate)}, debe terminar el ${formatCohortDate(duration.expectedEndDate)}.`,
  };
}
