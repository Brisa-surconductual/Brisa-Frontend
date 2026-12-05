import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';

import { obtenerConfiguracion } from './obtenerConfiguracion.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({
  apiClient: { get: vi.fn() },
}));

const conRespuesta = (status, data) => ({ response: { status, data } });

beforeEach(() => vi.resetAllMocks());

describe('obtenerConfiguracion', () => {
  it('lee el límite de palabras', async () => {
    apiClient.get.mockResolvedValue({ data: { limite_palabras: 100 } });

    await expect(obtenerConfiguracion()).resolves.toEqual({
      limitePalabras: 100,
    });
    expect(apiClient.get).toHaveBeenCalledWith('/diario/configuracion');
  });

  it.each([undefined, null, 0, 'cien'])(
    'límite inválido (%s) → error de carga genérico, no «0 / 0»',
    async (valor) => {
      apiClient.get.mockResolvedValue({ data: { limite_palabras: valor } });

      await expect(obtenerConfiguracion()).rejects.toMatchObject({
        codigo: 'DESCONOCIDO',
        mensaje: '',
        reintentable: true,
      });
    },
  );

  it('403 de consentimiento llega con su codigo', async () => {
    apiClient.get.mockRejectedValue(
      conRespuesta(403, {
        status: 403,
        codigo: 'DIARIO_CONSENTIMIENTO_NO_VIGENTE',
        mensaje: 'Debe aceptar',
      }),
    );

    await expect(obtenerConfiguracion()).rejects.toMatchObject({
      status: 403,
      codigo: 'DIARIO_CONSENTIMIENTO_NO_VIGENTE',
      mensaje: 'Debe aceptar',
    });
  });
});
