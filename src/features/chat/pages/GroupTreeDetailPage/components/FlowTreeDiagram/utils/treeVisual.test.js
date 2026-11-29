import { describe, expect, it } from 'vitest';

import { TIPO_RAMA } from '../buildTreeLayout.js';
import {
  anuncioHoja,
  describirSalidas,
  GROSOR_HOJA,
  GROSOR_RAIZ,
  grosorRama,
  rotuloHoja,
  textoCompletoRama,
  TIPO_HOJA,
  tipoHoja,
} from './treeVisual.js';

describe('treeVisual · grosor de las ramas', () => {
  it('es mayor cerca de la raíz y decrece hacia las hojas', () => {
    const grosores = [0, 1, 2, 3, 4].map(grosorRama);
    expect(grosores[0]).toBe(GROSOR_RAIZ);
    grosores.slice(1).forEach((g, i) => expect(g).toBeLessThan(grosores[i]));
  });

  it('nunca baja del mínimo legible', () =>
    expect(grosorRama(40)).toBe(GROSOR_HOJA));

  it.each([undefined, null, -3, Number.NaN])(
    'fila inválida (%s) → grosor de raíz',
    (fila) => expect(grosorRama(fila)).toBe(GROSOR_RAIZ),
  );
});

describe('treeVisual · tipos de hoja', () => {
  it.each([
    [{ esNodoInicial: true }, false, TIPO_HOJA.INICIAL, 'Nodo inicial'],
    [{ esNodoFinal: true }, false, TIPO_HOJA.FINAL, 'Nodo final'],
    [{ tipoNodo: 'PREGUNTA' }, false, TIPO_HOJA.INTERMEDIO, 'PREGUNTA'],
    [{ esNodoInicial: true }, true, TIPO_HOJA.HUERFANO, 'Sin conexión'],
  ])('%o huérfano=%s → %s', (nodo, huerfano, tipo, rotulo) => {
    expect(tipoHoja(nodo, huerfano)).toBe(tipo);
    expect(rotuloHoja(nodo, huerfano)).toBe(rotulo);
  });
});

describe('treeVisual · textos accesibles', () => {
  const salidas = [
    {
      orden: 1,
      regla: 'Si responde «Sí»',
      destino: '2. Hola',
      esPorDefecto: false,
      esImplicita: false,
    },
    {
      orden: 2,
      regla: 'Cualquier otra respuesta',
      destino: '3. Fin',
      esPorDefecto: true,
      esImplicita: false,
    },
  ];

  it('describe todas las salidas con orden, regla y destino', () =>
    expect(describirSalidas(salidas, {})).toBe(
      '2 salidas: 1. Si responde «Sí» → 2. Hola; Por defecto: Cualquier otra respuesta → 3. Fin.',
    ));

  it('nodo final y nodo sin salidas', () => {
    expect(describirSalidas([], { esNodoFinal: true })).toBe(
      'Cierra el flujo.',
    );
    expect(describirSalidas([], {})).toBe('Sin transiciones de salida.');
  });

  it('anuncia la hoja seleccionada', () =>
    expect(
      anuncioHoja(
        { etiqueta: '1. Hola', esNodoInicial: true },
        false,
        salidas.slice(0, 1),
      ),
    ).toBe(
      'Hoja seleccionada: Nodo inicial, 1. Hola. 1 salida: 1. Si responde «Sí» → 2. Hola.',
    ));

  it('la regla completa conserva orden y tipo de transición', () => {
    const arista = { titulo: 'Si responde «Sí, a veces me pasa»' };
    expect(textoCompletoRama({ ...arista, tipo: TIPO_RAMA.REGLA }, 3)).toBe(
      '3. Si responde «Sí, a veces me pasa»',
    );
    expect(
      textoCompletoRama({
        titulo: 'Cualquier otra respuesta',
        tipo: TIPO_RAMA.POR_DEFECTO,
      }),
    ).toBe('Por defecto: Cualquier otra respuesta');
    expect(
      textoCompletoRama({
        titulo: 'Avanza al siguiente nodo por orden',
        tipo: TIPO_RAMA.IMPLICITA,
      }),
    ).toBe('Automática: Avanza al siguiente nodo por orden');
  });
});
