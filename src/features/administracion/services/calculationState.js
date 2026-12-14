import { CALCULATION_STATE } from '../types/participantTracking.js';

/*
 * Estados de cálculo de M05 (RF-56). Pura. Son un dato auxiliar: solo se
 * conservan los que hay que avisar y uno ausente o desconocido no invalida
 * la respuesta. Recibe { campo: { estado } | null } y devuelve `{}` o
 * `{ states: { campo: estado } }` para expandirlo sobre el registro.
 */
const VISIBLE = Object.values(CALCULATION_STATE);

export function toCalculationStates(sources) {
  const states = Object.entries(sources)
    .map(([field, source]) => [field, source?.estado])
    .filter(([, state]) => VISIBLE.includes(state));

  return states.length === 0 ? {} : { states: Object.freeze(Object.fromEntries(states)) };
}
