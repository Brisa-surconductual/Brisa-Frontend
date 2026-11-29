import { describe, expect, it } from 'vitest';

import {
  crucesEntre,
  muestrearTrazado,
  tramoSuperpuesto,
} from './treeGeometry.js';
import { analizarGrafo, CLASE_RAMA } from './treeGraph.js';
import { ajustarConSeparacion, organizarGrupo } from './treeHierarchy.js';
import {
  curvaturasDeHaz,
  HAZ_MAX,
  SEPARACION_HAZ,
  trazarConCodos,
} from './treeRouting.js';

const nodo = (id, extra = {}) => ({
  id,
  etiqueta: id,
  orden: null,
  esNodoInicial: false,
  esNodoFinal: false,
  entrada: { tipo: 'OPCION_UNICA', opciones: [] },
  ...extra,
});
const t = (id, origenId, destinoId, ordenEvaluacion = 1) => ({
  id,
  origenId,
  destinoId,
  ordenEvaluacion,
  regla: null,
});

describe('treeGraph', () => {
  it('un ciclo se detecta como retorno y no sube niveles', () => {
    const g = analizarGrafo(
      [nodo('a', { esNodoInicial: true }), nodo('b'), nodo('c')],
      [t('ab', 'a', 'b'), t('bc', 'b', 'c'), t('ca', 'c', 'a')],
    );
    const [principal] = g.grupos;

    expect(g.claseDe.get('ca')).toBe(CLASE_RAMA.RETORNO);
    expect(g.claseDe.get('ab')).toBe(CLASE_RAMA.DIRECTA);
    expect([...principal.nivel.values()]).toEqual([0, 1, 2]);
  });

  it('los sueltos conectados entre sí forman un grupo; el resto, grupos propios', () => {
    const g = analizarGrafo(
      [nodo('a', { esNodoInicial: true }), nodo('x'), nodo('y'), nodo('s')],
      [t('xy', 'x', 'y'), t('ya', 'y', 'a')],
    );
    const sueltos = g.grupos
      .filter((gr) => !gr.principal)
      .map((gr) => gr.nodos.map((n) => n.id));

    // Sin `orden`, los grupos se ordenan por id de su primer nodo.
    expect(sueltos).toEqual([['s'], ['x', 'y']]);
    expect([...g.huerfanos]).toEqual(['x', 'y', 's']);
    // y→a entra al árbol principal: se dibuja como retorno, no se inventa nada.
    expect(g.claseDe.get('ya')).toBe(CLASE_RAMA.RETORNO);
  });
});

describe('treeHierarchy', () => {
  it('ajusta posiciones respetando la separación mínima', () => {
    expect(ajustarConSeparacion([0, 0], [100], [1, 1])).toEqual([-50, 50]);
    expect(ajustarConSeparacion([0, 500], [100], [1, 1])).toEqual([0, 500]);
  });

  it('reordena una fila para deshacer un cruce evitable', () => {
    // Semilla a, b / c, d con a→d y b→c: cruzadas si no se reordena.
    const grupo = {
      nodos: ['a', 'b', 'c', 'd'].map((id) => ({ id })),
      nivel: new Map([
        ['a', 0],
        ['b', 0],
        ['c', 1],
        ['d', 1],
      ]),
      preorden: new Map([
        ['a', 0],
        ['b', 1],
        ['c', 2],
        ['d', 3],
      ]),
    };
    const org = organizarGrupo(
      grupo,
      [
        { id: 'ad', origenId: 'a', destinoId: 'd' },
        { id: 'bc', origenId: 'b', destinoId: 'c' },
      ],
      {
        anchoHoja: 100,
        separacionHojas: 20,
        separacionPaso: 10,
        separacionHojaPaso: 10,
      },
    );

    expect(org.cruces).toBe(0);
    expect(org.centro.get('a')).toBe(org.centro.get('d'));
    expect(org.centro.get('b')).toBe(org.centro.get('c'));
  });

  it('una rama que salta niveles reserva un hueco en cada fila intermedia', () => {
    const grupo = {
      nodos: ['a', 'b', 'c'].map((id) => ({ id })),
      nivel: new Map([
        ['a', 0],
        ['b', 1],
        ['c', 2],
      ]),
      preorden: new Map([
        ['a', 0],
        ['b', 1],
        ['c', 2],
      ]),
    };
    const org = organizarGrupo(
      grupo,
      [
        { id: 'ab', origenId: 'a', destinoId: 'b' },
        { id: 'bc', origenId: 'b', destinoId: 'c' },
        { id: 'ac', origenId: 'a', destinoId: 'c' },
      ],
      {
        anchoHoja: 100,
        separacionHojas: 20,
        separacionPaso: 10,
        separacionHojaPaso: 10,
      },
    );
    const [paso] = org.cadenas.get('ac').slice(1, -1);

    expect(org.cadenas.get('ac')).toHaveLength(3);
    expect(
      Math.abs(org.centro.get(paso) - org.centro.get('b')),
    ).toBeGreaterThanOrEqual(60);
  });
});

describe('treeGeometry', () => {
  it('muestrea rectas, curvas y codos de un trazado', () => {
    const puntos = muestrearTrazado(
      'M 0 0 L 10 0 Q 20 0, 20 10 C 20 20, 0 20, 0 30',
    );
    expect(puntos[0]).toEqual({ x: 0, y: 0 });
    expect(puntos.at(-1)).toEqual({ x: 0, y: 30 });
  });

  it('cuenta cruces y tramos superpuestos', () => {
    const horizontal = [
      { x: 0, y: 50 },
      { x: 100, y: 50 },
    ];
    const vertical = [
      { x: 50, y: 0 },
      { x: 50, y: 100 },
    ];
    const paralela = [
      { x: 0, y: 60 },
      { x: 100, y: 60 },
    ];

    expect(crucesEntre(horizontal, vertical)).toBe(1);
    expect(crucesEntre(horizontal, paralela)).toBe(0);
    expect(
      tramoSuperpuesto(muestrearTrazado('M 0 50 L 100 50'), horizontal, 2),
    ).toBeGreaterThan(90);
  });

  it('los codos de un retorno son redondeados y continuos', () => {
    const d = trazarConCodos([
      { x: 0, y: 0 },
      { x: 0, y: 20 },
      { x: 100, y: 20 },
    ]);
    expect(d).toMatch(/^M 0 0 L 0 10 Q 0 20, 10 20 L 100 20$/);
  });
});

describe('treeRouting · haces de ramas paralelas', () => {
  it('una sola rama no se curva; varias se reparten simétricas', () => {
    expect(curvaturasDeHaz(1)).toEqual([0]);
    expect(curvaturasDeHaz(2)).toEqual([
      -SEPARACION_HAZ / 2,
      SEPARACION_HAZ / 2,
    ]);
    expect(curvaturasDeHaz(3)).toEqual([-SEPARACION_HAZ, 0, SEPARACION_HAZ]);
  });

  it('con muchas ramas la comba no supera el máximo a cada lado', () => {
    const curvas = curvaturasDeHaz(7);
    expect(Math.max(...curvas)).toBe(HAZ_MAX);
    expect(Math.min(...curvas)).toBe(-HAZ_MAX);
  });
});
