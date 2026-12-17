import { describe, expect, it } from 'vitest';

import { bloqueosNodoSos } from './nodoSos.js';

const nodo = (cambios = {}, contenido = {}) => ({
  id: 'inicial',
  esNodoInicial: true,
  esNodoFinal: false,
  contenido: {
    entrada: { tipo: 'ESCALA', min: 0, max: 10, obligatorio: false },
    variable: { codigo: 'NIVEL_CRAVING' },
    ...contenido,
  },
  ...cambios,
});

const otro = { id: 'b', esNodoInicial: false, contenido: {} };

describe('bloqueosNodoSos (RF-43)', () => {
  it('bloquea la respuesta y las casillas del nodo inicial bien configurado', () => {
    const inicial = nodo();

    expect(
      bloqueosNodoSos({ esSos: true, nodos: [inicial], nodo: inicial }),
    ).toEqual({ respuesta: true, marcas: true });
  });

  it.each([
    ['otra escala', { entrada: { tipo: 'ESCALA', min: 1, max: 5 } }],
    [
      'respuesta obligatoria',
      { entrada: { tipo: 'ESCALA', min: 0, max: 10, obligatorio: true } },
    ],
    ['sin la variable', { variable: undefined }],
    ['sin respuesta', { entrada: undefined }],
  ])('deja corregir un nodo inicial con %s', (_, contenido) => {
    const inicial = nodo({}, contenido);

    expect(
      bloqueosNodoSos({ esSos: true, nodos: [inicial], nodo: inicial }),
    ).toEqual({ respuesta: false, marcas: false });
  });

  it('en otro nodo, o en uno nuevo, no deja marcar un segundo inicial', () => {
    const nodos = [nodo(), otro];

    expect(bloqueosNodoSos({ esSos: true, nodos, nodo: otro })).toEqual({
      respuesta: false,
      marcas: false,
      inicial: true,
    });
    expect(bloqueosNodoSos({ esSos: true, nodos, nodo: null })).toEqual({
      respuesta: false,
      marcas: false,
      inicial: true,
    });
  });

  it('un borrador sin nodo inicial deja marcarlo', () => {
    expect(bloqueosNodoSos({ esSos: true, nodos: [otro], nodo: otro })).toEqual(
      { respuesta: false, marcas: false },
    );
  });

  it('el árbol grupal no bloquea nada', () => {
    const inicial = nodo();

    expect(
      bloqueosNodoSos({ esSos: false, nodos: [inicial], nodo: inicial }),
    ).toEqual({ respuesta: false, marcas: false });
  });
});
