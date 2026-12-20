import { TRACKING_QUERY_ERROR } from '../types/participantTracking.js';
import { getDemoCohortMembers } from './cohortDemoSource.js';

/*
 * PARTICIPANTES DE LAS DEMOSTRACIONES DE LA FICHA (solo desarrollo).
 * Solo lo importan las fuentes de demostración de M06 y M07
 * (engagementDemoSource.js) y de M04 (temporalLocationDemoSource.js), que
 * se cargan con import() dinámico dentro de la condición del M08
 * (`import.meta.env.DEV` y VITE_M08_DEMO=true); no llega al build.
 *
 * No contiene indicadores, perfiles ni alertas de M05: el seguimiento
 * (RF-128, RF-129 y RF-142) solo usa la API real y no tiene demostración.
 *
 * DEMO_PARTICIPANT_REFERENCES: referencia OPACA y sintética de cada
 * participante de las cohortes ficticias (data/cohortDemoSource.js). No
 * se deriva del código, del identificador ni de ningún dato personal, y
 * nunca es un seudónimo A7: la API real no la acepta.
 */
export const PROFILE_SECTION_DEMO_DELAY_MS = 400;

export const DEMO_PARTICIPANT_REFERENCES = Object.freeze({
  'demo-participante-1': 'seg-k7m2q9',
  'demo-participante-2': 'seg-p4x8w1',
  'demo-participante-3': 'seg-b9t3n6',
  'demo-participante-4': 'seg-r2h7c5',
  'demo-participante-5': 'seg-z6d1v8',
  'demo-participante-6': 'seg-f3s9j2',
  'demo-participante-7': 'seg-m8q4y7',
  'demo-participante-8': 'seg-w1c6g3',
  // Cohorte Piloto B: activos PART-0015 a PART-0030 (fijos, sin alertas).
  'demo-participante-15': 'seg-axkqmb',
  'demo-participante-16': 'seg-dlwrht',
  'demo-participante-17': 'seg-gnpvfz',
  'demo-participante-18': 'seg-jcsyqe',
  'demo-participante-19': 'seg-lmbhxa',
  'demo-participante-20': 'seg-ntuwdk',
  'demo-participante-21': 'seg-prgzce',
  'demo-participante-22': 'seg-rvkajn',
  'demo-participante-23': 'seg-swfmlu',
  'demo-participante-24': 'seg-tybqgo',
  'demo-participante-25': 'seg-uhcnzr',
  'demo-participante-26': 'seg-vxjdpi',
  'demo-participante-27': 'seg-wqletb',
  'demo-participante-28': 'seg-xzumav',
  'demo-participante-29': 'seg-yfhsko',
  'demo-participante-30': 'seg-zbwdqn',
  'demo-candidato-9': 'seg-e5n2u4',
  'demo-candidato-10': 'seg-h7r9a1',
  'demo-candidato-11': 'seg-t2v5k8',
  'demo-candidato-12': 'seg-y9b3m6',
  'demo-candidato-13': 'seg-q6f8d2',
});

function codedError(code, message) {
  return Object.assign(new Error(message), { code });
}

// Participante de la demo por su referencia ficticia o por su código ficticio.
function participantFor(reference, members) {
  return (
    Object.keys(DEMO_PARTICIPANT_REFERENCES).find((id) => DEMO_PARTICIPANT_REFERENCES[id] === reference) ??
    members.find(({ code }) => code === reference)?.id ??
    null
  );
}

/*
 * Validaciones comunes de una consulta individual de demostración de las
 * secciones de la ficha, en el orden del backend: cohorte existente,
 * participante existente y pertenencia actual. Acepta la referencia
 * ficticia o el código ficticio del participante. Devuelve el
 * identificador interno (que nunca sale de la demo) o rechaza con su
 * código (TRACKING_QUERY_ERROR).
 */
export function resolveDemoParticipant(cohortId, reference, { forceNotFound = false } = {}) {
  const members = getDemoCohortMembers(cohortId);

  if (!members) {
    throw codedError(TRACKING_QUERY_ERROR.COHORT_NOT_FOUND, 'Cohorte inexistente en la demostración.');
  }

  const participantId = participantFor(reference, members);

  if (!participantId || forceNotFound) {
    throw codedError(TRACKING_QUERY_ERROR.PARTICIPANT_NOT_FOUND, 'Referencia inexistente en la demostración.');
  }

  if (!members.some(({ id }) => id === participantId)) {
    throw codedError(TRACKING_QUERY_ERROR.OUTSIDE_COHORT, 'El participante no pertenece a la cohorte en la demostración.');
  }

  return participantId;
}
