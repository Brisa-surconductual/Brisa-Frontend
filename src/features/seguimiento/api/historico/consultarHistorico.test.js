import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';
import { API_ERROR_CLIENTE, esApiErrorNormalizado } from '@/shared/utils/apiError.js';
import { SEGUIMIENTO } from '@/shared/utils/constans.jsx';

import { programHistory } from '../../test-utils/indicatorHistoryFixtures.js';
import { HISTORY_INDICATOR } from '../../types/indicatorHistory.js';

import { consultarHistorico } from './consultarHistorico.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({
  apiClient: { get: vi.fn() },
}));

const URL = `${SEGUIMIENTO}/me/historico`;

beforeEach(() => vi.clearAllMocks());

describe('consultarHistorico (RF-71, RF-76)', () => {
  it.each(Object.values(HISTORY_INDICATOR))(
    'consulta %s con el valor exacto del contrato y devuelve el JSON tal cual',
    async (indicador) => {
      const data = programHistory(indicador);
      const { signal } = new AbortController();
      apiClient.get.mockResolvedValue({ data });

      await expect(consultarHistorico({ indicador, signal })).resolves.toBe(data);
      expect(apiClient.get).toHaveBeenCalledWith(URL, { params: { indicador }, signal });
    },
  );

  it('«Todo el programa» no envía `ultimas`', async () => {
    apiClient.get.mockResolvedValue({ data: programHistory('CONSUMO') });

    await consultarHistorico({ indicador: 'CONSUMO' });

    const [, config] = apiClient.get.mock.calls[0];
    expect(config.params).toEqual({ indicador: 'CONSUMO' });
    expect(config.params).not.toHaveProperty('ultimas');
  });

  it('«Últimas 4 unidades» envía exactamente ultimas=4', async () => {
    apiClient.get.mockResolvedValue({ data: programHistory('ADHERENCIA') });

    await consultarHistorico({ indicador: 'ADHERENCIA', ultimas: 4 });

    expect(apiClient.get.mock.calls[0][1].params).toEqual({ indicador: 'ADHERENCIA', ultimas: 4 });
  });

  it('no envía identificadores del estudiante ni parámetros ajenos al contrato', async () => {
    apiClient.get.mockResolvedValue({ data: programHistory('CRAVING') });

    await consultarHistorico({ indicador: 'CRAVING', id_usuario: 'otro', idUsuario: 'otro' });

    const [url, config] = apiClient.get.mock.calls[0];
    expect(url).toBe(URL);
    expect(url).not.toContain('?');
    expect(Object.keys(config)).toEqual(['params', 'signal']);
    expect(Object.keys(config.params)).toEqual(['indicador']);
  });

  it.each([
    [400, 'INDICADOR_NO_VALIDO'],
    [400, 'PARAMETRO_INVALIDO'],
    [401, 'NO_AUTENTICADO'],
    [403, 'ROL_NO_PERMITIDO'],
    [500, 'ERROR_CONSULTA_HISTORICO'],
  ])('un %s %s sale normalizado con su código', async (status, codigo) => {
    apiClient.get.mockRejectedValue({
      response: { status, data: { status, codigo, mensaje: 'Del backend.' } },
    });

    const error = await consultarHistorico({ indicador: 'PROGRESO' }).catch((e) => e);

    expect(esApiErrorNormalizado(error)).toBe(true);
    expect(error).toMatchObject({ status, codigo, mensaje: 'Del backend.' });
  });

  it('un fallo de red sale como SIN_CONEXION y no se reintenta', async () => {
    apiClient.get.mockRejectedValue(new Error('Network Error'));

    const error = await consultarHistorico({ indicador: 'CONSUMO' }).catch((e) => e);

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

    const error = await consultarHistorico({
      indicador: 'CONSUMO',
      signal: controller.signal,
    }).catch((e) => e);

    expect(error).toBe(canceled);
    expect(esApiErrorNormalizado(error)).toBe(false);
  });
});
