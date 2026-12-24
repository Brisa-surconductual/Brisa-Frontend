import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';

import { consultarHistorialBrisa } from './consultarHistorialBrisa.js';
import { consultarHistorialParticipante } from './consultarHistorialParticipante.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({ apiClient: { get: vi.fn() } }));

const page = { total: 0, offset: 0, limit: 20, registros: [] };
const params = { offset: 0, limit: 20 };

beforeEach(() => {
  apiClient.get.mockReset().mockResolvedValue({ status: 200, data: page });
});

describe('historial narrativo (RF-119)', () => {
  it('consulta el de un participante', async () => {
    await expect(consultarHistorialParticipante('P-7F3A91C2', { params })).resolves.toEqual(page);
    expect(apiClient.get).toHaveBeenCalledWith(
      '/admin/participantes/P-7F3A91C2/historial-narrativo',
      { params, signal: undefined },
    );
  });

  it('consulta los cambios de Brisa', async () => {
    await consultarHistorialBrisa({ params });
    expect(apiClient.get).toHaveBeenCalledWith('/admin/narrativa/brisa/historial', {
      params,
      signal: undefined,
    });
  });

  it('lanza el error normalizado', async () => {
    apiClient.get.mockRejectedValue({ response: { status: 503, data: { mensaje: 'caído' } } });

    await expect(consultarHistorialBrisa({ params })).rejects.toMatchObject({
      status: 503,
      mensaje: 'caído',
    });
  });

  it('rechaza una respuesta sin la forma del contrato', async () => {
    apiClient.get.mockResolvedValue({ status: 200, data: {} });

    await expect(consultarHistorialBrisa({ params })).rejects.toMatchObject({ status: 200 });
  });
});
