import { describe, expect, it } from 'vitest';

import {
  allowedPauseStartRange,
  formatPauseDate,
  InvalidAssignedScheduleResponse,
  isStartDateInRange,
  readAssignedSchedule,
  toPauseInstant,
} from './assignedScheduleForPause.js';

const RESPONSE = Object.freeze({
  tiene_cronograma: true,
  id_cronograma: 'c-1',
  nombre_cronograma: 'Cohorte 2027-1',
  estado_cronograma: 'ACTIVO',
  fecha_inicio_usuario: '2027-02-01T05:00:00.000Z',
  fecha_fin_usuario: '2027-05-30T05:00:00.000Z',
  puede_registrar_pausa: true,
  motivo_no_disponible: null,
  mensaje_no_disponible: null,
});

describe('cronograma asignado para registrar una pausa (RF-22B)', () => {
  it('lee la respuesta del backend sin reinterpretarla', () => {
    expect(readAssignedSchedule(RESPONSE)).toEqual({
      tieneCronograma: true,
      idCronograma: 'c-1',
      nombre: 'Cohorte 2027-1',
      estado: 'ACTIVO',
      fechaInicio: '2027-02-01T05:00:00.000Z',
      fechaFin: '2027-05-30T05:00:00.000Z',
      puedeRegistrarPausa: true,
      motivoNoDisponible: null,
      mensajeNoDisponible: null,
    });
  });

  it.each([
    null,
    {},
    { ...RESPONSE, puede_registrar_pausa: 'si' },
    { ...RESPONSE, fecha_fin_usuario: 'no es fecha' },
  ])('rechaza una respuesta sin la forma esperada (%p)', (data) => {
    expect(() => readAssignedSchedule(data)).toThrow(
      InvalidAssignedScheduleResponse,
    );
  });

  it('envía cada día como su medianoche en Bogotá', () => {
    expect(toPauseInstant('2027-02-01')).toBe('2027-02-01T00:00:00-05:00');
    expect(new Date(toPauseInstant('2027-02-01')).toISOString()).toBe(
      '2027-02-01T05:00:00.000Z',
    );
  });

  it('permite desde el día de inicio cuando el inicio es a medianoche de Bogotá', () => {
    expect(
      allowedPauseStartRange(readAssignedSchedule(RESPONSE)),
    ).toEqual({ min: '2027-02-01', max: '2027-05-30' });
  });

  it('corre el primer día cuando el inicio del participante trae hora', () => {
    const schedule = readAssignedSchedule({
      ...RESPONSE,
      fecha_inicio_usuario: '2027-02-01T15:30:00.000Z',
    });

    expect(allowedPauseStartRange(schedule)).toEqual({
      min: '2027-02-02',
      max: '2027-05-30',
    });
  });

  it('usa el día de Bogotá aunque en UTC ya sea el día siguiente', () => {
    const schedule = readAssignedSchedule({
      ...RESPONSE,
      fecha_fin_usuario: '2027-05-31T03:00:00.000Z',
    });

    expect(allowedPauseStartRange(schedule).max).toBe('2027-05-30');
  });

  it('no hay rango sin fecha de fin', () => {
    expect(
      allowedPauseStartRange(
        readAssignedSchedule({ ...RESPONSE, fecha_fin_usuario: null }),
      ),
    ).toBeNull();
    expect(allowedPauseStartRange(null)).toBeNull();
  });

  it('formatea en dd/MM/yyyy en la zona de Colombia', () => {
    expect(formatPauseDate('2027-02-01T05:00:00.000Z')).toBe('01/02/2027');
    expect(formatPauseDate('2027-02-02T03:00:00.000Z')).toBe('01/02/2027');
    expect(formatPauseDate('2027-02-01')).toBe('01/02/2027');
    expect(formatPauseDate(null)).toBeNull();
  });

  it('comprueba si un día está dentro del rango', () => {
    const range = { min: '2027-02-01', max: '2027-05-30' };

    expect(isStartDateInRange('2027-02-01', range)).toBe(true);
    expect(isStartDateInRange('2027-05-30', range)).toBe(true);
    expect(isStartDateInRange('2027-01-31', range)).toBe(false);
    expect(isStartDateInRange('2027-05-31', range)).toBe(false);
    expect(isStartDateInRange('2027-05-31', null)).toBe(true);
  });
});
