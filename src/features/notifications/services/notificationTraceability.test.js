import { describe, expect, it } from 'vitest';

import {
  defaultRange,
  describeTraceability,
  validateRange,
} from './notificationTraceability.js';

describe('Trazabilidad de envíos (RF-165)', () => {
  it('propone los últimos 14 días hasta hoy en Bogotá', () => {
    // 2027-01-01 03:00 UTC todavía es 31 de diciembre en Bogotá.
    expect(defaultRange(new Date('2027-01-01T03:00:00Z'))).toEqual({
      from: '2026-12-18',
      to: '2026-12-31',
    });
  });

  it('exige dos fechas reales y en orden', () => {
    const ok = { from: '2026-12-01', to: '2026-12-01' };

    expect(validateRange(ok)).toBe('');
    expect(validateRange({ ...ok, from: '' })).toBe('Elige las dos fechas.');
    expect(validateRange({ ...ok, to: '2026-02-30' })).toBe(
      'Elige las dos fechas.',
    );
    expect(validateRange({ ...ok, to: '2026-11-30' })).toContain('anterior');
  });

  it('permite hoy en Bogotá y rechaza las fechas futuras', () => {
    // En UTC ya es 1 de enero; en Bogotá sigue siendo 31 de diciembre.
    const now = new Date('2027-01-01T04:59:00Z');
    const future = 'El periodo no puede incluir fechas futuras.';
    const check = (from, to) => validateRange({ from, to }, now);

    expect(check('2026-12-31', '2026-12-31')).toBe('');
    expect(check('2026-12-31', '2027-01-01')).toBe(future);
    expect(check('2027-01-01', '2027-01-01')).toBe(future);
  });

  it('traduce los códigos y deja tal cual los que no conoce', () => {
    const report = describeTraceability({
      periodo: { fecha_inicio: '2026-12-01', fecha_fin: '2026-12-14' },
      total: 7,
      por_estado: { GENERADA: 0, NO_ENVIADA: 7 },
      por_causa: { FRANJA_HORARIA: 2, CAUSA_NUEVA: 5 },
      por_tipo: { NUEVO_ESTUDIANTE: 7 },
    });

    expect(report.period).toEqual({ from: '2026-12-01', to: '2026-12-14' });
    expect(report.states.map((row) => [row.label, row.count])).toEqual([
      ['Generadas', 0],
      ['No enviadas', 7],
    ]);
    expect(report.causes.map((row) => row.label)).toEqual([
      'CAUSA_NUEVA',
      'Fuera de las franjas horarias',
    ]);
    expect(report.types[0].label).toBe('Aviso al equipo: nuevo estudiante');
  });
});
