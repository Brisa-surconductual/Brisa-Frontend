import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';

import { obtenerEstadosEmocionales } from './obtenerEstadosEmocionales.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({
  apiClient: { get: vi.fn() },
}));

beforeEach(() => vi.resetAllMocks());

describe('obtenerEstadosEmocionales', () => {
  it('conserva el orden del backend', async () => {
    apiClient.get.mockResolvedValue({
      data: {
        version: 1,
        items: [
          { codigo_estado: 'ANSIOSO', etiqueta: 'Ansioso', orden: 1 },
          { codigo_estado: 'NO_SEGURO', etiqueta: 'No estoy seguro', orden: 6 },
        ],
      },
    });

    await expect(obtenerEstadosEmocionales()).resolves.toEqual([
      { codigo: 'ANSIOSO', etiqueta: 'Ansioso' },
      { codigo: 'NO_SEGURO', etiqueta: 'No estoy seguro' },
    ]);
    expect(apiClient.get).toHaveBeenCalledWith(
      '/diario/catalogos/estados-emocionales',
    );
  });
});
