import { AxiosError } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';

import { useMessageBank } from '../pages/NotificationContentPage/hooks/useMessageBank.js';
import { useNotificationSettings } from '../pages/NotificationContentPage/hooks/useNotificationSettings.js';
import { useRestrictedTerms } from '../pages/NotificationContentPage/hooks/useRestrictedTerms.js';

import { useNotificationPreference } from './useNotificationPreference.js';

/*
 * React mínimo para entorno node, sin DOM. El resto es real: hooks, `api/`,
 * `apiClient` y `AbortController`; solo se simula el adaptador de axios.
 */
const react = vi.hoisted(() => ({ cells: [], effects: [], index: 0 }));

vi.mock('react', async (importOriginal) => {
  const cell = (initial) => {
    const i = react.index++;
    if (!(i in react.cells)) react.cells[i] = initial();
    return i;
  };

  return {
    ...(await importOriginal()),
    useState(initial) {
      const i = cell(() => initial);
      return [
        react.cells[i],
        (next) => {
          react.cells[i] =
            typeof next === 'function' ? next(react.cells[i]) : next;
        },
      ];
    },
    useRef(initial) {
      return react.cells[cell(() => ({ current: initial }))];
    },
    useEffect(effect, deps) {
      const i = cell(() => ({ deps: null }));
      react.effects.push({ slot: react.cells[i], effect, deps });
    },
  };
});

// Vuelve a pintar y ejecuta los efectos cuyas dependencias cambiaron.
function render(hook) {
  react.index = 0;
  react.effects = [];
  const result = hook();

  react.effects.forEach(({ slot, effect, deps }) => {
    if (slot.deps && deps.every((dep, i) => Object.is(dep, slot.deps[i]))) {
      return;
    }
    slot.cleanup?.();
    Object.assign(slot, { deps, cleanup: effect() });
  });

  return result;
}

const unmount = () => react.cells.forEach((cell) => cell?.cleanup?.());
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const originalAdapter = apiClient.defaults.adapter;

const ok = (data) => async (config) => ({
  data,
  status: 200,
  statusText: 'OK',
  headers: {},
  config,
});
const rejected = (status, data) => async (config) => {
  throw new AxiosError(
    'x',
    AxiosError.ERR_BAD_REQUEST,
    config,
    {},
    {
      status,
      data,
      headers: {},
      config,
    },
  );
};
const offline = async (config) => {
  throw new AxiosError('Network Error', AxiosError.ERR_NETWORK, config);
};
// El adaptador real rechaza al abortar: aquí la petición queda pendiente y
// axios la rechaza con su propia cancelación cuando se aborta la señal.
const pending = (config) =>
  new Promise((_, reject) => {
    config.signal.addEventListener('abort', () =>
      reject(new Error('abortada')),
    );
  });

const setAdapters = (...adapters) => {
  apiClient.defaults.adapter = vi.fn((config) =>
    (adapters.length > 1 ? adapters.shift() : adapters[0])(config),
  );
};

beforeEach(() => {
  react.cells = [];
  vi.stubGlobal('localStorage', { getItem: () => null });
});

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter;
  vi.unstubAllGlobals();
});

const HOOKS = [
  ['useMessageBank', useMessageBank],
  ['useNotificationPreference', useNotificationPreference],
  ['useNotificationSettings', useNotificationSettings],
  ['useRestrictedTerms', useRestrictedTerms],
];

describe.each(HOOKS)('%s al consultar', (_, hook) => {
  it('salir de la pantalla cancela la petición y no guarda un error', async () => {
    setAdapters(pending);
    render(hook);
    await flush();
    const { signal } = apiClient.defaults.adapter.mock.calls[0][0];

    unmount();
    await flush();
    const state = render(hook);

    expect(signal.aborted).toBe(true);
    expect(state).toMatchObject({ loadError: null, isLoading: true });
  });

  it('sin conexión guarda el error normalizado', async () => {
    setAdapters(offline);
    render(hook);
    await flush();

    expect(render(hook)).toMatchObject({
      isLoading: false,
      loadError: { codigo: 'SIN_CONEXION', reintentable: true },
    });
  });
});

describe('useNotificationPreference al guardar', () => {
  it('salir de la pantalla cancela el guardado sin mostrar un error', async () => {
    setAdapters(ok({ activas: true }), pending);
    render(useNotificationPreference);
    await flush();
    render(useNotificationPreference).toggle();
    await flush();

    unmount();
    await flush();

    expect(apiClient.defaults.adapter.mock.calls[1][0].signal.aborted).toBe(
      true,
    );
    expect(render(useNotificationPreference).saveError).toBeNull();
  });

  it('un rechazo revierte el interruptor y conserva el error', async () => {
    setAdapters(
      ok({ activas: true }),
      rejected(503, { codigo: 'X', mensaje: 'Motivo.' }),
    );
    render(useNotificationPreference);
    await flush();
    render(useNotificationPreference).toggle();
    await flush();

    expect(render(useNotificationPreference)).toMatchObject({
      enabled: true,
      saveError: { status: 503, codigo: 'X', mensaje: 'Motivo.' },
    });
  });
});

describe('useNotificationSettings al guardar', () => {
  const TYPE = 'INTERVALO_MINIMO';

  async function save(...adapters) {
    setAdapters(ok({ [TYPE]: { horas: 3 } }), ...adapters);
    render(useNotificationSettings);
    await flush();
    await render(useNotificationSettings).save(TYPE, { horas: 5 }, '');
    render(useNotificationSettings);
    await flush();

    return render(useNotificationSettings);
  }

  it('un 409 CONFIGURACION_MODIFICADA avisa y trae el valor actual', async () => {
    const state = await save(
      rejected(409, { codigo: 'CONFIGURACION_MODIFICADA', mensaje: 'Cambió.' }),
      ok({ [TYPE]: { horas: 7 } }),
    );

    expect(state.settings).toEqual({ [TYPE]: { horas: 7 } });
    expect(state.notice).toEqual({
      type: TYPE,
      text: 'Otra persona cambió este ajuste. Revisa el valor actual y vuelve a guardar.',
    });
    expect(state.errors[TYPE]).toBeNull();
  });

  it('otro rechazo queda en su bloque y no recarga', async () => {
    const state = await save(
      rejected(400, { codigo: 'X', mensaje: 'Motivo.' }),
    );

    expect(apiClient.defaults.adapter).toHaveBeenCalledTimes(2);
    expect(state.notice).toBeNull();
    expect(state.errors[TYPE]).toMatchObject({
      codigo: 'X',
      mensaje: 'Motivo.',
    });
  });
});

describe('términos restringidos al guardar un mensaje', () => {
  it('el formulario sigue abierto con los términos detectados', async () => {
    setAdapters(
      ok({ items: [], total: 0, offset: 0 }),
      rejected(400, {
        codigo: 'TERMINOS_RESTRINGIDOS',
        mensaje: 'Contiene términos restringidos.',
        terminos_detectados: ['uno'],
      }),
    );
    render(useMessageBank);
    await flush();
    render(useMessageBank).create();

    const saved = await render(useMessageBank).save({
      type: 'MOTIVACIONAL',
      content: 'QA',
      moments: [],
    });

    expect(saved).toBe(false);
    expect(render(useMessageBank)).toMatchObject({
      form: { message: null },
      notice: '',
      formError: {
        codigo: 'TERMINOS_RESTRINGIDOS',
        terminos_detectados: ['uno'],
      },
    });
  });
});
