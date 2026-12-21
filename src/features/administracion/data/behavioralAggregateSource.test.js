import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  BEHAVIORAL_STALE,
  BEHAVIORAL_UNAVAILABLE,
  COHORT_ID,
  UNIT_IDS,
  behavioralResponse,
} from '../test-utils/aggregateFixtures.js';
import {
  AGGREGATE_QUERY_ERROR,
  AGGREGATE_SOURCE_MODE,
} from '../types/behavioralAggregate.js';
import {
  getAggregateSourceMode,
  getBehavioralAggregate,
} from './behavioralAggregateSource.js';

const transport = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@/shared/utils/apiClient.jsx', () => ({ apiClient: transport }));

const PATH = `/admin/cohortes/${COHORT_ID}/vista-agregada`;

function httpError(status, data) {
  return Object.assign(new Error(`HTTP ${status}`), {
    response: { status, data },
  });
}

let fetchSpy;

beforeEach(() => {
  vi.stubEnv('VITE_M08_DEMO', '');
  transport.get.mockReset();
  fetchSpy = vi.fn(() => Promise.reject(new Error('Sin red en las pruebas')));
  vi.stubGlobal('fetch', fetchSpy);
});

afterEach(() => {
  expect(fetchSpy).not.toHaveBeenCalled();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('Vista agregada conductual desde el backend (RF-132)', () => {
  it.each([
    ['sin la variable', true, ''],
    ['en producción, aunque exista la variable', false, 'true'],
  ])('%s consulta GET /vista-agregada sin parámetros', async (_, dev, flag) => {
    vi.stubEnv('DEV', dev);
    vi.stubEnv('VITE_M08_DEMO', flag);
    transport.get.mockResolvedValueOnce({ data: behavioralResponse() });

    expect(getAggregateSourceMode()).toBe(AGGREGATE_SOURCE_MODE.API);
    await expect(getBehavioralAggregate(COHORT_ID)).resolves.toEqual(
      behavioralResponse(),
    );
    expect(transport.get.mock.calls).toEqual([[PATH]]);
  });

  it('envía al backend solo los filtros admitidos', async () => {
    transport.get.mockResolvedValueOnce({ data: behavioralResponse() });
    const params = {
      modalidad_terapeutica: 'GRUPAL',
      id_unidad_temporal: UNIT_IDS[1],
    };

    await getBehavioralAggregate(COHORT_ID, { params });

    expect(transport.get.mock.calls).toEqual([[PATH, { params }]]);
  });

  it.each([
    ['la última copia válida', BEHAVIORAL_STALE],
    ['la vista sin copia', BEHAVIORAL_UNAVAILABLE],
  ])('un 503 con %s devuelve la envoltura del contrato', async (_, body) => {
    transport.get.mockRejectedValueOnce(httpError(503, body));

    await expect(getBehavioralAggregate(COHORT_ID)).resolves.toEqual(body);
  });

  it('un 503 sin envoltura válida es un error normalizado', async () => {
    transport.get.mockRejectedValueOnce(
      httpError(503, { codigo: 'OTRO', mensaje: 'Fallo' }),
    );

    await expect(getBehavioralAggregate(COHORT_ID)).rejects.toMatchObject({
      status: 503,
      codigo: 'OTRO',
    });
  });

  it('404 COHORTE_ACTIVA_NO_ENCONTRADA conserva el mensaje y el código propio', async () => {
    transport.get.mockRejectedValueOnce(
      httpError(404, {
        codigo: 'COHORTE_ACTIVA_NO_ENCONTRADA',
        mensaje: 'No existe una cohorte activa disponible.',
      }),
    );

    await expect(getBehavioralAggregate(COHORT_ID)).rejects.toMatchObject({
      code: AGGREGATE_QUERY_ERROR.COHORT_NOT_FOUND,
      mensaje: 'No existe una cohorte activa disponible.',
    });
  });
});

describe('Vista conductual en el modo de demostración (RF-78)', () => {
  it('no consulta el servidor ni devuelve indicadores ficticios', async () => {
    vi.stubEnv('DEV', true);
    vi.stubEnv('VITE_M08_DEMO', 'true');

    expect(getAggregateSourceMode()).toBe(
      AGGREGATE_SOURCE_MODE.DEMO_UNAVAILABLE,
    );
    await expect(getBehavioralAggregate('demo-cohorte-b')).rejects.toMatchObject(
      {
        code: AGGREGATE_QUERY_ERROR.DEMO_UNAVAILABLE,
        message:
          'La vista agregada conductual no está disponible en la demostración.',
      },
    );
    expect(transport.get).not.toHaveBeenCalled();
  });
});
