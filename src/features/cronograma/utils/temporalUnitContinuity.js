/*
 * Continuidad de las unidades temporales. La fecha de fin es el
 * último día de la unidad (inclusivo), así que cada unidad debe
 * empezar el día siguiente al fin de la anterior: si no, los
 * estudiantes pasan días sin unidad vigente. Es la misma regla
 * que aplica el backend al activar (UNIDADES_TEMPORALES_NO_CONTINUAS).
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function toDay(value) {
  if (typeof value !== 'string') return null;
  const day = value.split('T')[0];
  const time = Date.parse(`${day}T00:00:00Z`);
  return Number.isNaN(time) ? null : { day, time };
}

function formatDay(time) {
  return new Date(time).toISOString().slice(0, 10);
}

/** Días sin unidad o compartidos entre unidades consecutivas. */
export function findUnitContinuityIssues(units = []) {
  const ordered = units
    .map((unit) => ({
      name: unit.nombreUnidadTemporal,
      start: toDay(unit.fechaInicio),
      end: toDay(unit.fechaFin),
    }))
    .filter((unit) => unit.start && unit.end)
    .sort((a, b) => a.start.time - b.start.time);

  const issues = [];

  for (let index = 1; index < ordered.length; index += 1) {
    const previous = ordered[index - 1];
    const next = ordered[index];
    const difference = Math.round(
      (next.start.time - previous.end.time) / MS_PER_DAY,
    );

    if (difference === 1) continue;

    issues.push({
      type: difference > 1 ? 'gap' : 'overlap',
      days: difference > 1 ? difference - 1 : 1 - difference,
      previousName: previous.name,
      previousEnd: previous.end.day,
      nextName: next.name,
      nextStart: next.start.day,
    });
  }

  return issues;
}

/** Texto de un problema de continuidad, con nombres y fechas. */
export function describeContinuityIssue(issue) {
  const days = issue.days === 1 ? '1 día' : `${issue.days} días`;
  const situation =
    issue.type === 'gap' ? `quedan ${days} sin unidad` : `se comparten ${days}`;

  return `Entre «${issue.previousName}» (termina el ${issue.previousEnd}) y «${issue.nextName}» (empieza el ${issue.nextStart}) ${situation}.`;
}

/** Fecha (YYYY-MM-DD) en que debe empezar la siguiente unidad. */
export function getNextUnitStartDate(units = []) {
  const ends = units
    .map((unit) => toDay(unit.fechaFin))
    .filter(Boolean)
    .map((end) => end.time);

  if (ends.length === 0) return '';

  return formatDay(Math.max(...ends) + MS_PER_DAY);
}
