import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';

import { evaluarSugerencia } from './evaluarSugerencia.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({
  apiClient: { post: vi.fn() },
}));

const palabras = [
  'uno',
  'dos',
  'tres',
  'cuatro',
  'cinco',
  'seis',
  'siete',
  'ocho',
];

beforeEach(() => vi.resetAllMocks());

describe('evaluarSugerencia', () => {
  it('envía solo el origen y traduce el 200', async () => {
    apiClient.post.mockResolvedValue({
      status: 200,
      data: {
        id_sugerencia: 's1',
        evento_activacion: 'SESION_COMPLETADA',
        categoria: 'REFLEXION_APRENDIZAJES',
        palabras,
        max_seleccion: 3,
      },
    });

    await expect(evaluarSugerencia('CHAT')).resolves.toEqual({
      idSugerencia: 's1',
      evento: 'SESION_COMPLETADA',
      palabras,
      maxSeleccion: 3,
    });
    expect(apiClient.post).toHaveBeenCalledWith(
      '/diario/sugerencias/evaluar',
      { origen: 'CHAT' },
      { timeout: 15000 },
    );
  });

  it('204 sin cuerpo: nada que mostrar', async () => {
    apiClient.post.mockResolvedValue({ status: 204, data: '' });

    await expect(evaluarSugerencia('LOGIN')).resolves.toBeNull();
  });

  it.each([401, 403, 500])(
    '%i sin codigo llega como ApiError',
    async (status) => {
      apiClient.post.mockRejectedValue({
        response: { status, data: { statusCode: status, message: 'x' } },
      });

      await expect(evaluarSugerencia('LOGIN')).rejects.toMatchObject({
        status,
        codigo: 'DESCONOCIDO',
      });
    },
  );
});
