import { describe, expect, it } from 'vitest';

import {
  alternarPalabra,
  esConversacion,
  normalizarSugerencia,
  rutaMuestraNube,
  textoPrecargado,
} from './sugerenciaDiario.js';

const NUBE = Object.freeze({
  id_sugerencia: 's-1',
  evento_activacion: 'SESION_COMPLETADA',
  categoria: 'REFLEXION_APRENDIZAJES',
  palabras: ['calma', 'fuerza'],
  palabras_detalle: [
    { palabra: 'calma', peso: 5 },
    { palabra: 'fuerza', peso: null },
  ],
  max_seleccion: 3,
});

describe('normalizarSugerencia', () => {
  it('conserva las palabras en orden, con su peso', () => {
    const { palabras, ...resto } = normalizarSugerencia(NUBE);

    expect(resto).toEqual({
      idSugerencia: 's-1',
      evento: 'SESION_COMPLETADA',
      maxSeleccion: 3,
    });
    expect(palabras.map(({ palabra }) => palabra)).toEqual(NUBE.palabras);
    expect(palabras[0].peso).toBe(5);
  });

  it('sin peso usa un tamaño intermedio y estable', () => {
    const peso = () => normalizarSugerencia(NUBE).palabras[1].peso;

    expect([2, 3, 4]).toContain(peso());
    expect(peso()).toBe(peso());
  });

  it('funciona sin `palabras_detalle`', () =>
    expect(
      normalizarSugerencia({ ...NUBE, palabras_detalle: undefined }).palabras,
    ).toHaveLength(2));

  it.each([
    ['204', ''],
    ['sin id', { ...NUBE, id_sugerencia: null }],
    ['evento desconocido', { ...NUBE, evento_activacion: 'OTRO' }],
    ['sin palabras', { ...NUBE, palabras: [] }],
    ['palabras inválidas', { ...NUBE, palabras: ['calma', 3] }],
  ])('%s: no hay nube', (_, data) =>
    expect(normalizarSugerencia(data)).toBeNull());
});

describe('alternarPalabra', () => {
  it('agrega y quita', () => {
    expect(alternarPalabra(['a'], 'b', 3)).toEqual(['a', 'b']);
    expect(alternarPalabra(['a', 'b'], 'a', 3)).toEqual(['b']);
  });

  it('no admite una cuarta, pero sí quitar', () => {
    expect(alternarPalabra(['a', 'b', 'c'], 'd', 3)).toEqual(['a', 'b', 'c']);
    expect(alternarPalabra(['a', 'b', 'c'], 'c', 3)).toEqual(['a', 'b']);
  });
});

describe('textoPrecargado', () => {
  it('une las palabras y deja listo para seguir', () =>
    expect(textoPrecargado(['calma', 'un día a la vez'])).toBe(
      'calma, un día a la vez ',
    ));

  it.each([
    { palabras: undefined },
    { palabras: [] },
    { palabras: 'calma' },
    { palabras: ['a', 'b', 'c', 'd'] },
    { palabras: [1] },
  ])('$palabras: sin precarga', ({ palabras }) =>
    expect(textoPrecargado(palabras)).toBe(''));
});

describe('rutas', () => {
  it.each([
    ['/app/estudiante', true],
    ['/app/estudiante/', true],
    ['/app/estudiante/cronograma/contenido-vigente', true],
    ['/app/estudiante/diario', true],
    ['/app/estudiante/diario/nueva', false],
    ['/app/estudiante/chat', false],
    ['/app/estudiante/chat/sesion/1', false],
    ['/app/estudiante/sos', false],
  ])('%s muestra la nube: %s', (ruta, esperado) =>
    expect(rutaMuestraNube(ruta)).toBe(esperado));

  it.each([
    ['/app/estudiante/chat/sesion/1', true],
    ['/app/estudiante/chat/sin-conexion/1', true],
    ['/app/estudiante/chat', false],
    ['/app/estudiante', false],
  ])('%s es conversación: %s', (ruta, esperado) =>
    expect(esConversacion(ruta)).toBe(esperado));
});
