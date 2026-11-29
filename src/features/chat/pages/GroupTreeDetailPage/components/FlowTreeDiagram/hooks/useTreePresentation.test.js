import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useTreePresentation } from './useTreePresentation.js';

// ADR-0002: useReducer se simula con el reducer real; sin jsdom.
const react = vi.hoisted(() => ({ estado: undefined, effects: [] }));

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal()),
  useReducer(reducer, inicial) {
    if (react.estado === undefined) react.estado = inicial;
    return [
      react.estado,
      (accion) => {
        react.estado = reducer(react.estado, accion);
      },
    ];
  },
  useMemo: (fn) => fn(),
  useEffect(effect) {
    react.effects.push(effect);
  },
}));

const nodo = (id, orden, extra = {}) => ({
  id,
  etiqueta: `${id}.`,
  orden,
  esNodoInicial: false,
  esNodoFinal: false,
  entrada: { tipo: 'OPCION_UNICA', opciones: [] },
  ...extra,
});
const NODOS = [
  nodo('a', 1, { esNodoInicial: true }),
  nodo('b', 2),
  nodo('c', 3),
];
const TRANSICIONES = [
  { id: 'ab', origenId: 'a', destinoId: 'b', ordenEvaluacion: 1, regla: null },
  { id: 'ac', origenId: 'a', destinoId: 'c', ordenEvaluacion: 2, regla: null },
  { id: 'bc', origenId: 'b', destinoId: 'c', ordenEvaluacion: 1, regla: null },
];

const render = (props = {}, hook = useTreePresentation) => {
  react.effects = [];
  return hook({ nodos: NODOS, transiciones: TRANSICIONES, ...props });
};

beforeEach(() => {
  react.estado = undefined;
});

describe('useTreePresentation', () => {
  it('sin selección no hay hoja ni salidas', () => {
    const p = render();
    expect(p.nodo).toBeNull();
    expect(p.opciones).toEqual([]);
  });

  it('con varias salidas no hay "Siguiente" automático', () => {
    render().seleccionar('a');
    const p = render();

    expect(p.nodo.id).toBe('a');
    expect(p.opciones.map((o) => o.destinoId)).toEqual(['b', 'c']);
    expect(p.siguiente).toBeNull();
  });

  it('elegir una rama, avanzar por la única salida y volver por la ruta seguida', () => {
    render().seleccionar('a');
    render().avanzar('b');
    let p = render();
    expect(p.siguiente.destinoId).toBe('c');

    p.avanzar(p.siguiente.destinoId);
    p = render();
    expect(p.historial).toEqual(['a', 'b', 'c']);

    p.retroceder();
    expect(render().nodo.id).toBe('b');
  });

  it('no avanza a un destino que no es salida de la hoja actual', () => {
    render().seleccionar('b');
    render().avanzar('a');
    expect(render().historial).toEqual(['b']);
  });

  it('cerrar termina el recorrido', () => {
    render().seleccionar('a');
    render().cerrar();
    expect(render().nodo).toBeNull();
  });

  it('tras recargar el árbol sin la hoja actual, el recorrido termina', () => {
    render().seleccionar('c');
    const p = render({ nodos: NODOS.slice(0, 2) });
    react.effects.forEach((effect) => effect());

    expect(p.nodo).toBeNull();
    expect(render({ nodos: NODOS.slice(0, 2) }).historial).toEqual([]);
  });
});
