import { describe, expect, it } from 'vitest';

import {
  agruparPorDia,
  describirUnidad,
  diaDeFecha,
  diasDeUnidad,
  etiquetaDia,
  fechaDeDia,
  mapUnidades,
} from './unidadesAdmin.js';
import {
  describirCondicionesUnidad,
  destinoImplicito,
  mapArbol,
} from './flujosAdmin.js';
import {
  VALORES_NODO_VACIOS,
  payloadActualizarNodo,
  payloadCrearNodo,
  validarNodo,
  valoresDesdeNodo,
} from './nodosAdmin.js';

const [UNIDAD] = mapUnidades([
  {
    cronograma: { idCronograma: 'cr-1', nombreCronograma: 'Cronograma A' },
    unidad: {
      idUnidadTemporal: 'u-1',
      nombreUnidadTemporal: 'Semana 1',
      orden: 1,
      fechaInicio: '2026-12-08T00:00:00.000Z',
      fechaFin: '2026-12-15T00:00:00.000Z',
    },
  },
]);

describe('días de la unidad', () => {
  it('del 8 al 15 de diciembre son 8 días, con ambos extremos', () => {
    expect(diasDeUnidad(UNIDAD)).toBe(8);
    expect(fechaDeDia(UNIDAD, 1)).toBe('2026-12-08');
    expect(fechaDeDia(UNIDAD, '8')).toBe('2026-12-15');
    expect(diaDeFecha(UNIDAD, '2026-12-09')).toBe(2);
  });

  it('sin fecha o sin día no inventa valores', () => {
    expect(diaDeFecha(UNIDAD, '')).toBeNull();
    expect(fechaDeDia(UNIDAD, '')).toBe('');
    expect(etiquetaDia(UNIDAD, null)).toBe('Sin día asignado');
  });

  it('describe la unidad y cada día con su fecha', () => {
    expect(describirUnidad(UNIDAD)).toBe(
      'Cronograma A · Unidad 1 · Semana 1 (8 de diciembre al 15 de diciembre)',
    );
    expect(etiquetaDia(UNIDAD, 2)).toBe('Día 2 · 9 de diciembre');
  });

  it('agrupa por día y deja al final los nodos sin día', () => {
    const grupos = agruparPorDia(
      [
        { id: 'a', diaUnidad: null },
        { id: 'b', diaUnidad: 2 },
        { id: 'c', diaUnidad: 1 },
        { id: 'd', diaUnidad: 2 },
      ],
      UNIDAD,
    );

    expect(grupos.map((g) => [g.dia, g.nodos.map((n) => n.id)])).toEqual([
      [1, ['c']],
      [2, ['b', 'd']],
      [null, ['a']],
    ]);
  });
});

describe('día del nodo', () => {
  const valores = (diaUnidad) => ({
    ...VALORES_NODO_VACIOS,
    idTipoNodo: 't-1',
    texto: 'Hola',
    orden: '1',
    diaUnidad,
  });

  it.each(['', '0', '9', '-3'])(
    'rechaza el día %j en una unidad de 8 días',
    (dia) => {
      expect(
        validarNodo(valores(dia), { unidad: UNIDAD }).diaUnidad,
      ).toBeTruthy();
    },
  );

  it.each(['1', '8'])('acepta el día %s', (dia) => {
    expect(validarNodo(valores(dia), { unidad: UNIDAD })).toEqual({});
  });

  it('sin unidad no exige día', () => {
    expect(validarNodo(valores(''))).toEqual({});
  });

  it('se guarda el número de día, no la fecha', () => {
    expect(payloadCrearNodo(valores('2')).dia_unidad).toBe(2);
    expect(payloadCrearNodo(valores(''))).not.toHaveProperty('dia_unidad');
  });

  it('al editar solo viaja si cambió', () => {
    const nodo = {
      idTipoNodo: 't-1',
      contenido: { texto: 'Hola' },
      texto: 'Hola',
      esNodoInicial: false,
      esNodoFinal: false,
      orden: 2,
      diaUnidad: 3,
      entrada: null,
    };
    const actual = valoresDesdeNodo(nodo);

    expect(actual.diaUnidad).toBe('3');
    expect(payloadActualizarNodo(nodo, actual)).toBeNull();
    expect(payloadActualizarNodo(nodo, { ...actual, diaUnidad: '4' })).toEqual({
      dia_unidad: 4,
    });
  });
});

describe('árbol por día', () => {
  const nodo = (id, dia, orden, extra = {}) => ({
    id_nodo: id,
    contenido: { texto: id },
    dia_unidad: dia,
    orden,
    es_nodo_inicial: orden === 1,
    es_nodo_final: false,
    ...extra,
  });
  const arbol = mapArbol({
    flujo: { id_flujo: 'f', id_unidad_temporal: 'u-1' },
    nodos: [
      nodo('fin', 3, 4, { es_nodo_final: true }),
      nodo('c', 1, 3),
      nodo('b', 2, 2),
      nodo('a', 1, 1),
    ],
    transiciones: [],
  });

  it('ordena por día y luego por orden', () => {
    expect(arbol.flujo.idUnidadTemporal).toBe('u-1');
    expect(arbol.nodos.map((n) => n.id)).toEqual(['a', 'c', 'b', 'fin']);
  });

  it('el avance automático sigue el día y luego el orden', () => {
    const siguiente = (id) =>
      destinoImplicito(
        arbol.nodos.find((n) => n.id === id),
        arbol.nodos,
        [],
      )?.id;

    expect(['a', 'c', 'b'].map(siguiente)).toEqual(['c', 'b', 'fin']);
  });
});

describe('describirCondicionesUnidad (FLUJO_NO_AJUSTADO_A_UNIDAD)', () => {
  it('sin detalles no describe nada', () => {
    expect(describirCondicionesUnidad(null)).toEqual([]);
    expect(describirCondicionesUnidad({ ciclos: [] })).toEqual([]);
  });

  it('nombra los nodos y las transiciones que fallan', () => {
    const n = (orden, dia) => ({
      id_nodo: `n${orden}`,
      orden,
      texto: `Nodo ${orden}`,
      dia_unidad: dia,
    });

    expect(
      describirCondicionesUnidad({
        dias_unidad: 8,
        nodos_sin_dia: [n(1)],
        nodos_fuera_de_rango: [n(2, 9)],
        transiciones_a_dia_anterior: [
          { id_transicion: null, origen: n(3, 4), destino: n(4, 2) },
        ],
        nodos_con_contenido_no_permitido: [n(5)],
      }),
    ).toEqual([
      'Sin día asignado: nodo con orden 1 ("Nodo 1").',
      'Fuera de los 8 días de la unidad: nodo con orden 2 ("Nodo 2"), día 9.',
      'Transición hacia un día anterior: nodo con orden 3 ("Nodo 3"), día 4 → nodo con orden 4 ("Nodo 4"), día 2.',
      'Con un contenido que no es de la unidad o no tiene recursos para el chat: nodo con orden 5 ("Nodo 5").',
    ]);
  });
});
