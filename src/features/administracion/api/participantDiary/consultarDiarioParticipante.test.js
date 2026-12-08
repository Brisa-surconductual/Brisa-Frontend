import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';

import { consultarDiarioParticipante } from './consultarDiarioParticipante.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

beforeEach(() => vi.resetAllMocks());

describe('consultarDiarioParticipante (RF-48, RF-52)', () => {
  it('un solo GET a la ruta administrativa con los parámetros dados, y devuelve el cuerpo', async () => {
    const data = { codigo_participante: 'P-1A2B3C4D', items: [], total: 0, offset: 0, limit: 20 };
    apiClient.get.mockResolvedValue({ status: 200, data });
    const { signal } = new AbortController();
    const params = { offset: 20, limit: 20, fecha_inicio: '2026-12-01', codigo_estado: 'ANSIOSO' };

    await expect(consultarDiarioParticipante('P-1A2B3C4D', { params, signal })).resolves.toBe(data);

    expect(apiClient.get).toHaveBeenCalledTimes(1);
    expect(apiClient.get).toHaveBeenCalledWith('/admin/participantes/P-1A2B3C4D/diario', { params, signal });
    for (const method of ['post', 'put', 'patch', 'delete']) expect(apiClient[method]).not.toHaveBeenCalled();
  });

  it('codifica el código en la ruta', async () => {
    apiClient.get.mockResolvedValue({ status: 200, data: {} });

    await consultarDiarioParticipante('P-1/../x');

    expect(apiClient.get.mock.calls[0][0]).toBe('/admin/participantes/P-1%2F..%2Fx/diario');
  });

  it.each([
    [400, 'PARAMETRO_INVALIDO'],
    [403, 'ACCESO_DENEGADO'],
    [404, 'PARTICIPANTE_NO_DISPONIBLE'],
    [500, 'ERROR_REGISTRO_AUDITORIA'],
    [503, 'DIARIO_CONSULTA_NO_DISPONIBLE'],
  ])('normaliza el %s %s con el mensaje del backend', async (status, codigo) => {
    apiClient.get.mockRejectedValue({ response: { status, data: { status, codigo, mensaje: 'Mensaje del backend.' } } });

    await expect(consultarDiarioParticipante('P-1A2B3C4D')).rejects.toMatchObject({
      status,
      codigo,
      mensaje: 'Mensaje del backend.',
    });
    expect(apiClient.get).toHaveBeenCalledTimes(1);
  });

  it('sin respuesta, error de conexión reintentable (sin reintentar aquí)', async () => {
    apiClient.get.mockRejectedValue(new Error('Network Error'));

    await expect(consultarDiarioParticipante('P-1A2B3C4D')).rejects.toMatchObject({
      codigo: 'SIN_CONEXION',
      reintentable: true,
    });
    expect(apiClient.get).toHaveBeenCalledTimes(1);
  });

  it('una petición cancelada se relanza sin normalizar', async () => {
    const controller = new AbortController();
    const cancel = Object.assign(new Error('canceled'), { name: 'CanceledError' });
    apiClient.get.mockImplementation(() => {
      controller.abort();
      return Promise.reject(cancel);
    });

    await expect(consultarDiarioParticipante('P-1A2B3C4D', { signal: controller.signal })).rejects.toBe(cancel);
  });
});
