import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';
import { API_ERROR_CLIENTE, esApiErrorNormalizado } from '@/shared/utils/apiError.js';
import { SEGUIMIENTO } from '@/shared/utils/constans.jsx';

import { fullSummary } from '../../test-utils/progressSummaryFixtures.js';

import { consultarResumen } from './consultarResumen.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({
  apiClient: { get: vi.fn() },
}));

beforeEach(() => vi.clearAllMocks());

describe('consultarResumen (RF-73, RF-81)', () => {
  it('hace el GET a /seguimiento/me/resumen y devuelve el JSON tal cual', async () => {
    const data = fullSummary();
    const { signal } = new AbortController();
    apiClient.get.mockResolvedValue({ data });

    await expect(consultarResumen({ signal })).resolves.toBe(data);
    expect(apiClient.get).toHaveBeenCalledWith(`${SEGUIMIENTO}/me/resumen`, { signal });
  });

  it('no envía parámetros ni identificadores del estudiante', async () => {
    apiClient.get.mockResolvedValue({ data: fullSummary() });

    await consultarResumen({ id_usuario: 'otro', idUsuario: 'otro' });

    const [url, config] = apiClient.get.mock.calls[0];
    expect(url).toBe(`${SEGUIMIENTO}/me/resumen`);
    expect(url).not.toContain('?');
    expect(config).not.toHaveProperty('params');
    expect(config).not.toHaveProperty('data');
    expect(Object.keys(config)).toEqual(['signal']);
  });

  it.each([
    [401, 'NO_AUTENTICADO'],
    [403, 'ROL_NO_PERMITIDO'],
    [500, 'ERROR_INTERNO'],
  ])('un %s sale normalizado con su código', async (status, codigo) => {
    apiClient.get.mockRejectedValue({
      response: { status, data: { status, codigo, mensaje: 'Del backend.' } },
    });

    const error = await consultarResumen().catch((e) => e);

    expect(esApiErrorNormalizado(error)).toBe(true);
    expect(error).toMatchObject({ status, codigo, mensaje: 'Del backend.' });
  });

  it('un fallo de red sale como SIN_CONEXION y no se reintenta', async () => {
    apiClient.get.mockRejectedValue(new Error('Network Error'));

    const error = await consultarResumen().catch((e) => e);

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

    const error = await consultarResumen({ signal: controller.signal }).catch((e) => e);

    expect(error).toBe(canceled);
    expect(esApiErrorNormalizado(error)).toBe(false);
  });
});
