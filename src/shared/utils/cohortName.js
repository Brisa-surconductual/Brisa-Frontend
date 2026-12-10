/*
 * Nombre de la cohorte vigente de un participante, a partir del campo
 * `cohorte` del backend (camelCase o snake_case según el endpoint).
 *
 * - string: nombre de la cohorte.
 * - null: el backend informa que no tiene cohorte vigente.
 * - undefined: no llegó el dato (o no cumple el contrato). No se puede
 *   afirmar que el participante no tenga cohorte.
 */
export function getCohortName(cohorte) {
  if (cohorte === null) return null;

  const name = cohorte?.nombreCohorte ?? cohorte?.nombre_cohorte;
  if (typeof name !== 'string') return undefined;

  return name.trim() || null;
}
