import { describe, expect, it } from 'vitest';

import { agruparPorDia, horaBogota } from './diaBogota.js';

const entrada = (id, fechaHoraRegistro) => ({ id, fechaHoraRegistro });

describe('agruparPorDia (HU #409)', () => {
  it('23:30 y 00:10 de Colombia quedan en días distintos', () => {
    // En UTC, las dos son del día 29.
    const grupos = agruparPorDia([
      entrada('b', '2026-11-29T05:10:00.000Z'),
      entrada('a', '2026-11-29T04:30:00.000Z'),
    ]);

    expect(grupos.map(({ dia }) => dia)).toEqual(['2026-11-29', '2026-11-28']);
    expect(grupos[0].titulo).toContain('29 de noviembre de 2026');
  });

  it('reúne las del mismo día y conserva el orden del servidor', () => {
    const grupos = agruparPorDia([
      entrada('c', '2026-11-29T20:00:00.000Z'),
      entrada('b', '2026-11-29T15:00:00.000Z'),
      entrada('a', '2026-11-28T15:00:00.000Z'),
    ]);

    expect(grupos.map((g) => g.entradas.map(({ id }) => id))).toEqual([
      ['c', 'b'],
      ['a'],
    ]);
  });

  it('una fecha ilegible no rompe la lista', () => {
    const grupos = agruparPorDia([entrada('a', null), entrada('b', 'x')]);

    expect(grupos).toHaveLength(1);
    expect(grupos[0].titulo).toBe('Fecha no disponible');
  });
});

describe('horaBogota', () => {
  it('muestra la hora de Colombia', () => {
    expect(horaBogota('2026-11-29T04:30:00.000Z')).toMatch(/^11:30/);
    expect(horaBogota('x')).toBe('');
  });
});
