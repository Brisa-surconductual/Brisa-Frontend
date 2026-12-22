import { getCurrentDateInBogota, parseDateOnly } from '@/shared/utils/dateUtils.js';

// Estado de una unidad según sus fechas. `fechaFin` es su último día
// (inclusivo): la unidad termina al acabar ese día.
export function getTemporalUnitStatus(
  { fechaInicio, fechaFin },
  now = Date.now(),
) {
  const start = typeof fechaInicio === 'string' ? fechaInicio.split('T')[0] : '';
  const end = typeof fechaFin === 'string' ? fechaFin.split('T')[0] : '';
  if (parseDateOnly(start) === null || parseDateOnly(end) === null) return 'POR_DEFINIR';

  const today = getCurrentDateInBogota(new Date(now));
  if (today < start) return 'BLOQUEADA';
  return today <= end ? 'ACTIVA' : 'COMPLETADA';
}
