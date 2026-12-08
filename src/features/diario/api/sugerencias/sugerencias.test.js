import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';

import { evaluarSugerencia, responderSugerencia } from './sugerencias.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({
  apiClient: { post: vi.fn(), patch: vi.fn() },
}));

const LIMITE = { timeout: 10000 };

beforeEach(() => vi.resetAllMocks());

describe('sugerencias del diario (RF-49)', () => {
  it('evalúa con el origen; 204 es «ninguna»', async () => {
    apiClient.post.mockResolvedValue({ status: 204, data: '' });

    await expect(evaluarSugerencia('CHAT')).resolves.toBeNull();
    expect(apiClient.post).toHaveBeenCalledWith(
      '/diario/sugerencias/evaluar',
      { origen: 'CHAT' },
      LIMITE,
    );
  });

  it.each([
    [['calma'], { estado: 'ACEPTADA', palabras_seleccionadas: ['calma'] }],
    [undefined, { estado: 'IGNORADA' }],
  ])('responde con %j', async (palabras, cuerpo) => {
    apiClient.patch.mockResolvedValue({});

    await responderSugerencia('s-1', palabras);

    expect(apiClient.patch).toHaveBeenCalledWith(
      '/diario/sugerencias/s-1',
      cuerpo,
      LIMITE,
    );
  });

  it('normaliza los errores', async () => {
    apiClient.post.mockRejectedValue(new Error('red'));
    apiClient.patch.mockRejectedValue({ response: { status: 409, data: {} } });

    await expect(evaluarSugerencia('CHAT')).rejects.toMatchObject({
      codigo: 'SIN_CONEXION',
    });
    await expect(responderSugerencia('s-1')).rejects.toMatchObject({
      status: 409,
    });
  });
});
