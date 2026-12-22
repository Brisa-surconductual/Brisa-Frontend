import { getTemporalUnitStatus } from './temporalUnitStatus.js';

export function getHistoryLockedReason(unit, now = Date.now()) {
  if (unit?.esUtilizadoPorUsuario) return 'La unidad ya fue utilizada por estudiantes.';
  const status = getTemporalUnitStatus(unit ?? {}, now);
  if (status === 'ACTIVA') return 'La unidad está en curso y su marca de historia no se puede modificar.';
  if (status === 'COMPLETADA') return 'La unidad está finalizada y su marca de historia no se puede modificar.';
  if (status === 'POR_DEFINIR') return 'No pudimos confirmar la vigencia de la unidad.';
  return '';
}

export function getUnitHistoryPath(scheduleId, unitId) {
  return `/app/administrativo/cronograma/${encodeURIComponent(scheduleId)}/unidades/${encodeURIComponent(unitId)}/historia`;
}
