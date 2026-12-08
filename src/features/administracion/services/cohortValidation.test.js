import { describe, expect, it } from 'vitest';

import {
  getActiveSchedules,
  getScheduleUnavailableReason,
  partitionSchedules,
  validateCohortForm,
  validateCohortSchedule,
} from './cohortValidation.js';

const VALID = Object.freeze({
  name: 'Cohorte de prueba',
  startDate: '2026-02-01',
  endDate: '2026-05-31',
});

const validate = (changes) => validateCohortForm({ ...VALID, ...changes });

describe('Validación del formulario de cohorte (RF-124)', () => {
  it('acepta una cohorte completa y coherente', () => {
    expect(validate({})).toEqual({});
  });

  describe('nombre', () => {
    it.each([[''], ['   '], ['\t\n']])('es obligatorio (%j)', (name) => {
      expect(validate({ name })).toEqual({
        name: 'El nombre de la cohorte es obligatorio.',
      });
    });

    it('acepta un nombre con espacios alrededor', () => {
      expect(validate({ name: '  Cohorte 2026-1  ' })).toEqual({});
    });
  });

  describe('fechas obligatorias y válidas', () => {
    it('exige ambas fechas', () => {
      expect(validate({ startDate: '', endDate: '' })).toEqual({
        startDate: 'La fecha de inicio del programa es obligatoria.',
        endDate: 'La fecha de finalización del programa es obligatoria.',
      });
    });

    it.each([
      ['01/02/2026'],
      ['2026-2-1'],
      ['2026-02-30'],
      ['2025-02-29'],
      ['texto'],
    ])('rechaza la fecha de inicio %s', (startDate) => {
      expect(validate({ startDate })).toEqual({
        startDate: 'Ingresa una fecha de inicio válida.',
      });
    });

    it('rechaza una fecha de finalización inexistente', () => {
      expect(validate({ endDate: '2026-04-31' })).toEqual({
        endDate: 'Ingresa una fecha de finalización válida.',
      });
    });

    it('acepta el 29 de febrero de un año bisiesto', () => {
      expect(validate({ startDate: '2028-02-29', endDate: '2028-03-01' })).toEqual({});
    });
  });

  describe('orden de las fechas', () => {
    it('rechaza una fecha final anterior a la inicial', () => {
      expect(validate({ startDate: '2026-05-31', endDate: '2026-05-30' })).toEqual({
        endDate:
          'La fecha de finalización del programa no puede ser anterior a la fecha de inicio.',
      });
    });

    it('permite que ambas fechas coincidan', () => {
      expect(validate({ startDate: '2026-05-31', endDate: '2026-05-31' })).toEqual({});
    });

    it('compara días de calendario, no horas locales, en cambios de mes y año', () => {
      expect(validate({ startDate: '2026-03-01', endDate: '2026-02-28' }).endDate).toBeDefined();
      expect(validate({ startDate: '2025-12-31', endDate: '2026-01-01' })).toEqual({});
    });

    it('no compara el orden si alguna fecha es inválida', () => {
      expect(validate({ startDate: '2026-13-01', endDate: '2026-01-01' })).toEqual({
        startDate: 'Ingresa una fecha de inicio válida.',
      });
    });
  });

  it('reporta varios errores a la vez', () => {
    expect(Object.keys(validateCohortForm({}))).toEqual(['name', 'startDate', 'endDate']);
  });
});

describe('Cronograma asociado (RF-124)', () => {
  const SCHEDULES = Object.freeze([
    Object.freeze({ id: 's-activo', name: 'Activo', status: 'ACTIVO' }),
    Object.freeze({ id: 's-inactivo', name: 'Inactivo', status: 'INACTIVO' }),
  ]);

  it('solo ofrece cronogramas activos', () => {
    expect(getActiveSchedules(SCHEDULES).map(({ id }) => id)).toEqual(['s-activo']);
    expect(getActiveSchedules()).toEqual([]);
  });

  it('acepta un cronograma activo', () => {
    expect(validateCohortSchedule('s-activo', SCHEDULES)).toEqual({});
  });

  it('exige seleccionar un cronograma', () => {
    expect(validateCohortSchedule('', SCHEDULES)).toEqual({
      scheduleId: 'Selecciona el cronograma asociado.',
    });
  });

  it.each([['s-inactivo'], ['no-existe']])('rechaza %s: no es un cronograma activo', (scheduleId) => {
    expect(validateCohortSchedule(scheduleId, SCHEDULES)).toEqual({
      scheduleId: 'La cohorte debe asociarse a un cronograma psicoeducativo activo.',
    });
  });

  it('sin cronogramas activos ninguna selección es válida', () => {
    expect(validateCohortSchedule('s-activo', [SCHEDULES[1]]).scheduleId).toBeDefined();
  });
});

describe('Un cronograma por cohorte (CA-F3-1)', () => {
  const OWNER = Object.freeze({ id: 'c-otra', name: 'Cohorte 2027-I' });
  const SCHEDULES = Object.freeze([
    Object.freeze({ id: 's-libre', name: 'Libre', status: 'ACTIVO', isBase: false, cohort: null }),
    Object.freeze({ id: 's-base', name: 'Base Brisa', status: 'ACTIVO', isBase: true, cohort: null }),
    Object.freeze({ id: 's-ocupado', name: 'Ocupado', status: 'ACTIVO', isBase: false, cohort: OWNER }),
    Object.freeze({ id: 's-inactivo', name: 'Inactivo', status: 'INACTIVO', isBase: false, cohort: null }),
  ]);

  it('solo deja elegir los libres y lista el base y los ocupados con su motivo', () => {
    expect(partitionSchedules(SCHEDULES)).toEqual({
      selectable: [SCHEDULES[0]],
      unavailable: [
        { id: 's-base', name: 'Base Brisa', reason: 'Es el cronograma base de los estudiantes sin cohorte.', occupied: false },
        { id: 's-ocupado', name: 'Ocupado', reason: 'Pertenece a la cohorte «Cohorte 2027-I».', occupied: true },
      ],
    });
  });

  it('la cohorte dueña puede conservar su cronograma', () => {
    expect(getScheduleUnavailableReason(SCHEDULES[2], 'c-otra')).toBeNull();
    expect(partitionSchedules(SCHEDULES, 'c-otra').selectable.map(({ id }) => id)).toEqual([
      's-libre',
      's-ocupado',
    ]);
    expect(validateCohortSchedule('s-ocupado', SCHEDULES, 'c-otra')).toEqual({});
  });

  it('sin datos de cohorte ni de base, el cronograma activo se trata como libre', () => {
    expect(partitionSchedules([{ id: 's', name: 'S', status: 'ACTIVO' }]).unavailable).toEqual([]);
  });

  it('rechaza el base y el ocupado nombrando el cronograma y la cohorte', () => {
    expect(validateCohortSchedule('s-base', SCHEDULES)).toEqual({
      scheduleId: 'El cronograma «Base Brisa» es el cronograma base y no se puede asignar a una cohorte.',
    });
    expect(validateCohortSchedule('s-ocupado', SCHEDULES, 'c-propia')).toEqual({
      scheduleId: 'El cronograma «Ocupado» ya pertenece a la cohorte «Cohorte 2027-I».',
    });
  });
});
