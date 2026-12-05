import { describe, expect, it } from 'vitest';

import { getScheduleCohort } from './scheduleCohort.js';

describe('Cohorte de un cronograma (CA-F4-2)', () => {
  it('el base se indica como tal', () => {
    expect(getScheduleCohort({ esBase: true, cohorte: null })).toEqual({ label: 'Cronograma base', cohortPath: null });
  });

  it('nombra la cohorte dueña y enlaza a su detalle', () => {
    expect(getScheduleCohort({ esBase: false, cohorte: { idCohorte: 'c/1', nombreCohorte: 'Cohorte 2027-I' } })).toEqual({
      label: 'Cohorte 2027-I',
      cohortPath: '/app/administrativo/cohortes/c%2F1',
    });
  });

  it('sin cohorte lo dice', () => {
    expect(getScheduleCohort({ esBase: false, cohorte: null }).label).toBe('Sin cohorte');
    expect(getScheduleCohort({}).label).toBe('Sin cohorte');
  });
});
