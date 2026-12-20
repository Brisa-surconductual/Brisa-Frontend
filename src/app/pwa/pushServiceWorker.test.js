import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PUSH_MESSAGE } from '@/features/notifications/types/pushMessages.js';

import { STUDENT_NAV_ITEMS } from '../layouts/StudentLayout/studentNavigation.js';

const SOURCE = readFileSync(
  fileURLToPath(new URL('../../../public/push-sw.js', import.meta.url)),
  'utf8',
);

// Carga push-sw.js con un `self` simulado y devuelve sus manejadores.
function loadServiceWorker({ clients = [] } = {}) {
  const handlers = {};
  const openWindow = vi.fn().mockResolvedValue(undefined);
  const self = {
    addEventListener: (type, fn) => {
      handlers[type] = fn;
    },
    registration: {
      showNotification: vi.fn().mockResolvedValue(undefined),
      pushManager: { subscribe: vi.fn() },
    },
    clients: {
      matchAll: vi.fn().mockResolvedValue(clients),
      openWindow,
    },
  };

  vm.runInNewContext(SOURCE, { self, encodeURIComponent });

  return { self, handlers, openWindow };
}

// Ejecuta un manejador y espera la promesa que entregó a waitUntil.
async function dispatch(handler, event) {
  let pending = Promise.resolve();

  handler({ ...event, waitUntil: (promise) => (pending = promise) });
  await pending;
}

const pushEvent = (data) => ({
  data: {
    json: () =>
      data instanceof Error
        ? (() => {
            throw data;
          })()
        : data,
  },
});

function fakeClient() {
  return {
    focus: vi.fn().mockResolvedValue(undefined),
    postMessage: vi.fn(),
  };
}

const clickEvent = (data) => ({
  notification: { data, close: vi.fn() },
});

describe('push-sw.js: push', () => {
  let sw;

  beforeEach(() => {
    sw = loadServiceWorker();
  });

  it('muestra título, cuerpo y datos del destino', async () => {
    await dispatch(
      sw.handlers.push,
      pushEvent({
        id_notificacion: 'n-1',
        titulo: 'Hola',
        cuerpo: 'Un paso a la vez.',
        destino: 'CHAT',
      }),
    );

    expect(sw.self.registration.showNotification).toHaveBeenCalledWith(
      'Brisa',
      expect.objectContaining({
        body: 'Un paso a la vez.',
        tag: 'n-1',
        data: { id_notificacion: 'n-1', destino: 'CHAT' },
      }),
    );
  });

  it.each([
    ['JSON roto', pushEvent(new Error('json'))],
    ['sin datos', { data: null }],
    ['datos vacíos', pushEvent({})],
    ['valores que no son texto', pushEvent({ titulo: 5, cuerpo: [] })],
  ])(
    'con %s igual muestra una notificación (userVisibleOnly)',
    async (_, event) => {
      await dispatch(sw.handlers.push, event);

      expect(sw.self.registration.showNotification).toHaveBeenCalledWith(
        'Brisa',
        expect.objectContaining({ body: expect.any(String) }),
      );
    },
  );
});

describe('push-sw.js: identidad de Brisa (RF-170)', () => {
  it.each(['CHAT', 'DIARIO', 'GAMIFICACION'])(
    'un aviso de %s usa el mismo nombre, ícono y badge',
    async (destino) => {
      const sw = loadServiceWorker();

      await dispatch(
        sw.handlers.push,
        pushEvent({ titulo: 'Otro', cuerpo: 'Hola', destino }),
      );

      expect(sw.self.registration.showNotification).toHaveBeenCalledWith(
        'Brisa',
        expect.objectContaining({
          icon: '/pwa-192x192-v2.png',
          badge: '/badge-96.png',
        }),
      );
    },
  );

  it.each(['pwa-192x192-v2.png', 'badge-96.png'])(
    'la imagen %s está publicada',
    (file) => {
      const url = new URL(`../../../public/${file}`, import.meta.url);

      expect(existsSync(fileURLToPath(url))).toBe(true);
    },
  );
});

describe('push-sw.js: notificationclick', () => {
  it.each([
    ['CHAT', '/app/estudiante/chat?notificacion=n-1'],
    ['DIARIO', '/app/estudiante/diario/nueva?notificacion=n-1'],
    ['GAMIFICACION', '/app/estudiante?notificacion=n-1'],
    // RF-172: el aviso al equipo abre la lista de cohortes (RF-125).
    ['PARTICIPANTES', '/app/administrativo/cohortes?notificacion=n-1'],
    ['DESCONOCIDO', '/app/estudiante?notificacion=n-1'],
  ])('sin ventana abierta abre la ruta de %s', async (destino, url) => {
    const { handlers, openWindow } = loadServiceWorker();
    const event = clickEvent({ id_notificacion: 'n-1', destino });

    await dispatch(handlers.notificationclick, event);

    expect(event.notification.close).toHaveBeenCalled();
    expect(openWindow).toHaveBeenCalledWith(url);
  });

  it('con una ventana abierta la enfoca y le envía la ruta', async () => {
    const client = fakeClient();
    const { handlers, openWindow } = loadServiceWorker({ clients: [client] });

    await dispatch(
      handlers.notificationclick,
      clickEvent({ id_notificacion: 'n 2', destino: 'DIARIO' }),
    );

    expect(client.focus).toHaveBeenCalled();
    expect(client.postMessage).toHaveBeenCalledWith({
      type: PUSH_MESSAGE.NOTIFICATION_OPEN,
      url: '/app/estudiante/diario/nueva?notificacion=n%202',
    });
    expect(openWindow).not.toHaveBeenCalled();
  });

  it('una notificación sin datos abre el inicio del estudiante', async () => {
    const { handlers, openWindow } = loadServiceWorker();

    await dispatch(handlers.notificationclick, clickEvent(undefined));

    expect(openWindow).toHaveBeenCalledWith('/app/estudiante');
  });

  it('los destinos coinciden con las rutas reales del estudiante', () => {
    const paths = STUDENT_NAV_ITEMS.map(({ to }) => to);

    expect(SOURCE).toContain("CHAT: '/app/estudiante/chat'");
    expect(paths).toContain('/app/estudiante/chat');
    expect(paths).toContain('/app/estudiante');
    expect(SOURCE).toContain("DIARIO: '/app/estudiante/diario/nueva'");
  });
});

describe('push-sw.js: notificationclose y pushsubscriptionchange', () => {
  it('avisa a las ventanas abiertas del descarte', async () => {
    const client = fakeClient();
    const { handlers } = loadServiceWorker({ clients: [client] });

    await dispatch(
      handlers.notificationclose,
      clickEvent({ id_notificacion: 'n-1' }),
    );

    expect(client.postMessage).toHaveBeenCalledWith({
      type: PUSH_MESSAGE.NOTIFICATION_DISMISSED,
      id_notificacion: 'n-1',
    });
  });

  it('al rotar la suscripción vuelve a suscribir con las mismas opciones y avisa', async () => {
    const client = fakeClient();
    const { self, handlers } = loadServiceWorker({ clients: [client] });
    const options = {
      userVisibleOnly: true,
      applicationServerKey: new Uint8Array(2),
    };

    self.registration.pushManager.subscribe.mockResolvedValue({
      endpoint: 'https://push/nuevo',
    });
    await dispatch(handlers.pushsubscriptionchange, {
      oldSubscription: { endpoint: 'https://push/viejo', options },
      newSubscription: null,
    });

    expect(self.registration.pushManager.subscribe).toHaveBeenCalledWith(
      options,
    );
    expect(client.postMessage).toHaveBeenCalledWith({
      type: PUSH_MESSAGE.PUSH_SUBSCRIPTION_CHANGED,
      endpointAnterior: 'https://push/viejo',
      endpointNuevo: 'https://push/nuevo',
    });
  });

  it('si no puede suscribir igual avisa a la app', async () => {
    const client = fakeClient();
    const { self, handlers } = loadServiceWorker({ clients: [client] });

    self.registration.pushManager.subscribe.mockRejectedValue(new Error('x'));
    await dispatch(handlers.pushsubscriptionchange, {
      oldSubscription: { endpoint: 'https://push/viejo', options: {} },
    });

    expect(client.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ endpointNuevo: null }),
    );
  });
});
