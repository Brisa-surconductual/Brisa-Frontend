import { describe, expect, it } from 'vitest';

import {
  BASELINE_STATUS,
  CONSENT_STATUS,
  PARTICIPATION_STATUS,
  REGISTRATION_STATUS,
} from '../types/participantStatus.js';
import { DEMO_NARRATIVE_DATA } from './narrativeAggregateDemoData.js';
import { DEMO_NOTIFICATION_DATA } from './notificationAggregateDemoData.js';
import { DEMO_PARTICIPANT_CATALOG } from './participantCatalogDemoData.js';
import { DEMO_PARTICIPANTS } from './participantDemoData.js';
import { DEMO_PARTICIPANT_REFERENCES } from './profileSectionDemoParticipants.js';

/*
 * Coherencia entre los fixtures compartidos de la demostración M08 para
 * la Cohorte Piloto B: los participantes asignados (RF-125) y los
 * agregados de M-06 y M-07 (RF-133, RF-134), que también alimentan
 * RF-140. La vista conductual (RF-132) y la evolución (RF-141) no tienen
 * demostración (RF-78). La prueba no calcula ningún indicador de la
 * aplicación: solo compara datos ficticios fijos entre sí para que no
 * vuelvan a contradecirse.
 *
 * La Cohorte Piloto C (INACTIVA) conserva a propósito sus fixtures
 * originales (2 participantes inactivos frente a 11 activos agregados);
 * su alineación queda pendiente fuera de este ajuste.
 */
const B = 'demo-cohorte-b';
const pilotB = DEMO_PARTICIPANTS.filter(({ cohortId }) => cohortId === B);
const byStatus = (status) =>
  pilotB.filter(({ participationStatus }) => participationStatus === status);
const activeB = byStatus(PARTICIPATION_STATUS.ACTIVE);

describe('Cohorte Piloto B: participantes asignados (RF-125)', () => {
  it('22 asignados: 18 activos, 3 pendientes de validación y 1 inactivo', () => {
    expect(pilotB).toHaveLength(22);
    expect(activeB).toHaveLength(18);
    expect(byStatus(PARTICIPATION_STATUS.PENDING_VALIDATION)).toHaveLength(3);
    expect(byStatus(PARTICIPATION_STATUS.INACTIVE)).toHaveLength(1);
  });

  it('todo activo tiene registro completo, consentimiento aceptado y línea base registrada', () => {
    for (const participant of activeB) {
      expect(participant).toMatchObject({
        registrationStatus: REGISTRATION_STATUS.COMPLETE,
        consentStatus: CONSENT_STATUS.ACCEPTED,
        baselineStatus: BASELINE_STATUS.REGISTERED,
        pendingReasons: [],
      });
    }
  });

  it('los casos pendientes e inactivo originales se conservan', () => {
    expect(
      byStatus(PARTICIPATION_STATUS.PENDING_VALIDATION).map(({ code }) => code),
    ).toEqual(['PART-0003', 'PART-0004', 'PART-0005']);
    expect(
      byStatus(PARTICIPATION_STATUS.INACTIVE).map(({ code }) => code),
    ).toEqual(['PART-0006']);
  });

  it('identificadores y códigos únicos entre participantes y catálogo', () => {
    const all = [...DEMO_PARTICIPANTS, ...DEMO_PARTICIPANT_CATALOG];

    expect(new Set(all.map(({ id }) => id)).size).toBe(all.length);
    expect(new Set(all.map(({ code }) => code)).size).toBe(all.length);
  });

  it('las demás cohortes no cambian', () => {
    const others = DEMO_PARTICIPANTS.filter(({ cohortId }) => cohortId !== B);

    expect(others.map(({ code, cohortId }) => `${cohortId}:${code}`)).toEqual([
      'demo-cohorte-c:PART-0007',
      'demo-cohorte-c:PART-0008',
    ]);
  });
});

describe('Cohorte Piloto B: indicadores agregados compatibles con su población', () => {
  const sum = (values) => values.reduce((total, value) => total + value, 0);

  it('RF-133: las fases narrativas suman los usuarios activos y graduación y logros caben en ellas', () => {
    const narrative = DEMO_NARRATIVE_DATA[B];
    const phases = sum(
      narrative.distribucion_por_fase_narrativa.map(({ total }) => total),
    );
    const closing = narrative.distribucion_por_fase_narrativa.find(
      ({ fase }) => fase === 'CIERRE',
    ).total;

    expect(phases).toBe(activeB.length);
    expect(phases).toBeLessThanOrEqual(pilotB.length);
    expect(narrative.total_usuarios_programa_completado).toBeLessThanOrEqual(
      closing,
    );
    expect(narrative.total_usuarios_con_logros).toBeLessThanOrEqual(phases);
  });

  it('RF-134: entregadas no superan enviadas y las descartadas son entregadas descartadas', () => {
    const n = DEMO_NOTIFICATION_DATA[B];

    expect(n.total_notificaciones_entregadas).toBeLessThanOrEqual(
      n.total_notificaciones_enviadas,
    );
    expect(n.total_notificaciones_descartadas).toBeLessThanOrEqual(
      n.total_notificaciones_entregadas,
    );
  });
});

describe('Cohorte Piloto B: secciones de demostración de la ficha (RF-130, RF-131 y M04)', () => {
  it('todo activo tiene su referencia opaca, que nunca es un seudónimo A7', () => {
    for (const { id } of activeB) {
      expect(DEMO_PARTICIPANT_REFERENCES[id]).toMatch(/^seg-[a-z0-9]{6}$/);
    }
  });
});
