import { describe, expect, it } from 'vitest';

import { getCohortName } from './cohortName.js';

describe('getCohortName', () => {
  it('lee el nombre en camelCase', () => {
    expect(getCohortName({ idCohorte: 'c1', nombreCohorte: '2026-2' })).toBe('2026-2');
  });

  it('lee el nombre en snake_case', () => {
    expect(getCohortName({ id_cohorte: 'c1', nombre_cohorte: '2026-2' })).toBe('2026-2');
  });

  it('devuelve null cuando el backend informa que no tiene cohorte', () => {
    expect(getCohortName(null)).toBeNull();
  });

  it('devuelve undefined cuando el backend no envía el campo', () => {
    expect(getCohortName(undefined)).toBeUndefined();
  });

  it('un nombre en blanco cuenta como sin cohorte', () => {
    expect(getCohortName({ nombre_cohorte: '   ' })).toBeNull();
  });

  it.each([['texto'], [42], [{}], [{ nombre_cohorte: 7 }]])(
    'ignora una forma que no cumple el contrato: %j',
    (value) => {
      expect(getCohortName(value)).toBeUndefined();
    },
  );
});
