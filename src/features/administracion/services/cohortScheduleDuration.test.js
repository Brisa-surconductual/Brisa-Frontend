import { describe, expect, it } from 'vitest';

import {
  describeCohortDuration,
  getExpectedEndDate,
  getTemplateDurationDays,
  validateCohortDuration,
} from './cohortScheduleDuration.js';

// Plantilla del 2027-01-01 al 2027-01-28, ambos incluidos: 28 días.
const SCHEDULE = Object.freeze({
  id: 's-1',
  name: 'Cuatro semanas',
  templateStart: '2027-01-01',
  templateEnd: '2027-01-28',
});

describe('Duración de la plantilla del cronograma', () => {
  it('mide la distancia de la primera a la última fecha de la plantilla', () => {
    expect(getTemplateDurationDays(SCHEDULE)).toBe(27);
  });

  it('sin plantilla legible no hay duración', () => {
    expect(getTemplateDurationDays({ name: 'Sin unidades' })).toBeNull();
    expect(getTemplateDurationDays({ templateStart: '2027-02-01', templateEnd: '2027-01-01' })).toBeNull();
    expect(describeCohortDuration({ startDate: '2027-01-01', endDate: '2027-01-02' }, null)).toBeNull();
  });

  it('calcula la fecha de fin esperada, también al cruzar un 29 de febrero', () => {
    expect(getExpectedEndDate('2028-02-15', 28)).toBe('2028-03-14');
    expect(getExpectedEndDate('', 28)).toBeNull();
  });

  it('describe la duración y si el periodo coincide', () => {
    // Se muestran los días contando el primero y el último (fin inclusivo).
    expect(describeCohortDuration({ startDate: '2027-03-01', endDate: '2027-03-28' }, SCHEDULE)).toEqual({
      scheduleName: 'Cuatro semanas',
      days: 28,
      expectedEndDate: '2027-03-28',
      matches: true,
    });
    expect(describeCohortDuration({ startDate: '2027-03-01', endDate: '' }, SCHEDULE)).toMatchObject({
      expectedEndDate: '2027-03-28',
      matches: null,
    });
    expect(describeCohortDuration({ startDate: '', endDate: '' }, SCHEDULE)).toMatchObject({
      expectedEndDate: null,
      matches: null,
    });
  });

  it('avisa en la fecha de fin con la fecha esperada si no coincide', () => {
    expect(validateCohortDuration({ startDate: '2027-03-01', endDate: '2027-03-28' }, SCHEDULE)).toEqual({});

    const { endDate } = validateCohortDuration({ startDate: '2027-03-01', endDate: '2027-03-31' }, SCHEDULE);
    expect(endDate).toMatch(/^Las fechas no coinciden con el cronograma «Cuatro semanas», que dura 28 días: /);
    expect(endDate).toMatch(/debe terminar el 28 .*2027\.$/);
  });
});
