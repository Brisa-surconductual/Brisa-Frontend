import { AxiosError } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import { PUSH_MESSAGE } from '../types/pushMessages.js';
import { PUSH_STATUS } from '../types/pushStatus.js';

import {
  ACTIVATION_ERROR,
  DISMISS_DAYS,
  PUSH_STORAGE_KEY,
  createPushStore,
} from './pushStore.js';

const VAPID = 'aG9sYQ';
const ENDPOINT = 'https://fcm.googleapis.com/fcm/send/actual';
const OLD_ENDPOINT = 'https://fcm.googleapis.com/fcm/send/viejo';

function fakeSubscription(endpoint = ENDPOINT) {
  return {
    endpoint,
    unsubscribe: vi.fn().mockResolvedValue(true),
    toJSON: () => ({ endpoint, keys: { p256dh: 'p', auth: 'a' } }),
  };
}

function setup({
  permission = 'default',
  requested = 'granted',
  existing = null,
  stored = null,
  apiOverrides = {},
  realApi = false,
} = {}) {
  const messageListeners = new Set();
  const pushManager = {
    getSubscription: vi.fn().mockImplementation(async () => existing),
    subscribe: vi.fn().mockImplementation(async () => fakeSubscription()),
  };
  const win = {
    navigator: {
      userAgent: 'Chrome',
      serviceWorker: {
        ready: Promise.resolve({ pushManager }),
        getRegistration: async () => ({ pushManager }),
        addEventListener: (_, fn) => messageListeners.add(fn),
        removeEventListener: (_, fn) => messageListeners.delete(fn),
      },
    },
    PushManager: function PushManager() {},
    Notification: {
      permission,
      requestPermission: vi.fn().mockImplementation(async () => requested),
    },
  };
  const data = new Map(stored ? [[PUSH_STORAGE_KEY.ENDPOINT, stored]] : []);
  const storage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  };
  const api = {
    register: vi.fn().mockResolvedValue({ suscrita: true }),
    check: vi.fn().mockResolvedValue({ suscrita: true }),
    remove: vi.fn().mockResolvedValue(undefined),
    ...apiOverrides,
  };
  const clock = { now: 1_000_000 };
  const store = createPushStore({
    win,
    storage,
    api: realApi ? undefined : api,
    vapidPublicKey: VAPID,
    now: () => clock.now,
  });

  return { store, win, pushManager, api, data, clock, messageListeners };
}

beforeEach(() => vi.useRealTimers());

describe('estado inicial', () => {
  it('permiso concedido: comprueba antes de mostrar nada', () => {
    expect(setup({ permission: 'granted' }).store.getSnapshot().status).toBe(
      PUSH_STATUS.CHECKING,
    );
  });

  it('recuerda «Ahora no» durante 7 días', () => {
    const { store, data, clock } = setup();

    expect(store.getSnapshot().dismissed).toBe(false);
    store.dismiss();
    expect(store.getSnapshot().dismissed).toBe(true);
    expect(Number(data.get(PUSH_STORAGE_KEY.DISMISSED_UNTIL))).toBe(
      clock.now + DISMISS_DAYS * 24 * 60 * 60 * 1000,
    );
  });
});

describe('activate (solo desde un toque de la persona)', () => {
  it('pide el permiso, suscribe con userVisibleOnly y registra en el servidor', async () => {
    const { store, win, pushManager, api, data } = setup();

    await store.activate();

    expect(win.Notification.requestPermission).toHaveBeenCalledTimes(1);
    expect(pushManager.subscribe).toHaveBeenCalledWith(
      expect.objectContaining({ userVisibleOnly: true }),
    );
    expect(api.register).toHaveBeenCalledWith({
      endpoint: ENDPOINT,
      keys: { p256dh: 'p', auth: 'a' },
    });
    expect(data.get(PUSH_STORAGE_KEY.ENDPOINT)).toBe(ENDPOINT);
    expect(store.getSnapshot().status).toBe(PUSH_STATUS.ACTIVE);
  });

  it('si la persona bloquea el permiso queda BLOCKED y no suscribe', async () => {
    const { store, pushManager, api } = setup({ requested: 'denied' });

    await store.activate();

    expect(store.getSnapshot().status).toBe(PUSH_STATUS.BLOCKED);
    expect(pushManager.subscribe).not.toHaveBeenCalled();
    expect(api.register).not.toHaveBeenCalled();
  });

  it('si cierra el aviso sin decidir puede volver a intentar', async () => {
    const { store } = setup({ requested: 'default' });

    await store.activate();

    expect(store.getSnapshot().status).toBe(PUSH_STATUS.INACTIVE);
  });

  it('un fallo del navegador deja ERROR y permite reintentar', async () => {
    const { store, pushManager } = setup();

    pushManager.subscribe.mockRejectedValueOnce(new Error('push service'));
    await store.activate();
    expect(store.getSnapshot()).toMatchObject({
      status: PUSH_STATUS.ERROR,
      errorCode: ACTIVATION_ERROR,
    });

    await store.activate();
    expect(store.getSnapshot().status).toBe(PUSH_STATUS.ACTIVE);
  });

  it('si el servidor falla, el reintento reutiliza la suscripción del navegador', async () => {
    const { store, pushManager, api } = setup();

    api.register.mockRejectedValueOnce(toApiError(new Error('red')));
    await store.activate();
    expect(store.getSnapshot()).toMatchObject({
      status: PUSH_STATUS.ERROR,
      errorCode: 'SIN_CONEXION',
    });

    pushManager.getSubscription.mockResolvedValueOnce(fakeSubscription());
    await store.activate();
    expect(pushManager.subscribe).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot().status).toBe(PUSH_STATUS.ACTIVE);
  });

  it('no hace nada si ya está activa o activándose', async () => {
    const { store, win } = setup({
      permission: 'granted',
      existing: fakeSubscription(),
      stored: ENDPOINT,
    });

    await store.reconcile();
    await store.activate();

    expect(win.Notification.requestPermission).not.toHaveBeenCalled();
  });

  it('con el permiso ya concedido no vuelve a preguntar', async () => {
    const { store, win, api } = setup({ permission: 'granted' });

    // Simula permiso concedido pero suscripción perdida y reconciliación fallida.
    api.check.mockRejectedValueOnce(new Error('x'));
    await store.reconcile();
    await store.activate();

    expect(win.Notification.requestPermission).not.toHaveBeenCalled();
    expect(store.getSnapshot().status).toBe(PUSH_STATUS.ACTIVE);
  });
});

describe('reconcile (al abrir la app)', () => {
  it('suscripción vigente: solo verifica en el servidor', async () => {
    const { store, api } = setup({
      permission: 'granted',
      existing: fakeSubscription(),
      stored: ENDPOINT,
    });

    await store.reconcile();

    expect(api.check).toHaveBeenCalledWith(ENDPOINT);
    expect(api.register).not.toHaveBeenCalled();
    expect(store.getSnapshot().status).toBe(PUSH_STATUS.ACTIVE);
  });

  it('el servidor perdió la suscripción: la registra otra vez', async () => {
    const { store, api } = setup({
      permission: 'granted',
      existing: fakeSubscription(),
      stored: ENDPOINT,
    });

    api.check.mockResolvedValue({ suscrita: false });
    await store.reconcile();

    expect(api.register).toHaveBeenCalledTimes(1);
  });

  it('el navegador rotó el endpoint: registra indicando cuál reemplaza', async () => {
    const { store, api, data } = setup({
      permission: 'granted',
      existing: fakeSubscription(),
      stored: OLD_ENDPOINT,
    });

    await store.reconcile();

    expect(api.register).toHaveBeenCalledWith(
      expect.objectContaining({
        endpoint: ENDPOINT,
        endpoint_anterior: OLD_ENDPOINT,
      }),
    );
    expect(data.get(PUSH_STORAGE_KEY.ENDPOINT)).toBe(ENDPOINT);
  });

  it('suscripción borrada por el navegador: vuelve a suscribir sin pedir permiso', async () => {
    const { store, pushManager, win, api } = setup({
      permission: 'granted',
      existing: null,
      stored: OLD_ENDPOINT,
    });

    await store.reconcile();

    expect(win.Notification.requestPermission).not.toHaveBeenCalled();
    expect(pushManager.subscribe).toHaveBeenCalledTimes(1);
    expect(api.register).toHaveBeenCalledWith(
      expect.objectContaining({ endpoint_anterior: OLD_ENDPOINT }),
    );
  });

  it('permiso revocado: da de baja en el servidor y queda BLOCKED', async () => {
    const { store, api, data } = setup({
      permission: 'denied',
      stored: ENDPOINT,
    });

    await store.reconcile();

    expect(api.remove).toHaveBeenCalledWith(ENDPOINT);
    expect(data.has(PUSH_STORAGE_KEY.ENDPOINT)).toBe(false);
    expect(store.getSnapshot().status).toBe(PUSH_STATUS.BLOCKED);
  });

  it('sin conexión no concluye nada y la deja activa para la próxima apertura', async () => {
    const { store, api } = setup({
      permission: 'granted',
      existing: fakeSubscription(),
      stored: ENDPOINT,
    });

    api.check.mockRejectedValue(toApiError(new Error('red')));
    await store.reconcile();

    expect(store.getSnapshot().status).toBe(PUSH_STATUS.ACTIVE);
  });

  it('un error del servidor vuelve a ofrecer la activación', async () => {
    const { store, api } = setup({
      permission: 'granted',
      existing: fakeSubscription(),
      stored: ENDPOINT,
    });

    api.check.mockRejectedValue(
      toApiError({ response: { status: 500, data: {} } }),
    );
    await store.reconcile();

    expect(store.getSnapshot().status).toBe(PUSH_STATUS.INACTIVE);
  });

  it('en un navegador sin soporte no consulta nada', async () => {
    const { store, api } = setup();
    const unsupported = createPushStore({
      win: {},
      storage: null,
      api,
      vapidPublicKey: VAPID,
    });

    await unsupported.reconcile();

    expect(unsupported.getSnapshot().status).toBe(PUSH_STATUS.UNSUPPORTED);
    expect(api.check).not.toHaveBeenCalled();
    expect(store).toBeDefined();
  });
});

// Con las funciones reales de `api/` y un adaptador simulado: el store recibe
// el error tal como lo lanzan en producción.
describe('errores de las funciones reales de api/', () => {
  const originalAdapter = apiClient.defaults.adapter;

  const failWith = (status, data) => {
    apiClient.defaults.adapter = vi.fn(async (config) => {
      throw status
        ? new AxiosError(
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
          )
        : new AxiosError('Network Error', AxiosError.ERR_NETWORK, config);
    });
  };

  beforeEach(() => vi.stubGlobal('localStorage', { getItem: () => null }));
  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
    vi.unstubAllGlobals();
  });

  it.each([
    ['sin respuesta', null, undefined, PUSH_STATUS.ACTIVE],
    ['401', 401, { codigo: 'NO_AUTENTICADO' }, PUSH_STATUS.INACTIVE],
    ['500', 500, { statusCode: 500, message: 'x' }, PUSH_STATUS.INACTIVE],
  ])('reconcile, %s', async (_, status, data, expected) => {
    failWith(status, data);
    const { store } = setup({
      realApi: true,
      permission: 'granted',
      existing: fakeSubscription(),
      stored: ENDPOINT,
    });

    await store.reconcile();

    expect(apiClient.defaults.adapter).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot()).toMatchObject({
      status: expected,
      errorCode: null,
    });
  });

  it.each([
    ['sin respuesta', null, undefined, 'SIN_CONEXION'],
    ['4xx con codigo', 400, { codigo: 'CODIGO_X' }, 'CODIGO_X'],
    ['500 sin codigo', 500, { message: 'x' }, ACTIVATION_ERROR],
  ])('activate, %s', async (_, status, data, errorCode) => {
    failWith(status, data);
    const { store } = setup({ realApi: true });

    await store.activate();

    expect(apiClient.defaults.adapter).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot()).toMatchObject({
      status: PUSH_STATUS.ERROR,
      errorCode,
    });
  });

  it('un fallo del navegador al reconciliar no se toma por falta de red', async () => {
    const { store, pushManager } = setup({ permission: 'granted' });

    pushManager.subscribe.mockRejectedValueOnce(new Error('push service'));
    await store.reconcile();

    expect(store.getSnapshot().status).toBe(PUSH_STATUS.INACTIVE);
  });

  // Limitación previa: `toApiError` toma todo error sin `response` como falta
  // de red, también uno propio al armar el cuerpo del registro.
  it('un error propio al armar el cuerpo se ve como SIN_CONEXION', async () => {
    const { store, pushManager, api } = setup();

    pushManager.subscribe.mockResolvedValueOnce({
      endpoint: ENDPOINT,
      toJSON: () => ({ endpoint: ENDPOINT }),
    });
    await store.activate();

    expect(api.register).not.toHaveBeenCalled();
    expect(store.getSnapshot()).toMatchObject({
      status: PUSH_STATUS.ERROR,
      errorCode: 'SIN_CONEXION',
    });
  });
});

describe('deactivate (cierre de sesión)', () => {
  it('da de baja en el servidor y cancela la suscripción local', async () => {
    const subscription = fakeSubscription();
    const { store, api, data } = setup({
      permission: 'granted',
      existing: subscription,
      stored: ENDPOINT,
    });

    await store.deactivate();

    expect(api.remove).toHaveBeenCalledWith(ENDPOINT);
    expect(subscription.unsubscribe).toHaveBeenCalledTimes(1);
    expect(data.has(PUSH_STORAGE_KEY.ENDPOINT)).toBe(false);
    expect(store.getSnapshot().status).toBe(PUSH_STATUS.INACTIVE);
  });

  it('si el servidor falla igual cancela la suscripción local y no lanza', async () => {
    const subscription = fakeSubscription();
    const { store, api } = setup({
      permission: 'granted',
      existing: subscription,
      stored: ENDPOINT,
    });

    api.remove.mockRejectedValue(new Error('500'));

    await expect(store.deactivate()).resolves.toBeUndefined();
    expect(subscription.unsubscribe).toHaveBeenCalled();
  });

  it('no espera más del tiempo máximo a un servidor que no responde', async () => {
    vi.useFakeTimers();
    const subscription = fakeSubscription();
    const { store, api } = setup({
      permission: 'granted',
      existing: subscription,
      stored: ENDPOINT,
    });

    api.remove.mockReturnValue(new Promise(() => {}));
    const done = store.deactivate({ timeoutMs: 3000 });

    await vi.advanceTimersByTimeAsync(3000);
    await done;

    expect(subscription.unsubscribe).toHaveBeenCalled();
  });

  // En desarrollo no se registra service worker: `ready` no se resuelve nunca.
  it('sin service worker registrado termina y no bloquea el cierre', async () => {
    const { store, win } = setup({ permission: 'granted', stored: ENDPOINT });

    win.navigator.serviceWorker.ready = new Promise(() => {});
    win.navigator.serviceWorker.getRegistration = async () => undefined;

    await expect(store.deactivate()).resolves.toBeUndefined();
  }, 500);

  it('sin suscripción guardada no llama al servidor', async () => {
    const { store, api } = setup({ permission: 'granted' });

    await store.deactivate();

    expect(api.remove).not.toHaveBeenCalled();
  });
});

describe('listen', () => {
  it('reconcilia cuando el service worker avisa que cambió la suscripción', async () => {
    const { store, api, messageListeners } = setup({
      permission: 'granted',
      existing: fakeSubscription(),
      stored: OLD_ENDPOINT,
    });
    const stop = store.listen();

    messageListeners.forEach((fn) =>
      fn({ data: { type: PUSH_MESSAGE.PUSH_SUBSCRIPTION_CHANGED } }),
    );
    await vi.waitFor(() => expect(api.register).toHaveBeenCalledTimes(1));

    stop();
    expect(messageListeners.size).toBe(0);
  });
});
