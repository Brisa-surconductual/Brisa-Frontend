import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';

import { checkPushSubscription } from './checkPushSubscription.js';
import { registerPushSubscription } from './registerPushSubscription.js';
import { removePushSubscription } from './removePushSubscription.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({
  apiClient: { post: vi.fn() },
}));

const endpoint = 'https://fcm.googleapis.com/fcm/send/abc';

beforeEach(() => vi.resetAllMocks());

describe('API de suscripciones push', () => {
  it('registra la suscripción sin enviar id_usuario', async () => {
    apiClient.post.mockResolvedValue({ data: { suscrita: true } });
    const body = { endpoint, keys: { p256dh: 'p', auth: 'a' } };

    await expect(registerPushSubscription(body)).resolves.toEqual({
      suscrita: true,
    });
    const [url, sent] = apiClient.post.mock.calls[0];

    expect(url).toMatch(/\/notificaciones\/suscripciones$/);
    expect(sent).toBe(body);
    expect(sent).not.toHaveProperty('id_usuario');
  });

  it('verifica el endpoint del dispositivo', async () => {
    apiClient.post.mockResolvedValue({ data: { suscrita: false } });

    await expect(checkPushSubscription(endpoint)).resolves.toEqual({
      suscrita: false,
    });
    expect(apiClient.post.mock.calls[0][0]).toMatch(
      /\/notificaciones\/suscripciones\/verificar$/,
    );
    expect(apiClient.post.mock.calls[0][1]).toEqual({ endpoint });
  });

  it('da de baja el endpoint y lanza el error normalizado', async () => {
    apiClient.post.mockResolvedValueOnce({ data: undefined });
    await removePushSubscription(endpoint);
    expect(apiClient.post.mock.calls[0][0]).toMatch(
      /\/notificaciones\/suscripciones\/baja$/,
    );

    apiClient.post.mockRejectedValueOnce({
      response: { status: 403, data: { codigo: 'X', mensaje: 'Motivo.' } },
    });
    await expect(removePushSubscription(endpoint)).rejects.toMatchObject({
      status: 403,
      codigo: 'X',
      mensaje: 'Motivo.',
    });
  });

  it.each([
    ['registrar', registerPushSubscription, {}],
    ['verificar', checkPushSubscription, endpoint],
    ['dar de baja', removePushSubscription, endpoint],
  ])('%s sin respuesta lanza SIN_CONEXION', async (_, llamar, argumento) => {
    apiClient.post.mockRejectedValue(new Error('Network Error'));

    await expect(llamar(argumento)).rejects.toMatchObject({
      status: null,
      codigo: 'SIN_CONEXION',
    });
  });
});
