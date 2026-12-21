import { describe, expect, it } from 'vitest';

import {
  COHORT_ID,
  EVOLUTION_PENDING,
  OTHER_COHORT_ID,
  SCHEDULE_UNITS,
  UNIT_IDS,
  UPDATED_AT,
  evolutionResponse,
} from '../test-utils/aggregateFixtures.js';
import { EVOLUTION_SCOPE } from '../types/aggregateFilters.js';
import { EVOLUTION_STATUS as S } from '../types/cohortEvolution.js';
import {
  evolutionStatusFromError,
  evolutionViewFromError,
  interpretCohortEvolution,
} from './cohortEvolutionResponse.js';

const interpret = (response, catalog = SCHEDULE_UNITS) =>
  interpretCohortEvolution(response, catalog, COHORT_ID);

const LATEST = { incluir_historicas: false };

describe('Evolución temporal (RF-141): serie completa', () => {
  it('alinea las tres series por unidad, con la etiqueta y la posición del catálogo', () => {
    const view = interpret(evolutionResponse({ transcurridas: 3 }));

    expect(view).toMatchObject({
      status: S.READY,
      scope: EVOLUTION_SCOPE.ALL,
      updatedAt: UPDATED_AT,
      hasGaps: false,
      message: null,
    });
    expect(
      view.units.map(({ label, position, adherence, craving }) => [
        label,
        position,
        adherence,
        craving,
      ]),
    ).toEqual([
      ['Unidad 1', 1, 40.5, 6.25],
      ['Unidad 2', 2, 52, 5.5],
      ['Unidad 3', 3, 61.3, 4.75],
    ]);
  });

  it('la adherencia se conserva en escala 0–100, sin convertir ni redondear', () => {
    const response = evolutionResponse({ transcurridas: 2 });
    response.serie_adherencia_promedio = [0, 100];

    expect(interpret(response).units.map(({ adherence }) => adherence)).toEqual(
      [0, 100],
    );

    response.serie_adherencia_promedio = [0.5, 101];
    expect(interpret(response).status).toBe(S.ERROR);
  });

  it('el orden y la etiqueta salen del catálogo, no del UUID ni del orden de llegada', () => {
    const shuffled = [...SCHEDULE_UNITS].reverse();
    const view = interpret(evolutionResponse({ transcurridas: 2 }), shuffled);

    expect(view.units.map(({ label }) => label)).toEqual([
      'Unidad 1',
      'Unidad 2',
    ]);
  });

  it('distribución por nivel: niveles oficiales; los ausentes son «sin datos», nunca 0', () => {
    const [first] = interpret(evolutionResponse({ transcurridas: 2 })).units;

    expect(first.distribution).toEqual([
      { level: 'INICIAL', users: 3 },
      { level: 'EN_AVANCE', users: 1 },
      { level: 'AVANZADO', users: null },
      { level: 'COMPLETADO', users: null },
    ]);
  });

  it('una unidad sin datos consolidados conserva su posición, con valores null', () => {
    const view = interpret(evolutionResponse({ transcurridas: 3, gaps: [1] }));

    expect(view.status).toBe(S.READY);
    expect(view.hasGaps).toBe(true);
    expect(view.units[1]).toMatchObject({
      label: 'Unidad 2',
      insufficient: true,
      adherence: null,
      craving: null,
      distribution: null,
    });
  });

  it('ninguna unidad con datos: «sin datos», o «sin resultados» con filtro de modalidad', () => {
    const empty = evolutionResponse({ transcurridas: 2, gaps: [0, 1] });
    expect(interpret(empty).status).toBe(S.NO_DATA);

    const filtered = evolutionResponse({
      transcurridas: 2,
      gaps: [0, 1],
      filters: { modalidad_terapeutica: 'PERSONALIZADA' },
    });
    expect(interpret(filtered).status).toBe(S.NO_FILTER_RESULTS);
  });

  it('filtros_aplicados del backend: modalidad y alcance', () => {
    const view = interpret(
      evolutionResponse({
        transcurridas: 2,
        filters: { modalidad_terapeutica: 'GRUPAL', incluir_historicas: true },
      }),
    );

    expect(view.scope).toBe(EVOLUTION_SCOPE.ALL);
    expect(view.filters.applied).toEqual({
      modalidad_terapeutica: 'GRUPAL',
      incluir_historicas: true,
    });
  });
});

describe('Evolución temporal (RF-141): unidades insuficientes y PENDIENTE', () => {
  it('cero unidades transcurridas: unidades insuficientes, con el mensaje del backend', () => {
    const view = interpret(evolutionResponse({ transcurridas: 0 }), []);

    expect(view.status).toBe(S.INSUFFICIENT_UNITS);
    expect(view.message).toMatch(/a partir de la segunda unidad temporal/);
  });

  it('una unidad realmente transcurrida (sin filtro): unidades insuficientes', () => {
    expect(interpret(evolutionResponse({ transcurridas: 1 })).status).toBe(
      S.INSUFFICIENT_UNITS,
    );
  });

  it('dos o más unidades transcurridas: la evolución se presenta', () => {
    expect(interpret(evolutionResponse({ transcurridas: 2 })).status).toBe(
      S.READY,
    );
    expect(interpret(evolutionResponse({ transcurridas: 4 })).units).toHaveLength(
      4,
    );
  });

  it('PENDIENTE: estado propio, con el mensaje funcional del backend', () => {
    const view = interpret(EVOLUTION_PENDING, []);

    expect(view).toMatchObject({
      status: S.PENDING,
      units: [],
      message: 'La cohorte todavía no cuenta con una evolución consolidada.',
    });
  });

  it('PENDIENTE con series o datos es contradictorio', () => {
    expect(
      interpret({ ...EVOLUTION_PENDING, serie_unidades_temporales: ['x'] })
        .status,
    ).toBe(S.ERROR);
    expect(interpret({ ...EVOLUTION_PENDING, datos: {} }).status).toBe(S.ERROR);
  });
});

describe('Evolución temporal (RF-141): solo la última unidad (incluir_historicas=false)', () => {
  it('con tres unidades cerradas devuelve una sola, con su nombre real: no es «insuficiente»', () => {
    const view = interpret(
      evolutionResponse({ transcurridas: 3, filters: LATEST }),
    );

    expect(view).toMatchObject({
      status: S.READY,
      scope: EVOLUTION_SCOPE.LATEST,
      message: null,
    });
    expect(view.units).toHaveLength(1);
    expect(view.units[0]).toMatchObject({
      id: UNIT_IDS[2],
      label: 'Unidad 3',
      position: 3,
      adherence: 61.3,
    });
  });

  it('si solo hay una unidad transcurrida, la muestra y conserva el aviso del backend', () => {
    const view = interpret(
      evolutionResponse({ transcurridas: 1, filters: LATEST }),
    );

    expect(view.status).toBe(S.READY);
    expect(view.units.map(({ label }) => label)).toEqual(['Unidad 1']);
    expect(view.message).toMatch(/a partir de la segunda unidad temporal/);
  });

  it('sin unidades transcurridas: unidades insuficientes', () => {
    expect(
      interpret(evolutionResponse({ transcurridas: 0, filters: LATEST }), [])
        .status,
    ).toBe(S.INSUFFICIENT_UNITS);
  });

  it('la última unidad sin datos: «sin datos», con el alcance indicado', () => {
    const view = interpret(
      evolutionResponse({ transcurridas: 3, gaps: [2], filters: LATEST }),
    );

    expect(view).toMatchObject({
      status: S.NO_DATA,
      scope: EVOLUTION_SCOPE.LATEST,
    });
  });

  it('más de una unidad con incluir_historicas=false es inconsistente', () => {
    const response = evolutionResponse({ transcurridas: 3 });
    response.filtros_aplicados = LATEST;

    expect(interpret(response).status).toBe(S.ERROR);
  });

  it('la unidad devuelta debe ser la última transcurrida', () => {
    const response = evolutionResponse({ transcurridas: 3, filters: LATEST });
    response.datos.id_ultima_unidad_transcurrida = UNIT_IDS[3];

    expect(interpret(response).status).toBe(S.ERROR);
  });
});

describe('Evolución temporal (RF-141): respuestas inconsistentes', () => {
  it.each([
    [
      'series de longitud distinta',
      (r) => {
        r.serie_craving_promedio = r.serie_craving_promedio.slice(1);
      },
    ],
    [
      'identificadores repetidos',
      (r) => {
        r.serie_unidades_temporales = [UNIT_IDS[0], UNIT_IDS[0], UNIT_IDS[2]];
      },
    ],
    [
      'identificador vacío',
      (r) => {
        r.serie_unidades_temporales[1] = '';
      },
    ],
    [
      'unidad fuera del catálogo',
      (r) => {
        r.serie_unidades_temporales[1] = 'desconocida';
      },
    ],
    [
      'unidad intermedia omitida',
      (r) => {
        r.serie_unidades_temporales = [UNIT_IDS[0], UNIT_IDS[2], UNIT_IDS[3]];
        r.datos.id_ultima_unidad_transcurrida = UNIT_IDS[3];
      },
    ],
    [
      'serie que no empieza en la primera unidad',
      (r) => {
        r.serie_unidades_temporales = [UNIT_IDS[1], UNIT_IDS[2], UNIT_IDS[3]];
        r.datos.id_ultima_unidad_transcurrida = UNIT_IDS[3];
      },
    ],
    [
      'unidad insuficiente que no está en la serie',
      (r) => {
        r.unidades_con_datos_insuficientes = ['otra'];
      },
    ],
    [
      'unidad insuficiente con valores',
      (r) => {
        r.unidades_con_datos_insuficientes = [r.serie_unidades_temporales[0]];
      },
    ],
    [
      'craving no numérico',
      (r) => {
        r.serie_craving_promedio[0] = '5';
      },
    ],
    [
      'distribución con un conteo inválido',
      (r) => {
        r.serie_nivel_progreso_distribucion[0] = { INICIAL: -1 };
      },
    ],
    [
      'última unidad distinta de la serie',
      (r) => {
        r.datos.id_ultima_unidad_transcurrida = UNIT_IDS[0];
      },
    ],
    ['estado desconocido', (r) => Object.assign(r, { estado: 'OTRO' })],
  ])('%s: no se presenta (ERROR)', (_, change) => {
    const response = evolutionResponse({ transcurridas: 3 });
    change(response);

    expect(interpret(response)).toMatchObject({ status: S.ERROR, units: [] });
  });

  it('una respuesta de otra cohorte nunca se muestra', () => {
    expect(
      interpret(evolutionResponse({ cohortId: OTHER_COHORT_ID })).status,
    ).toBe(S.ERROR);
    expect(interpret(null).status).toBe(S.ERROR);
  });

  it('sin catálogo válido no se puede ordenar ni etiquetar la serie', () => {
    for (const catalog of [null, [{ id_unidad_temporal: UNIT_IDS[0] }]]) {
      expect(interpret(evolutionResponse(), catalog).status).toBe(S.ERROR);
    }
  });

  it('descarta campos individuales y cualquier campo fuera del contrato', () => {
    const response = {
      ...evolutionResponse({ transcurridas: 2 }),
      registros_individuales: [{ codigo: 'P-0000AAAA', nombre: 'Ficticio' }],
    };
    const serialized = JSON.stringify(interpret(response));

    expect(serialized).not.toMatch(/P-0000AAAA|Ficticio|registros|alertas/);
  });
});

describe('Evolución temporal (RF-141): rechazos', () => {
  it.each([
    [{ status: 503, codigo: 'SEGUIMIENTO_NO_DISPONIBLE' }, S.UNAVAILABLE],
    [{ code: 'DASHBOARD_TIMEOUT' }, S.UNAVAILABLE],
    [{ status: 404, code: 'COHORT_NOT_FOUND' }, S.NOT_FOUND],
    [{ status: 401 }, S.FORBIDDEN],
    [{ status: 403 }, S.FORBIDDEN],
    [{ status: 400, codigo: 'FILTROS_RF135_NO_DISPONIBLES' }, S.FILTER_ERROR],
    [{ code: 'DEMO_UNAVAILABLE' }, S.DEMO_UNAVAILABLE],
    [{ status: 500, codigo: 'ERROR_CONSTRUCCION_SERIE_TEMPORAL' }, S.ERROR],
    [new Error('SEGUIMIENTO_NO_DISPONIBLE'), S.ERROR],
  ])('%o → %s, por estado y código', (error, status) => {
    expect(evolutionStatusFromError(error)).toBe(status);
  });

  it('un rechazo no trae unidades y conserva el mensaje del backend', () => {
    expect(
      evolutionViewFromError({
        status: 400,
        codigo: 'FILTROS_RF135_NO_DISPONIBLES',
        mensaje:
          'Los filtros solicitados no están disponibles para la evolución temporal.',
      }),
    ).toMatchObject({
      status: S.FILTER_ERROR,
      units: [],
      message:
        'Los filtros solicitados no están disponibles para la evolución temporal.',
    });
  });
});
