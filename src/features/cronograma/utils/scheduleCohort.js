/*
 * A quién sigue un cronograma (HU cronograma por cohorte): el base lo
 * siguen los estudiantes sin cohorte y cualquier otro pertenece a lo
 * sumo a una cohorte vigente. Se acopla al JSON de
 * GET /cronograma/obtener-cronogramas: `esBase` y
 * `cohorte: { idCohorte, nombreCohorte } | null`.
 */
export const COHORTS_PATH = '/app/administrativo/cohortes';

export function getScheduleCohort(schedule) {
  const cohort = schedule?.cohorte;

  if (schedule?.esBase) return Object.freeze({ label: 'Cronograma base', cohortPath: null });

  if (cohort?.idCohorte) {
    return Object.freeze({
      label: cohort.nombreCohorte?.trim() || 'Cohorte sin nombre',
      cohortPath: `${COHORTS_PATH}/${encodeURIComponent(cohort.idCohorte)}`,
    });
  }

  return Object.freeze({ label: 'Sin cohorte', cohortPath: null });
}
