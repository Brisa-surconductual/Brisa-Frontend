import { describe, expect, it } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import { ordenNodoSugerido } from './flujosAdmin.js';
import {
  errorOrdenNodo,
  payloadCrearNodo,
  pistaOrdenNodo,
  VALORES_NODO_VACIOS,
  validarNodo,
  validarOrdenNodo,
} from './nodosAdmin.js';

const nodo = (id, orden, extra = {}) => ({
  id,
  orden,
  esNodoInicial: false,
  ...extra,
});
const CUATRO = Object.freeze([
  nodo('a', 1, { esNodoInicial: true }),
  nodo('b', 2),
  nodo('c', 3),
  nodo('d', 4),
]);
const valores = (extra) => ({
  ...VALORES_NODO_VACIOS,
  idTipoNodo: 't-1',
  texto: 'Hola',
  ...extra,
});

describe('RF-25 · orden sugerido del nodo', () => {
  it('flujo vacío → 1', () => {
    expect(ordenNodoSugerido([])).toBe('1');
    expect(ordenNodoSugerido(undefined)).toBe('1');
  });

  it('cuatro nodos ordenados → 5', () =>
    expect(ordenNodoSugerido(CUATRO)).toBe('5'));

  it('ignora órdenes null y no inventa valores', () => {
    expect(
      ordenNodoSugerido([nodo('a', null), nodo('b', 2), nodo('c', null)]),
    ).toBe('3');
    expect(ordenNodoSugerido([nodo('a', null)])).toBe('1');
  });

  it('usa el máximo aunque haya huecos o desorden, sin mutar el arreglo', () => {
    const nodos = Object.freeze([nodo('a', 7), nodo('b', 2)]);
    expect(ordenNodoSugerido(nodos)).toBe('8');
    expect(nodos.map((n) => n.orden)).toEqual([7, 2]);
  });
});

describe('RF-25 · validación preventiva del orden (C-ERR-5)', () => {
  const opciones = { nodos: CUATRO };

  it('orden repetido → error local', () =>
    expect(validarNodo(valores({ orden: '3' }), opciones).orden).toBe(
      'El orden 3 ya está asignado a otro nodo de este flujo.',
    ));

  it('orden con salto → error local que indica el siguiente', () =>
    expect(validarNodo(valores({ orden: '7' }), opciones).orden).toBe(
      'El siguiente orden disponible es 5; no se pueden repetir ni saltar números.',
    ));

  it('el siguiente orden es válido', () =>
    expect(validarNodo(valores({ orden: '5' }), opciones)).toEqual({}));

  it('nodo inicial con orden distinto de 1 → error', () =>
    expect(
      validarOrdenNodo(valores({ orden: '5', esNodoInicial: true }), opciones),
    ).toBe('El nodo inicial siempre tiene orden 1.'));

  it('nodo inicial con 1 ya ocupado: se muestra el duplicado real', () =>
    expect(
      validarOrdenNodo(valores({ orden: '1', esNodoInicial: true }), opciones),
    ).toBe('El orden 1 ya está asignado a otro nodo de este flujo.'));

  it('ignora los nodos sin orden al buscar duplicados y saltos', () => {
    const nodos = [nodo('a', null), nodo('b', 1)];
    expect(validarOrdenNodo(valores({ orden: '2' }), { nodos })).toBeNull();
    expect(validarOrdenNodo(valores({ orden: '3' }), { nodos })).toMatch(
      /es 2/,
    );
  });

  it('edición sin cambios de orden ni de inicial → no detecta su propio orden', () => {
    const propio = CUATRO[2];
    expect(
      validarNodo(valores({ orden: '3' }), {
        esEdicion: true,
        nodos: CUATRO,
        nodo: propio,
      }),
    ).toEqual({});
  });

  it('edición: el salto se mide sin el propio nodo, como el backend', () => {
    const ultimo = CUATRO[3];
    expect(
      validarOrdenNodo(valores({ orden: '4' }), {
        nodos: CUATRO,
        nodo: ultimo,
      }),
    ).toBeNull();
    expect(
      validarOrdenNodo(valores({ orden: '5' }), {
        nodos: CUATRO,
        nodo: ultimo,
      }),
    ).toMatch(/es 4/);
    expect(
      validarOrdenNodo(valores({ orden: '2' }), {
        nodos: CUATRO,
        nodo: ultimo,
      }),
    ).toMatch(/ya está asignado/);
  });

  it('conserva los controles previos de formato', () => {
    expect(validarNodo(valores({ orden: '0' }), opciones).orden).toBe(
      'El orden debe ser un número entero desde 1.',
    );
    expect(validarNodo(valores({ orden: '' }), opciones).orden).toBe(
      'Indica el orden del nodo dentro del flujo.',
    );
  });

  it('sin la lista de nodos no inventa reglas (solo formato)', () =>
    expect(validarNodo(valores({ orden: '99' }))).toEqual({}));
});

describe('RF-25 · indicación del campo Orden', () => {
  it.each([
    [
      { modo: 'create', valores: valores(), ordenSugerido: '5' },
      'Siguiente orden disponible: 5. No se pueden repetir ni saltar números.',
    ],
    [
      {
        modo: 'create',
        valores: valores({ esNodoInicial: true }),
        ordenSugerido: '5',
      },
      'El nodo inicial siempre tiene orden 1.',
    ],
    [
      { modo: 'edit', valores: valores(), nodo: nodo('c', 3) },
      'Orden actual: 3.',
    ],
    [
      { modo: 'edit', valores: valores(), nodo: nodo('c', null) },
      'Orden actual: sin asignar.',
    ],
  ])('%#', (entrada, esperado) =>
    expect(pistaOrdenNodo(entrada)).toBe(esperado),
  );
});

// Error del backend normalizado como en `api/`.
const errorBackend = (data) => toApiError({ response: { status: 409, data } });

describe('RF-25 · errores de orden del backend', () => {
  it.each(['ORDEN_NODO_DUPLICADO', 'ORDEN_NODO_INICIAL_INVALIDO'])(
    '%s → mensaje original, sin sugerencia',
    (codigo) =>
      expect(
        errorOrdenNodo(
          errorBackend({ codigo, detalles: { orden: 3 } }),
          'Mensaje backend',
        ),
      ).toEqual({
        mensaje: 'Mensaje backend',
        ordenEsperado: null,
      }),
  );

  it('ORDEN_NODO_CON_SALTO con orden_esperado entero → sugerencia', () =>
    expect(
      errorOrdenNodo(
        errorBackend({
          codigo: 'ORDEN_NODO_CON_SALTO',
          detalles: { orden_esperado: 5, orden_recibido: 9 },
        }),
        'El siguiente orden disponible es 5…',
      ),
    ).toEqual({
      mensaje: 'El siguiente orden disponible es 5…',
      ordenEsperado: 5,
    }));

  it.each([
    ['sin detalles', null],
    ['sin orden_esperado', {}],
    ['texto', { orden_esperado: '5' }],
    ['decimal', { orden_esperado: 2.5 }],
    ['cero', { orden_esperado: 0 }],
  ])('salto %s → sin sugerencia falsa', (_caso, detalles) =>
    expect(
      errorOrdenNodo(
        errorBackend({ codigo: 'ORDEN_NODO_CON_SALTO', detalles }),
        'm',
      ).ordenEsperado,
    ).toBeNull(),
  );

  it('otros códigos no son errores de orden (se decide por código, no por texto)', () =>
    expect(
      errorOrdenNodo(
        errorBackend({ codigo: 'NODO_INICIAL_DUPLICADO', message: 'orden' }),
        'orden',
      ),
    ).toBeNull());
});

describe('RF-25 · creación sin tocar Orden', () => {
  it('el payload lleva el orden sugerido como entero', () => {
    const payload = payloadCrearNodo(
      valores({ orden: ordenNodoSugerido(CUATRO) }),
    );
    expect(payload.orden).toBe(5);
    expect(Number.isInteger(payload.orden)).toBe(true);
  });
});
