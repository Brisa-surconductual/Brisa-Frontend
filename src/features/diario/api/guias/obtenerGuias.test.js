import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';

import { obtenerGuias } from './obtenerGuias.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({
  apiClient: { get: vi.fn() },
}));

beforeEach(() => vi.resetAllMocks());

describe('obtenerGuias', () => {
  it('consulta sin parámetros y devuelve las guías normalizadas', async () => {
    apiClient.get.mockResolvedValue({
      data: {
        maximo: 3,
        items: [{ id_guia: 'id-1', tipo: 'TEMA', texto: 'Guía de prueba 1' }],
      },
    });

    await expect(obtenerGuias()).resolves.toEqual([
      { texto: 'Guía de prueba 1' },
    ]);
    expect(apiClient.get.mock.calls).toEqual([['/diario/guias']]);
  });

  it.each([401, 403, 404, 503])('un %i se rechaza tipado', async (status) => {
    apiClient.get.mockRejectedValue({ response: { status, data: {} } });

    await expect(obtenerGuias()).rejects.toMatchObject({ status });
  });

  it('un fallo de red se rechaza', async () => {
    apiClient.get.mockRejectedValue(new Error('Network Error'));

    await expect(obtenerGuias()).rejects.toMatchObject({ reintentable: true });
  });
});
