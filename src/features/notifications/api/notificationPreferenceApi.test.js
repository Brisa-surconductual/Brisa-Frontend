import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';

import { getNotificationPreference } from './getNotificationPreference.js';
import { updateNotificationPreference } from './updateNotificationPreference.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({
  apiClient: { get: vi.fn(), put: vi.fn() },
}));

beforeEach(() => vi.resetAllMocks());

const path = /\/notificaciones\/preferencia$/;

describe('API de la preferencia de notificaciones (RF-96)', () => {
  it('consulta la preferencia sin enviar el usuario', async () => {
    const data = { activas: true, actualizado_en: null };

    apiClient.get.mockResolvedValue({ data });

    await expect(getNotificationPreference()).resolves.toEqual(data);
    expect(apiClient.get.mock.calls[0][0]).toMatch(path);
  });

  it('envía solo { activas } y devuelve el JSON del backend', async () => {
    const data = {
      activas: false,
      actualizado_en: '2026-12-18T15:00:00.000Z',
      canceladas: 2,
    };

    apiClient.put.mockResolvedValue({ data });

    await expect(updateNotificationPreference(false)).resolves.toEqual(data);
    const [url, body] = apiClient.put.mock.calls[0];

    expect(url).toMatch(path);
    expect(body).toEqual({ activas: false });
  });

  it('lanza el error normalizado con su código', async () => {
    apiClient.put.mockRejectedValue({
      response: {
        status: 503,
        data: {
          codigo: 'PREFERENCIA_NOTIFICACIONES_NO_DISPONIBLE',
          mensaje: 'La preferencia de notificaciones no está disponible.',
        },
      },
    });

    await expect(updateNotificationPreference(false)).rejects.toMatchObject({
      status: 503,
      codigo: 'PREFERENCIA_NOTIFICACIONES_NO_DISPONIBLE',
      reintentable: true,
    });
  });

  it('sin conexión lanza SIN_CONEXION', async () => {
    apiClient.get.mockRejectedValue(new Error('Network Error'));

    await expect(getNotificationPreference()).rejects.toMatchObject({
      codigo: 'SIN_CONEXION',
    });
  });
});
