const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Estado de una unidad según sus fechas. `fechaFin` es su último día
// (inclusivo): la unidad termina al acabar ese día.
export function getTemporalUnitStatus(
  { fechaInicio, fechaFin },
  now = Date.now(),
) {
  const start = new Date(fechaInicio).getTime();
  const end = new Date(fechaFin).getTime() + MS_PER_DAY;

  if (!Number.isFinite(start) || !Number.isFinite(end)) return 'POR_DEFINIR';
  if (now < start) return 'BLOQUEADA';
  return now < end ? 'ACTIVA' : 'COMPLETADA';
}
