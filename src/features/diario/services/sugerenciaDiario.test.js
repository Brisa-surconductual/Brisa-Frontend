import { describe, expect, it } from 'vitest';

import {
  EVENTO_CHAT_COMPLETADO,
  INTERVALO_EVALUACION_MS,
} from '../types/diario.js';

import { contarPalabras } from './conteoPalabras.js';
import {
  alternarPalabra,
  debeEvaluar,
  leerPrecarga,
  normalizarSugerencia,
  rutaPermiteNube,
  textoPrecarga,
} from './sugerenciaDiario.js';

const cuerpo = {
  id_sugerencia: 's1',
  evento_activacion: 'INACTIVIDAD_3_DIAS',
  palabras: ['energía', 'claro'],
  max_seleccion: 9,
};

describe('normalizarSugerencia', () => {
  it('conserva orden, acota el máximo a 3 y descarta la categoría', () => {
    expect(normalizarSugerencia({ ...cuerpo, categoria: 'X' })).toStrictEqual({
      idSugerencia: 's1',
      evento: 'INACTIVIDAD_3_DIAS',
      palabras: ['energía', 'claro'],
      maxSeleccion: 3,
    });
  });

  it.each([
    ['sin cuerpo', ''],
    ['sin id', { ...cuerpo, id_sugerencia: null }],
    ['evento desconocido', { ...cuerpo, evento_activacion: 'OTRO' }],
    ['evento heredado de Object', { ...cuerpo, evento_activacion: 'toString' }],
    ['palabras que no son texto', { ...cuerpo, palabras: [1] }],
  ])('%s → null', (_caso, data) => {
    expect(normalizarSugerencia(data)).toBeNull();
  });
});

describe('selección y precarga', () => {
  it('la cuarta palabra no entra; quitar sí', () => {
    const tres = ['a', 'b', 'c'];

    expect(alternarPalabra(tres, 'd', 3)).toBe(tres);
    expect(alternarPalabra(tres, 'b', 3)).toEqual(['a', 'c']);
  });

  it('une con espacios, deja espacio final y cuenta con tildes (RF-45)', () => {
    expect(textoPrecarga(['energía', 'claro'])).toBe('energía claro ');
    expect(contarPalabras(textoPrecarga(['energía', 'claro']))).toBe(2);
  });

  it('valida el estado de ruta', () => {
    expect(
      leerPrecarga({ palabrasSugeridas: ['a', 'b'], idSugerencia: 's1' }),
    ).toEqual({ texto: 'a b ', idSugerencia: 's1' });
    expect(leerPrecarga({ palabrasSugeridas: ['a', 'b', 'c', 'd'] })).toEqual({
      texto: '',
      idSugerencia: null,
    });
    expect(leerPrecarga(null)).toEqual({ texto: '', idSugerencia: null });
  });
});

describe('momentos de evaluación', () => {
  it.each([
    ['LOGIN', 1, true],
    ['CHAT', 1, true],
    ['REAPERTURA', INTERVALO_EVALUACION_MS - 1, false],
    ['CRONOGRAMA', INTERVALO_EVALUACION_MS - 1, false],
    ['REAPERTURA', INTERVALO_EVALUACION_MS, true],
    ['CRONOGRAMA', INTERVALO_EVALUACION_MS, true],
  ])('%s a los %i ms → %s', (origen, ms, esperado) => {
    expect(debeEvaluar(origen, ms, 0)).toBe(esperado);
  });

  it('sin evaluación previa siempre evalúa', () => {
    expect(debeEvaluar('CRONOGRAMA', 0, null)).toBe(true);
  });

  it.each([
    ['/app/estudiante', true],
    ['/app/estudiante/', true],
    ['/app/estudiante/cronograma/contenido-vigente', true],
    ['/app/estudiante/diario', true],
    ['/app/estudiante/diario/nueva', false],
    ['/app/estudiante/sos', false],
    ['/app/estudiante/chat', false],
    ['/app/estudiante/chat/sesion/1', false],
  ])('%s permite la nube: %s', (ruta, esperado) => {
    expect(rutaPermiteNube(ruta)).toBe(esperado);
  });

  it('el nombre del evento del chat queda fijo', () => {
    expect(EVENTO_CHAT_COMPLETADO).toBe('brisa:chat-sesion-completada-salida');
  });
});
