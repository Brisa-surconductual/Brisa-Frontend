import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  BEHAVIORAL_PENDING,
  BEHAVIORAL_STALE,
  BEHAVIORAL_UNAVAILABLE,
  COHORT_ID,
  FORBIDDEN_FIELDS,
  OTHER_COHORT_ID,
  SCHEDULE_ID,
  SCHEDULE_UNITS,
  UNIT_IDS,
  behavioralNoFilterResults,
  behavioralResponse,
} from '../../../test-utils/aggregateFixtures.js';
import { createHookRuntime } from '../../../test-utils/hookRuntime.js';
import { THERAPY_MODALITY } from '../../../types/aggregateFilters.js';
import {
  AGGREGATE_SOURCE_MODE,
  AGGREGATE_VIEW_STATUS as S,
} from '../../../types/behavioralAggregate.js';
import { useCohortAggregate } from './useCohortAggregate.js';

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
    getAggregate: vi.fn().mockResolvedValue(behavioralResponse()),
    ...changes,
  };
}

function mount(fuente, cohortId = COHORT_ID) {
  runtime.current = createHookRuntime(() =>
    useCohortAggregate({ cohortId, source: fuente }),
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

describe('useCohortAggregate (RF-132)', () => {
  it('consulta sin filtros y presenta los datos reales del contrato', async () => {
    const fuente = source();
    const result = await mount(fuente).flush();

    expect(fuente.getAggregate).toHaveBeenCalledExactlyOnceWith(COHORT_ID, {
      params: {},
    });
    expect(result).toMatchObject({
      isLoading: false,
      isDemo: false,
      cohort: COHORT,
      modality: '',
      unitId: '',
      unconfirmedFilters: [],
    });
    expect(result.view.status).toBe(S.READY);
    expect(result.view.data).toMatchObject({
      activeUsers: 5,
      noParticipationUsers: 1,
      averageAdherence: 68.4,
      pendingInactivityAlerts: 1,
      pendingCravingAlerts: 2,
    });
  });

  it('ofrece como filtro de unidad el catálogo real del cronograma, en orden', async () => {
    const fuente = source({
      getUnits: vi.fn().mockResolvedValue([...SCHEDULE_UNITS].reverse()),
    });
    const result = await mount(fuente).flush();

    expect(fuente.getUnits).toHaveBeenCalledExactlyOnceWith(COHORT_ID, COHORT);
    expect(result.unitOptions.map(({ label, position }) => [label, position])).toEqual(
      [
        ['Unidad 1', 1],
        ['Unidad 2', 2],
        ['Unidad 3', 3],
        ['Unidad 4', 4],
      ],
    );
  });

  it('filtro de modalidad: lo envía al backend y muestra lo que el servidor aplicó', async () => {
    const fuente = source({
      getAggregate: vi.fn((_, { params }) =>
        Promise.resolve(
          behavioralResponse({
            filtros_aplicados: params,
            filtros_omitidos: [],
          }),
        ),
      ),
    });
    const hook = mount(fuente);
    await hook.flush();

    hook.act((result) => result.setModality(THERAPY_MODALITY.GROUP));
    const result = await hook.flush();

    expect(fuente.getAggregate).toHaveBeenLastCalledWith(COHORT_ID, {
      params: { modalidad_terapeutica: 'GRUPAL' },
    });
    expect(result.view.filters.applied).toEqual({
      modalidad_terapeutica: 'GRUPAL',
    });
    expect(result.unconfirmedFilters).toEqual([]);
  });

  it('filtro de unidad temporal: solo unidades del catálogo', async () => {
    const fuente = source();
    const hook = mount(fuente);
    await hook.flush();

    hook.act((result) => result.setUnit('no-es-del-catalogo'));
    await hook.flush();
    expect(fuente.getAggregate).toHaveBeenCalledTimes(1);

    hook.act((result) => result.setUnit(UNIT_IDS[1]));
    await hook.flush();
    expect(fuente.getAggregate).toHaveBeenLastCalledWith(COHORT_ID, {
      params: { id_unidad_temporal: UNIT_IDS[1] },
    });
  });

  it('con filtros y sin datos: «sin resultados» con el mensaje del backend', async () => {
    const fuente = source({
      getAggregate: vi
        .fn()
        .mockResolvedValueOnce(behavioralResponse())
        .mockResolvedValueOnce(
          behavioralNoFilterResults({ modalidad_terapeutica: 'PERSONALIZADA' }),
        ),
    });
    const hook = mount(fuente);
    await hook.flush();

    hook.act((result) => result.setModality(THERAPY_MODALITY.PERSONALIZED));
    const result = await hook.flush();

    expect(result.view).toMatchObject({
      status: S.NO_FILTER_RESULTS,
      data: null,
      message:
        'No se encontraron datos agregados para la combinación de filtros seleccionada.',
    });
  });

  it('un filtro que el servidor no confirma no se presenta como aplicado', async () => {
    const fuente = source();
    const hook = mount(fuente);
    await hook.flush();

    hook.act((result) => result.setModality(THERAPY_MODALITY.GROUP));
    const result = await hook.flush();

    // La respuesta no informa filtros_aplicados.
    expect(result.unconfirmedFilters).toEqual(['modalidad_terapeutica']);
  });

  it('un filtro omitido por el servidor se advierte y no se marca como sin confirmar', async () => {
    const fuente = source({
      getAggregate: vi.fn().mockResolvedValue(
        behavioralResponse({
          filtros_aplicados: {},
          filtros_omitidos: ['modalidad_terapeutica'],
          advertencia:
            'El filtro de modalidad terapéutica no está disponible para la vista conductual.',
        }),
      ),
    });
    const hook = mount(fuente);
    await hook.flush();

    hook.act((result) => result.setModality(THERAPY_MODALITY.GROUP));
    const result = await hook.flush();

    expect(result.unconfirmedFilters).toEqual([]);
    expect(result.view.filters).toMatchObject({
      applied: {},
      omitted: ['modalidad_terapeutica'],
    });
  });

  it.each([
    ['sin consolidar', BEHAVIORAL_PENDING, S.NOT_CONSOLIDATED],
    ['503 con la última copia válida', BEHAVIORAL_STALE, S.STALE],
    ['503 sin copia válida', BEHAVIORAL_UNAVAILABLE, S.UNAVAILABLE],
  ])('%s', async (_, response, status) => {
    const result = await mount(
      source({ getAggregate: vi.fn().mockResolvedValue(response) }),
    ).flush();

    expect(result.view.status).toBe(status);
  });

  it('la copia desactualizada conserva su fecha y nunca se presenta como vigente', async () => {
    const result = await mount(
      source({ getAggregate: vi.fn().mockResolvedValue(BEHAVIORAL_STALE) }),
    ).flush();

    expect(result.view).toMatchObject({
      status: S.STALE,
      lastAvailableAt: '2026-12-19T22:00:00.000Z',
    });
    expect(result.view.data.averageAdherence).toBe(34);
  });

  it.each([
    [{ status: 400, codigo: 'FILTRO_MODALIDAD_INVALIDO', mensaje: 'La modalidad terapéutica seleccionada no es válida.' }, S.FILTER_ERROR],
    [{ status: 403, mensaje: 'Acceso denegado.' }, S.FORBIDDEN],
    [{ status: 404, code: 'COHORT_NOT_FOUND', mensaje: 'No existe una cohorte activa.' }, S.NOT_FOUND],
    [{ status: 500 }, S.ERROR],
  ])('rechazo %o → %s; reintentar vuelve a consultar', async (error, status) => {
    const fuente = source({
      getAggregate: vi
        .fn()
        .mockRejectedValueOnce(error)
        .mockResolvedValueOnce(behavioralResponse()),
    });
    const hook = mount(fuente);
    let result = await hook.flush();

    expect(result.view.status).toBe(status);

    hook.act((current) => current.retry());
    result = await hook.flush();
    expect(result.view.status).toBe(S.READY);
    expect(fuente.getAggregate).toHaveBeenCalledTimes(2);
  });

  it('una respuesta de otra cohorte nunca muestra datos', async () => {
    const result = await mount(
      source({
        getAggregate: vi
          .fn()
          .mockResolvedValue(behavioralResponse({}, OTHER_COHORT_ID)),
      }),
    ).flush();

    expect(result.view).toMatchObject({ status: S.INCONSISTENT, data: null });
  });

  it('descarta los campos individuales que lleguen en la respuesta', async () => {
    const response = behavioralResponse({ ...FORBIDDEN_FIELDS });
    response.datos = { ...response.datos, ...FORBIDDEN_FIELDS };
    const result = await mount(
      source({ getAggregate: vi.fn().mockResolvedValue(response) }),
    ).flush();

    expect(JSON.stringify(result.view)).not.toMatch(
      /participantes|P-0000AAAA|example\.com|Participante ficticio/,
    );
  });

  it('una respuesta tardía de un filtro anterior nunca reemplaza la actual', async () => {
    const first = deferred();
    const fuente = source({
      getAggregate: vi
        .fn()
        .mockReturnValueOnce(first.promise)
        .mockResolvedValueOnce(
          behavioralNoFilterResults({ modalidad_terapeutica: 'GRUPAL' }),
        ),
    });
    const hook = mount(fuente);
    await hook.flush();

    hook.act((result) => result.setModality(THERAPY_MODALITY.GROUP));
    // Al cambiar el filtro no queda visible ningún resultado anterior.
    expect(hook.current.view).toBeNull();
    await hook.flush();
    first.resolve(behavioralResponse());
    const result = await hook.flush();

    expect(result.view.status).toBe(S.NO_FILTER_RESULTS);
  });

  it('cambio de cohorte: la respuesta tardía de la anterior no se aplica', async () => {
    const pending = deferred();
    const fuente = source({ getAggregate: vi.fn(() => pending.promise) });
    const hook = mount(fuente);
    await hook.flush();

    hook.unmount();
    pending.resolve(behavioralResponse());
    await hook.flush();

    expect(hook.current.view).toBeNull();
  });

  it('modo de demostración: no consulta indicadores ni catálogo', async () => {
    const fuente = source({
      getMode: () => AGGREGATE_SOURCE_MODE.DEMO_UNAVAILABLE,
    });
    const result = await mount(fuente).flush();

    expect(result).toMatchObject({ isDemo: true, isLoading: false });
    expect(result.view.status).toBe(S.DEMO_UNAVAILABLE);
    expect(fuente.getAggregate).not.toHaveBeenCalled();
    expect(fuente.getUnits).not.toHaveBeenCalled();
  });

  it('quitar filtros vuelve a la consulta sin parámetros', async () => {
    const fuente = source();
    const hook = mount(fuente);
    await hook.flush();

    hook.act((result) => result.setUnit(UNIT_IDS[0]));
    hook.act((result) => result.setModality(THERAPY_MODALITY.GROUP));
    await hook.flush();
    hook.act((result) => result.clearFilters());
    const result = await hook.flush();

    expect(result).toMatchObject({ modality: '', unitId: '' });
    expect(fuente.getAggregate).toHaveBeenLastCalledWith(COHORT_ID, {
      params: {},
    });
  });
});
