import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  LOGOUT_PENDING_KEY,
  REMOTE_LOGOUT_RESULT,
  closeRemoteSession,
} from '@/app/providers/remoteLogout.js';
import {
  ACTIVITY_RESULT,
  confirmSessionActivity,
} from '@/app/providers/sessionActivity.js';

import {
  NETWORK_ERROR,
  PENDING,
  createStorage,
  installFakeBackend,
  reply,
} from '../test-utils/fakeBackend.js';
import { registrarActividadSesion } from './actividadSesion.jsx';
import { cerrarSesion } from './logout.jsx';
import { sesionActual } from './sesion.jsx';

/*
 * `app/` interpreta el error que lanzan estas tres funciones de
 * `users/api/`. Si cambia su forma y `app/` no lo reconoce, el cierre
 * de sesión y el aviso de inactividad fallan sin que nadie lo vea.
 */
const LOGOUT = '/usuarios/cerrar-sesion';
const ACTIVITY = '/usuarios/sesion/actividad';
const SESSION = '/usuarios/sesion/actual';

const NO_SESSION = reply(401, {
  message: 'No existe una sesión activa. Por favor, inicie sesión nuevamente.',
  error: 'Unauthorized',
  statusCode: 401,
});
const CSRF_REJECTED = reply(403, {
  message: 'La solicitud no contiene un token CSRF válido para la sesión.',
  error: 'Forbidden',
  statusCode: 403,
});
const SERVER_ERROR = reply(500, {
  statusCode: 500,
  message: 'Internal server error',
});
const RENEWED = reply(200, { idUsuario: 'id', csrfToken: 'csrf-nuevo' });

let backend;

beforeEach(() => {
  backend = installFakeBackend();
  vi.stubGlobal('localStorage', createStorage({ csrfToken: 'csrf-viejo' }));
});

afterEach(() => {
  backend.restore();
  vi.unstubAllGlobals();
});

describe('Cierre de sesión con las funciones reales de users/api', () => {
  const close = (options) =>
    closeRemoteSession({
      requestLogout: cerrarSesion,
      renewCsrfToken: sesionActual,
      storage: localStorage,
      ...options,
    });
  const isPending = () => localStorage.getItem(LOGOUT_PENDING_KEY) !== null;

  it('200: queda confirmado', async () => {
    backend.routes = { [LOGOUT]: reply(200, {}) };

    expect(await close()).toBe(REMOTE_LOGOUT_RESULT.CONFIRMED);
    expect(isPending()).toBe(false);
  });

  it('401: la sesión ya estaba cerrada y no queda pendiente', async () => {
    backend.routes = { [LOGOUT]: NO_SESSION };

    expect(await close()).toBe(REMOTE_LOGOUT_RESULT.ALREADY_CLOSED);
    expect(isPending()).toBe(false);
    expect(localStorage.getItem('csrfToken')).toBeNull();
    expect(backend.requests).toHaveLength(1);
  });

  it('403: renueva el CSRF, reintenta una vez y confirma', async () => {
    backend.routes = {
      [LOGOUT]: [CSRF_REJECTED, reply(200, {})],
      [SESSION]: RENEWED,
    };

    expect(await close()).toBe(REMOTE_LOGOUT_RESULT.CONFIRMED);
    expect(backend.count(LOGOUT)).toBe(2);
    expect(backend.count(SESSION)).toBe(1);
    expect(isPending()).toBe(false);
  });

  it('403 persistente: queda sin confirmar tras un solo reintento', async () => {
    backend.routes = { [LOGOUT]: CSRF_REJECTED, [SESSION]: RENEWED };

    expect(await close()).toBe(REMOTE_LOGOUT_RESULT.UNCONFIRMED);
    expect(backend.count(LOGOUT)).toBe(2);
    expect(isPending()).toBe(true);
    expect(localStorage.getItem('csrfToken')).toBe('csrf-nuevo');
  });

  it('403 y 401 al renovar: la sesión ya estaba cerrada', async () => {
    backend.routes = { [LOGOUT]: CSRF_REJECTED, [SESSION]: NO_SESSION };

    expect(await close()).toBe(REMOTE_LOGOUT_RESULT.ALREADY_CLOSED);
    expect(backend.count(LOGOUT)).toBe(1);
    expect(isPending()).toBe(false);
  });

  it.each([
    ['500', SERVER_ERROR],
    ['sin conexión', NETWORK_ERROR],
  ])('%s: queda sin confirmar', async (_, answer) => {
    backend.routes = { [LOGOUT]: answer };

    expect(await close()).toBe(REMOTE_LOGOUT_RESULT.UNCONFIRMED);
    expect(backend.count(LOGOUT)).toBe(1);
    expect(isPending()).toBe(true);
  });

  it('cancelado por una sesión nueva: no toca el almacenamiento', async () => {
    backend.routes = { [LOGOUT]: PENDING };
    const controller = new AbortController();
    const closing = close({ signal: controller.signal });
    await vi.waitFor(() => expect(backend.requests).toHaveLength(1));
    controller.abort();

    expect(await closing).toBe(REMOTE_LOGOUT_RESULT.CANCELLED);
    expect(backend.cancelled).toBe(1);
    expect(isPending()).toBe(false);
    expect(localStorage.getItem('csrfToken')).toBe('csrf-viejo');
  });
});

describe('Aviso de actividad con las funciones reales de users/api', () => {
  const confirm = (options) =>
    confirmSessionActivity({
      requestActivity: registrarActividadSesion,
      renewCsrfToken: sesionActual,
      ...options,
    });

  it('200: la sesión sigue activa', async () => {
    backend.routes = { [ACTIVITY]: reply(200, {}) };

    expect(await confirm()).toBe(ACTIVITY_RESULT.ACTIVE);
  });

  it('401: la sesión expiró', async () => {
    backend.routes = { [ACTIVITY]: NO_SESSION };

    expect(await confirm()).toBe(ACTIVITY_RESULT.EXPIRED);
    expect(backend.requests).toHaveLength(1);
  });

  it('403: renueva el CSRF, reintenta una vez y sigue activa', async () => {
    backend.routes = {
      [ACTIVITY]: [CSRF_REJECTED, reply(200, {})],
      [SESSION]: RENEWED,
    };

    expect(await confirm()).toBe(ACTIVITY_RESULT.ACTIVE);
    expect(backend.count(ACTIVITY)).toBe(2);
    expect(backend.count(SESSION)).toBe(1);
    expect(localStorage.getItem('csrfToken')).toBe('csrf-nuevo');
  });

  it('403 y 401 al renovar: la sesión expiró', async () => {
    backend.routes = { [ACTIVITY]: CSRF_REJECTED, [SESSION]: NO_SESSION };

    expect(await confirm()).toBe(ACTIVITY_RESULT.EXPIRED);
    expect(backend.count(ACTIVITY)).toBe(1);
  });

  it.each([
    ['500', SERVER_ERROR],
    ['sin conexión', NETWORK_ERROR],
  ])('%s: queda sin confirmar', async (_, answer) => {
    backend.routes = { [ACTIVITY]: answer };

    expect(await confirm()).toBe(ACTIVITY_RESULT.UNCONFIRMED);
    expect(backend.count(ACTIVITY)).toBe(1);
  });

  it('cancelado: no se interpreta como fallo', async () => {
    backend.routes = { [ACTIVITY]: PENDING };
    const controller = new AbortController();
    const confirming = confirm({ signal: controller.signal });
    await vi.waitFor(() => expect(backend.requests).toHaveLength(1));
    controller.abort();

    expect(await confirming).toBe(ACTIVITY_RESULT.CANCELLED);
    expect(backend.cancelled).toBe(1);
  });
});
