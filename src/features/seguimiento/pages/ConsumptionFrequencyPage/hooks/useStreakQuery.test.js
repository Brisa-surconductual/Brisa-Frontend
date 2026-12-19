import { beforeEach, describe, expect, it, vi } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import { consultarRacha } from '../../../api/racha/consultarRacha.js';
import { streakResponse } from '../../../test-utils/streakFixtures.js';
import { STREAK_LOAD_STATUS as L } from '../../../types/streak.js';

import { useStreakQuery } from './useStreakQuery.js';

/*
 * React mínimo para entorno node (mismo patrón que
 * useConsumptionFrequencyPage.test.js). La API es un doble: ninguna
 * petición real. Datos sintéticos.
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

vi.mock('../../../api/racha/consultarRacha.js', () => ({
  consultarRacha: vi.fn(),
}));

let result;

// El hook se recibe como argumento: aquí se invoca a mano, no como componente.
function render(hook = useStreakQuery) {
  react.index = 0;
  react.effects = [];
  result = hook();
  return result;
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

beforeEach(() => {
  vi.clearAllMocks();
  react.cells = [];
  render();
});

describe('useStreakQuery (RF-59)', () => {
  it('empieza cargando y consulta solo con la señal de cancelación', async () => {
    expect(result.isLoading).toBe(true);
    consultarRacha.mockResolvedValue(streakResponse());

    await runLoad();

    expect(Object.keys(consultarRacha.mock.calls[0][0])).toEqual(['signal']);
    expect(result.load.status).toBe(L.READY);
    expect(result.view.currentText).toBe('5 días');
  });

  it('una respuesta inválida no deja datos', async () => {
    consultarRacha.mockResolvedValue({ racha_activa: 'cinco' });

    await runLoad();

    expect(result.load.status).toBe(L.INVALID_RESPONSE);
    expect(result.view).toBeNull();
  });

  it.each([
    [401, L.UNAUTHENTICATED],
    [403, L.DENIED],
    [500, L.SERVER_ERROR],
  ])('un %s se clasifica sin datos', async (status, expected) => {
    consultarRacha.mockRejectedValue(
      toApiError({ response: { status, data: { status, codigo: 'X', mensaje: 'm' } } }),
    );

    await runLoad();

    expect(result.load.status).toBe(expected);
    expect(result.view).toBeNull();
  });

  it('la recarga cancela la consulta anterior e ignora su respuesta tardía', async () => {
    const stale = deferred();
    consultarRacha.mockReturnValueOnce(stale.promise);

    const cleanup = react.effects[0].effect();
    const { signal } = consultarRacha.mock.calls[0][0];
    result.reload();
    render();
    cleanup();

    expect(signal.aborted).toBe(true);
    expect(react.effects[0].deps).toEqual([1]);

    stale.resolve(streakResponse({ racha_activa: 1, maximo_historico_racha: 1 }));
    await flush();
    render();
    expect(result.load.status).toBe(L.LOADING);
    expect(result.view).toBeNull();

    consultarRacha.mockResolvedValue(streakResponse());
    await runLoad();
    expect(result.view.currentText).toBe('5 días');
  });

  it('una cancelación rechazada no se muestra como error', async () => {
    const pending = deferred();
    consultarRacha.mockReturnValueOnce(pending.promise);

    const cleanup = react.effects[0].effect();
    cleanup();
    pending.reject(Object.assign(new Error('canceled'), { code: 'ERR_CANCELED' }));
    await flush();
    render();

    expect(result.load.status).toBe(L.LOADING);
  });

  it('el reintento manual tras un error vuelve a consultar una sola vez', async () => {
    consultarRacha.mockRejectedValueOnce(toApiError(new Error('Network Error')));
    await runLoad();
    expect(result.load.status).toBe(L.CONNECTION_ERROR);

    result.reload();
    render();
    consultarRacha.mockResolvedValue(streakResponse());
    await runLoad();

    expect(consultarRacha).toHaveBeenCalledTimes(2);
    expect(result.load.status).toBe(L.READY);
  });
});
