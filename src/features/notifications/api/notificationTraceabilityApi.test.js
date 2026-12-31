import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';

import { getNotificationTraceability } from './getNotificationTraceability.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({
  apiClient: { get: vi.fn() },
}));

beforeEach(() => vi.resetAllMocks());

const range = { from: '2026-12-01', to: '2026-12-14' };

describe('API de trazabilidad', () => {
  it('consulta los totales del periodo', async () => {
    apiClient.get.mockResolvedValue({ data: { total: 0 } });
    const { signal } = new AbortController();

    await expect(
      getNotificationTraceability({ ...range, signal }),
    ).resolves.toEqual({ total: 0 });
    const [url, config] = apiClient.get.mock.calls[0];

    expect(url).toMatch(/\/admin\/notificaciones\/trazabilidad$/);
    expect(config).toEqual({
      params: { fecha_inicio: '2026-12-01', fecha_fin: '2026-12-14' },
      signal,
    });
  });

  it('lanza el rechazo del servidor con su código', async () => {
    apiClient.get.mockRejectedValue({
      response: {
        status: 400,
        data: { codigo: 'PARAMETRO_INVALIDO', mensaje: 'No válido.' },
      },
    });

    await expect(getNotificationTraceability(range)).rejects.toMatchObject({
      status: 400,
      codigo: 'PARAMETRO_INVALIDO',
      mensaje: 'No válido.',
    });
  });
});
