import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';

import { getNotificationSettings } from './getNotificationSettings.js';
import { updateNotificationSetting } from './updateNotificationSetting.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({
  apiClient: { get: vi.fn(), put: vi.fn() },
}));

beforeEach(() => vi.resetAllMocks());

const path = /\/admin\/configuracion\/notificaciones/.source;

describe('API de horarios y límites', () => {
  it('consulta los tres ajustes', async () => {
    const data = { INTERVALO_MINIMO: { horas: 3 } };
    apiClient.get.mockResolvedValue({ data });

    await expect(getNotificationSettings()).resolves.toEqual(data);
    expect(apiClient.get.mock.calls[0][0]).toMatch(new RegExp(`${path}$`));
  });

  it('envía el valor nuevo y el que se había visto', async () => {
    apiClient.put.mockResolvedValue({
      data: { valor_vigente: { horas: 5 }, cambio_aplicado: true },
    });

    await expect(
      updateNotificationSetting({
        type: 'INTERVALO_MINIMO',
        value: { horas: 5 },
        expected: { horas: 3 },
        reason: '  ',
      }),
    ).resolves.toEqual({ value: { horas: 5 }, changed: true });
    const [url, body] = apiClient.put.mock.calls[0];

    expect(url).toMatch(new RegExp(`${path}/INTERVALO_MINIMO$`));
    expect(body).toEqual({
      valor_nuevo: { horas: 5 },
      valor_anterior_esperado: { horas: 3 },
    });
  });

  it('indica cuando el servidor no encontró cambios', async () => {
    apiClient.put.mockResolvedValue({
      data: { valor_vigente: { horas: 3 }, cambio_aplicado: false },
    });

    await expect(
      updateNotificationSetting({
        type: 'INTERVALO_MINIMO',
        value: { horas: 3 },
        expected: { horas: 3 },
      }),
    ).resolves.toMatchObject({ changed: false });
  });

  it('lanza el rechazo del servidor con su código', async () => {
    apiClient.put.mockRejectedValue({
      response: {
        status: 409,
        data: { codigo: 'CONFIGURACION_MODIFICADA', mensaje: 'Cambió.' },
      },
    });

    await expect(
      updateNotificationSetting({
        type: 'INTERVALO_MINIMO',
        value: { horas: 5 },
        expected: { horas: 3 },
        reason: 'Ajuste',
      }),
    ).rejects.toMatchObject({
      codigo: 'CONFIGURACION_MODIFICADA',
      mensaje: 'Cambió.',
    });
    expect(apiClient.put.mock.calls[0][1]).toHaveProperty(
      'justificacion_cambio',
      'Ajuste',
    );
  });
});
