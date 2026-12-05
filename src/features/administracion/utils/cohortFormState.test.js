import { describe, expect, it } from 'vitest';

import {
  COHORT_FORM_FIELDS,
  INITIAL_COHORT_FORM,
  changesCalendar,
  firstInvalidField,
  normalizeCohortForm,
  toCohortForm,
} from './cohortFormState.js';

describe('Estado del formulario de cohorte', () => {
  it('empieza vacío e inmutable', () => {
    expect(INITIAL_COHORT_FORM).toEqual({ name: '', startDate: '', endDate: '', scheduleId: '' });
    expect(Object.isFrozen(INITIAL_COHORT_FORM)).toBe(true);
  });

  it('precarga solo los campos editables de una cohorte existente', () => {
    expect(
      toCohortForm({
        id: 'x',
        name: 'Cohorte',
        startDate: '2026-01-05',
        endDate: '2026-04-30',
        scheduleId: 's-1',
        status: 'ACTIVA',
        scheduleName: 'Uno',
      }),
    ).toEqual({ name: 'Cohorte', startDate: '2026-01-05', endDate: '2026-04-30', scheduleId: 's-1' });
    expect(toCohortForm(null)).toEqual(INITIAL_COHORT_FORM);
  });

  it('normaliza el nombre sin espacios sobrantes', () => {
    expect(
      normalizeCohortForm({ name: '  Cohorte 2026  ', startDate: '2026-01-05', endDate: '2026-01-05', scheduleId: 's-1' }),
    ).toEqual({ name: 'Cohorte 2026', startDate: '2026-01-05', endDate: '2026-01-05', scheduleId: 's-1' });
  });

  it('el primer campo con error sigue el orden visual del formulario', () => {
    expect(COHORT_FORM_FIELDS).toEqual(['name', 'startDate', 'endDate', 'scheduleId']);
    expect(firstInvalidField({ scheduleId: 'x', endDate: 'y' })).toBe('endDate');
    expect(firstInvalidField({})).toBeNull();
  });
});

describe('Cambio del calendario del programa', () => {
  const INITIAL = Object.freeze({ name: 'A', startDate: '2027-01-01', endDate: '2027-02-01', scheduleId: 's-1' });

  it('renombrar no cambia el calendario', () => {
    expect(changesCalendar(INITIAL, { ...INITIAL, name: 'B' })).toBe(false);
  });

  it.each([['startDate', '2027-01-02'], ['endDate', '2027-02-02'], ['scheduleId', 's-2']])(
    'cambiar %s sí lo cambia',
    (field, value) => {
      expect(changesCalendar(INITIAL, { ...INITIAL, [field]: value })).toBe(true);
    },
  );

  it('sin valores iniciales (alta) cuenta como cambio', () => {
    expect(changesCalendar(null, INITIAL)).toBe(true);
  });
});
