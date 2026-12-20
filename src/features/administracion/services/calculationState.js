import { CALCULATION_STATE } from '../types/participantTracking.js';
import { parseAuditTimestamp } from '../utils/formatAuditTimestamp.js';

/*
 * Estados de cálculo de M05 (RF-56). Pura. Son un dato auxiliar: solo se
 * conservan los que hay que avisar y uno ausente o desconocido no invalida
 * la respuesta. Recibe { campo: { estado, fecha_ultimo_calculo } | null }
 * y devuelve `{}` o `{ states: { campo: estado } }`, más
 * `calculatedAt: { campo: fecha }` con la fecha del último cálculo
 * correcto de esos estados cuando el backend la entrega con zona horaria.
 * Una fecha ausente o no interpretable no se inventa: se omite.
 */
const VISIBLE = Object.values(CALCULATION_STATE);

export function toCalculationStates(sources) {
  const visible = Object.entries(sources).filter(([, source]) => VISIBLE.includes(source?.estado));

  if (visible.length === 0) return {};

  const dated = visible.filter(([, source]) => parseAuditTimestamp(source.fecha_ultimo_calculo) !== null);

  return {
    states: Object.freeze(Object.fromEntries(visible.map(([field, source]) => [field, source.estado]))),
    ...(dated.length > 0 && {
      calculatedAt: Object.freeze(Object.fromEntries(dated.map(([field, source]) => [field, source.fecha_ultimo_calculo]))),
    }),
  };
}
