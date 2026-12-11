import { describe, expect, it } from 'vitest';

import {
  casillasDelMes,
  describirRango,
  esFecha,
  hoy,
  rangoEntre,
  sumarDias,
  sumarMeses,
} from './calendario.js';

describe('calendario', () => {
  it('el mes empieza en lunes y tiene todos sus días', () => {
    // El 1 de diciembre de 2026 es martes.
    const diciembre = casillasDelMes('2026-12');
    expect(diciembre.slice(0, 2)).toEqual([null, '2026-12-01']);
    expect(diciembre.at(-1)).toBe('2026-12-31');

    expect(casillasDelMes('2028-02').at(-1)).toBe('2028-02-29');
  });

  it('suma días y meses cruzando el año', () => {
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(sumarMeses('2026-12', 1)).toBe('2027-01');
    expect(sumarMeses('2026-01', -1)).toBe('2025-12');
  });

  it('hoy es el día local, aunque sea de noche', () => {
    expect(hoy(new Date(2026, 11, 10, 23, 30))).toBe('2026-12-10');
  });

  it.each([
    ['2026-12-10', true],
    ['2026-02-31', false],
    ['abc', false],
    [null, false],
  ])('esFecha(%j) = %j', (valor, esperado) => {
    expect(esFecha(valor)).toBe(esperado);
  });

  it('el rango se puede elegir en cualquier orden', () => {
    const rango = { desde: '2026-12-01', hasta: '2026-12-15' };

    expect(rangoEntre('2026-12-01', '2026-12-15')).toEqual(rango);
    expect(rangoEntre('2026-12-15', '2026-12-01')).toEqual(rango);
  });

  it('describe el rango; un solo día no se repite', () => {
    expect(describirRango('', '')).toBe('');
    expect(describirRango('2026-12-01', '2026-12-15')).toBe(
      '01/12/2026 – 15/12/2026',
    );
    expect(describirRango('2026-12-01', '2026-12-01')).not.toContain('–');
  });
});
