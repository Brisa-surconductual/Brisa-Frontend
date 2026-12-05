import { describe, expect, it } from 'vitest';

import { normalizeGuias } from './guiasDiario.js';

const guia = (n, extra) => ({
  id_guia: `id-${n}`,
  tipo: 'PREGUNTA',
  texto: `Guía de prueba ${n}`,
  ...extra,
});
const cinco = [1, 2, 3, 4, 5].map((n) => guia(n));
const textos = (data) => normalizeGuias(data).map(({ texto }) => texto);

describe('normalizeGuias', () => {
  it('recorta a `maximo`, en el orden recibido y sin tipo ni ids', () => {
    expect(normalizeGuias({ maximo: 3, items: cinco })).toStrictEqual([
      { texto: 'Guía de prueba 1' },
      { texto: 'Guía de prueba 2' },
      { texto: 'Guía de prueba 3' },
    ]);
  });

  it.each([undefined, null, '2', -1, 2.5, NaN])(
    '`maximo` inválido (%s) → 3',
    (maximo) => {
      expect(textos({ maximo, items: cinco })).toHaveLength(3);
    },
  );

  it('`maximo` 0 → ninguna', () => {
    expect(normalizeGuias({ maximo: 0, items: cinco })).toEqual([]);
  });

  it.each([
    undefined,
    null,
    'texto',
    {},
    { items: null },
    { items: [] },
    { id_unidad_temporal: null, nombre_unidad: null, maximo: 3, items: [] },
  ])('sin guías o cuerpo malformado (%j) → lista vacía', (data) => {
    expect(normalizeGuias(data)).toEqual([]);
  });

  it('descarta ítems sin texto antes de recortar', () => {
    const items = [
      null,
      guia(0, { texto: '' }),
      guia(0, { texto: '  ' }),
      guia(0, { texto: 7 }),
      ...cinco,
    ];

    expect(textos({ maximo: 3, items })).toEqual([
      'Guía de prueba 1',
      'Guía de prueba 2',
      'Guía de prueba 3',
    ]);
  });

  it('un tipo desconocido no oculta la guía', () => {
    expect(textos({ items: [guia(1, { tipo: 'OTRO' })] })).toEqual([
      'Guía de prueba 1',
    ]);
  });
});
