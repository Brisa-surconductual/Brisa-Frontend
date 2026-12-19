import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';
import { API_ERROR_CLIENTE, esApiErrorNormalizado } from '@/shared/utils/apiError.js';
import { SEGUIMIENTO } from '@/shared/utils/constans.jsx';

import { streakResponse } from '../../test-utils/streakFixtures.js';

import { consultarRacha } from './consultarRacha.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({
  apiClient: { get: vi.fn() },
}));

beforeEach(() => vi.clearAllMocks());

describe('consultarRacha (RF-59)', () => {
  it('hace el GET a /seguimiento/me/racha y devuelve el JSON tal cual', async () => {
    const data = streakResponse();
    const { signal } = new AbortController();
    apiClient.get.mockResolvedValue({ data });

    await expect(consultarRacha({ signal })).resolves.toBe(data);
    expect(apiClient.get).toHaveBeenCalledWith(`${SEGUIMIENTO}/me/racha`, { signal });
  });

  it('no envía parámetros ni identificadores del estudiante', async () => {
    apiClient.get.mockResolvedValue({ data: streakResponse() });

    await consultarRacha({ id_usuario: 'otro', idUsuario: 'otro', id_unidad_temporal: 'u' });

    const [url, config] = apiClient.get.mock.calls[0];
    expect(url).not.toContain('?');
    expect(config).not.toHaveProperty('params');
  });

  it.each([
    [401, 'NO_AUTENTICADO'],
    [403, 'ROL_NO_PERMITIDO'],
  ])('un %s sale normalizado con su código', async (status, codigo) => {
    apiClient.get.mockRejectedValue({
      response: { status, data: { status, codigo, mensaje: 'Del backend.' } },
    });

    const error = await consultarRacha().catch((e) => e);

    expect(esApiErrorNormalizado(error)).toBe(true);
    expect(error).toMatchObject({ status, codigo, mensaje: 'Del backend.' });
  });

  it('un fallo de red sale como SIN_CONEXION y no se reintenta', async () => {
    apiClient.get.mockRejectedValue(new Error('Network Error'));

    const error = await consultarRacha().catch((e) => e);

    expect(error.codigo).toBe(API_ERROR_CLIENTE.SIN_CONEXION);
    expect(apiClient.get).toHaveBeenCalledTimes(1);
  });

  it('una cancelación se relanza sin normalizar', async () => {
    const controller = new AbortController();
    const canceled = Object.assign(new Error('canceled'), { code: 'ERR_CANCELED' });
    apiClient.get.mockImplementation(() => {
      controller.abort();
      return Promise.reject(canceled);
    });

    const error = await consultarRacha({ signal: controller.signal }).catch((e) => e);

    expect(error).toBe(canceled);
    expect(esApiErrorNormalizado(error)).toBe(false);
  });
});
