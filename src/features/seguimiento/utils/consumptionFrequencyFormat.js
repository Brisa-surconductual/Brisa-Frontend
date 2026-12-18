/*
 * Formatos de presentación de RF-57 y RF-58. Las fechas diarias son días
 * del calendario de Colombia ya resueltos por el backend (`AAAA-MM-DD`):
 * se formatean en UTC para que la zona del dispositivo no las mueva de día.
 * Las marcas de cálculo (ISO UTC) se muestran en la hora de Colombia.
 */

const DAY_SHORT = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'UTC',
  weekday: 'short',
  day: 'numeric',
});

const DAY_LONG = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'UTC',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

const CALCULATION_TIME = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'America/Bogota',
  dateStyle: 'long',
  timeStyle: 'short',
});

const AVERAGE = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 });

const PERCENT = new Intl.NumberFormat('es-CO', {
  maximumFractionDigits: 1,
  signDisplay: 'exceptZero',
});

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

// Día `AAAA-MM-DD` real del calendario, o null.
export function parseIsoDay(text) {
  const match = typeof text === 'string' ? ISO_DAY.exec(text) : null;
  if (!match) return null;

  const [, year, month, day] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
    ? date
    : null;
}

export const formatDayShort = (date) => DAY_SHORT.format(date);
export const formatDayLong = (date) => DAY_LONG.format(date);
export const formatAverage = (value) => AVERAGE.format(value);
export const formatPercent = (value) => `${PERCENT.format(value)} %`;

export const vapeCount = (value) =>
  `${AVERAGE.format(value)} ${value === 1 ? 'vapeo' : 'vapeos'}`;

// Marca ISO del último cálculo en hora de Colombia; '' si no es válida.
export function formatCalculationTime(iso) {
  if (typeof iso !== 'string') return '';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : CALCULATION_TIME.format(date);
}
