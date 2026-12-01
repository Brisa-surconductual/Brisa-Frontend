import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';
import { esApiErrorNormalizado } from '@/shared/utils/apiError.js';

import { obtenerCronogramaAsignado } from './obtenerCronogramaAsignado.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({ apiClient: { get: vi.fn() } }));
vi.mock('@/shared/utils/constans.jsx', () => ({ CRONOGRAMA: '/api/cronograma' }));

const ID = '00000000-0000-4000-8000-000000000002';

beforeEach(() => vi.resetAllMocks());

describe('obtenerCronogramaAsignado (RF-22B)', () => {
  it('consulta el cronograma asignado del participante y devuelve el JSON', async () => {
    const data = { tiene_cronograma: false };
    const { signal } = new AbortController();
    apiClient.get.mockResolvedValue({ data });

    await expect(obtenerCronogramaAsignado(ID, { signal })).resolves.toBe(data);
    expect(apiClient.get).toHaveBeenCalledWith(
      `/api/cronograma/usuarios/${ID}/cronograma-asignado`,
      { signal },
    );
  });

  it('normaliza el rechazo del backend con su codigo y mensaje', async () => {
    apiClient.get.mockRejectedValue({
      response: {
        status: 404,
        data: {
          status: 404,
          codigo: 'PARTICIPANTE_NO_ENCONTRADO',
          mensaje: 'El participante seleccionado no existe o no es un estudiante.',
        },
      },
    });

    const error = await obtenerCronogramaAsignado(ID).catch((e) => e);

    expect(esApiErrorNormalizado(error)).toBe(true);
    expect(error).toMatchObject({
      status: 404,
      codigo: 'PARTICIPANTE_NO_ENCONTRADO',
      mensaje: 'El participante seleccionado no existe o no es un estudiante.',
    });
  });

  it('relanza sin normalizar una petición cancelada', async () => {
    const controller = new AbortController();
    const cancelada = new Error('canceled');
    controller.abort();
    apiClient.get.mockRejectedValue(cancelada);

    await expect(
      obtenerCronogramaAsignado(ID, { signal: controller.signal }),
    ).rejects.toBe(cancelada);
  });
});
