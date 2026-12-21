import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  COHORT_ID,
  EVOLUTION_PENDING,
  SCHEDULE_ID,
  SCHEDULE_UNITS,
  evolutionResponse,
} from '../../../test-utils/aggregateFixtures.js';
import { createHookRuntime } from '../../../test-utils/hookRuntime.js';
import {
  EVOLUTION_SCOPE,
  THERAPY_MODALITY,
} from '../../../types/aggregateFilters.js';
import { AGGREGATE_SOURCE_MODE } from '../../../types/behavioralAggregate.js';
import { EVOLUTION_STATUS as S } from '../../../types/cohortEvolution.js';
import { useCohortEvolution } from './useCohortEvolution.js';

const runtime = vi.hoisted(() => ({ current: null }));

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal()),
  useState: (initial) => runtime.current.useState(initial),
  useEffect: (effect, deps) => runtime.current.useEffect(effect, deps),
}));

const COHORT = Object.freeze({
  id: COHORT_ID,
  name: 'Cohorte Pruebas',
  scheduleId: SCHEDULE_ID,
});

function source(changes = {}) {
  return {
    getMode: () => AGGREGATE_SOURCE_MODE.API,
    getCohort: vi.fn().mockResolvedValue(COHORT),
    getUnits: vi.fn().mockResolvedValue(SCHEDULE_UNITS),
    getEvolution: vi
      .fn()
      .mockResolvedValue(evolutionResponse({ transcurridas: 3 })),
    ...changes,
  };
}

function mount(options) {
  runtime.current = createHookRuntime(() =>
    useCohortEvolution({ cohortId: COHORT_ID, ...options }),
  );
  runtime.current.render();
  return runtime.current;
}

const deferred = () => {
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  return { promise, resolve };
};

beforeEach(() => {
  runtime.current = null;
});

describe('useCohortEvolution (RF-141)', () => {
  it('comportamiento predeterminado: sin parámetros, con catálogo y serie interpretados juntos', async () => {
    const fuente = source();
    const hook = mount({ source: fuente });
    const result = await hook.flush();

    expect(fuente.getEvolution).toHaveBeenCalledExactlyOnceWith(COHORT_ID, {
      params: {},
    });
    expect(fuente.getUnits).toHaveBeenCalledExactlyOnceWith(
      COHORT_ID,
      expect.objectContaining({ scheduleId: SCHEDULE_ID }),
    );
    expect(result).toMatchObject({
      isLoading: false,
      isDemo: false,
      modality: '',
      scope: EVOLUTION_SCOPE.ALL,
      unconfirmedFilters: [],
    });
    expect(result.view.status).toBe(S.READY);
    expect(result.view.units.map(({ label }) => label)).toEqual([
      'Unidad 1',
      'Unidad 2',
      'Unidad 3',
    ]);
  });

  it('solo la última unidad: envía incluir_historicas=false y pide el catálogo para nombrarla', async () => {
    const fuente = source({
      getEvolution: vi.fn((_, { params }) =>
        Promise.resolve(
          evolutionResponse({
            transcurridas: 3,
            ...(params.incluir_historicas && {
              filters: { incluir_historicas: false },
            }),
          }),
        ),
      ),
    });
    const hook = mount({ source: fuente });
    await hook.flush();

    hook.act((result) => result.setScope(EVOLUTION_SCOPE.LATEST));
    const result = await hook.flush();

    expect(fuente.getEvolution).toHaveBeenLastCalledWith(COHORT_ID, {
      params: { incluir_historicas: 'false' },
    });
    expect(fuente.getUnits).toHaveBeenCalledTimes(2);
    expect(result.view).toMatchObject({
      status: S.READY,
      scope: EVOLUTION_SCOPE.LATEST,
    });
    expect(result.view.units.map(({ label, position }) => [label, position])).toEqual(
      [['Unidad 3', 3]],
    );
  });

  it('todas las unidades vuelve a la consulta sin parámetro', async () => {
    const fuente = source();
    const hook = mount({ source: fuente });
    await hook.flush();

    hook.act((result) => result.setScope(EVOLUTION_SCOPE.LATEST));
    await hook.flush();
    hook.act((result) => result.setScope(EVOLUTION_SCOPE.ALL));
    await hook.flush();

    expect(fuente.getEvolution.mock.calls.map(([, { params }]) => params)).toEqual(
      [{}, { incluir_historicas: 'false' }, {}],
    );
  });

  it('filtro de modalidad: lo envía al backend y nunca filtra la serie localmente', async () => {
    const fuente = source({
      getEvolution: vi.fn().mockResolvedValue(
        evolutionResponse({
          transcurridas: 2,
          filters: { modalidad_terapeutica: 'GRUPAL' },
        }),
      ),
    });
    const hook = mount({ source: fuente });
    await hook.flush();

    hook.act((result) => result.setModality(THERAPY_MODALITY.GROUP));
    const result = await hook.flush();

    expect(fuente.getEvolution).toHaveBeenLastCalledWith(COHORT_ID, {
      params: { modalidad_terapeutica: 'GRUPAL' },
    });
    expect(result.modality).toBe('GRUPAL');
    expect(result.unconfirmedFilters).toEqual([]);
    expect(result.view.filters.applied).toEqual({
      modalidad_terapeutica: 'GRUPAL',
    });
  });

  it('una modalidad desconocida no se envía', async () => {
    const fuente = source();
    const hook = mount({ source: fuente });
    await hook.flush();

    hook.act((result) => result.setModality('TODAS'));
    await hook.flush();

    expect(fuente.getEvolution).toHaveBeenCalledTimes(1);
    expect(hook.current.modality).toBe('');
  });

  it('un filtro que el servidor no confirma no se presenta como aplicado', async () => {
    const fuente = source();
    const hook = mount({ source: fuente });
    await hook.flush();

    hook.act((result) => result.setModality(THERAPY_MODALITY.PERSONALIZED));
    const result = await hook.flush();

    expect(result.unconfirmedFilters).toEqual(['modalidad_terapeutica']);
  });

  it('PENDIENTE: estado propio sin pedir el catálogo', async () => {
    const fuente = source({
      getEvolution: vi.fn().mockResolvedValue(EVOLUTION_PENDING),
    });
    const hook = mount({ source: fuente });
    const result = await hook.flush();

    expect(result.view).toMatchObject({
      status: S.PENDING,
      message: 'La cohorte todavía no cuenta con una evolución consolidada.',
    });
    expect(fuente.getUnits).not.toHaveBeenCalled();
  });

  it('503 sin series: no disponible, sin serie parcial; reintentar vuelve a consultar', async () => {
    const fuente = source({
      getEvolution: vi
        .fn()
        .mockRejectedValueOnce({
          status: 503,
          codigo: 'SEGUIMIENTO_NO_DISPONIBLE',
        })
        .mockResolvedValueOnce(evolutionResponse({ transcurridas: 2 })),
    });
    const hook = mount({ source: fuente });
    let result = await hook.flush();

    expect(result.view).toMatchObject({ status: S.UNAVAILABLE, units: [] });

    hook.act((current) => current.retry());
    expect(hook.current.view).toBeNull();
    result = await hook.flush();

    expect(fuente.getEvolution).toHaveBeenCalledTimes(2);
    expect(result.view.status).toBe(S.READY);
  });

  it('si falla el catálogo de unidades, tampoco hay serie', async () => {
    const fuente = source({
      getUnits: vi.fn().mockRejectedValue(new Error('Sin catálogo')),
    });
    const result = await mount({ source: fuente }).flush();

    expect(result.view).toMatchObject({ status: S.ERROR, units: [] });
  });

  it('una fuente que no responde termina por tiempo límite como no disponible', async () => {
    const fuente = source({ getEvolution: vi.fn(() => new Promise(() => {})) });
    const result = await mount({ source: fuente, timeoutMs: 1 }).flush(20);

    expect(result.view.status).toBe(S.UNAVAILABLE);
  });

  it('una respuesta tardía de un filtro anterior nunca reemplaza la actual', async () => {
    const first = deferred();
    const fuente = source({
      getEvolution: vi
        .fn()
        .mockReturnValueOnce(first.promise)
        .mockResolvedValueOnce(
          evolutionResponse({
            transcurridas: 3,
            filters: { incluir_historicas: false },
          }),
        ),
    });
    const hook = mount({ source: fuente });
    await hook.flush();

    hook.act((result) => result.setScope(EVOLUTION_SCOPE.LATEST));
    await hook.flush();
    first.resolve(evolutionResponse({ transcurridas: 3 }));
    const result = await hook.flush();

    expect(result.view.scope).toBe(EVOLUTION_SCOPE.LATEST);
    expect(result.view.units).toHaveLength(1);
  });

  it('una respuesta tardía tras desmontar (cambio de cohorte) no se aplica', async () => {
    const pending = deferred();
    const fuente = source({ getEvolution: vi.fn(() => pending.promise) });
    const hook = mount({ source: fuente });
    await hook.flush();

    hook.unmount();
    pending.resolve(evolutionResponse());
    await hook.flush();

    expect(hook.current.view).toBeNull();
  });

  it('con una sola unidad transcurrida muestra el estado funcional sin pedir el catálogo', async () => {
    const fuente = source({
      getCohort: vi.fn().mockRejectedValue(new Error('Sin detalle')),
      getEvolution: vi
        .fn()
        .mockResolvedValue(evolutionResponse({ transcurridas: 0 })),
    });
    const result = await mount({ source: fuente }).flush();

    expect(result.cohort).toBeNull();
    expect(result.view.status).toBe(S.INSUFFICIENT_UNITS);
    expect(fuente.getUnits).not.toHaveBeenCalled();
  });

  it('modo de demostración: no consulta la serie ni el catálogo', async () => {
    const fuente = source({
      getMode: () => AGGREGATE_SOURCE_MODE.DEMO_UNAVAILABLE,
    });
    const result = await mount({ source: fuente }).flush();

    expect(result).toMatchObject({ isDemo: true, isLoading: false });
    expect(result.view.status).toBe(S.DEMO_UNAVAILABLE);
    expect(fuente.getEvolution).not.toHaveBeenCalled();
    expect(fuente.getUnits).not.toHaveBeenCalled();
  });

  it('quitar filtros restablece la consulta predeterminada', async () => {
    const fuente = source();
    const hook = mount({ source: fuente });
    await hook.flush();

    hook.act((result) => result.setModality(THERAPY_MODALITY.GROUP));
    hook.act((result) => result.setScope(EVOLUTION_SCOPE.LATEST));
    await hook.flush();
    hook.act((result) => result.clearFilters());
    const result = await hook.flush();

    expect(result).toMatchObject({ modality: '', scope: EVOLUTION_SCOPE.ALL });
    expect(fuente.getEvolution).toHaveBeenLastCalledWith(COHORT_ID, {
      params: {},
    });
  });
});
