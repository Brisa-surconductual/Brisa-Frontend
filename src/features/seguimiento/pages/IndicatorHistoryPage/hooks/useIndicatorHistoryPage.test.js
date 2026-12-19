import { beforeEach, describe, expect, it, vi } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import { consultarHistorico } from '../../../api/historico/consultarHistorico.js';
import {
  emptyHistory,
  programHistory,
} from '../../../test-utils/indicatorHistoryFixtures.js';
import {
  HISTORY_INDICATOR,
  HISTORY_LOAD_STATUS as L,
  HISTORY_RANGE,
} from '../../../types/indicatorHistory.js';

import { useIndicatorHistoryPage } from './useIndicatorHistoryPage.js';

/*
 * React mínimo para entorno node (mismo patrón que useProgressSummaryPage.test.js).
 * La API es un doble: ninguna petición real. Datos sintéticos.
 */
const react = vi.hoisted(() => ({ cells: [], effects: [], index: 0 }));

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal()),
  useState(initial) {
    const i = react.index++;
    if (!(i in react.cells)) react.cells[i] = typeof initial === 'function' ? initial() : initial;
    return [
      react.cells[i],
      (update) => {
        react.cells[i] = typeof update === 'function' ? update(react.cells[i]) : update;
      },
    ];
  },
  useEffect(effect, deps) {
    react.effects.push({ effect, deps });
  },
}));

vi.mock('../../../api/historico/consultarHistorico.js', () => ({
  consultarHistorico: vi.fn(),
}));

let result;

// El hook se recibe como argumento: aquí se invoca a mano, no como componente.
function render(hook = useIndicatorHistoryPage) {
  react.index = 0;
  react.effects = [];
  result = hook();
  return result;
}

// Un montaje nuevo (otra sesión) empieza sin el estado del anterior.
function mount() {
  react.cells = [];
  return render();
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

async function runLoad() {
  const cleanup = react.effects[0].effect();
  await flush();
  render();
  return cleanup;
}

function deferred() {
  let resolve;
  const promise = new Promise((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

const lastCall = () => consultarHistorico.mock.calls.at(-1)[0];
const http = (status, codigo = 'X') =>
  toApiError({ response: { status, data: { status, codigo, mensaje: 'm' } } });

beforeEach(() => {
  vi.clearAllMocks();
  mount();
});

describe('useIndicatorHistoryPage (RF-71, RF-76)', () => {
  it('empieza en Consumo y «Todo el programa»: envía el indicador y no `ultimas`', async () => {
    expect(result).toMatchObject({ indicator: 'CONSUMO', range: HISTORY_RANGE.ALL, isLoading: true });
    consultarHistorico.mockResolvedValue(programHistory('CONSUMO'));

    await runLoad();

    expect(lastCall().indicador).toBe('CONSUMO');
    expect(lastCall().ultimas).toBeUndefined();
    expect(lastCall().signal).toBeInstanceOf(AbortSignal);
    expect(result.load.status).toBe(L.READY);
    expect(result.view.units).toHaveLength(4);
  });

  it('«Últimas 4 unidades» envía ultimas=4', async () => {
    consultarHistorico.mockResolvedValue(programHistory('CONSUMO'));
    await runLoad();

    result.selectRange(HISTORY_RANGE.LAST_UNITS);
    render();
    await runLoad();

    expect(lastCall()).toMatchObject({ indicador: 'CONSUMO', ultimas: 4 });
    expect(react.effects[0].deps).toEqual(['CONSUMO', HISTORY_RANGE.LAST_UNITS, 0]);
  });

  it.each(Object.values(HISTORY_INDICATOR))('consulta %s al elegirlo', async (indicator) => {
    consultarHistorico.mockResolvedValue(programHistory(indicator));
    await runLoad();

    result.selectIndicator(indicator);
    render();
    await runLoad();

    expect(lastCall().indicador).toBe(indicator);
    expect(result.view.indicator).toBe(indicator);
  });

  it('el indicador siempre sale del catálogo: un valor ajeno se ignora', async () => {
    consultarHistorico.mockResolvedValue(programHistory('CONSUMO'));
    await runLoad();

    result.selectIndicator('OTRO');
    result.selectRange('TODO');
    render();

    expect(result).toMatchObject({ indicator: 'CONSUMO', range: HISTORY_RANGE.ALL });
    expect(result.load.status).toBe(L.READY);
  });

  it('al cambiar de indicador la vista se vacía: no se muestran datos del anterior', async () => {
    consultarHistorico.mockResolvedValue(programHistory('CONSUMO'));
    await runLoad();
    expect(result.view).not.toBeNull();

    result.selectIndicator('ADHERENCIA');
    render();

    expect(result.isLoading).toBe(true);
    expect(result.view).toBeNull();
  });

  it('cambio rápido: la respuesta tardía del indicador anterior no sobrescribe la nueva', async () => {
    const stale = deferred();
    consultarHistorico.mockReturnValueOnce(stale.promise);
    const cleanup = react.effects[0].effect();
    const { signal } = lastCall();

    result.selectIndicator('ADHERENCIA');
    render();
    cleanup();
    expect(signal.aborted).toBe(true);

    consultarHistorico.mockResolvedValueOnce(programHistory('ADHERENCIA'));
    await runLoad();
    expect(result.view.indicator).toBe('ADHERENCIA');

    stale.resolve(programHistory('CONSUMO'));
    await flush();
    render();
    expect(result.view.indicator).toBe('ADHERENCIA');
  });

  it('cambio rápido de rango: la respuesta tardía de «Todo el programa» se ignora', async () => {
    const stale = deferred();
    consultarHistorico.mockReturnValueOnce(stale.promise);
    const cleanup = react.effects[0].effect();

    result.selectRange(HISTORY_RANGE.LAST_UNITS);
    render();
    cleanup();

    consultarHistorico.mockResolvedValueOnce(emptyHistory('CONSUMO'));
    await runLoad();

    stale.resolve(programHistory('CONSUMO'));
    await flush();
    render();
    expect(result.view.isEmpty).toBe(true);
  });

  it('una respuesta de otro indicador se rechaza como inválida', async () => {
    consultarHistorico.mockResolvedValue(programHistory('ADHERENCIA'));

    await runLoad();

    expect(result.load.status).toBe(L.INVALID_RESPONSE);
    expect(result.view).toBeNull();
  });

  it('el histórico vacío no es un error', async () => {
    consultarHistorico.mockResolvedValue(emptyHistory('CONSUMO'));

    await runLoad();

    expect(result.load.status).toBe(L.READY);
    expect(result.view.isEmpty).toBe(true);
  });

  it.each([
    [400, L.BAD_REQUEST],
    [401, L.UNAUTHENTICATED],
    [403, L.DENIED],
    [500, L.SERVER_ERROR],
  ])('un %s se clasifica sin datos', async (status, expected) => {
    consultarHistorico.mockRejectedValue(http(status));

    await runLoad();

    expect(result.load.status).toBe(expected);
    expect(result.view).toBeNull();
  });

  it('sin conexión: error de conexión, sin reintento automático', async () => {
    consultarHistorico.mockRejectedValue(toApiError(new Error('Network Error')));

    await runLoad();

    expect(result.load.status).toBe(L.CONNECTION_ERROR);
    expect(consultarHistorico).toHaveBeenCalledTimes(1);
  });

  it('actualizar repite la consulta con los mismos filtros', async () => {
    consultarHistorico.mockResolvedValue(programHistory('CONSUMO'));
    await runLoad();

    result.reload();
    render();
    expect(result.isLoading).toBe(true);
    await runLoad();

    expect(consultarHistorico).toHaveBeenCalledTimes(2);
    expect(lastCall().indicador).toBe('CONSUMO');
  });

  it('un error tras datos válidos no deja los datos anteriores', async () => {
    consultarHistorico.mockResolvedValueOnce(programHistory('CONSUMO'));
    await runLoad();

    result.reload();
    render();
    consultarHistorico.mockRejectedValueOnce(http(500));
    await runLoad();

    expect(result.view).toBeNull();
  });

  it('desmontar cancela la consulta y la cancelación no se muestra como error', async () => {
    const pending = deferred();
    consultarHistorico.mockReturnValueOnce(pending.promise);

    const cleanup = react.effects[0].effect();
    const { signal } = lastCall();
    cleanup();
    pending.resolve(programHistory('CONSUMO'));
    await flush();
    render();

    expect(signal.aborted).toBe(true);
    expect(result.load.status).toBe(L.LOADING);
    expect(result.view).toBeNull();
  });

  it('otra sesión (nuevo montaje) empieza en Consumo, sin datos, y vuelve a consultar', async () => {
    consultarHistorico.mockResolvedValue(programHistory('ADHERENCIA'));
    await runLoad();
    result.selectIndicator('ADHERENCIA');
    render();
    const cleanup = await runLoad();
    cleanup();

    // Cerrar sesión desmonta la página; el siguiente estudiante la monta de nuevo.
    mount();

    expect(result).toMatchObject({ indicator: 'CONSUMO', view: null, isLoading: true });
    consultarHistorico.mockResolvedValue(emptyHistory('CONSUMO'));
    await runLoad();
    expect(result.view.isEmpty).toBe(true);
  });
});
