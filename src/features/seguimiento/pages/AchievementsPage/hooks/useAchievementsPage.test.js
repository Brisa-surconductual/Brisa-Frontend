import { beforeEach, describe, expect, it, vi } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import { consultarLogros } from '../../../api/logros/consultarLogros.js';
import {
  mixedAchievements,
  noneAchieved,
} from '../../../test-utils/achievementsFixtures.js';
import { ACHIEVEMENTS_LOAD_STATUS as L } from '../../../types/achievements.js';

import { useAchievementsPage } from './useAchievementsPage.js';

/*
 * React mínimo para entorno node (mismo patrón que useStreakQuery.test.js).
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

vi.mock('../../../api/logros/consultarLogros.js', () => ({
  consultarLogros: vi.fn(),
}));

let result;

// El hook se recibe como argumento: aquí se invoca a mano, no como componente.
function render(hook = useAchievementsPage) {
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

describe('useAchievementsPage (RF-72)', () => {
  it('empieza cargando y consulta solo con la señal de cancelación', async () => {
    expect(result.isLoading).toBe(true);
    expect(result.view).toBeNull();
    consultarLogros.mockResolvedValue(mixedAchievements());

    await runLoad();

    expect(Object.keys(consultarLogros.mock.calls[0][0])).toEqual(['signal']);
    expect(result.load.status).toBe(L.READY);
    expect(result.view.summaryText).toBe('3 de 6 logros alcanzados');
  });

  it('una respuesta inválida no deja logros parciales', async () => {
    consultarLogros.mockResolvedValue({ ...mixedAchievements(), total_alcanzados: 5 });

    await runLoad();

    expect(result.load.status).toBe(L.INVALID_RESPONSE);
    expect(result.view).toBeNull();
  });

  it.each([
    [401, L.UNAUTHENTICATED],
    [403, L.DENIED],
    [500, L.SERVER_ERROR],
  ])('un %s se clasifica sin datos', async (status, expected) => {
    consultarLogros.mockRejectedValue(
      toApiError({ response: { status, data: { status, codigo: 'X', mensaje: 'm' } } }),
    );

    await runLoad();

    expect(result.load.status).toBe(expected);
    expect(result.view).toBeNull();
  });

  it('un error tras datos válidos no deja los datos anteriores', async () => {
    consultarLogros.mockResolvedValueOnce(mixedAchievements());
    await runLoad();
    expect(result.view).not.toBeNull();

    result.reload();
    render();
    consultarLogros.mockRejectedValueOnce(toApiError(new Error('Network Error')));
    await runLoad();

    expect(result.load.status).toBe(L.CONNECTION_ERROR);
    expect(result.view).toBeNull();
  });

  it('la recarga cancela la consulta anterior y su respuesta tardía no sobrescribe la reciente', async () => {
    const stale = deferred();
    consultarLogros.mockReturnValueOnce(stale.promise);

    const cleanup = react.effects[0].effect();
    const { signal } = consultarLogros.mock.calls[0][0];
    result.reload();
    render();
    cleanup();

    expect(signal.aborted).toBe(true);
    expect(react.effects[0].deps).toEqual([1]);

    consultarLogros.mockResolvedValue(mixedAchievements());
    await runLoad();
    expect(result.view.achievedCount).toBe(3);

    stale.resolve(noneAchieved());
    await flush();
    render();
    expect(result.view.achievedCount).toBe(3);
  });

  it('desmontar cancela la consulta y la cancelación no se muestra como error', async () => {
    const pending = deferred();
    consultarLogros.mockReturnValueOnce(pending.promise);

    const cleanup = react.effects[0].effect();
    const { signal } = consultarLogros.mock.calls[0][0];
    cleanup();
    pending.reject(Object.assign(new Error('canceled'), { code: 'ERR_CANCELED' }));
    await flush();
    render();

    expect(signal.aborted).toBe(true);
    expect(result.load.status).toBe(L.LOADING);
  });

  it('el reintento manual tras un error vuelve a consultar una sola vez', async () => {
    consultarLogros.mockRejectedValueOnce(toApiError(new Error('Network Error')));
    await runLoad();
    expect(result.load.status).toBe(L.CONNECTION_ERROR);

    result.reload();
    render();
    expect(result.isLoading).toBe(true);
    consultarLogros.mockResolvedValue(mixedAchievements());
    await runLoad();

    expect(consultarLogros).toHaveBeenCalledTimes(2);
    expect(result.load.status).toBe(L.READY);
  });
});
