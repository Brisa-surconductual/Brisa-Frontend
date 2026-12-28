import { beforeEach, describe, expect, it, vi } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import {
  initialTreeDetailState,
  treeDetailReducer,
} from '../utils/treeDetailState.js';
import { useGroupTreeDetailPage } from './useGroupTreeDetailPage.js';

const mocks = vi.hoisted(() => ({
  state: null,
  dispatch: vi.fn(),
  crearNodo: vi.fn(),
  actualizarNodo: vi.fn(),
}));

// Sin DOM: el hook se invoca como función con un estado controlado.
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal()),
  useReducer: () => [mocks.state, mocks.dispatch],
  useEffect: () => {},
}));
vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
  useParams: () => ({ flowId: 'f-1' }),
}));
vi.mock('../../../hooks/useAutoDismiss.js', () => ({
  useAutoDismiss: () => {},
}));
vi.mock('../../../hooks/useBorradorDeUnidad.js', () => ({
  useBorradorDeUnidad: () => ({ borrador: null, recargar: () => {} }),
}));
vi.mock('../../../api/arbol/crearNodo.js', () => ({
  crearNodo: (...args) => mocks.crearNodo(...args),
}));
vi.mock('../../../api/arbol/actualizarNodo.js', () => ({
  actualizarNodo: (...args) => mocks.actualizarNodo(...args),
}));

const NODOS = [
  { id: 'a', orden: 1, esNodoInicial: true, esNodoFinal: false },
  { id: 'b', orden: 2, esNodoInicial: false, esNodoFinal: false },
  { id: 'c', orden: 3, esNodoInicial: false, esNodoFinal: false },
  { id: 'd', orden: 4, esNodoInicial: false, esNodoFinal: false },
];
const ARBOL = { flujo: { estado: 'BORRADOR' }, nodos: NODOS, transiciones: [] };

// Estado real del reducer: editor de creación abierto sobre el árbol.
function abrirCrear(cambios = {}) {
  let state = treeDetailReducer(
    { ...initialTreeDetailState, status: 'ready', arbol: ARBOL },
    { type: 'EDITOR_OPEN_CREATE' },
  );
  for (const [field, value] of Object.entries({
    idTipoNodo: 't-1',
    texto: 'Hola',
    ...cambios,
  })) {
    state = treeDetailReducer(state, { type: 'EDITOR_CHANGE', field, value });
  }
  return state;
}

// El hook llega como argumento, como en las demás pruebas de hooks del repo.
const hook = (ejecutar = useGroupTreeDetailPage) => ejecutar();
const acciones = () => mocks.dispatch.mock.calls.map(([accion]) => accion);

beforeEach(() => {
  mocks.dispatch.mockReset();
  mocks.crearNodo.mockReset();
  mocks.actualizarNodo.mockReset();
});

describe('useGroupTreeDetailPage · orden del nodo (RF-25)', () => {
  it('crear sin tocar Orden envía el sugerido como entero', async () => {
    mocks.state = abrirCrear();
    mocks.crearNodo.mockResolvedValue({ id_nodo: 'n' });

    await hook().submitEditor();

    expect(mocks.crearNodo).toHaveBeenCalledWith(
      'f-1',
      expect.objectContaining({ orden: 5 }),
    );
  });

  it.each([
    ['repetido', '3', 'El orden 3 ya está asignado a otro nodo de este flujo.'],
    [
      'con salto',
      '8',
      'El siguiente orden disponible es 5; no se pueden repetir ni saltar números.',
    ],
  ])(
    'orden %s → error local y ninguna petición',
    async (_caso, orden, mensaje) => {
      mocks.state = abrirCrear({ orden });

      await hook().submitEditor();

      expect(mocks.crearNodo).not.toHaveBeenCalled();
      expect(acciones()).toEqual([
        {
          type: 'EDITOR_INVALID',
          errors: expect.objectContaining({ orden: mensaje }),
        },
      ]);
    },
  );

  it('editar sin cambiar orden ni inicial no se marca como duplicado de sí mismo', async () => {
    mocks.state = treeDetailReducer(
      treeDetailReducer(
        { ...initialTreeDetailState, status: 'ready', arbol: ARBOL },
        {
          type: 'EDITOR_OPEN_EDIT',
          nodo: {
            ...NODOS[2],
            idTipoNodo: 't-1',
            texto: 'Hola',
            contenido: { texto: 'Hola' },
          },
        },
      ),
      { type: 'EDITOR_CHANGE', field: 'texto', value: 'Hola de nuevo' },
    );
    mocks.actualizarNodo.mockResolvedValue({});

    await hook().submitEditor();

    expect(mocks.actualizarNodo).toHaveBeenCalledWith('c', {
      contenido: { texto: 'Hola de nuevo' },
    });
  });

  it('error real del backend (salto) → junto a Orden, con su sugerencia', async () => {
    mocks.state = abrirCrear();
    // Error crudo de axios normalizado igual que en crearNodo.js.
    mocks.crearNodo.mockRejectedValue(
      toApiError({
        response: {
          status: 400,
          data: {
            codigo: 'ORDEN_NODO_CON_SALTO',
            message:
              'El siguiente orden disponible es 6; no se pueden omitir números (se recibió 5).',
            detalles: { orden_esperado: 6, orden_recibido: 5 },
          },
        },
      }),
    );

    await hook().submitEditor();

    expect(acciones().at(-1)).toEqual({
      type: 'EDITOR_ORDEN_ERROR',
      message:
        'El siguiente orden disponible es 6; no se pueden omitir números (se recibió 5).',
      ordenEsperado: 6,
    });
  });

  it('duplicado del backend sin detalles válidos → sin sugerencia falsa', async () => {
    mocks.state = abrirCrear();
    mocks.crearNodo.mockRejectedValue(
      toApiError({
        response: {
          status: 409,
          data: {
            codigo: 'ORDEN_NODO_DUPLICADO',
            message: 'El orden 5 ya está asignado a otro nodo de este flujo.',
            detalles: { orden_esperado: 'cinco' },
          },
        },
      }),
    );

    await hook().submitEditor();

    expect(acciones().at(-1)).toMatchObject({
      type: 'EDITOR_ORDEN_ERROR',
      ordenEsperado: null,
    });
  });

  it('otros errores siguen en el aviso general del formulario', async () => {
    mocks.state = abrirCrear();
    mocks.crearNodo.mockRejectedValue(
      toApiError({
        response: {
          status: 409,
          data: { codigo: 'FLUJO_NO_EDITABLE', message: 'No editable.' },
        },
      }),
    );

    await hook().submitEditor();

    expect(acciones().at(-1)).toEqual({
      type: 'EDITOR_SAVE_ERROR',
      message: 'No editable.',
    });
  });

  it('expone la indicación y el bloqueo del campo Orden', () => {
    mocks.state = abrirCrear();
    expect(hook().ordenNodo).toEqual({
      hint: 'Siguiente orden disponible: 5. No se pueden repetir ni saltar números.',
      fijo: false,
      sugerencia: null,
    });

    mocks.state = abrirCrear({ esNodoInicial: true });
    expect(hook().ordenNodo).toMatchObject({
      hint: 'El nodo inicial siempre tiene orden 1.',
      fijo: true,
    });
  });

  it('"Usar N" solo actualiza el campo: no envía la petición', () => {
    mocks.state = abrirCrear();
    hook().usarOrdenSugerido(6);

    expect(acciones()).toEqual([{ type: 'EDITOR_ORDEN_USAR', orden: 6 }]);
    expect(mocks.crearNodo).not.toHaveBeenCalled();
  });

  it('cancelar sin modificaciones cierra sin pedir descartar', () => {
    mocks.state = treeDetailReducer(
      { ...initialTreeDetailState, status: 'ready', arbol: ARBOL },
      { type: 'EDITOR_OPEN_CREATE' },
    );
    hook().closeEditor();

    expect(acciones()).toEqual([{ type: 'EDITOR_CLOSE' }]);
  });
});
