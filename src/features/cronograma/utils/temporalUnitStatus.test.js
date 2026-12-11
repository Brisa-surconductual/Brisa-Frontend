import { describe, expect, it } from 'vitest';

import { getTemporalUnitStatus } from './temporalUnitStatus.js';

const UNIT = {
  fechaInicio: '2026-11-02T00:00:00.000Z',
  fechaFin: '2026-11-08T00:00:00.000Z',
};
const at = (iso) => getTemporalUnitStatus(UNIT, new Date(iso).getTime());

describe('getTemporalUnitStatus', () => {
  it('distingue antes, durante (último día incluido) y después', () => {
    expect(at('2026-11-01T23:59:00.000Z')).toBe('BLOQUEADA');
    expect(at('2026-11-02T00:00:00.000Z')).toBe('ACTIVA');
    expect(at('2026-11-08T23:59:00.000Z')).toBe('ACTIVA');
    expect(at('2026-11-09T00:00:00.000Z')).toBe('COMPLETADA');
  });

  it('sin fechas válidas queda por definir', () => {
    expect(getTemporalUnitStatus({})).toBe('POR_DEFINIR');
  });
});
