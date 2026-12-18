import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';
import { API_ERROR_CLIENTE, esApiErrorNormalizado } from '@/shared/utils/apiError.js';
import { SEGUIMIENTO } from '@/shared/utils/constans.jsx';

import { frequencyResponse, UNIT_ID } from '../../test-utils/consumptionFrequencyFixtures.js';

import { consultarFrecuenciaConsumo } from './consultarFrecuenciaConsumo.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({
  apiClient: { get: vi.fn() },
}));

const URL = `${SEGUIMIENTO}/me/frecuencia-consumo`;

beforeEach(() => vi.clearAllMocks());

describe('consultarFrecuenciaConsumo (RF-57 y RF-58)', () => {
  it('sin unidad hace el GET sin parámetros y devuelve el JSON tal cual', async () => {
    const data = frequencyResponse();
    apiClient.get.mockResolvedValue({ data });

    await expect(consultarFrecuenciaConsumo()).resolves.toBe(data);
    expect(apiClient.get).toHaveBeenCalledWith(URL, { params: undefined, signal: undefined });
  });

  it('con UUID envía solo id_unidad_temporal y la señal de cancelación', async () => {
    apiClient.get.mockResolvedValue({ data: frequencyResponse() });
    const { signal } = new AbortController();

    await consultarFrecuenciaConsumo({ idUnidadTemporal: UNIT_ID, signal });

    expect(apiClient.get).toHaveBeenCalledWith(URL, {
      params: { id_unidad_temporal: UNIT_ID },
      signal,
    });
  });

  it('nunca envía identificadores de estudiante', async () => {
    apiClient.get.mockResolvedValue({ data: frequencyResponse() });

    await consultarFrecuenciaConsumo({ idUnidadTemporal: '', id_usuario: 'otro', idUsuario: 'otro' });

    expect(apiClient.get.mock.calls[0][1].params).toBeUndefined();
  });

  it('la URL usa la constante SEGUIMIENTO sin duplicar la base', async () => {
    apiClient.get.mockResolvedValue({ data: frequencyResponse() });

    await consultarFrecuenciaConsumo();

    const [url] = apiClient.get.mock.calls[0];
    expect(url.endsWith('/seguimiento/me/frecuencia-consumo')).toBe(true);
    expect(url.match(/\/seguimiento/g)).toHaveLength(1);
  });

  it.each([
    [401, 'NO_AUTENTICADO'],
    [403, 'ROL_NO_PERMITIDO'],
    [404, 'UNIDAD_TEMPORAL_NO_ENCONTRADA'],
  ])('un %s sale normalizado con su código', async (status, codigo) => {
    apiClient.get.mockRejectedValue({
      response: { status, data: { status, codigo, mensaje: 'Del backend.' } },
    });

    const error = await consultarFrecuenciaConsumo().catch((e) => e);

    expect(esApiErrorNormalizado(error)).toBe(true);
    expect(error).toMatchObject({ status, codigo, mensaje: 'Del backend.' });
  });

  it('un fallo de red sale como SIN_CONEXION y no se reintenta', async () => {
    apiClient.get.mockRejectedValue(new Error('Network Error'));

    const error = await consultarFrecuenciaConsumo().catch((e) => e);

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

    const error = await consultarFrecuenciaConsumo({ signal: controller.signal }).catch((e) => e);

    expect(error).toBe(canceled);
    expect(esApiErrorNormalizado(error)).toBe(false);
  });
});
