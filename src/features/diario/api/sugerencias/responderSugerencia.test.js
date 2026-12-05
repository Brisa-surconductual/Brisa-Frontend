import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';

import { responderSugerencia } from './responderSugerencia.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({
  apiClient: { patch: vi.fn() },
}));

beforeEach(() => vi.resetAllMocks());

describe('responderSugerencia', () => {
  it('ignorar no envía la clave palabras_seleccionadas', async () => {
    await responderSugerencia('a/b');

    expect(apiClient.patch.mock.calls[0]).toStrictEqual([
      '/diario/sugerencias/a%2Fb',
      { estado: 'IGNORADA' },
      { timeout: 15000 },
    ]);
  });

  it('aceptar envía las palabras en el orden elegido', async () => {
    await responderSugerencia('s1', ['claridad', 'energía']);

    expect(apiClient.patch).toHaveBeenCalledWith(
      '/diario/sugerencias/s1',
      { estado: 'ACEPTADA', palabras_seleccionadas: ['claridad', 'energía'] },
      { timeout: 15000 },
    );
  });

  it.each([
    [404, 'DIARIO_SUGERENCIA_NO_ENCONTRADA'],
    [409, 'DIARIO_SUGERENCIA_INVALIDA'],
  ])('%i conserva el codigo', async (status, codigo) => {
    apiClient.patch.mockRejectedValue({
      response: { status, data: { codigo, mensaje: 'x' } },
    });

    await expect(responderSugerencia('s1')).rejects.toMatchObject({ codigo });
  });

  it('sin respuesta del servidor: SIN_CONEXION', async () => {
    apiClient.patch.mockRejectedValue(new Error('red'));

    await expect(responderSugerencia('s1')).rejects.toMatchObject({
      codigo: 'SIN_CONEXION',
    });
  });
});
