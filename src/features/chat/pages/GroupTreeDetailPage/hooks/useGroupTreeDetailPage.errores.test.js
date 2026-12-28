import { AxiosError } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';

import { ACCION_FLUJO } from '../../../services/flujosAdmin.js';
import {
  initialTreeDetailState,
  treeDetailReducer,
} from '../utils/treeDetailState.js';
import { useGroupTreeDetailPage } from './useGroupTreeDetailPage.js';

/*
 * Lo que el editor lee del error (`codigo` y `detalles`) llega desde las
 * funciones reales de `api/`: solo se simula la respuesta HTTP.
 */
const mocks = vi.hoisted(() => ({
  state: null,
  dispatch: vi.fn(),
  recargar: vi.fn(),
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
  useBorradorDeUnidad: () => ({ borrador: null, recargar: mocks.recargar }),
}));

const NODO = {
  id: 'a',
  orden: 1,
  etiqueta: 'Inicio',
  idTipoNodo: 't-1',
  texto: 'Hola',
  contenido: { texto: 'Hola' },
  esNodoInicial: true,
};
const ARBOL = {
  flujo: { estado: 'BORRADOR' },
  nodos: [NODO, { id: 'b', orden: 2, etiqueta: 'Final' }],
  transiciones: [
    { id: 'r-1', origenId: 'a', destinoId: 'b', ordenEvaluacion: 1 },
    { id: 'r-2', origenId: 'b', destinoId: 'a', ordenEvaluacion: 2 },
  ],
};
const LISTO = { ...initialTreeDetailState, status: 'ready', arbol: ARBOL };

const adaptadorOriginal = apiClient.defaults.adapter;
const responder = (status, data) => {
  apiClient.defaults.adapter = async (config) => {
    throw new AxiosError('falla', AxiosError.ERR_BAD_REQUEST, config, null, {
      status,
      data,
      headers: {},
      config,
    });
  };
};

// El hook llega como argumento, como en las demás pruebas de hooks del repo.
const hook = (ejecutar = useGroupTreeDetailPage) => ejecutar();
const ultimaAccion = () => mocks.dispatch.mock.calls.at(-1)[0];

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('localStorage', { getItem: () => null });
});
afterEach(() => {
  apiClient.defaults.adapter = adaptadorOriginal;
  vi.unstubAllGlobals();
});

describe('useGroupTreeDetailPage · errores del backend', () => {
  it('TRANSICIONES_AFECTADAS abre el diálogo con las que indica el backend', async () => {
    mocks.state = treeDetailReducer(
      treeDetailReducer(LISTO, { type: 'EDITOR_OPEN_EDIT', nodo: NODO }),
      { type: 'EDITOR_CHANGE', field: 'texto', value: 'Hola de nuevo' },
    );
    responder(409, {
      statusCode: 409,
      error: 'Conflict',
      codigo: 'TRANSICIONES_AFECTADAS',
      message: 'Deben eliminarse.',
      detalles: {
        transiciones: [
          { id_regla: 'r-1', id_nodo_destino: 'b', orden_evaluacion: 1 },
        ],
      },
    });

    await hook().submitEditor();

    expect(ultimaAccion()).toEqual({
      type: 'AFECTADAS_SOLICITAR',
      transiciones: [
        { id: 'r-1', origen: 'Inicio', destino: 'Final', orden: 1 },
      ],
    });
  });

  it.each([
    ['GRAFO_INVALIDO', { sin_nodo_final: true }, /Falta el nodo final/],
    [
      'COBERTURA_INCOMPLETA',
      { nodos_sin_cobertura: [{ id_nodo: 'a', valores_faltantes: ['true'] }] },
      /En Inicio falta una transición para: Sí/,
    ],
    [
      'FLUJO_NO_AJUSTADO_A_UNIDAD',
      { dias_unidad: 7, nodos_sin_dia: [{ id_nodo: 'a', orden: 1 }] },
      /Sin día asignado: nodo con orden 1/,
    ],
    [
      'NODO_CAPTURA_PERFIL_INVALIDO',
      { dimensiones_ausentes: ['DIMENSION_QA'] },
      /Falta un nodo de captura para: DIMENSION_QA/,
    ],
  ])(
    'publicar con %s muestra sus condiciones',
    async (codigo, detalles, texto) => {
      mocks.state = { ...LISTO, confirmEstado: ACCION_FLUJO.PUBLICAR };
      responder(422, { statusCode: 422, codigo, message: 'Motivo.', detalles });

      await hook().confirmarCambioEstado();

      expect(ultimaAccion()).toEqual({
        type: 'ESTADO_ACCION_ERROR',
        message: 'Motivo.',
        condiciones: [expect.stringMatching(texto)],
      });
    },
  );

  it('al versionar, solo BORRADOR_EXISTENTE_EN_UNIDAD vuelve a buscar el borrador', async () => {
    mocks.state = LISTO;
    responder(409, { codigo: 'ESTADO_INVALIDO', message: 'No se puede.' });
    await hook().crearNuevaVersion();
    expect(mocks.recargar).not.toHaveBeenCalled();

    responder(409, {
      codigo: 'BORRADOR_EXISTENTE_EN_UNIDAD',
      message: 'Ya hay un borrador.',
      detalles: { id_flujo: 'f-2' },
    });
    await hook().crearNuevaVersion();

    expect(ultimaAccion()).toEqual({
      type: 'ESTADO_ACCION_ERROR',
      message: 'Ya hay un borrador.',
    });
    expect(mocks.recargar).toHaveBeenCalledTimes(1);
  });
});
