import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { interpretCohortEvolution } from '../services/cohortEvolutionResponse.js';
import { AGGREGATE_SOURCE_MODE } from '../types/behavioralAggregate.js';
import {
  EVOLUTION_QUERY_ERROR,
  EVOLUTION_STATUS as S,
} from '../types/cohortEvolution.js';
import {
  getCohortEvolution,
  getEvolutionSourceMode,
  getScheduleUnits,
} from './cohortEvolutionSource.js';
import { getCohort } from './cohortSource.js';

const transport = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@/shared/utils/apiClient.jsx', () => ({ apiClient: transport }));

const id = '3f6c2a1e-8b7d-4c53-9a21-5d0e7b9f4a10';
const scheduleId = 'e8ad0743-eaf9-4288-83b3-697e89b1099d';
const path = `/admin/cohortes/${id}`;
const unitsPath = `/cronograma/obtener-unidades-temporales/${scheduleId}`;

const COHORT = {
  id_cohorte: id,
  id_cronograma: scheduleId,
  nombre_cohorte: 'Cohorte RF-141',
  fecha_inicio_programa: '2026-11-01',
  fecha_fin_programa: '2026-11-30',
  estado: 'ACTIVA',
};
const CATALOG = [
  { idUnidadTemporal: 'u3', nombreUnidadTemporal: 'Cierre', orden: 3 },
  { idUnidadTemporal: 'u1', nombreUnidadTemporal: 'Inicio', orden: 1 },
  { idUnidadTemporal: 'u2', nombreUnidadTemporal: 'Seguimiento', orden: 2 },
];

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

describe('Evolución temporal desde el backend (RF-141)', () => {
  it.each([
    ['sin la variable', true, ''],
    ['en producción, aunque exista la variable', false, 'true'],
  ])(
    '%s consulta el backend y usa los nombres oficiales del catálogo',
    async (_, dev, flag) => {
      vi.stubEnv('DEV', dev);
      vi.stubEnv('VITE_M08_DEMO', flag);

      transport.get
        .mockResolvedValueOnce({ data: COHORT })
        .mockResolvedValueOnce({
          data: {
            id_cohorte: id,
            estado: 'ACTUALIZADO',
            datos: {
              fecha_actualizacion: '2026-11-21T12:00:00.000Z',
              id_ultima_unidad_transcurrida: 'u3',
              indicadores: [],
            },
            serie_unidades_temporales: ['u1', 'u2', 'u3'],
            serie_adherencia_promedio: [0, null, 75.5],
            serie_nivel_progreso_distribucion: [
              { INICIAL: 1 },
              {},
              { EN_AVANCE: 2 },
            ],
            serie_craving_promedio: [3, null, 0],
            unidades_con_datos_insuficientes: ['u2'],
            fecha_actualizacion: '2026-11-21T12:00:00.000Z',
          },
        })
        .mockResolvedValueOnce({ data: CATALOG });

      expect(getEvolutionSourceMode()).toBe(AGGREGATE_SOURCE_MODE.API);
      const cohort = await getCohort(id);
      const response = await getCohortEvolution(id);
      const catalog = await getScheduleUnits(id, cohort);
      const result = interpretCohortEvolution(response, catalog, id);

      expect(transport.get.mock.calls).toEqual([
        [path],
        [`${path}/evolucion`],
        [unitsPath],
      ]);
      expect(result).toMatchObject({ status: S.READY, hasGaps: true });
      expect(
        result.units.map(({ label, adherence, craving }) => [
          label,
          adherence,
          craving,
        ]),
      ).toEqual([
        ['Inicio', 0, 3],
        ['Seguimiento', null, null],
        ['Cierre', 75.5, 0],
      ]);
    },
  );

  it('envía modalidad e incluir_historicas, y nada más', async () => {
    transport.get.mockResolvedValueOnce({ data: {} });
    const params = {
      modalidad_terapeutica: 'PERSONALIZADA',
      incluir_historicas: 'false',
    };

    await getCohortEvolution(id, { params });

    expect(transport.get.mock.calls).toEqual([
      [`${path}/evolucion`, { params }],
    ]);
  });

  it('503 SEGUIMIENTO_NO_DISPONIBLE nunca se trata como una serie de respaldo', async () => {
    transport.get.mockRejectedValueOnce(
      httpError(503, {
        statusCode: 503,
        estado: 'NO_DISPONIBLE',
        codigo: 'SEGUIMIENTO_NO_DISPONIBLE',
        mensaje: 'El módulo de seguimiento no está disponible.',
      }),
    );

    await expect(getCohortEvolution(id)).rejects.toMatchObject({
      status: 503,
      codigo: 'SEGUIMIENTO_NO_DISPONIBLE',
    });
  });

  it('sin cronograma identificado no pide el catálogo', async () => {
    await expect(getScheduleUnits(id, { id, scheduleId: null })).rejects.toThrow(
      'No se pudo identificar el cronograma de la cohorte.',
    );
    expect(transport.get).not.toHaveBeenCalled();
  });
});

describe('Evolución temporal en el modo de demostración (RF-78)', () => {
  it('no consulta la serie ni el catálogo, ni devuelve datos ficticios', async () => {
    vi.stubEnv('DEV', true);
    vi.stubEnv('VITE_M08_DEMO', 'true');

    expect(getEvolutionSourceMode()).toBe(
      AGGREGATE_SOURCE_MODE.DEMO_UNAVAILABLE,
    );
    await expect(getCohortEvolution('demo-cohorte-b')).rejects.toMatchObject({
      code: EVOLUTION_QUERY_ERROR.DEMO_UNAVAILABLE,
    });
    await expect(
      getScheduleUnits('demo-cohorte-b', {
        id: 'demo-cohorte-b',
        scheduleId: 'demo-cronograma-1',
      }),
    ).rejects.toMatchObject({ code: EVOLUTION_QUERY_ERROR.DEMO_UNAVAILABLE });
    expect(transport.get).not.toHaveBeenCalled();
  });
});
