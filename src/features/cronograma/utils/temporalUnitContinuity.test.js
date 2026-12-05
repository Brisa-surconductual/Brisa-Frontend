import { describe, expect, it } from 'vitest';

import {
  describeContinuityIssue,
  findUnitContinuityIssues,
  getNextUnitStartDate,
} from './temporalUnitContinuity.js';

const unit = (nombre, inicio, fin) => ({
  nombreUnidadTemporal: nombre,
  fechaInicio: `${inicio}T00:00:00.000Z`,
  fechaFin: `${fin}T00:00:00.000Z`,
});

describe('Continuidad de unidades temporales', () => {
  it('acepta unidades que empiezan el día siguiente al fin de la anterior', () => {
    expect(
      findUnitContinuityIssues([
        unit('Semana 2', '2027-01-11', '2027-01-17'),
        unit('Semana 1', '2027-01-04', '2027-01-10'),
      ]),
    ).toEqual([]);
  });

  it('detecta y describe los días libres entre dos unidades', () => {
    const [issue] = findUnitContinuityIssues([
      unit('Semana 1', '2027-01-04', '2027-01-12'),
      unit('Semana 2', '2027-01-16', '2027-01-22'),
    ]);

    expect(issue).toMatchObject({ type: 'gap', days: 3 });
    expect(describeContinuityIssue(issue)).toBe(
      'Entre «Semana 1» (termina el 2027-01-12) y «Semana 2» (empieza el 2027-01-16) quedan 3 días sin unidad.',
    );
  });

  it('detecta la unidad que empieza el mismo día en que termina la anterior', () => {
    const [issue] = findUnitContinuityIssues([
      unit('Semana 1', '2027-01-04', '2027-01-11'),
      unit('Semana 2', '2027-01-11', '2027-01-17'),
    ]);

    expect(describeContinuityIssue(issue)).toContain('se comparten 1 día');
  });

  it('propone como inicio el día siguiente al último fin', () => {
    expect(
      getNextUnitStartDate([
        unit('Semana 1', '2027-01-04', '2027-01-10'),
        unit('Semana 2', '2027-01-11', '2027-01-31'),
      ]),
    ).toBe('2027-02-01');
    expect(getNextUnitStartDate([])).toBe('');
  });
});
