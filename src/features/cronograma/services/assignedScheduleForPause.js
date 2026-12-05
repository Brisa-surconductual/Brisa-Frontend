import { API_ERROR_CLIENTE } from '@/shared/utils/apiError.js';
import { getCurrentDateInBogota, parseDateOnly } from '@/shared/utils/dateUtils.js';

/*
 * Cronograma asignado a un participante para registrar una pausa
 * administrativa (RF-22B). Las fechas y el motivo los decide el backend:
 * aquí solo se leen, se formatean y se traducen al campo de fecha.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

// Colombia no tiene horario de verano: su desfase es siempre -05:00.
const BOGOTA_OFFSET = '-05:00';

const DATE_FORMATTER = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'America/Bogota',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

// Respuesta sin la forma esperada: se presenta con el texto genérico (C-ERR-4).
export const INVALID_ASSIGNED_SCHEDULE_ERROR = Object.freeze({
  status: null,
  codigo: API_ERROR_CLIENTE.DESCONOCIDO,
  mensaje: '',
  campo: null,
  reintentable: true,
});

export class InvalidAssignedScheduleResponse extends Error {}

const isDateString = (value) =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value));
const optionalDate = (value) => value === null || isDateString(value);
const optionalText = (value) => value === null || typeof value === 'string';

export function readAssignedSchedule(data) {
  const valid =
    data !== null &&
    typeof data === 'object' &&
    typeof data.tiene_cronograma === 'boolean' &&
    typeof data.puede_registrar_pausa === 'boolean' &&
    optionalText(data.nombre_cronograma) &&
    optionalText(data.estado_cronograma) &&
    optionalDate(data.fecha_inicio_usuario) &&
    optionalDate(data.fecha_fin_usuario) &&
    optionalText(data.motivo_no_disponible) &&
    optionalText(data.mensaje_no_disponible);

  if (!valid) throw new InvalidAssignedScheduleResponse();

  return Object.freeze({
    tieneCronograma: data.tiene_cronograma,
    idCronograma: data.id_cronograma ?? null,
    nombre: data.nombre_cronograma,
    estado: data.estado_cronograma,
    fechaInicio: data.fecha_inicio_usuario,
    fechaFin: data.fecha_fin_usuario,
    puedeRegistrarPausa: data.puede_registrar_pausa,
    motivoNoDisponible: data.motivo_no_disponible,
    mensajeNoDisponible: data.mensaje_no_disponible,
  });
}

// Instante que el backend recibe para un día elegido: medianoche de Bogotá.
export function toPauseInstant(dateOnly) {
  return `${dateOnly}T00:00:00${BOGOTA_OFFSET}`;
}

function addOneDay(dateOnly) {
  return new Date(parseDateOnly(dateOnly) + DAY_MS).toISOString().slice(0, 10);
}

/*
 * Días que se pueden elegir como inicio de la pausa. Cada día se envía
 * como su medianoche en Bogotá, así que el primer día permitido es el
 * primero cuya medianoche no queda antes del inicio del participante
 * (si su inicio trae hora, ese mismo día ya no cabe). El último es el día
 * en que termina su cronograma. Validación previa (C-ERR-5): el backend
 * sigue decidiendo.
 */
export function allowedPauseStartRange(schedule) {
  if (!schedule?.fechaInicio || !schedule?.fechaFin) return null;

  const start = new Date(schedule.fechaInicio);
  const startDay = getCurrentDateInBogota(start);
  const min =
    new Date(toPauseInstant(startDay)) < start ? addOneDay(startDay) : startDay;
  const max = getCurrentDateInBogota(new Date(schedule.fechaFin));

  return min <= max ? Object.freeze({ min, max }) : null;
}

// dd/MM/yyyy en la zona de Colombia, como en los mensajes del backend.
export function formatPauseDate(value) {
  if (typeof value !== 'string') return null;

  const date =
    parseDateOnly(value) !== null
      ? new Date(toPauseInstant(value))
      : new Date(value);

  if (Number.isNaN(date.getTime())) return null;

  const parts = Object.fromEntries(
    DATE_FORMATTER.formatToParts(date).map(({ type, value: part }) => [
      type,
      part,
    ]),
  );
  return `${parts.day}/${parts.month}/${parts.year}`;
}

export function isStartDateInRange(dateOnly, range) {
  if (!range || parseDateOnly(dateOnly) === null) return true;
  return dateOnly >= range.min && dateOnly <= range.max;
}
