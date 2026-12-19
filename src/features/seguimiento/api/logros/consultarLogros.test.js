import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';
import { API_ERROR_CLIENTE, esApiErrorNormalizado } from '@/shared/utils/apiError.js';
import { SEGUIMIENTO } from '@/shared/utils/constans.jsx';

import { mixedAchievements } from '../../test-utils/achievementsFixtures.js';

import { consultarLogros } from './consultarLogros.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({
  apiClient: { get: vi.fn() },
}));

beforeEach(() => vi.clearAllMocks());

describe('consultarLogros (RF-72)', () => {
  it('hace el GET a /seguimiento/me/logros y devuelve el JSON tal cual', async () => {
    const data = mixedAchievements();
    const { signal } = new AbortController();
    apiClient.get.mockResolvedValue({ data });

    await expect(consultarLogros({ signal })).resolves.toBe(data);
    expect(apiClient.get).toHaveBeenCalledWith(`${SEGUIMIENTO}/me/logros`, { signal });
  });

  it('no envía parámetros ni identificadores del estudiante', async () => {
    apiClient.get.mockResolvedValue({ data: mixedAchievements() });

    await consultarLogros({ id_usuario: 'otro', idUsuario: 'otro' });

    const [url, config] = apiClient.get.mock.calls[0];
    expect(url).not.toContain('?');
    expect(config).not.toHaveProperty('params');
    expect(Object.keys(config)).toEqual(['signal']);
  });

  it.each([
    [401, 'NO_AUTENTICADO'],
    [403, 'ROL_NO_PERMITIDO'],
    [500, 'ERROR_INTERNO'],
    [503, 'SERVICIO_NO_DISPONIBLE'],
  ])('un %s sale normalizado con su código', async (status, codigo) => {
    apiClient.get.mockRejectedValue({
      response: { status, data: { status, codigo, mensaje: 'Del backend.' } },
    });

    const error = await consultarLogros().catch((e) => e);

    expect(esApiErrorNormalizado(error)).toBe(true);
    expect(error).toMatchObject({ status, codigo, mensaje: 'Del backend.' });
  });

  it('un fallo de red sale como SIN_CONEXION y no se reintenta', async () => {
    apiClient.get.mockRejectedValue(new Error('Network Error'));

    const error = await consultarLogros().catch((e) => e);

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

    const error = await consultarLogros({ signal: controller.signal }).catch((e) => e);

    expect(error).toBe(canceled);
    expect(esApiErrorNormalizado(error)).toBe(false);
  });
});
