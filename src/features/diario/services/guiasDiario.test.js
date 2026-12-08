import { describe, expect, it } from 'vitest';

import { MAXIMO_GUIAS, normalizeGuias } from './guiasDiario.js';

// Textos ficticios: los reales los publica el cronograma desde la BD.
const guia = (n, extra) => ({
  id_guia: `id-${n}`,
  tipo: 'PREGUNTA',
  texto: `Guía de prueba ${n}`,
  ...extra,
});
const cinco = [1, 2, 3, 4, 5].map((n) => guia(n));
const textos = (data) => normalizeGuias(data).map(({ texto }) => texto);

describe('normalizeGuias (RF-41)', () => {
  it('el máximo de RF-41 es 3', () => {
    expect(MAXIMO_GUIAS).toBe(3);
  });

  it('recorta a `maximo`, en el orden recibido y sin tipo ni ids', () => {
    expect(normalizeGuias({ maximo: 3, items: cinco })).toStrictEqual([
      { texto: 'Guía de prueba 1' },
      { texto: 'Guía de prueba 2' },
      { texto: 'Guía de prueba 3' },
    ]);
  });

  it.each([1, 2, 3])('muestra entre una y tres guías (%i)', (n) => {
    expect(textos({ maximo: 3, items: cinco.slice(0, n) })).toHaveLength(n);
  });

  it.each([4, 5, 10, 1000])(
    'un `maximo` mayor que 3 (%i) nunca muestra más de tres',
    (maximo) => {
      expect(textos({ maximo, items: cinco })).toEqual([
        'Guía de prueba 1',
        'Guía de prueba 2',
        'Guía de prueba 3',
      ]);
    },
  );

  it('un `maximo` menor que 3 se respeta', () => {
    expect(textos({ maximo: 2, items: cinco })).toHaveLength(2);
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
  ])('sin guías, sin unidad o cuerpo malformado (%j) → lista vacía', (data) => {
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

  it('conserva el texto sin modificarlo', () => {
    const texto = '  ¿Qué te ayudó hoy?\n¿Y qué no?  ';

    expect(textos({ items: [guia(1, { texto })] })).toEqual([texto]);
  });

  it('un tipo desconocido no oculta la guía', () => {
    expect(textos({ items: [guia(1, { tipo: 'OTRO' })] })).toEqual([
      'Guía de prueba 1',
    ]);
  });
});
