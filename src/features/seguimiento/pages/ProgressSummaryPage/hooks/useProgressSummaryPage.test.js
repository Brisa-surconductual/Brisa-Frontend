import { beforeEach, describe, expect, it, vi } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import { consultarResumen } from '../../../api/resumen/consultarResumen.js';
import {
  emptySummary,
  fullSummary,
} from '../../../test-utils/progressSummaryFixtures.js';
import { SUMMARY_LOAD_STATUS as L } from '../../../types/progressSummary.js';

import { useProgressSummaryPage } from './useProgressSummaryPage.js';

/*
 * React mínimo para entorno node (mismo patrón que useAchievementsPage.test.js).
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

vi.mock('../../../api/resumen/consultarResumen.js', () => ({
  consultarResumen: vi.fn(),
}));

let result;

// El hook se recibe como argumento: aquí se invoca a mano, no como componente.
function render(hook = useProgressSummaryPage) {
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
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const http = (status) =>
  toApiError({ response: { status, data: { status, codigo: 'X', mensaje: 'm' } } });

beforeEach(() => {
  vi.clearAllMocks();
  mount();
});

describe('useProgressSummaryPage (RF-73, RF-81)', () => {
  it('empieza cargando y consulta solo con la señal de cancelación', async () => {
    expect(result.isLoading).toBe(true);
    expect(result.view).toBeNull();
    consultarResumen.mockResolvedValue(fullSummary());

    await runLoad();

    expect(Object.keys(consultarResumen.mock.calls[0][0])).toEqual(['signal']);
    expect(result.load.status).toBe(L.READY);
    expect(result.view.unitText).toBe('Unidad actual: Semana 2');
  });

  it('una respuesta inválida no deja indicadores parciales', async () => {
    consultarResumen.mockResolvedValue({ ...fullSummary(), adherencia: { disponible: true } });

    await runLoad();

    expect(result.load.status).toBe(L.INVALID_RESPONSE);
    expect(result.load.error.canRetry).toBe(true);
    expect(result.view).toBeNull();
  });

  it.each([
    [401, L.UNAUTHENTICATED],
    [403, L.DENIED],
    [500, L.SERVER_ERROR],
  ])('un %s se clasifica sin datos', async (status, expected) => {
    consultarResumen.mockRejectedValue(http(status));

    await runLoad();

    expect(result.load.status).toBe(expected);
    expect(result.view).toBeNull();
  });

  it('un fallo de red se clasifica como sin conexión, sin reintento automático', async () => {
    consultarResumen.mockRejectedValue(toApiError(new Error('Network Error')));

    await runLoad();

    expect(result.load.status).toBe(L.CONNECTION_ERROR);
    expect(consultarResumen).toHaveBeenCalledTimes(1);
  });

  it('un error tras datos válidos no deja los datos anteriores', async () => {
    consultarResumen.mockResolvedValueOnce(fullSummary());
    await runLoad();
    expect(result.view).not.toBeNull();

    result.reload();
    render();
    consultarResumen.mockRejectedValueOnce(http(500));
    await runLoad();

    expect(result.load.status).toBe(L.SERVER_ERROR);
    expect(result.view).toBeNull();
  });

  it('actualizar vuelve a cargar y muestra la respuesta nueva', async () => {
    consultarResumen.mockResolvedValueOnce(fullSummary());
    await runLoad();

    result.reload();
    render();
    expect(result.isLoading).toBe(true);
    consultarResumen.mockResolvedValueOnce(emptySummary());
    await runLoad();

    expect(consultarResumen).toHaveBeenCalledTimes(2);
    expect(result.view.isEmpty).toBe(true);
  });

  it('la recarga cancela la consulta anterior y su respuesta tardía no sobrescribe la reciente', async () => {
    const stale = deferred();
    consultarResumen.mockReturnValueOnce(stale.promise);

    const cleanup = react.effects[0].effect();
    const { signal } = consultarResumen.mock.calls[0][0];
    result.reload();
    render();
    cleanup();

    expect(signal.aborted).toBe(true);
    expect(react.effects[0].deps).toEqual([1]);

    consultarResumen.mockResolvedValue(emptySummary());
    await runLoad();
    expect(result.view.isEmpty).toBe(true);

    stale.resolve(fullSummary());
    await flush();
    render();
    expect(result.view.isEmpty).toBe(true);
  });

  it('desmontar cancela la consulta y la cancelación no se muestra como error', async () => {
    const pending = deferred();
    consultarResumen.mockReturnValueOnce(pending.promise);

    const cleanup = react.effects[0].effect();
    const { signal } = consultarResumen.mock.calls[0][0];
    cleanup();
    pending.reject(Object.assign(new Error('canceled'), { code: 'ERR_CANCELED' }));
    await flush();
    render();

    expect(signal.aborted).toBe(true);
    expect(result.load.status).toBe(L.LOADING);
  });

  it('otra sesión (nuevo montaje) no ve los datos de la anterior y vuelve a consultar', async () => {
    consultarResumen.mockResolvedValueOnce(fullSummary());
    const cleanup = await runLoad();
    expect(result.view.isEmpty).toBe(false);

    // Cerrar sesión desmonta la página; el siguiente estudiante la monta de nuevo.
    cleanup();
    mount();
    expect(result.view).toBeNull();
    expect(result.isLoading).toBe(true);

    consultarResumen.mockResolvedValueOnce(emptySummary());
    await runLoad();

    expect(consultarResumen).toHaveBeenCalledTimes(2);
    expect(result.view.isEmpty).toBe(true);
  });
});
