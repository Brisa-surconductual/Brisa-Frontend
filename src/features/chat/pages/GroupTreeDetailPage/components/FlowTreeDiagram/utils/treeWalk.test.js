import { describe, expect, it } from 'vitest';

import {
  HISTORIAL_MAX,
  hojaActual,
  opcionesDeNodo,
  puedeRetroceder,
  RECORRIDO_INICIAL,
  recorridoReducer,
  salidaUnica,
} from './treeWalk.js';

// Nodo informativo (sin entrada) o con respuesta.
const nodo = (id, orden, extra = {}) => ({
  id,
  etiqueta: `${id}.`,
  orden,
  esNodoInicial: false,
  esNodoFinal: false,
  entrada: null,
  ...extra,
});
const pregunta = { tipo: 'OPCION_UNICA', opciones: [] };
const transicion = (id, origenId, destinoId, ordenEvaluacion, extra = {}) => ({
  id,
  origenId,
  destinoId,
  ordenEvaluacion,
  regla: null,
  esPorDefecto: false,
  ...extra,
});

const reducir = (acciones, inicial = RECORRIDO_INICIAL) =>
  acciones.reduce(recorridoReducer, inicial);
const avanzar = (estado, destinoId, nodos, transiciones) =>
  recorridoReducer(estado, {
    type: 'AVANZAR',
    destinoId,
    destinosPermitidos: opcionesDeNodo(
      nodos.find((n) => n.id === hojaActual(estado)),
      nodos,
      transiciones,
    ).map((o) => o.destinoId),
  });

describe('treeWalk · salidas reales del nodo', () => {
  const nodos = [
    nodo('a', 1, { esNodoInicial: true, entrada: pregunta }),
    nodo('b', 2),
    nodo('c', 3),
    nodo('fin', 4, { esNodoFinal: true }),
  ];
  const transiciones = [
    transicion('t2', 'a', 'c', 2),
    transicion('t1', 'a', 'b', 1),
    transicion('td', 'a', 'fin', 3, { esPorDefecto: true }),
  ];

  it('varias salidas en orden de evaluación, sin elegir ninguna', () => {
    const opciones = opcionesDeNodo(nodos[0], nodos, transiciones);

    expect(opciones.map((o) => o.destinoId)).toEqual(['b', 'c', 'fin']);
    expect(salidaUnica(opciones)).toBeNull();
  });

  it('avance implícito solo cuando la regla existente lo define', () => {
    const [salida] = opcionesDeNodo(nodos[1], nodos, transiciones);
    expect(salida).toMatchObject({ destinoId: 'c', esImplicita: true });

    // Sin nodo final en el flujo, la regla no aplica: no hay avance.
    const sinFinal = nodos.filter((n) => !n.esNodoFinal);
    expect(opcionesDeNodo(sinFinal[1], sinFinal, transiciones)).toEqual([]);
  });

  it('un nodo con respuesta y sin transiciones no avanza solo', () => {
    const conRespuesta = nodo('q', 2, { entrada: pregunta });
    expect(opcionesDeNodo(conRespuesta, [...nodos, conRespuesta], [])).toEqual(
      [],
    );
  });

  it('nodo final y nodo sin salidas: lista vacía', () => {
    expect(opcionesDeNodo(nodos[3], nodos, transiciones)).toEqual([]);
    expect(opcionesDeNodo(null, nodos, transiciones)).toEqual([]);
  });

  it('ignora transiciones hacia nodos inexistentes', () =>
    expect(
      opcionesDeNodo(nodos[0], nodos, [transicion('x', 'a', 'fantasma', 1)]),
    ).toEqual([]));
});

describe('treeWalk · recorrido con historial', () => {
  const nodos = [
    nodo('a', 1, { esNodoInicial: true, entrada: pregunta }),
    nodo('b', 2, { entrada: pregunta }),
    nodo('c', 3, { entrada: pregunta }),
    nodo('d', 4, { entrada: pregunta }),
  ];
  // a→b, a→c, b→d, c→d (d compartido) y d→a (ciclo).
  const transiciones = [
    transicion('ab', 'a', 'b', 1),
    transicion('ac', 'a', 'c', 2),
    transicion('bd', 'b', 'd', 1),
    transicion('cd', 'c', 'd', 1),
    transicion('da', 'd', 'a', 1),
  ];

  it('elegir una hoja empieza una ruta nueva', () => {
    const estado = reducir([
      { type: 'SELECCIONAR', id: 'a' },
      { type: 'SELECCIONAR', id: 'c' },
    ]);
    expect(estado.historial).toEqual(['c']);
    expect(puedeRetroceder(estado)).toBe(false);
  });

  it('solo avanza a una salida real de la hoja actual', () => {
    const inicio = reducir([{ type: 'SELECCIONAR', id: 'a' }]);
    expect(avanzar(inicio, 'd', nodos, transiciones)).toBe(inicio);
    expect(avanzar(inicio, 'c', nodos, transiciones).historial).toEqual([
      'a',
      'c',
    ]);
  });

  it('"Anterior" vuelve por la ruta seguida en un nodo compartido', () => {
    let estado = reducir([{ type: 'SELECCIONAR', id: 'a' }]);
    estado = avanzar(estado, 'c', nodos, transiciones);
    estado = avanzar(estado, 'd', nodos, transiciones);
    estado = recorridoReducer(estado, { type: 'RETROCEDER' });

    // d se alcanza desde b y desde c: vuelve a c, el camino realmente seguido.
    expect(hojaActual(estado)).toBe('c');
  });

  it('un ciclo no produce bucles: solo avanza cuando se pide y marca lo visitado', () => {
    let estado = reducir([{ type: 'SELECCIONAR', id: 'a' }]);
    for (const destino of ['b', 'd', 'a']) {
      estado = avanzar(estado, destino, nodos, transiciones);
    }
    const opciones = opcionesDeNodo(
      nodos[0],
      nodos,
      transiciones,
      estado.historial,
    );

    expect(estado.historial).toEqual(['a', 'b', 'd', 'a']);
    // b ya se visitó en esta ruta; c no (su rama no se siguió).
    expect(opciones.map((o) => [o.destinoId, o.visitado])).toEqual([
      ['b', true],
      ['c', false],
    ]);
  });

  it('el historial de un ciclo recorrido muchas veces está acotado', () => {
    let estado = reducir([{ type: 'SELECCIONAR', id: 'a' }]);
    for (let i = 0; i < HISTORIAL_MAX * 2; i += 1) {
      estado = avanzar(
        estado,
        hojaActual(estado) === 'a'
          ? 'b'
          : hojaActual(estado) === 'b'
            ? 'd'
            : 'a',
        nodos,
        transiciones,
      );
    }
    expect(estado.historial).toHaveLength(HISTORIAL_MAX);
  });

  it('retroceder al inicio no hace nada y cerrar limpia el recorrido', () => {
    const inicio = reducir([{ type: 'SELECCIONAR', id: 'a' }]);
    expect(recorridoReducer(inicio, { type: 'RETROCEDER' })).toBe(inicio);
    expect(recorridoReducer(inicio, { type: 'CERRAR' })).toBe(
      RECORRIDO_INICIAL,
    );
  });

  it('al recargar el árbol descarta nodos borrados y cierra si la hoja actual ya no existe', () => {
    const estado = { historial: ['a', 'b', 'd'] };
    expect(
      recorridoReducer(estado, { type: 'SINCRONIZAR', ids: ['a', 'd'] })
        .historial,
    ).toEqual(['a', 'd']);
    expect(
      recorridoReducer(estado, { type: 'SINCRONIZAR', ids: ['a', 'b'] }),
    ).toBe(RECORRIDO_INICIAL);
    expect(
      recorridoReducer(estado, { type: 'SINCRONIZAR', ids: ['a', 'b', 'd'] }),
    ).toBe(estado);
  });

  it('huérfano: se puede ver, pero no se llega a él desde el inicial', () => {
    const huerfano = nodo('h', 9, { entrada: pregunta });
    const todos = [...nodos, huerfano];
    const estado = reducir([{ type: 'SELECCIONAR', id: 'h' }]);

    expect(hojaActual(estado)).toBe('h');
    expect(opcionesDeNodo(huerfano, todos, transiciones)).toEqual([]);
  });
});
