import { describe, expect, it } from 'vitest';

import { SCHEDULE_UNITS, UNIT_IDS } from '../test-utils/aggregateFixtures.js';
import { EVOLUTION_SCOPE } from '../types/aggregateFilters.js';
import {
  hasAppliedFilters,
  readFilterReport,
  toBehavioralParams,
  toEvolutionParams,
  toUnitOptions,
  unconfirmedFilters,
} from './aggregateFilters.js';

describe('Parámetros de la vista conductual (RF-132)', () => {
  it('«Todas» no envía parámetros', () => {
    expect(toBehavioralParams({ modality: '', unitId: '' }, UNIT_IDS)).toEqual(
      {},
    );
  });

  it('envía modalidad y unidad del catálogo', () => {
    expect(
      toBehavioralParams({ modality: 'GRUPAL', unitId: UNIT_IDS[2] }, UNIT_IDS),
    ).toEqual({
      modalidad_terapeutica: 'GRUPAL',
      id_unidad_temporal: UNIT_IDS[2],
    });
  });

  it('descarta valores desconocidos y unidades fuera del catálogo', () => {
    expect(
      toBehavioralParams({ modality: 'TODAS', unitId: 'otra' }, UNIT_IDS),
    ).toEqual({});
  });
});

describe('Parámetros de la evolución (RF-141)', () => {
  it('por defecto no envía incluir_historicas', () => {
    expect(toEvolutionParams({ modality: '', scope: EVOLUTION_SCOPE.ALL })).toEqual(
      {},
    );
  });

  it('solo la última unidad envía incluir_historicas=false', () => {
    expect(
      toEvolutionParams({
        modality: 'PERSONALIZADA',
        scope: EVOLUTION_SCOPE.LATEST,
      }),
    ).toEqual({
      modalidad_terapeutica: 'PERSONALIZADA',
      incluir_historicas: 'false',
    });
  });
});

describe('Catálogo de unidades temporales', () => {
  it('ordena por el orden oficial, no por el UUID', () => {
    const options = toUnitOptions([...SCHEDULE_UNITS].reverse());

    expect(options.map(({ label }) => label)).toEqual([
      'Unidad 1',
      'Unidad 2',
      'Unidad 3',
      'Unidad 4',
    ]);
    expect(options.map(({ position }) => position)).toEqual([1, 2, 3, 4]);
  });

  it.each([
    ['no es una lista', null],
    ['id repetido', [SCHEDULE_UNITS[0], SCHEDULE_UNITS[0]]],
    ['sin etiqueta', [{ ...SCHEDULE_UNITS[0], etiqueta: '' }]],
    ['orden no entero', [{ ...SCHEDULE_UNITS[0], orden: 1.5 }]],
  ])('catálogo inválido (%s): no se ofrece el filtro', (_, catalog) => {
    expect(toUnitOptions(catalog)).toBeNull();
  });
});

describe('Informe de filtros del servidor', () => {
  it('sin campos de filtros: null', () => {
    expect(readFilterReport({ estado: 'DISPONIBLE' })).toBeNull();
  });

  it('lee aplicados, omitidos y advertencia, descartando campos desconocidos', () => {
    const report = readFilterReport({
      filtros_aplicados: { modalidad_terapeutica: 'GRUPAL', otro: 'x' },
      filtros_omitidos: ['fecha_inicio', 'fecha_inicio', 'raro'],
      advertencia: 'Filtro omitido.',
    });

    expect(report).toEqual({
      applied: { modalidad_terapeutica: 'GRUPAL' },
      omitted: ['fecha_inicio'],
      warning: 'Filtro omitido.',
    });
    expect(hasAppliedFilters(report)).toBe(true);
  });

  it('incluir_historicas solo se acepta como booleano', () => {
    expect(
      readFilterReport({ filtros_aplicados: { incluir_historicas: 'false' } })
        .applied,
    ).toEqual({});
    expect(
      readFilterReport({ filtros_aplicados: { incluir_historicas: false } })
        .applied,
    ).toEqual({ incluir_historicas: false });
  });

  it('un filtro pedido que el servidor no confirma queda sin confirmar', () => {
    const params = { modalidad_terapeutica: 'GRUPAL', incluir_historicas: 'false' };

    expect(unconfirmedFilters(params, null)).toEqual([
      'modalidad_terapeutica',
      'incluir_historicas',
    ]);
    expect(
      unconfirmedFilters(params, {
        applied: { incluir_historicas: false },
        omitted: ['modalidad_terapeutica'],
      }),
    ).toEqual([]);
  });
});
