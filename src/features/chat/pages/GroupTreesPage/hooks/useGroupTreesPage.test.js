import { beforeEach, describe, expect, it, vi } from 'vitest';

import { initialGroupTreesState } from '../utils/groupTreesState.js';
import { useGroupTreesPage } from './useGroupTreesPage.js';

const mocks = vi.hoisted(() => ({
  state: null,
  params: null,
  dispatch: vi.fn(),
  setParams: vi.fn(),
  crear: vi.fn(),
  borradorDe: vi.fn(),
}));

// Sin DOM: el hook se invoca como función con un estado controlado.
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal()),
  useReducer: () => [mocks.state, mocks.dispatch],
  useEffect: () => {},
}));
vi.mock('react/compiler-runtime', () => ({
  c: (size) =>
    Array.from({ length: size }, () => Symbol.for('react.memo_cache_sentinel')),
}));
vi.mock('react-router-dom', () => ({
  useSearchParams: () => [mocks.params, mocks.setParams],
}));
vi.mock('../../../hooks/useBorradorDeUnidad.js', () => ({
  useBorradorDeUnidad: (id) => {
    mocks.borradorDe(id);
    return { borrador: null, recargar: () => {} };
  },
}));
vi.mock('../../../api/arbol/crearFlujoGrupal.js', () => ({
  crearFlujoGrupal: (...args) => mocks.crear(...args),
}));

const unidad = (id, idCronograma, orden) => ({
  id,
  idCronograma,
  nombreCronograma: idCronograma,
  orden,
  nombre: `Semana ${orden}`,
  fechaInicio: '2026-12-01',
  fechaFin: '2026-12-07',
});
const UNIDADES = [
  unidad('a1', 'a', 1),
  unidad('a2', 'a', 2),
  unidad('b1', 'b', 1),
];
const FLUJOS = [
  { id: 'f-a1', estado: 'PUBLICADO', idUnidadTemporal: 'a1' },
  { id: 'f-b1', estado: 'BORRADOR', idUnidadTemporal: 'b1' },
  { id: 'f-viejo', estado: 'PUBLICADO', idUnidadTemporal: null },
];

// El hook llega como argumento para invocarlo fuera de un componente.
function run(query = '', cambios = {}, hook = useGroupTreesPage) {
  mocks.params = new URLSearchParams(query);
  mocks.state = {
    ...initialGroupTreesState,
    status: 'ready',
    unidades: UNIDADES,
    flujos: FLUJOS,
    nombre: 'Nuevo',
    ...cambios,
  };
  return hook();
}
const idsDe = (page) => page.listado.items.map((f) => f.id);

beforeEach(() => {
  mocks.dispatch.mockReset();
  mocks.setParams.mockReset();
  mocks.crear.mockReset();
  mocks.borradorDe.mockReset();
});

describe('useGroupTreesPage · filtros', () => {
  it('sin filtros lista todo y no hay unidad para crear', () => {
    const page = run();

    expect(idsDe(page)).toEqual(['f-a1', 'f-b1', 'f-viejo']);
    expect(page.idUnidad).toBe('');
    expect(page.hayFiltros).toBe(false);
  });

  it('con varias unidades filtra; con una sola, es la del flujo nuevo', () => {
    const varias = run('numero=1');
    expect(idsDe(varias)).toEqual(['f-a1', 'f-b1']);
    expect(varias.idUnidad).toBe('');

    const una = run('numero=1&cronograma=b');
    expect(idsDe(una)).toEqual(['f-b1']);
    expect(una.idUnidad).toBe('b1');
    expect(mocks.borradorDe).toHaveBeenLastCalledWith('b1');
  });

  it('el enlace ?unidad= llega con los filtros puestos', () => {
    const page = run('unidad=b1');

    expect(page.filtros).toEqual({
      cronograma: 'b',
      numero: '1',
      nombre: 'Semana 1',
      desde: '',
      hasta: '',
    });
    page.changeFiltros({ numero: '' });
    expect(mocks.setParams).toHaveBeenCalledWith(
      { cronograma: 'b', nombre: 'Semana 1' },
      { replace: true },
    );
  });

  it('cambiar el estado conserva los demás filtros', () => {
    run('cronograma=a').changeEstado('BORRADOR');
    expect(mocks.setParams).toHaveBeenLastCalledWith(
      { cronograma: 'a', estado: 'BORRADOR' },
      { replace: true },
    );

    run('unidad=b1').changeEstado('BORRADOR');
    expect(mocks.setParams).toHaveBeenLastCalledWith(
      { unidad: 'b1', estado: 'BORRADOR' },
      { replace: true },
    );
  });

  it('desde el enlace se ven y se pueden elegir las otras unidades', () => {
    const page = run('unidad=a1');

    expect(page.opciones.numero.map((o) => o.value)).toEqual(['1', '2']);
    page.changeFiltros({ numero: '2' });
    expect(mocks.setParams).toHaveBeenCalledWith(
      { cronograma: 'a', numero: '2' },
      { replace: true },
    );
  });

  it('ignora fechas inválidas en la dirección', () => {
    const page = run('desde=abc&hasta=2026-02-31');

    expect(page.filtros).toMatchObject({ desde: '', hasta: '' });
    expect(page.hayFiltros).toBe(false);
  });

  it('con filtros espera a las unidades antes de mostrar la lista', () => {
    expect(run('numero=1', { unidades: null }).status).toBe('loading');
    expect(run('', { unidades: null }).status).toBe('ready');
  });
});

describe('useGroupTreesPage · crear', () => {
  it('con varias unidades pide acotar y no envía nada', async () => {
    await run('numero=1').createFlow();

    expect(mocks.crear).not.toHaveBeenCalled();
    expect(mocks.dispatch).toHaveBeenCalledWith({
      type: 'UNIDAD_ERROR',
      message: 'Usa los filtros hasta dejar una sola unidad temporal.',
    });
  });

  it('con una sola unidad crea en ella y quita el filtro de estado', async () => {
    mocks.crear.mockResolvedValue({
      id_flujo: 'f',
      nombre: 'Nuevo',
      version: 1,
    });
    await run('cronograma=a&numero=2&estado=PUBLICADO').createFlow();

    expect(mocks.crear).toHaveBeenCalledWith({
      nombre: 'Nuevo',
      idUnidadTemporal: 'a2',
    });
    expect(mocks.setParams.mock.calls[0][0](mocks.params).toString()).toBe(
      'cronograma=a&numero=2',
    );
  });
});
