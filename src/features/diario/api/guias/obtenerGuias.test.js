import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';

import { obtenerGuias } from './obtenerGuias.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({
  apiClient: { get: vi.fn() },
}));

beforeEach(() => vi.resetAllMocks());

const guia = (n) => ({
  id_guia: `id-${n}`,
  tipo: 'PREGUNTA',
  texto: `Guía de prueba ${n}`,
});

describe('obtenerGuias', () => {
  it('consulta sin parámetros y devuelve las guías normalizadas', async () => {
    apiClient.get.mockResolvedValue({
      data: {
        id_unidad_temporal: 'u-4',
        nombre_unidad: 'Semana 4',
        maximo: 3,
        items: [guia(1)],
      },
    });

    await expect(obtenerGuias()).resolves.toEqual([
      { texto: 'Guía de prueba 1' },
    ]);
    expect(apiClient.get.mock.calls).toEqual([['/diario/guias']]);
  });

  it('una respuesta inesperada con más de tres no pasa de tres', async () => {
    apiClient.get.mockResolvedValue({
      data: { maximo: 5, items: [1, 2, 3, 4, 5].map(guia) },
    });

    await expect(obtenerGuias()).resolves.toHaveLength(3);
  });

  it('sin unidad activa: 200 con `items: []` → lista vacía', async () => {
    apiClient.get.mockResolvedValue({
      data: {
        id_unidad_temporal: null,
        nombre_unidad: null,
        maximo: 3,
        items: [],
      },
    });

    await expect(obtenerGuias()).resolves.toEqual([]);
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
