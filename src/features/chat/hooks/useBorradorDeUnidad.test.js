import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useBorradorDeUnidad } from './useBorradorDeUnidad.js';

// Sin DOM: React se simula con estados fijados por índice y efectos
// capturados, como en las demás pruebas de hooks del repo.
const react = vi.hoisted(() => ({ values: [], setters: [], effects: [] }));
// La API se simula con una función simple: guarda las llamadas y responde
// lo que fije cada prueba.
const api = vi.hoisted(() => ({ respuesta: null, llamadas: [] }));

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal()),
  useState: (inicial) => {
    const i = react.setters.length;
    const setter = vi.fn();
    react.setters.push(setter);
    return [i in react.values ? react.values[i] : inicial, setter];
  },
  useEffect: (efecto) => {
    react.effects.push(efecto);
  },
}));
vi.mock('../api/arbol/listarFlujos.js', () => ({
  listarFlujos: (filtros) => {
    api.llamadas.push(filtros);
    return api.respuesta();
  },
}));

// El hook llega como argumento, como en las demás pruebas de hooks del repo.
function run(idUnidad, values = [], hook = useBorradorDeUnidad) {
  react.values = values;
  react.setters = [];
  react.effects = [];
  return hook(idUnidad);
}

const flujoApi = {
  id_flujo: 'f-borrador',
  nombre: 'Semana 1 v2',
  estado: 'BORRADOR',
  version: 2,
  id_unidad_temporal: 'u-1',
};

beforeEach(() => {
  api.respuesta = null;
  api.llamadas = [];
});

describe('useBorradorDeUnidad (un borrador por unidad)', () => {
  it('consulta el borrador grupal de la unidad y lo guarda', async () => {
    api.respuesta = () => Promise.resolve({ items: [flujoApi], meta: {} });

    expect(run('u-1').borrador).toBeUndefined();
    react.effects[0]();
    await vi.waitFor(() => expect(react.setters[0]).toHaveBeenCalled());

    expect(api.llamadas).toEqual([
      {
        modalidad: 'GRUPAL',
        estado: 'BORRADOR',
        idUnidadTemporal: 'u-1',
        page: 1,
        pageSize: 1,
      },
    ]);
    expect(react.setters[0]).toHaveBeenCalledWith({
      clave: 'u-1|0',
      borrador: expect.objectContaining({
        id: 'f-borrador',
        nombre: 'Semana 1 v2',
      }),
    });
  });

  it('devuelve el borrador consultado y null si no hay', () => {
    const borrador = { id: 'f-borrador', nombre: 'x' };

    expect(run('u-1', [{ clave: 'u-1|0', borrador }]).borrador).toBe(borrador);
    expect(run('u-1', [{ clave: 'u-1|0', borrador: null }]).borrador).toBe(
      null,
    );
    // Consulta de otra unidad: aún no hay respuesta para esta.
    expect(run('u-2', [{ clave: 'u-1|0', borrador }]).borrador).toBeUndefined();
  });

  it('sin unidad no consulta nada', () => {
    expect(run('').borrador).toBeUndefined();
    react.effects[0]();
    expect(api.llamadas).toEqual([]);
  });

  it('si la consulta falla no bloquea: el backend aplica la regla', async () => {
    api.respuesta = () => Promise.reject(new Error('red'));

    run('u-1');
    react.effects[0]();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(react.setters[0]).toHaveBeenCalledWith({
      clave: 'u-1|0',
      borrador: null,
    });
  });

  it('recargar vuelve a consultar', () => {
    run('u-1').recargar();

    const [actualizar] = react.setters[1].mock.calls[0];
    expect(actualizar(0)).toBe(1);
  });
});
